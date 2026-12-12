const db = require('../config/database');

const Voucher = {
  async findAll() {
    return db.query('SELECT * FROM vouchers ORDER BY id DESC');
  },

  async findById(id) {
    return db.queryOne('SELECT * FROM vouchers WHERE id = ?', [Number(id)]);
  },

  async findByCode(code) {
    return db.queryOne('SELECT * FROM vouchers WHERE UPPER(code) = ?', [String(code || '').trim().toUpperCase()]);
  },

  async validateAndCalculate(code, subtotal) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return { valid: false, discount: 0, message: 'Vui lòng nhập mã giảm giá.' };

    const voucher = await this.findByCode(clean);
    if (!voucher) {
      return { valid: false, discount: 0, message: 'Mã giảm giá không tồn tại.' };
    }
    if (voucher.status !== 'active') {
      return { valid: false, discount: 0, message: 'Mã giảm giá đã tạm ngưng.' };
    }
    if (voucher.used_count >= voucher.usage_limit) {
      return { valid: false, discount: 0, message: 'Mã giảm giá đã hết lượt sử dụng.' };
    }
    if (voucher.expires_at && new Date(voucher.expires_at).getTime() < Date.now()) {
      return { valid: false, discount: 0, message: 'Mã giảm giá đã hết hạn.' };
    }
    if (Number(subtotal) < Number(voucher.min_order_value || 0)) {
      const minFmt = new Intl.NumberFormat('vi-VN').format(voucher.min_order_value) + 'đ';
      return { valid: false, discount: 0, message: `Đơn tối thiểu ${minFmt} để dùng mã ${voucher.code}.` };
    }

    let discount = 0;
    if (voucher.discount_type === 'percentage') {
      discount = Math.round((Number(subtotal) * Number(voucher.discount_value)) / 100);
    } else {
      discount = Math.min(Number(subtotal), Number(voucher.discount_value));
    }

    return {
      valid: true,
      voucher,
      discount,
      message: `Áp dụng mã ${voucher.code} thành công!`,
    };
  },

  async create({ code, discount_type = 'percentage', discount_value, min_order_value = 0, usage_limit = 100, expires_at = '2026-12-31 23:59:59', status = 'active' }) {
    const res = await db.execute(
      `INSERT INTO vouchers (code, discount_type, discount_value, min_order_value, usage_limit, used_count, expires_at, status)
       VALUES (?, ?, ?, ?, ?, 0, ?, ?)`,
      [
        String(code).trim().toUpperCase(),
        discount_type === 'fixed' ? 'fixed' : 'percentage',
        Number(discount_value) || 0,
        Number(min_order_value) || 0,
        Number(usage_limit) || 100,
        expires_at || '2026-12-31 23:59:59',
        status === 'inactive' ? 'inactive' : 'active',
      ]
    );
    return this.findById(res.insertId);
  },

  async toggleStatus(id) {
    const v = await this.findById(id);
    if (!v) return null;
    const nextStatus = v.status === 'active' ? 'inactive' : 'active';
    await db.execute('UPDATE vouchers SET status = ? WHERE id = ?', [nextStatus, Number(id)]);
    return this.findById(id);
  },

  async remove(id) {
    return db.execute('DELETE FROM vouchers WHERE id = ?', [Number(id)]);
  },
};

module.exports = Voucher;
