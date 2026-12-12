const Product = require('../models/Product');
const Category = require('../models/Category');
const Brand = require('../models/Brand');
const Order = require('../models/Order');
const Inventory = require('../models/Inventory');
const User = require('../models/User');
const Voucher = require('../models/Voucher');
const Contact = require('../models/Contact');
const Feedback = require('../models/Feedback');
const { setFlash } = require('../middlewares/auth');

function extractSpecs(body) {
  const keys = Array.isArray(body.spec_key) ? body.spec_key : (body.spec_key ? [body.spec_key] : []);
  const vals = Array.isArray(body.spec_val) ? body.spec_val : (body.spec_val ? [body.spec_val] : []);
  const specs = {};
  for (let i = 0; i < keys.length; i += 1) {
    const k = String(keys[i] || '').trim();
    const v = String(vals[i] || '').trim();
    if (k && v) specs[k] = v;
  }
  return specs;
}

const adminController = {
  async dashboard(req, res, next) {
    try {
      const [stats, recentOrders, topProducts] = await Promise.all([
        Order.getDashboardStats(),
        Order.findAll({ limit: 8 }),
        Product.findAll({ sort: 'featured', limit: 5 }),
      ]);

      res.render('admin/dashboard', {
        title: 'Command Center - Melody Admin',
        stats,
        recentOrders,
        topProducts,
        layout: 'admin',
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

      const filters = {
        q: req.query.q || '',
        categoryId: req.query.category_id || '',
        brandIds: req.query.brand_id ? [Number(req.query.brand_id)] : [],
        includeInactive: true,
        sort: 'newest',
      };

      const [products, totalProducts] = await Promise.all([
        Product.findAll({ ...filters, limit, offset }),
        Product.countAll(filters),
      ]);

      const totalPages = Math.max(1, Math.ceil(totalProducts / limit));

      res.render('admin/products', {
        title: 'Quản lý sản phẩm - Melody Admin',
        products,
        filters,
        totalProducts,
        currentPage: page,
        totalPages,
        layout: 'admin',
      });
    } catch (err) {
      next(err);
    }
  },

  addProductForm(req, res) {
    res.render('admin/product-form', {
      title: 'Thêm sản phẩm - Melody Admin',
      product: null,
      layout: 'admin',
    });
  },

  async createProduct(req, res, next) {
    try {
      const { name, sku, price, description, category_id, brand_id, model_type, stock, image_url, status } = req.body;
      if (!name || !sku || !price) {
        setFlash(req, 'error', 'Vui lòng điền tên sản phẩm, mã SKU và giá bán.');
        return res.redirect('/admin/products/add');
      }

      const specifications = extractSpecs(req.body);
      await Product.create({
        name,
        sku,
        price,
        description,
        category_id,
        brand_id,
        model_type,
        stock,
        image_url: image_url || '/images/instruments/yamaha-f310.jpg',
        status: status || 'active',
        specifications,
      });

      setFlash(req, 'success', `Đã thêm sản phẩm "${name}" vào cơ sở dữ liệu!`);
      return res.redirect('/admin/products');
    } catch (err) {
      setFlash(req, 'error', `Lỗi lưu sản phẩm: ${err.message}`);
      return res.redirect('/admin/products/add');
    }
  },

  async editProductForm(req, res, next) {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) {
        setFlash(req, 'error', 'Không tìm thấy sản phẩm.');
        return res.redirect('/admin/products');
      }
      res.render('admin/product-form', {
        title: `Sửa: ${product.name} - Melody Admin`,
        product,
        layout: 'admin',
      });
    } catch (err) {
      next(err);
    }
  },

  async updateProduct(req, res, next) {
    try {
      const id = Number(req.params.id);
      const { name, sku, price, description, category_id, brand_id, model_type, stock, image_url, status } = req.body;
      const specifications = extractSpecs(req.body);

      await Product.update(id, {
        name,
        sku,
        price,
        description,
        category_id,
        brand_id,
        model_type,
        stock,
        image_url,
        status,
        specifications,
      });

      setFlash(req, 'success', `Đã cập nhật sản phẩm "${name}" thành công!`);
      return res.redirect('/admin/products');
    } catch (err) {
      setFlash(req, 'error', `Không thể cập nhật: ${err.message}`);
      return res.redirect(`/admin/products/edit/${req.params.id}`);
    }
  },

  async deleteProduct(req, res, next) {
    try {
      await Product.remove(req.params.id);
      if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.json({ ok: true, message: 'Đã xóa sản phẩm.' });
      }
      setFlash(req, 'success', 'Đã xóa sản phẩm khỏi cơ sở dữ liệu.');
      return res.redirect('/admin/products');
    } catch (err) {
      if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.status(400).json({ ok: false, message: 'Không thể xóa sản phẩm đang gắn với đơn hàng cũ.' });
      }
      setFlash(req, 'error', 'Không thể xóa sản phẩm đang gắn với đơn hàng cũ.');
      return res.redirect('/admin/products');
    }
  },

  async categories(req, res, next) {
    try {
      const categories = await Category.findAll();
      res.render('admin/categories', {
        title: 'Quản lý danh mục - Melody Admin',
        categories,
        layout: 'admin',
      });
    } catch (err) {
      next(err);
    }
  },

  async saveCategory(req, res, next) {
    try {
      const { id, name, slug, icon, description } = req.body;
      if (!name || !slug) {
        setFlash(req, 'error', 'Tên danh mục và Slug là bắt buộc.');
        return res.redirect('/admin/categories');
      }
      if (id) {
        await Category.update(Number(id), { name, slug, icon: icon || 'fas fa-music', description: description || '' });
        setFlash(req, 'success', `Đã cập nhật danh mục "${name}".`);
      } else {
        await Category.create({ name, slug, icon: icon || 'fas fa-music', description: description || '' });
        setFlash(req, 'success', `Đã thêm danh mục "${name}".`);
      }
      return res.redirect('/admin/categories');
    } catch (err) {
      setFlash(req, 'error', `Lỗi lưu danh mục: ${err.message}`);
      return res.redirect('/admin/categories');
    }
  },

  async deleteCategory(req, res, next) {
    try {
      await Category.remove(req.params.id);
      if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.json({ ok: true });
      }
      setFlash(req, 'success', 'Đã xóa danh mục.');
      return res.redirect('/admin/categories');
    } catch (err) {
      next(err);
    }
  },

  async brands(req, res, next) {
    try {
      const brands = await Brand.findAll();
      res.render('admin/brands', {
        title: 'Quản lý thương hiệu - Melody Admin',
        brands,
        layout: 'admin',
      });
    } catch (err) {
      next(err);
    }
  },

  async saveBrand(req, res, next) {
    try {
      const { id, name, description, logo_url } = req.body;
      if (!name) {
        setFlash(req, 'error', 'Tên thương hiệu là bắt buộc.');
        return res.redirect('/admin/brands');
      }
      if (id) {
        await Brand.update(Number(id), { name, description, logo_url: logo_url || undefined });
        setFlash(req, 'success', `Đã cập nhật thương hiệu "${name}".`);
      } else {
        await Brand.create({ name, description, logo_url: logo_url || '/images/brands/yamaha.svg' });
        setFlash(req, 'success', `Đã thêm thương hiệu "${name}".`);
      }
      return res.redirect('/admin/brands');
    } catch (err) {
      setFlash(req, 'error', `Lỗi lưu thương hiệu: ${err.message}`);
      return res.redirect('/admin/brands');
    }
  },

  async deleteBrand(req, res, next) {
    try {
      await Brand.remove(req.params.id);
      if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.json({ ok: true });
      }
      setFlash(req, 'success', 'Đã xóa thương hiệu.');
      return res.redirect('/admin/brands');
    } catch (err) {
      next(err);
    }
  },

  async orders(req, res, next) {
    try {
      const status = req.query.status || '';
      const q = req.query.q || '';
      const [orders, allOrders] = await Promise.all([
        Order.findAll({ status, q }),
        Order.findAll(),
      ]);

      res.render('admin/orders', {
        title: 'Quản lý đơn hàng - Melody Admin',
        orders,
        totalAllOrders: allOrders.length,
        activeStatus: status,
        searchQuery: q,
        layout: 'admin',
      });
    } catch (err) {
      next(err);
    }
  },

  async orderDetail(req, res, next) {
    try {
      const order = await Order.findById(req.params.id);
      if (!order) {
        setFlash(req, 'error', 'Không tìm thấy đơn hàng.');
        return res.redirect('/admin/orders');
      }
      res.render('admin/order-detail', {
        title: `Đơn hàng #${order.id} - Melody Admin`,
        order,
        layout: 'admin',
      });
    } catch (err) {
      next(err);
    }
  },

  async updateOrderStatus(req, res, next) {
    try {
      const updated = await Order.updateStatus(req.params.id, req.body.status);
      if (!updated) {
        return res.status(404).json({ ok: false, message: 'Không tìm thấy đơn hàng.' });
      }
      if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.json({ ok: true, status: updated.status, payment_status: updated.payment_status });
      }
      setFlash(req, 'success', `Đã cập nhật trạng thái đơn #${updated.id}.`);
      return res.redirect(`/admin/orders/${updated.id}`);
    } catch (err) {
      if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.status(400).json({ ok: false, message: err.message });
      }
      setFlash(req, 'error', err.message);
      return res.redirect(`/admin/orders/${req.params.id}`);
    }
  },

  async inventory(req, res, next) {
    try {
      const inventory = await Inventory.findAll();
      res.render('admin/inventory', {
        title: 'Quản lý kho hàng - Melody Admin',
        inventory,
        layout: 'admin',
      });
    } catch (err) {
      next(err);
    }
  },

  async updateInventory(req, res, next) {
    try {
      const productId = Number(req.params.productId);
      const quantity = Math.max(0, parseInt(req.body.quantity, 10) || 0);
      const updated = await Inventory.updateStock(productId, quantity);
      return res.json({ ok: true, quantity: updated.stock, lowStock: updated.stock <= 5 });
    } catch (err) {
      return res.status(400).json({ ok: false, message: err.message });
    }
  },

  async customers(req, res, next) {
    try {
      const customers = await User.getCustomersWithStats();
      res.render('admin/customers', {
        title: 'Quản lý khách hàng - Melody Admin',
        customers,
        layout: 'admin',
      });
    } catch (err) {
      next(err);
    }
  },

  async vouchers(req, res, next) {
    try {
      const vouchers = await Voucher.findAll();
      res.render('admin/vouchers', {
        title: 'Quản lý voucher - Melody Admin',
        vouchers,
        layout: 'admin',
      });
    } catch (err) {
      next(err);
    }
  },

  async createVoucher(req, res, next) {
    try {
      const { code, discount_type, discount_value, min_order_value, usage_limit, expires_at } = req.body;
      if (!code || !discount_value) {
        setFlash(req, 'error', 'Vui lòng nhập mã voucher và giá trị giảm.');
        return res.redirect('/admin/vouchers');
      }
      await Voucher.create({
        code,
        discount_type: discount_type || 'percentage',
        discount_value,
        min_order_value: min_order_value || 0,
        usage_limit: usage_limit || 100,
        expires_at: expires_at ? `${expires_at} 23:59:59` : '2026-12-31 23:59:59',
      });
      setFlash(req, 'success', `Đã tạo voucher "${code.toUpperCase()}"!`);
      return res.redirect('/admin/vouchers');
    } catch (err) {
      setFlash(req, 'error', `Không thể tạo voucher: ${err.message}`);
      return res.redirect('/admin/vouchers');
    }
  },

  async toggleVoucher(req, res, next) {
    try {
      const v = await Voucher.toggleStatus(req.params.id);
      return res.json({ ok: true, status: v?.status });
    } catch (err) {
      return res.status(400).json({ ok: false, message: err.message });
    }
  },

  async deleteVoucher(req, res, next) {
    try {
      await Voucher.remove(req.params.id);
      if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.json({ ok: true });
      }
      setFlash(req, 'success', 'Đã xóa voucher.');
      return res.redirect('/admin/vouchers');
    } catch (err) {
      next(err);
    }
  },

  async inquiries(req, res, next) {
    try {
      const activeStatus = req.query.status || '';
      const [inquiries, allInquiries] = await Promise.all([
        Contact.findAll({ status: activeStatus }),
        Contact.findAll(),
      ]);

      res.render('admin/inquiries', {
        title: 'Yêu cầu tư vấn & Lịch thử đàn - Melody Admin',
        inquiries,
        totalAllInquiries: allInquiries.length,
        newCount: allInquiries.filter((i) => i.status === 'new').length,
        activeStatus,
        layout: 'admin',
      });
    } catch (err) {
      next(err);
    }
  },

  async updateInquiryStatus(req, res, next) {
    try {
      const updated = await Contact.updateStatus(req.params.id, req.body.status);
      return res.json({ ok: true, status: updated?.status });
    } catch (err) {
      return res.status(400).json({ ok: false, message: err.message });
    }
  },

  async deleteInquiry(req, res, next) {
    try {
      await Contact.remove(req.params.id);
      if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.json({ ok: true });
      }
      setFlash(req, 'success', 'Đã xóa yêu cầu tư vấn.');
      return res.redirect('/admin/inquiries');
    } catch (err) {
      next(err);
    }
  },

  async reviews(req, res, next) {
    try {
      const rating = req.query.rating || '';
      const q = req.query.q || '';
      const reviews = await Feedback.findAll({ rating, q });
      res.render('admin/reviews', {
        title: 'Quản lý đánh giá sản phẩm - Melody Admin',
        reviews,
        activeRating: rating,
        searchQuery: q,
        layout: 'admin',
      });
    } catch (err) {
      next(err);
    }
  },

  async deleteReview(req, res, next) {
    try {
      await Feedback.remove(req.params.id);
      if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.json({ ok: true });
      }
      setFlash(req, 'success', 'Đã xóa đánh giá sản phẩm.');
      return res.redirect('/admin/reviews');
    } catch (err) {
      next(err);
    }
  },
};

module.exports = adminController;
