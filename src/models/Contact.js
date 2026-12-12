const db = require('../config/database');

const Contact = {
  async create({ name = '', email, phone = '', subject = 'Tư vấn chọn nhạc cụ', message = '' }) {
    const res = await db.execute(
      `INSERT INTO contact_inquiries (name, email, phone, subject, message)
       VALUES (?, ?, ?, ?, ?)`,
      [String(name).trim(), String(email).trim().toLowerCase(), String(phone).trim(), String(subject).trim(), String(message).trim()]
    );
    return db.queryOne('SELECT * FROM contact_inquiries WHERE id = ?', [res.insertId]);
  },

  async findAll({ status } = {}) {
    if (status && ['new', 'replied', 'closed'].includes(status)) {
      return db.query('SELECT * FROM contact_inquiries WHERE status = ? ORDER BY created_at DESC, id DESC', [status]);
    }
    return db.query('SELECT * FROM contact_inquiries ORDER BY created_at DESC, id DESC');
  },

  async countNew() {
    const row = await db.queryOne(`SELECT COUNT(*) AS cnt FROM contact_inquiries WHERE status = 'new'`);
    return Number(row?.cnt || 0);
  },

  async updateStatus(id, status) {
    if (!['new', 'replied', 'closed'].includes(status)) {
      throw new Error('Trạng thái không hợp lệ.');
    }
    await db.execute('UPDATE contact_inquiries SET status = ? WHERE id = ?', [status, Number(id)]);
    return db.queryOne('SELECT * FROM contact_inquiries WHERE id = ?', [Number(id)]);
  },

  async remove(id) {
    return db.execute('DELETE FROM contact_inquiries WHERE id = ?', [Number(id)]);
  },
};

module.exports = Contact;
