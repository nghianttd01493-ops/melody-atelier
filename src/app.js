const express = require('express');
const path = require('path');
const session = require('express-session');

const env = require('./config/env');
const db = require('./config/database');
const { seedDatabase } = require('../database/seeds/seed');
const assetRegistry = require('./data/assetRegistry.json');
const { attachLocals } = require('./middlewares/auth');

const authRoutes = require('./routes/authRoutes');
const shopRoutes = require('./routes/shopRoutes');
const accountRoutes = require('./routes/accountRoutes');
const apiRoutes = require('./routes/apiRoutes');
const adminRoutes = require('./routes/adminRoutes');
const Product = require('./models/Product');

const app = express();
const PORT = env.PORT;
app.set('trust proxy', 1);

// Ensure database schema exists and seed automatically on first boot
const readyPromise = seedDatabase({ reset: false }).catch((err) => {
  console.error('❌ Database initialization failed:', err);
  throw err;
});

// View engine setup
app.set('view engine', 'pug');
app.set('views', path.join(__dirname, 'views'));

// Static files
app.use(express.static(path.join(__dirname, 'public')));

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Session (session-only cookie; fresh secret per dev boot clears stale browser sessions)
const sessionSecret =
  env.NODE_ENV === 'production' ? env.SESSION_SECRET : `${env.SESSION_SECRET}-${Date.now()}`;
app.use(
  session({
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
    },
  })
);

// Wait for DB init before handling requests
app.use(async (req, res, next) => {
  try {
    await readyPromise;
    next();
  } catch (err) {
    next(err);
  }
});

// Template helpers
app.locals.formatPrice = (price) => {
  return new Intl.NumberFormat('vi-VN').format(Number(price) || 0) + 'đ';
};

app.locals.formatDate = (dateStr) => {
  if (!dateStr) return '';
  const d = new Date(String(dateStr).replace(' ', 'T'));
  return Number.isNaN(d.getTime())
    ? String(dateStr)
    : d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
};

app.locals.statusLabels = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  preparing: 'Đang chuẩn bị',
  shipping: 'Đang giao hàng',
  completed: 'Đã giao',
  cancelled: 'Đã hủy',
};

app.locals.statusColors = {
  pending: 'warning',
  confirmed: 'info',
  preparing: 'info',
  shipping: 'primary',
  completed: 'success',
  cancelled: 'danger',
};

app.locals.paymentLabels = {
  cod: 'Thanh toán khi nhận hàng',
  mock_payment: 'Cổng thanh toán',
  bank_qr: 'QR Chuyển khoản',
};

app.locals.assetRegistry = assetRegistry;

// Attach shared locals (categories, brands, currentUser, cartCount, favorites, flash)
app.use(attachLocals);

// Mount MVC Routes
app.use('/api', apiRoutes);
app.use('/admin', adminRoutes);
app.use('/', authRoutes);
app.use('/', shopRoutes);
app.use('/', accountRoutes);

// 404 fallback
app.use(async (req, res, next) => {
  try {
    if (req.path.startsWith('/api/')) {
      return res.status(404).json({ ok: false, message: 'Endpoint không tồn tại.' });
    }
    const [featuredProducts, newProducts] = await Promise.all([
      Product.findFeatured(4),
      Product.findNewest(4),
    ]);
    return res.status(404).render('customer/home', {
      title: 'MELODY • ATELIER — Luxury Acoustic Gallery',
      featuredProducts,
      newProducts,
    });
  } catch (err) {
    return next(err);
  }
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  if (req.path.startsWith('/api/') || req.xhr || req.headers.accept?.includes('application/json')) {
    return res.status(500).json({ ok: false, message: err.message || 'Lỗi hệ thống máy chủ.' });
  }
  res.status(500).send(`Lỗi hệ thống: ${err.message || 'Internal Server Error'}`);
});

if (require.main === module) {
  readyPromise.then(() => {
    app.listen(PORT, () => {
      console.log(`🎵 MELODY • ATELIER running at http://localhost:${PORT} (DB: ${db.client})`);
    });
  });
}

app.ready = readyPromise;
module.exports = app;
