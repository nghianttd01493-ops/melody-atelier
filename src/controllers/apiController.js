const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Voucher = require('../models/Voucher');
const Favorite = require('../models/Favorite');
const Contact = require('../models/Contact');

async function buildCartResponse(req) {
  const owner = { userId: req.session?.user?.id || null, sessionId: req.sessionID };
  const rows = await Cart.getItems(owner);
  const items = rows.map((row) => ({
    id: row.product.id,
    name: row.product.name,
    slug: row.product.slug,
    price: row.product.price,
    image_url: row.product.image_url,
    brand: row.product.brand ? row.product.brand.name : '',
    stock: row.product.stock,
    quantity: row.quantity,
  }));

  const count = items.reduce((sum, it) => sum + it.quantity, 0);
  const subtotal = items.reduce((sum, it) => sum + it.price * it.quantity, 0);
  const shipping = subtotal > 0 && subtotal < 5000000 ? 50000 : 0;

  let discount = 0;
  let voucher = null;
  if (req.session?.voucherCode && subtotal > 0) {
    const check = await Voucher.validateAndCalculate(req.session.voucherCode, subtotal);
    if (check.valid) {
      discount = check.discount;
      voucher = { code: check.voucher.code, discount_type: check.voucher.discount_type, discount_value: check.voucher.discount_value };
    }
  }

  const rawSuggestions = await Product.findAccessorySuggestions(rows, 3);
  const suggestions = rawSuggestions.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: p.price,
    image_url: p.image_url,
    brand: p.brand ? p.brand.name : '',
    sku: p.sku,
  }));

  return {
    ok: true,
    items,
    suggestions,
    count,
    subtotal,
    shipping,
    discount,
    voucher,
    total: Math.max(0, subtotal - discount + shipping),
  };
}

const apiController = {
  async searchProducts(req, res, next) {
    try {
      const q = String(req.query.q || '').trim();
      const limit = Math.min(10, Math.max(1, parseInt(req.query.limit, 10) || 6));
      if (!q) {
        return res.json({ ok: true, q: '', total: 0, items: [] });
      }

      const [products, total] = await Promise.all([
        Product.findAll({ q, limit, sort: 'featured' }),
        Product.countAll({ q }),
      ]);

      const items = products.map((p) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        price: p.price,
        image_url: p.image_url,
        brand: p.brand ? p.brand.name : '',
        category: p.category ? p.category.name : '',
        stock: p.stock,
      }));

      return res.json({ ok: true, q, total, items });
    } catch (err) {
      next(err);
    }
  },

  async getCart(req, res, next) {
    try {
      res.json(await buildCartResponse(req));
    } catch (err) {
      next(err);
    }
  },

  async addToCart(req, res, next) {
    try {
      const productId = Number(req.body.productId || req.body.product_id);
      const quantity = Number(req.body.quantity) || 1;
      if (!productId) {
        return res.status(400).json({ ok: false, message: 'Thiếu mã sản phẩm.' });
      }
      await Cart.addItem({
        userId: req.session?.user?.id || null,
        sessionId: req.sessionID,
        productId,
        quantity,
      });
      res.json(await buildCartResponse(req));
    } catch (err) {
      res.status(400).json({ ok: false, message: err.message });
    }
  },

  async updateCartItem(req, res, next) {
    try {
      const productId = Number(req.params.productId);
      const quantity = Number(req.body.quantity);
      await Cart.updateQuantity({
        userId: req.session?.user?.id || null,
        sessionId: req.sessionID,
        productId,
        quantity,
      });
      res.json(await buildCartResponse(req));
    } catch (err) {
      next(err);
    }
  },

  async removeCartItem(req, res, next) {
    try {
      const productId = Number(req.params.productId);
      await Cart.removeItem({
        userId: req.session?.user?.id || null,
        sessionId: req.sessionID,
        productId,
      });
      res.json(await buildCartResponse(req));
    } catch (err) {
      next(err);
    }
  },

  async applyVoucher(req, res, next) {
    try {
      const code = String(req.body.code || '').trim().toUpperCase();
      const cartData = await buildCartResponse(req);
      if (!code) {
        delete req.session.voucherCode;
        return res.json({ ...(await buildCartResponse(req)), message: 'Đã gỡ mã giảm giá.' });
      }
      const check = await Voucher.validateAndCalculate(code, cartData.subtotal);
      if (!check.valid) {
        return res.status(400).json({ ok: false, message: check.message });
      }
      req.session.voucherCode = check.voucher.code;
      const updated = await buildCartResponse(req);
      return res.json({ ...updated, message: check.message });
    } catch (err) {
      next(err);
    }
  },

  async toggleFavorite(req, res, next) {
    try {
      if (!req.session?.user) {
        return res.status(401).json({ ok: false, loginRequired: true, message: 'Vui lòng đăng nhập để lưu sản phẩm yêu thích.' });
      }
      const productId = Number(req.body.productId || req.body.product_id);
      if (!productId) {
        return res.status(400).json({ ok: false, message: 'Thiếu mã sản phẩm.' });
      }
      const result = await Favorite.toggle(req.session.user.id, productId);
      return res.json({ ok: true, ...result });
    } catch (err) {
      next(err);
    }
  },

  async subscribeNewsletter(req, res, next) {
    try {
      const email = String(req.body.email || '').trim();
      if (!email) {
        return res.status(400).json({ ok: false, message: 'Vui lòng nhập email.' });
      }
      await Contact.create({
        email,
        subject: 'Đăng ký bản tin showroom (WELCOME500K)',
        message: 'Khách hàng đăng ký nhận ưu đãi 500.000đ trên trang chủ.',
      });
      return res.json({ ok: true, code: 'WELCOME500K', message: 'Đăng ký thành công — mã giảm giá: WELCOME500K' });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = apiController;
