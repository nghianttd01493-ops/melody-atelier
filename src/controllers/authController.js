const User = require('../models/User');
const Cart = require('../models/Cart');
const { setFlash, getSafeNextUrl } = require('../middlewares/auth');

const authController = {
  renderLogin(req, res) {
    if (req.session?.user) {
      const dest = ['admin', 'staff'].includes(req.session.user.role) ? '/admin' : '/';
      return res.redirect(getSafeNextUrl(req.query.next, dest));
    }
    res.render('customer/login', {
      title: 'Đăng nhập - MELODY • ATELIER',
      nextUrl: getSafeNextUrl(req.query.next, ''),
      isAdminPrompt: req.query.admin === '1',
      error: null,
      oldEmail: '',
    });
  },

  async postLogin(req, res, next) {
    try {
      const { email, password, next: nextParam } = req.body;
      const result = await User.verifyCredentials(email, password);

      if (!result.ok) {
        return res.status(401).render('customer/login', {
          title: 'Đăng nhập - MELODY • ATELIER',
          nextUrl: getSafeNextUrl(nextParam, ''),
          isAdminPrompt: false,
          error: result.error,
          oldEmail: email || '',
        });
      }

      const prevSessionId = req.sessionID;
      req.session.user = result.user;

      // Merge any guest cart items into the signed-in account
      await Cart.mergeGuestCartToUser(prevSessionId, result.user.id);

      const defaultDest = ['admin', 'staff'].includes(result.user.role) ? '/admin' : '/';
      const dest = getSafeNextUrl(nextParam, defaultDest);
      setFlash(req, 'success', `Chào mừng ${result.user.name} quay trở lại!`);
      return res.redirect(dest);
    } catch (err) {
      next(err);
    }
  },

  renderRegister(req, res) {
    if (req.session?.user) return res.redirect('/');
    res.render('customer/register', {
      title: 'Đăng ký - MELODY • ATELIER',
      error: null,
      old: {},
    });
  },

  async postRegister(req, res, next) {
    try {
      const { name, email, phone, password, confirm_password } = req.body;
      const old = { name: name || '', email: email || '', phone: phone || '' };

      if (!name || !email || !password) {
        return res.status(400).render('customer/register', {
          title: 'Đăng ký - MELODY • ATELIER',
          error: 'Vui lòng điền đầy đủ họ tên, email và mật khẩu.',
          old,
        });
      }

      if (password.length < 6) {
        return res.status(400).render('customer/register', {
          title: 'Đăng ký - MELODY • ATELIER',
          error: 'Mật khẩu phải có ít nhất 6 ký tự.',
          old,
        });
      }

      if (confirm_password !== undefined && password !== confirm_password) {
        return res.status(400).render('customer/register', {
          title: 'Đăng ký - MELODY • ATELIER',
          error: 'Mật khẩu xác nhận không khớp.',
          old,
        });
      }

      let user;
      try {
        user = await User.create({ name, email, phone, password, role: 'customer' });
      } catch (createErr) {
        if (createErr.code === 'EMAIL_EXISTS') {
          return res.status(409).render('customer/register', {
            title: 'Đăng ký - MELODY • ATELIER',
            error: 'Email này đã được sử dụng. Vui lòng chọn email khác hoặc đăng nhập.',
            old,
          });
        }
        throw createErr;
      }

      const prevSessionId = req.sessionID;
      req.session.user = user;
      await Cart.mergeGuestCartToUser(prevSessionId, user.id);

      setFlash(req, 'success', 'Tạo tài khoản thành công! Chào mừng đến với MELODY • ATELIER.');
      return res.redirect('/');
    } catch (err) {
      next(err);
    }
  },

  logout(req, res) {
    req.session.destroy(() => {
      res.redirect('/');
    });
  },
};

module.exports = authController;
