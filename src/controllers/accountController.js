const User = require('../models/User');
const Address = require('../models/Address');
const Order = require('../models/Order');
const Favorite = require('../models/Favorite');
const { setFlash } = require('../middlewares/auth');

const accountController = {
  async profile(req, res, next) {
    try {
      const user = await User.findById(req.session.user.id);
      res.render('customer/profile', {
        title: 'Tài khoản - MELODY • ATELIER',
        user,
      });
    } catch (err) {
      next(err);
    }
  },

  async updateProfile(req, res, next) {
    try {
      const { name, phone } = req.body;
      if (!name || !name.trim()) {
        setFlash(req, 'error', 'Họ và tên không được để trống.');
        return res.redirect('/profile');
      }
      const updated = await User.updateProfile(req.session.user.id, { name, phone });
      req.session.user = updated;
      setFlash(req, 'success', 'Đã lưu thông tin cá nhân thành công!');
      return res.redirect('/profile');
    } catch (err) {
      next(err);
    }
  },

  async updatePassword(req, res, next) {
    try {
      const { current_password, new_password, confirm_password } = req.body;
      if (new_password !== confirm_password) {
        setFlash(req, 'error', 'Mật khẩu xác nhận không khớp.');
        return res.redirect('/profile');
      }
      const result = await User.updatePassword(req.session.user.id, current_password, new_password);
      if (!result.ok) {
        setFlash(req, 'error', result.error);
      } else {
        setFlash(req, 'success', 'Đã cập nhật mật khẩu thành công!');
      }
      return res.redirect('/profile');
    } catch (err) {
      next(err);
    }
  },

  async addresses(req, res, next) {
    try {
      const addresses = await Address.findByUser(req.session.user.id);
      res.render('customer/addresses', {
        title: 'Địa chỉ nhận hàng - MELODY • ATELIER',
        addresses,
      });
    } catch (err) {
      next(err);
    }
  },

  async saveAddress(req, res, next) {
    try {
      const { id, recipient_name, phone, address, is_default } = req.body;
      if (!recipient_name || !phone || !address) {
        setFlash(req, 'error', 'Vui lòng điền đầy đủ thông tin địa chỉ.');
        return res.redirect('/addresses');
      }

      if (id) {
        await Address.update(Number(id), req.session.user.id, { recipient_name, phone, address });
        setFlash(req, 'success', 'Đã cập nhật địa chỉ nhận hàng.');
      } else {
        await Address.create(req.session.user.id, {
          recipient_name,
          phone,
          address,
          is_default: is_default === 'on' || is_default === '1',
        });
        setFlash(req, 'success', 'Đã thêm địa chỉ nhận hàng mới.');
      }
      return res.redirect('/addresses');
    } catch (err) {
      next(err);
    }
  },

  async setDefaultAddress(req, res, next) {
    try {
      await Address.setDefault(req.params.id, req.session.user.id);
      setFlash(req, 'success', 'Đã đặt làm địa chỉ mặc định.');
      return res.redirect('/addresses');
    } catch (err) {
      next(err);
    }
  },

  async deleteAddress(req, res, next) {
    try {
      await Address.remove(req.params.id, req.session.user.id);
      setFlash(req, 'info', 'Đã xóa địa chỉ.');
      return res.redirect('/addresses');
    } catch (err) {
      next(err);
    }
  },

  async orders(req, res, next) {
    try {
      const orders = await Order.findByUser(req.session.user.id);
      res.render('customer/orders', {
        title: 'Đơn hàng của tôi - MELODY • ATELIER',
        orders,
      });
    } catch (err) {
      next(err);
    }
  },

  async orderDetail(req, res, next) {
    try {
      const order = await Order.findById(req.params.id);
      if (!order || (order.user_id !== req.session.user.id && req.session.user.role === 'customer')) {
        setFlash(req, 'error', 'Không tìm thấy đơn hàng.');
        return res.redirect('/orders');
      }
      res.render('customer/order-detail', {
        title: `Đơn hàng #${order.id} - MELODY • ATELIER`,
        order,
      });
    } catch (err) {
      next(err);
    }
  },

  async cancelOrder(req, res, next) {
    try {
      await Order.cancelByCustomer(req.params.id, req.session.user.id);
      setFlash(req, 'info', `Đã hủy đơn hàng #${req.params.id} và hoàn trả tồn kho.`);
      return res.redirect('/orders');
    } catch (err) {
      setFlash(req, 'error', err.message || 'Không thể hủy đơn hàng.');
      return res.redirect('/orders');
    }
  },

  async favorites(req, res, next) {
    try {
      const favorites = await Favorite.findByUser(req.session.user.id);
      res.render('customer/favorites', {
        title: 'Sản phẩm yêu thích - MELODY • ATELIER',
        favorites,
      });
    } catch (err) {
      next(err);
    }
  },
};

module.exports = accountController;
