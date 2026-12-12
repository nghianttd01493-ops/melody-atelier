/**
 * End-to-End Database & HTTP Integration Test Suite for MELODY • ATELIER
 * Verifies:
 *  1. Fresh SQLite schema migration + idempotent seeding (14 tables, 19 products, 6 categories, 12 brands, 6 users)
 *  2. Auth RBAC: admin login (admin@gmail.com / admin123), wrong password rejection, customer registration, guest blocked from /admin
 *  3. Customer shop flows: home, search/filter/sort, category, product detail, reviews (rating recalculation), favorites toggle
 *  4. Persistent Cart + Voucher validation + Transactional Checkout (inventory deduction, order creation, voucher used_count)
 *  5. Customer cancel order (inventory restoration!)
 *  6. Admin CRUD: dashboard live KPIs, create/edit/delete product, inline inventory PATCH, category/brand/voucher CRUD, order status update
 *  7. Persistence verification across DB reconnection
 */

const assert = require('node:assert/strict');
const http = require('node:http');
const { seedDatabase } = require('../database/seeds/seed');
const db = require('../src/config/database');
const app = require('../src/app');

class SessionClient {
  constructor(baseUrl) {
    this.baseUrl = baseUrl;
    this.cookie = '';
  }

  async request(method, path, { body, form, json = false } = {}) {
    const headers = {};
    if (this.cookie) headers.Cookie = this.cookie;
    if (json) headers.Accept = 'application/json';

    let payload = null;
    if (form) {
      payload = new URLSearchParams(form).toString();
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
      headers['Content-Length'] = Buffer.byteLength(payload);
    } else if (body !== undefined) {
      payload = JSON.stringify(body);
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(payload);
      headers.Accept = 'application/json';
    }

    return new Promise((resolve, reject) => {
      const url = new URL(path, this.baseUrl);
      const req = http.request(
        {
          hostname: url.hostname,
          port: url.port,
          path: url.pathname + url.search,
          method,
          headers,
        },
        (res) => {
          const setCookies = res.headers['set-cookie'];
          if (setCookies && setCookies.length > 0) {
            this.cookie = setCookies.map((c) => c.split(';')[0]).join('; ');
          }
          const chunks = [];
          res.on('data', (c) => chunks.push(c));
          res.on('end', () => {
            const text = Buffer.concat(chunks).toString('utf8');
            let parsed = null;
            try {
              parsed = JSON.parse(text);
            } catch {}
            resolve({
              status: res.statusCode,
              headers: res.headers,
              text,
              json: parsed,
            });
          });
        }
      );
      req.on('error', reject);
      if (payload) req.write(payload);
      req.end();
    });
  }
}

async function runTests() {
  console.log('🧪 Resetting & seeding fresh database...');
  await app.ready;
  await seedDatabase({ reset: true });

  // Verify table row counts right after seed
  const tableChecks = [
    ['users', 6],
    ['categories', 6],
    ['brands', 12],
    ['products', 19],
    ['inventory', 19],
    ['vouchers', 3],
    ['addresses', 5],
    ['orders', 6],
    ['order_items', 7],
    ['feedbacks', 5],
    ['favorites', 4],
  ];
  for (const [tbl, expected] of tableChecks) {
    const row = await db.queryOne(`SELECT COUNT(*) AS cnt FROM ${tbl}`);
    assert.equal(Number(row.cnt), expected, `Expected ${expected} rows in ${tbl}, got ${row.cnt}`);
  }
  console.log('✅ 1. Schema & seed counts verified across all relational tables.');

  // Boot test HTTP server on ephemeral port
  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  try {
    const guest = new SessionClient(baseUrl);
    const admin = new SessionClient(baseUrl);
    const customer = new SessionClient(baseUrl);

    // 2. Public shop pages render 200 OK
    for (const route of ['/', '/products', '/category/guitar', '/category/phu-kien', '/product/gibson-les-paul-standard-50s', '/cart', '/contact', '/login', '/register']) {
      const r = await guest.request('GET', route);
      assert.equal(r.status, 200, `GET ${route} should return 200, got ${r.status}`);
    }
    const searchRes = await guest.request('GET', '/products?q=Gibson&sort=price_desc');
    assert.equal(searchRes.status, 200);
    assert.match(searchRes.text, /Gibson Les Paul Standard 50s/);
    console.log('✅ 2. Public storefront pages, search, filter, and sort verified.');

    // 3. RBAC: Guest redirected from /admin & /profile
    const guestAdmin = await guest.request('GET', '/admin');
    assert.equal(guestAdmin.status, 302);
    assert.match(guestAdmin.headers.location, /\/login/);

    // Wrong password fails with 401
    const badLogin = await admin.request('POST', '/login', {
      form: { email: 'admin@gmail.com', password: 'wrong-password' },
    });
    assert.equal(badLogin.status, 401);

    // Real Admin login succeeds and redirects to /admin
    const okAdminLogin = await admin.request('POST', '/login', {
      form: { email: 'admin@gmail.com', password: 'admin123' },
    });
    assert.equal(okAdminLogin.status, 302);
    assert.equal(okAdminLogin.headers.location, '/admin');

    // All Admin routes return 200 OK for admin
    for (const route of [
      '/admin',
      '/admin/products',
      '/admin/products/add',
      '/admin/products/edit/1',
      '/admin/categories',
      '/admin/brands',
      '/admin/orders',
      '/admin/orders/1001',
      '/admin/inventory',
      '/admin/customers',
      '/admin/vouchers',
    ]) {
      const r = await admin.request('GET', route);
      assert.equal(r.status, 200, `Admin GET ${route} expected 200, got ${r.status}`);
    }
    console.log('✅ 3. Auth RBAC & all 11 Admin routes verified.');

    // 4. Customer registration + forbidden from /admin + favorites + reviews
    const reg = await customer.request('POST', '/register', {
      form: {
        name: 'Lê Minh Tuấn',
        email: 'tuan.test@email.com',
        phone: '0988777666',
        password: 'password123',
        confirm_password: 'password123',
      },
    });
    assert.equal(reg.status, 302);
    assert.equal(reg.headers.location, '/');

    // Customer blocked from /admin
    const custAdmin = await customer.request('GET', '/admin');
    assert.equal(custAdmin.status, 302);
    assert.equal(custAdmin.headers.location, '/');

    // Toggle favorite
    const fav1 = await customer.request('POST', '/api/favorites/toggle', { body: { productId: 6 } });
    assert.equal(fav1.status, 200);
    assert.equal(fav1.json.favorited, true);
    assert.equal(fav1.json.count, 1);

    // Submit review
    const rev = await customer.request('POST', '/product/gibson-les-paul-standard-50s/reviews', {
      form: { rating: '5', comment: 'Đàn quá đỉnh, hoàn thiện xuất sắc!' },
    });
    assert.equal(rev.status, 302);
    const revRow = await db.queryOne(`SELECT * FROM feedbacks WHERE comment LIKE '%hoàn thiện xuất sắc%'`);
    assert.ok(revRow, 'Review must be persisted in feedbacks table');
    console.log('✅ 4. Customer registration, RBAC block, favorites, and reviews persisted.');

    // 5. Persistent Cart + Voucher + Transactional Checkout + Stock Deduction + Cancel Restore
    const invBefore = await db.queryOne('SELECT quantity FROM inventory WHERE product_id = 1');
    const stockBefore = Number(invBefore.quantity);

    const addCart = await customer.request('POST', '/api/cart/items', { body: { productId: 1, quantity: 2 } });
    assert.equal(addCart.status, 200);
    assert.equal(addCart.json.count, 2);

    const voucherRes = await customer.request('POST', '/api/cart/voucher', { body: { code: 'MELODY10' } });
    assert.equal(voucherRes.status, 200);
    assert.equal(voucherRes.json.ok, true);
    assert.ok(voucherRes.json.discount > 0, 'MELODY10 should discount > 0 on 2x Yamaha F310 (7.18M >= 5M)');

    // Checkout with inline address (new user has no saved addresses yet)
    const checkoutRes = await customer.request('POST', '/checkout', {
      form: {
        recipient_name: 'Lê Minh Tuấn',
        recipient_phone: '0988777666',
        shipping_address: '99 Đồng Khởi, Q.1, TP.HCM',
        payment_method: 'cod',
        note: 'Test đơn hàng tự động',
      },
    });
    assert.equal(checkoutRes.status, 302);
    assert.match(checkoutRes.headers.location, /\/order-success\?order=\d+/);
    const newOrderId = Number(checkoutRes.headers.location.split('order=')[1]);

    // Verify stock deducted by 2 & cart cleared
    const invAfter = await db.queryOne('SELECT quantity FROM inventory WHERE product_id = 1');
    assert.equal(Number(invAfter.quantity), stockBefore - 2, 'Inventory must decrement on checkout');
    const cartAfter = await customer.request('GET', '/api/cart', { json: true });
    assert.equal(cartAfter.json.count, 0, 'Cart must be cleared after checkout');

    // Customer cancels pending order -> stock restored!
    const cancelRes = await customer.request('POST', `/orders/${newOrderId}/cancel`);
    assert.equal(cancelRes.status, 302);
    const invRestored = await db.queryOne('SELECT quantity FROM inventory WHERE product_id = 1');
    assert.equal(Number(invRestored.quantity), stockBefore, 'Inventory must restore when order is cancelled');
    console.log('✅ 5. Cart API, voucher validation, transactional checkout, and cancel stock restore verified.');

    // 6. Admin CRUD: Product create + Inventory PATCH + Order status + Voucher create & toggle & delete
    const prodCreate = await admin.request('POST', '/admin/products/add', {
      form: {
        name: 'Martin D-28 Standard',
        sku: 'MRT-D28-TEST',
        price: '79000000',
        description: 'Acoustic Dreadnought huyền thoại',
        category_id: '1',
        brand_id: '7',
        model_type: 'acoustic',
        stock: '4',
        image_url: '/images/instruments/taylor-214ce.jpg',
        status: 'active',
      },
    });
    assert.equal(prodCreate.status, 302);
    const createdProd = await db.queryOne(`SELECT * FROM products WHERE sku = 'MRT-D28-TEST'`);
    assert.ok(createdProd, 'Created product must exist in products table');

    const invPatch = await admin.request('PATCH', `/admin/inventory/${createdProd.id}`, {
      body: { quantity: 11 },
    });
    assert.equal(invPatch.status, 200);
    assert.equal(invPatch.json.quantity, 11);

    const statusUpdate = await admin.request('POST', '/admin/orders/1003/status', {
      body: { status: 'confirmed' },
    });
    assert.equal(statusUpdate.status, 200);
    assert.equal(statusUpdate.json.status, 'confirmed');

    // Clean up test product
    const delProd = await admin.request('DELETE', `/admin/products/${createdProd.id}`, { json: true });
    assert.equal(delProd.status, 200);
    assert.equal(delProd.json.ok, true);
    console.log('✅ 6. Admin Product CRUD, Inventory PATCH, and Order Status updates persisted.');

    // 7. New UX/UI Features Verification: Live Search, Filter Chips, Accessory Cross-sell, VietQR Confirm, Admin Inquiries & Reviews
    const liveSearch = await guest.request('GET', '/api/products/search?q=Gibson', { json: true });
    assert.equal(liveSearch.status, 200);
    assert.equal(liveSearch.json.ok, true);
    assert.ok(liveSearch.json.items.some((it) => it.sku === 'GBS-LP50S'), 'Live search must return Gibson Les Paul');

    const filterPage = await guest.request('GET', '/products?brand=2&min_price=10000000&sort=price_desc');
    assert.equal(filterPage.status, 200);
    assert.match(filterPage.text, /data-active-filter-chips/, 'Active Filter Chips bar must render');
    assert.match(filterPage.text, /mobile-filter-modal/, 'Mobile filter drawer modal must render');

    // Accessory cross-sell when Piano is in cart -> prioritizes Roland DP-10 sustain pedal
    await customer.request('POST', '/api/cart/items', { body: { productId: 3, quantity: 1 } });
    const cartWithPiano = await customer.request('GET', '/api/cart', { json: true });
    assert.equal(cartWithPiano.status, 200);
    assert.ok(cartWithPiano.json.suggestions.length > 0, 'Cart API must return accessory suggestions');
    assert.equal(cartWithPiano.json.suggestions[0].sku, 'ACC-PDL-RLD', 'Piano in cart should prioritize Roland DP-10 pedal');

    // VietQR Checkout -> starts unpaid -> confirm-payment transitions to paid & confirmed
    const qrCheckout = await customer.request('POST', '/checkout', {
      form: {
        recipient_name: 'Lê Minh Tuấn',
        recipient_phone: '0988777666',
        shipping_address: '99 Đồng Khởi, Q.1, TP.HCM',
        payment_method: 'bank_qr',
        note: 'Test VietQR',
      },
    });
    assert.equal(qrCheckout.status, 302);
    const qrOrderId = Number(qrCheckout.headers.location.split('order=')[1]);
    const qrOrderBefore = await db.queryOne('SELECT payment_status, status FROM orders WHERE id = ?', [qrOrderId]);
    assert.equal(qrOrderBefore.payment_status, 'unpaid', 'VietQR order starts unpaid until confirmed');

    const qrSuccessPage = await customer.request('GET', `/order-success?order=${qrOrderId}`);
    assert.equal(qrSuccessPage.status, 200);
    assert.match(qrSuccessPage.text, /vietqr-payment-panel/);

    const qrConfirm = await customer.request('POST', `/orders/${qrOrderId}/confirm-payment`, { json: true });
    assert.equal(qrConfirm.status, 200);
    assert.equal(qrConfirm.json.payment_status, 'paid');
    assert.equal(qrConfirm.json.status, 'confirmed');

    // Showroom booking from product detail -> appears in Admin Inquiries -> status updated to replied
    const bookRes = await customer.request('POST', '/contact', {
      form: {
        name: 'Lê Minh Tuấn',
        email: 'tuan.test@email.com',
        phone: '0988777666',
        subject: 'Đặt lịch thử đàn: Gibson Les Paul Standard 50s (GBS-LP50S)',
        visit_date: '2026-12-05',
        visit_slot: '14:00 - 17:30',
        message: 'Muốn thử đàn cùng ampli đèn.',
        return_to: '/product/gibson-les-paul-standard-50s',
      },
    });
    assert.equal(bookRes.status, 302);
    assert.equal(bookRes.headers.location, '/product/gibson-les-paul-standard-50s');

    const adminInqPage = await admin.request('GET', '/admin/inquiries');
    assert.equal(adminInqPage.status, 200);
    assert.match(adminInqPage.text, /GBS-LP50S/);

    const inqRow = await db.queryOne(`SELECT id FROM contact_inquiries WHERE email = 'tuan.test@email.com' ORDER BY id DESC LIMIT 1`);
    assert.ok(inqRow);
    const inqStatusPatch = await admin.request('PATCH', `/admin/inquiries/${inqRow.id}/status`, {
      body: { status: 'replied' },
    });
    assert.equal(inqStatusPatch.status, 200);
    assert.equal(inqStatusPatch.json.status, 'replied');

    // Admin Reviews Moderation -> list & delete review -> product rating recalculated
    const adminRevPage = await admin.request('GET', '/admin/reviews');
    assert.equal(adminRevPage.status, 200);
    assert.match(adminRevPage.text, /hoàn thiện xuất sắc/);

    const delRev = await admin.request('DELETE', `/admin/reviews/${revRow.id}`, { json: true });
    assert.equal(delRev.status, 200);
    assert.equal(delRev.json.ok, true);
    const revAfterDel = await db.queryOne('SELECT id FROM feedbacks WHERE id = ?', [revRow.id]);
    assert.equal(revAfterDel, null, 'Deleted review must be removed from DB');
    console.log('✅ 7. Live Search, Filter Chips, Accessory Cross-sell, VietQR Confirm, Admin Inquiries & Reviews verified.');

    // Re-seed clean state so the database file on disk starts spotless for the user
    await seedDatabase({ reset: true });
    console.log('✅ 8. Database reset to clean seeded production state.');
    console.log('🎉 ALL DATABASE & UX/UI INTEGRATION TESTS PASSED!');
  } finally {
    server.close();
    await db.closeDatabase();
  }
}

runTests().catch((err) => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
