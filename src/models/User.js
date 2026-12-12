const db = require('../config/database');
const { hashPassword, verifyPassword } = require('../utils/password');

function sanitize(user) {
  if (!user) return null;
  const { password_hash, ...safe } = user;
  return safe;
}

const User = {
  async findById(id) {
    const row = await db.queryOne('SELECT * FROM users WHERE id = ?', [id]);
    return sanitize(row);
  },

  async findRawByEmail(email) {
    const clean = String(email || '').trim().toLowerCase();
    return db.queryOne('SELECT * FROM users WHERE LOWER(email) = ?', [clean]);
  },

  async verifyCredentials(email, password) {
    const user = await this.findRawByEmail(email);
    if (!user) return { ok: false, error: 'Email hoặc mật khẩu không chính xác.' };
    if (user.status === 'locked') {
      return { ok: false, error: 'Tài khoản này đang bị tạm khóa. Vui lòng liên hệ quản trị viên.' };
    }
    if (!verifyPassword(password, user.password_hash)) {
      return { ok: false, error: 'Email hoặc mật khẩu không chính xác.' };
    }
    return { ok: true, user: sanitize(user) };
  },

  async create({ name, email, password, phone = '', role = 'customer' }) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const existing = await this.findRawByEmail(cleanEmail);
    if (existing) {
      const err = new Error('Email này đã được đăng ký.');
      err.code = 'EMAIL_EXISTS';
      throw err;
    }

    const passwordHash = hashPassword(password);
    const res = await db.execute(
      `INSERT INTO users (name, email, password_hash, phone, role)
       VALUES (?, ?, ?, ?, ?)`,
      [String(name || '').trim(), cleanEmail, passwordHash, String(phone || '').trim(), role]
    );
    return this.findById(res.insertId);
  },

  async updateProfile(id, { name, phone }) {
    await db.execute(
      `UPDATE users SET name = ?, phone = ?, updated_at = datetime('now') WHERE id = ?`,
      [String(name || '').trim(), String(phone || '').trim(), id]
    );
    return this.findById(id);
  },

  async updatePassword(id, currentPassword, newPassword) {
    const user = await db.queryOne('SELECT * FROM users WHERE id = ?', [id]);
    if (!user) return { ok: false, error: 'Không tìm thấy tài khoản.' };
    if (!verifyPassword(currentPassword, user.password_hash)) {
      return { ok: false, error: 'Mật khẩu hiện tại không đúng.' };
    }
    if (!newPassword || newPassword.length < 6) {
      return { ok: false, error: 'Mật khẩu mới phải có ít nhất 6 ký tự.' };
    }
    const nextHash = hashPassword(newPassword);
    await db.execute(
      `UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`,
      [nextHash, id]
    );
    return { ok: true };
  },

  async getCustomersWithStats() {
    return db.query(
      `SELECT
         u.id, u.name, u.email, u.phone, u.role, u.status, u.created_at,
         (SELECT COUNT(*) FROM orders o WHERE o.user_id = u.id) AS total_orders,
         (SELECT COALESCE(SUM(CASE WHEN o.status != 'cancelled' THEN o.final_amount ELSE 0 END), 0) FROM orders o WHERE o.user_id = u.id) AS total_spent
       FROM users u
       WHERE u.role = 'customer'
       ORDER BY total_spent DESC, u.created_at DESC`
    );
  },

  async countCustomers() {
    const row = await db.queryOne(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'customer'`);
    return Number(row?.cnt || 0);
  },

  async countTodayCustomers() {
    const row = await db.queryOne(
      `SELECT COUNT(*) AS cnt FROM users WHERE role = 'customer' AND date(created_at) = date('now')`
    );
    return Number(row?.cnt || 0);
  },
};

module.exports = User;
