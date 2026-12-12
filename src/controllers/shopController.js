const Product = require('../models/Product');
const Category = require('../models/Category');
const Feedback = require('../models/Feedback');
const Cart = require('../models/Cart');
const Voucher = require('../models/Voucher');
const Address = require('../models/Address');
const Order = require('../models/Order');
const Contact = require('../models/Contact');
const { setFlash, getSafeNextUrl } = require('../middlewares/auth');

function parseBrandIds(raw) {
  if (!raw) return [];
  const arr = Array.isArray(raw) ? raw : [raw];
  return arr.map(Number).filter((n) => Number.isFinite(n) && n > 0);
}

function buildQueryString(paramsObj) {
  const sp = new URLSearchParams();
  if (paramsObj.q) sp.set('q', paramsObj.q);
  for (const bId of paramsObj.brandIds || []) {
    sp.append('brand', String(bId));
  }
  if (paramsObj.minPrice !== undefined && paramsObj.minPrice !== '') sp.set('min_price', String(paramsObj.minPrice));
  if (paramsObj.maxPrice !== undefined && paramsObj.maxPrice !== '') sp.set('max_price', String(paramsObj.maxPrice));
  if (paramsObj.inStock) sp.set('in_stock', '1');
  if (paramsObj.sort && paramsObj.sort !== 'newest') sp.set('sort', paramsObj.sort);
  return sp.toString();
}

function buildFilterChips(baseUrl, filters, brands = []) {
  const chips = [];
  const fmtVnd = (n) => new Intl.NumberFormat('vi-VN').format(Number(n) || 0) + 'đ';

  const makeUrl = (override) => {
    const merged = { ...filters, ...override };
    const qs = buildQueryString(merged);
    return qs ? `${baseUrl}?${qs}` : baseUrl;
  };

  if (filters.q) {
    chips.push({ label: `Từ khóa: "${filters.q}"`, removeUrl: makeUrl({ q: '' }) });
  }
  for (const bId of filters.brandIds || []) {
    const b = brands.find((x) => Number(x.id) === Number(bId));
    chips.push({
      label: `Hãng: ${b ? b.name : `#${bId}`}`,
      removeUrl: makeUrl({ brandIds: filters.brandIds.filter((id) => id !== bId) }),
    });
  }
  if (filters.minPrice !== undefined && filters.minPrice !== '') {
    chips.push({ label: `Từ ${fmtVnd(filters.minPrice)}`, removeUrl: makeUrl({ minPrice: '' }) });
  }
  if (filters.maxPrice !== undefined && filters.maxPrice !== '') {
    chips.push({ label: `Đến ${fmtVnd(filters.maxPrice)}`, removeUrl: makeUrl({ maxPrice: '' }) });
  }
  if (filters.inStock) {
    chips.push({ label: 'Chỉ còn hàng', removeUrl: makeUrl({ inStock: false }) });
  }

  return chips;
}

const shopController = {
  async home(req, res, next) {
    try {
      const [featuredProducts, newProducts] = await Promise.all([
        Product.findFeatured(4),
        Product.findNewest(4),
      ]);
      res.render('customer/home', {
        title: 'MELODY • ATELIER — Luxury Acoustic Gallery',
        featuredProducts,
        newProducts,
      });
    } catch (err) {
      next(err);
    }
  },

  async products(req, res, next) {
    try {
      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = 12;
      const offset = (page - 1) * limit;

      const selectedBrands = parseBrandIds(req.query.brand);
      const filters = {
        q: String(req.query.q || '').trim(),
        brandIds: selectedBrands,
        minPrice: req.query.min_price || '',
        maxPrice: req.query.max_price || '',
        inStock: req.query.in_stock === '1' || req.query.in_stock === 'on',
        sort: req.query.sort || 'newest',
      };

      const [products, totalProducts] = await Promise.all([
        Product.findAll({ ...filters, limit, offset }),
        Product.countAll(filters),
      ]);

      const totalPages = Math.max(1, Math.ceil(totalProducts / limit));
      const filterQueryString = buildQueryString(filters);
      const activeFilterChips = buildFilterChips('/products', filters, res.locals.brands || []);

      res.render('customer/products', {
        title: filters.q ? `Tìm kiếm "${filters.q}" - MELODY • ATELIER` : 'Bộ sưu tập nhạc cụ - MELODY • ATELIER',
        products,
        currentCategory: null,
        selectedBrands,
        filters,
        filterQueryString,
        activeFilterChips,
        totalProducts,
        currentPage: page,
        totalPages,
      });
    } catch (err) {
      next(err);
    }
  },

  async category(req, res, next) {
    try {
      const cat = await Category.findBySlug(req.params.slug);
      if (!cat) {
        setFlash(req, 'info', 'Danh mục không tồn tại.');
        return res.redirect('/products');
      }

      const page = Math.max(1, parseInt(req.query.page, 10) || 1);
      const limit = 12;
      const offset = (page - 1) * limit;
      const selectedBrands = parseBrandIds(req.query.brand);

      const filters = {
        categorySlug: cat.slug,
        q: String(req.query.q || '').trim(),
        brandIds: selectedBrands,
        minPrice: req.query.min_price || '',
        maxPrice: req.query.max_price || '',
        inStock: req.query.in_stock === '1' || req.query.in_stock === 'on',
        sort: req.query.sort || 'newest',
      };

      const [products, totalProducts] = await Promise.all([
        Product.findAll({ ...filters, limit, offset }),
        Product.countAll(filters),
      ]);

      const totalPages = Math.max(1, Math.ceil(totalProducts / limit));
      const baseUrl = `/category/${cat.slug}`;
      const filterQueryString = buildQueryString(filters);
      const activeFilterChips = buildFilterChips(baseUrl, filters, res.locals.brands || []);

      res.render('customer/products', {
        title: `${cat.name} - MELODY • ATELIER`,
        products,
        currentCategory: cat,
        selectedBrands,
        filters,
        filterQueryString,
        activeFilterChips,
        totalProducts,
        currentPage: page,
        totalPages,
      });
    } catch (err) {
      next(err);
    }
  },

  async productDetail(req, res, next) {
    try {
      const product = await Product.findBySlug(req.params.slug);
      if (!product) {
        return res.status(404).redirect('/products');
      }

      const [reviews, relatedProducts] = await Promise.all([
        Feedback.findByProduct(product.id),
        Product.findRelated(product.category_id, product.id, 4),
      ]);

      const isFavorited = (res.locals.favoriteIds || []).includes(product.id);

      res.render('customer/product-detail', {
        title: `${product.name} - MELODY • ATELIER`,
        product,
        relatedProducts,
        reviews,
        isFavorited,
      });
    } catch (err) {
      next(err);
    }
  },

  async postReview(req, res, next) {
    try {
      const product = await Product.findBySlug(req.params.slug);
      if (!product) return res.redirect('/products');

      const { rating, comment } = req.body;
      if (!comment || !comment.trim()) {
        setFlash(req, 'error', 'Vui lòng nhập nội dung đánh giá.');
        return res.redirect(`/product/${product.slug}#reviews`);
      }

      await Feedback.create({
        userId: req.session.user.id,
        productId: product.id,
        rating,
        comment,
      });

      setFlash(req, 'success', 'Cảm ơn bạn đã gửi đánh giá sản phẩm!');
      return res.redirect(`/product/${product.slug}#reviews`);
    } catch (err) {
      next(err);
    }
  },

  async cart(req, res, next) {
    try {
      const owner = { userId: req.session?.user?.id || null, sessionId: req.sessionID };
      const cartItems = await Cart.getItems(owner);
      const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
      const shipping = subtotal > 0 && subtotal < 5000000 ? 50000 : 0;

      let discount = 0;
      let appliedVoucher = null;
      if (req.session?.voucherCode && subtotal > 0) {
        const check = await Voucher.validateAndCalculate(req.session.voucherCode, subtotal);
        if (check.valid) {
          discount = check.discount;
          appliedVoucher = check.voucher;
        } else {
          delete req.session.voucherCode;
        }
      }

      const total = Math.max(0, subtotal - discount + shipping);
      const accessorySuggestions = await Product.findAccessorySuggestions(cartItems, 3);

      res.render('customer/cart', {
        title: 'Giỏ hàng - MELODY • ATELIER',
        cartItems,
        accessorySuggestions,
        subtotal,
        shipping,
        discount,
        appliedVoucher,
        total,
      });
    } catch (err) {
      next(err);
    }
  },

  async applyCartVoucher(req, res, next) {
    try {
      const owner = { userId: req.session?.user?.id || null, sessionId: req.sessionID };
      const cartItems = await Cart.getItems(owner);
      const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
      const code = (req.body.code || '').trim().toUpperCase();

      if (!code) {
        delete req.session.voucherCode;
        setFlash(req, 'info', 'Đã gỡ mã giảm giá.');
        return res.redirect('/cart');
      }

      const check = await Voucher.validateAndCalculate(code, subtotal);
      if (check.valid) {
        req.session.voucherCode = check.voucher.code;
        setFlash(req, 'success', check.message);
      } else {
        setFlash(req, 'error', check.message);
      }
      return res.redirect('/cart');
    } catch (err) {
      next(err);
    }
  },

  async checkout(req, res, next) {
    try {
      const userId = req.session.user.id;
      const cartItems = await Cart.getItems({ userId, sessionId: req.sessionID });
      if (cartItems.length === 0) {
        setFlash(req, 'info', 'Giỏ hàng của bạn đang trống.');
        return res.redirect('/cart');
      }

      const addresses = await Address.findByUser(userId);
      const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
      const shipping = subtotal < 5000000 ? 50000 : 0;

      let discount = 0;
      let appliedVoucher = null;
      if (req.session.voucherCode) {
        const check = await Voucher.validateAndCalculate(req.session.voucherCode, subtotal);
        if (check.valid) {
          discount = check.discount;
          appliedVoucher = check.voucher;
        }
      }

      const total = Math.max(0, subtotal - discount + shipping);

      res.render('customer/checkout', {
        title: 'Thanh toán - MELODY • ATELIER',
        cartItems,
        addresses,
        subtotal,
        shipping,
        discount,
        appliedVoucher,
        total,
      });
    } catch (err) {
      next(err);
    }
  },

  async postCheckout(req, res, next) {
    try {
      const userId = req.session.user.id;
      const { address_id, recipient_name, recipient_phone, shipping_address, payment_method, note } = req.body;

      let chosenAddressId = address_id ? Number(address_id) : null;
      if (!chosenAddressId && recipient_name && recipient_phone && shipping_address) {
        const created = await Address.create(userId, {
          recipient_name,
          phone: recipient_phone,
          address: shipping_address,
          is_default: true,
        });
        chosenAddressId = created.id;
      }

      const order = await Order.createFromCheckout({
        userId,
        sessionId: req.sessionID,
        addressId: chosenAddressId,
        recipientName: recipient_name,
        recipientPhone: recipient_phone,
        shippingAddress: shipping_address,
        paymentMethod: payment_method || 'cod',
        voucherCode: req.session.voucherCode || '',
        note: note || '',
      });

      delete req.session.voucherCode;
      req.session.lastOrderId = order.id;

      return res.redirect(`/order-success?order=${order.id}`);
    } catch (err) {
      setFlash(req, 'error', err.message || 'Không thể hoàn tất đặt hàng.');
      return res.redirect('/checkout');
    }
  },

  async orderSuccess(req, res, next) {
    try {
      const orderId = Number(req.query.order || req.session.lastOrderId || 0);
      const order = orderId ? await Order.findById(orderId) : null;

      if (!order || (order.user_id !== req.session.user.id && req.session.user.role === 'customer')) {
        return res.redirect('/orders');
      }

      res.render('customer/order-success', {
        title: `Đặt hàng thành công #${order.id} - MELODY • ATELIER`,
        order,
      });
    } catch (err) {
      next(err);
    }
  },

  async confirmPayment(req, res, next) {
    try {
      const updated = await Order.confirmBankPayment(req.params.id, req.session.user);
      if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.json({
          ok: true,
          orderId: updated.id,
          payment_status: updated.payment_status,
          status: updated.status,
          message: 'Đã xác nhận thanh toán VietQR thành công!',
        });
      }
      setFlash(req, 'success', `Đã xác nhận thanh toán VietQR cho đơn #${updated.id}.`);
      return res.redirect(`/order-success?order=${updated.id}`);
    } catch (err) {
      if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.status(400).json({ ok: false, message: err.message });
      }
      setFlash(req, 'error', err.message);
      return res.redirect('/orders');
    }
  },

  contact(req, res) {
    res.render('customer/contact', {
      title: 'Liên hệ & Showroom - MELODY • ATELIER',
    });
  },

  async postContact(req, res, next) {
    try {
      const { name, email, phone, subject, message, visit_date, visit_slot, return_to } = req.body;
      const dest = getSafeNextUrl(return_to, '/contact');
      if (!email || !message) {
        setFlash(req, 'error', 'Vui lòng điền email và nội dung yêu cầu.');
        return res.redirect(dest);
      }

      const schedulePrefix = visit_date
        ? `[Lịch thử đàn: ${visit_date}${visit_slot ? ` · ${visit_slot}` : ''}] `
        : '';

      await Contact.create({
        name,
        email,
        phone,
        subject: subject || 'Tư vấn chọn nhạc cụ',
        message: `${schedulePrefix}${String(message).trim()}`,
      });

      setFlash(
        req,
        'success',
        visit_date
          ? 'Đã tiếp nhận lịch thử đàn! Chuyên viên Showroom sẽ gọi xác nhận trong 15 phút.'
          : 'Đã gửi yêu cầu thành công! Chuyên viên sẽ liên hệ trong 15 phút.'
      );
      return res.redirect(dest);
    } catch (err) {
      next(err);
    }
  },
};

module.exports = shopController;
