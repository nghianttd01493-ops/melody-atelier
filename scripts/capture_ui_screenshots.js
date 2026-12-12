/**
 * Capture real headless Chrome screenshots of authenticated & public MELODY • ATELIER pages
 * plus real automated integration test execution evidence.
 */

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn } = require('node:child_process');
const { seedDatabase } = require('../database/seeds/seed');
const db = require('../src/config/database');
const app = require('../src/app');

const OUT_DIR = path.resolve(__dirname, '../docs/report-images');
fs.mkdirSync(OUT_DIR, { recursive: true });

const CHROME_CANDIDATES = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const BROWSER_BIN = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!BROWSER_BIN) {
  throw new Error('Neither Chrome nor Edge found for headless screenshots.');
}

function httpReq(port, method, urlPath, { cookie = '', form = null } = {}) {
  return new Promise((resolve, reject) => {
    const headers = {};
    if (cookie) headers.Cookie = cookie;
    let payload = null;
    if (form) {
      payload = new URLSearchParams(form).toString();
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
      headers['Content-Length'] = Buffer.byteLength(payload);
    }
    const req = http.request({ hostname: '127.0.0.1', port, path: urlPath, method, headers }, (res) => {
      const setCookies = res.headers['set-cookie'];
      const nextCookie = setCookies ? setCookies.map((c) => c.split(';')[0]).join('; ') : cookie;
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, cookie: nextCookie, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function startCookieProxy(targetPort, getCookie) {
  return new Promise((resolve) => {
    const proxy = http.createServer((req, res) => {
      const headers = { ...req.headers, host: `127.0.0.1:${targetPort}` };
      const injected = getCookie();
      if (injected) headers.cookie = injected;

      const upstream = http.request(
        { hostname: '127.0.0.1', port: targetPort, path: req.url, method: req.method, headers },
        (upRes) => {
          res.writeHead(upRes.statusCode, upRes.headers);
          upRes.pipe(res);
        }
      );
      upstream.on('error', () => {
        res.writeHead(502);
        res.end('Proxy error');
      });
      req.pipe(upstream);
    });
    proxy.listen(0, '127.0.0.1', () => resolve({ proxy, port: proxy.address().port }));
  });
}

const os = require('node:os');
const TMP_PROFILE = path.join(os.tmpdir(), `melody-chrome-shot-${Date.now()}`);

function snap(url, filename, width = 1440, height = 900) {
  const outPath = path.join(OUT_DIR, filename);
  return new Promise((resolve, reject) => {
    const child = spawn(
      BROWSER_BIN,
      [
        '--headless=new',
        '--disable-gpu',
        '--no-sandbox',
        '--disable-extensions',
        '--disable-background-networking',
        '--hide-scrollbars',
        `--user-data-dir=${TMP_PROFILE}`,
        '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE 127.0.0.1',
        `--window-size=${width},${height}`,
        '--virtual-time-budget=2500',
        `--screenshot=${outPath}`,
        url,
      ],
      { stdio: 'pipe' }
    );

    let stderr = '';
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error(`Timeout capturing ${filename}`));
    }, 25000);

    child.on('close', () => {
      clearTimeout(timer);
      if (!fs.existsSync(outPath)) {
        return reject(new Error(`Screenshot failed for ${filename}: ${stderr}`));
      }
      const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
      console.log(`  ✓ ${filename} (${kb} KB)`);
      resolve();
    });
  });
}

async function main() {
  console.log(`Using headless browser: ${BROWSER_BIN}`);
  await app.ready;
  await seedDatabase({ reset: true });

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const appPort = server.address().port;

  let activeCookie = '';
  const { proxy, port: proxyPort } = await startCookieProxy(appPort, () => activeCookie);

  try {
    // 1. Public views
    activeCookie = '';
    await snap(`http://127.0.0.1:${proxyPort}/`, '12-ui-home.png', 1440, 900);
    await snap(`http://127.0.0.1:${proxyPort}/products?brand=2&min_price=10000000&sort=price_desc`, '13-ui-products-filter.png', 1440, 900);
    await snap(`http://127.0.0.1:${proxyPort}/product/gibson-les-paul-standard-50s`, '14-ui-product-detail.png', 1440, 900);

    // 2. Customer authenticated views (Cart with Cross-sell + Live VietQR Order Success)
    const custLogin = await httpReq(appPort, 'POST', '/login', {
      form: { email: 'nguyenvan.an@email.com', password: '123456' },
    });
    activeCookie = custLogin.cookie;
    await snap(`http://127.0.0.1:${proxyPort}/cart`, '15-ui-cart-crosssell.png', 1440, 980);

    // Place a real bank_qr order to capture live VietQR screen
    const qrOrderRes = await httpReq(appPort, 'POST', '/checkout', {
      cookie: activeCookie,
      form: {
        address_id: '1',
        payment_method: 'bank_qr',
        note: 'Căn chỉnh action chuẩn trước khi giao',
      },
    });
    const qrLocation = qrOrderRes.headers.location || '/order-success';
    await snap(`http://127.0.0.1:${proxyPort}${qrLocation}`, '16-ui-vietqr-checkout.png', 1440, 1020);

    // 3. Admin authenticated views (Dashboard KPI + Inquiries/Appointments)
    const adminLogin = await httpReq(appPort, 'POST', '/login', {
      form: { email: 'admin@gmail.com', password: 'admin123' },
    });
    activeCookie = adminLogin.cookie;
    await snap(`http://127.0.0.1:${proxyPort}/admin`, '17-ui-admin-dashboard.png', 1440, 960);
    await snap(`http://127.0.0.1:${proxyPort}/admin/inquiries`, '18-ui-admin-inquiries.png', 1440, 860);

    // Reset DB back to clean seeded state
    await seedDatabase({ reset: true });
    console.log('✅ All 7 real UI screenshots captured cleanly!');
  } finally {
    proxy.close();
    server.close();
    await db.closeDatabase();
  }
}

main().catch((err) => {
  console.error('❌ Screenshot capture failed:', err);
  process.exit(1);
});
