const Category = require('../models/Category');
const Brand = require('../models/Brand');
const Cart = require('../models/Cart');
const Favorite = require('../models/Favorite');
const Inventory = require('../models/Inventory');
const Contact = require('../models/Contact');
const db = require('../config/database');

function setFlash(req, type, message) {
  if (!req.session) return;
  req.session.flash = { type, message };
}

function getSafeNextUrl(nextUrl, fallback = '/') {
  if (!nextUrl || typeof nextUrl !== 'string') return fallback;
  if (!nextUrl.startsWith('/') || nextUrl.startsWith('//')) return fallback;
  return nextUrl;
}

async function attachLocals(req, res, next) {
  try {
    const user = req.session?.user || null;
    const userId = user?.id || null;
    const sessionId = req.sessionID || null;

    const [categories, brands, cartCount, favoriteIds] = await Promise.all([
      Category.findAll(),
      Brand.findAll(),
      Cart.getCount({ userId, sessionId }),
      userId ? Favorite.getProductIdsByUser(userId) : Promise.resolve([]),
    ]);

    res.locals.categories = categories;
    res.locals.brands = brands;
    res.locals.currentUser = user;
    res.locals.cartCount = cartCount;
    res.locals.favoriteIds = favoriteIds;
    res.locals.favoritesCount = favoriteIds.length;
    res.locals.currentPath = req.path;
    res.locals.query = req.query || {};

    if (req.session?.flash) {
      res.locals.flash = req.session.flash;
      delete req.session.flash;
    } else {
      res.locals.flash = null;
    }

    if (req.path.startsWith('/admin') && user && ['admin', 'staff'].includes(user.role)) {
      const [pendingRow, lowStock, newInquiries] = await Promise.all([
        db.queryOne(`SELECT COUNT(*) AS cnt FROM orders WHERE status = 'pending'`),
        Inventory.countLowStock(5),
        Contact.countNew(),
      ]);
      res.locals.adminBadges = {
        pendingOrders: Number(pendingRow?.cnt || 0),
        lowStockProducts: lowStock,
        newInquiries,
      };
    } else {
      res.locals.adminBadges = { pendingOrders: 0, lowStockProducts: 0, newInquiries: 0 };
    }

    next();
  } catch (err) {
    next(err);
  }
}

function requireAuth(req, res, next) {
  if (req.session?.user) return next();
  if (req.xhr || req.path.startsWith('/api/') || req.headers.accept?.includes('application/json')) {
    return res.status(401).json({ ok: false, loginRequired: true, message: 'Vui lòng đăng nhập để tiếp tục.' });
  }
  setFlash(req, 'info', 'Vui lòng đăng nhập để tiếp tục.');
  return res.redirect(`/login?next=${encodeURIComponent(req.originalUrl)}`);
}

function requireAdmin(req, res, next) {
  const user = req.session?.user;
  if (!user) {
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(401).json({ ok: false, message: 'Cần đăng nhập tài khoản quản trị.' });
    }
    setFlash(req, 'info', 'Vui lòng đăng nhập bằng tài khoản quản trị viên.');
    return res.redirect(`/login?next=${encodeURIComponent(req.originalUrl)}&admin=1`);
  }
  if (!['admin', 'staff'].includes(user.role)) {
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(403).json({ ok: false, message: 'Bạn không có quyền truy cập trang quản trị.' });
    }
    setFlash(req, 'error', 'Tài khoản của bạn không có quyền truy cập khu vực quản trị.');
    return res.redirect('/');
  }
  return next();
}

module.exports = {
  attachLocals,
  requireAuth,
  requireAdmin,
  setFlash,
  getSafeNextUrl,
};
