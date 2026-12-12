const db = require('../config/database');

const Address = {
  async findByUser(userId) {
    return db.query(
      'SELECT * FROM addresses WHERE user_id = ? ORDER BY is_default DESC, id DESC',
      [Number(userId)]
    );
  },

  async findById(id, userId) {
    return db.queryOne(
      'SELECT * FROM addresses WHERE id = ? AND user_id = ?',
      [Number(id), Number(userId)]
    );
  },

  async create(userId, { recipient_name, phone, address, is_default = false }) {
    const existing = await this.findByUser(userId);
    const shouldBeDefault = is_default || existing.length === 0;

    return db.transaction(async (tx) => {
      if (shouldBeDefault) {
        await tx.execute('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [Number(userId)]);
      }
      const res = await tx.execute(
        `INSERT INTO addresses (user_id, recipient_name, phone, address, is_default)
         VALUES (?, ?, ?, ?, ?)`,
        [Number(userId), String(recipient_name).trim(), String(phone).trim(), String(address).trim(), shouldBeDefault ? 1 : 0]
      );
      return tx.queryOne('SELECT * FROM addresses WHERE id = ?', [res.insertId]);
    });
  },

  async update(id, userId, { recipient_name, phone, address }) {
    await db.execute(
      `UPDATE addresses SET recipient_name = ?, phone = ?, address = ? WHERE id = ? AND user_id = ?`,
      [String(recipient_name).trim(), String(phone).trim(), String(address).trim(), Number(id), Number(userId)]
    );
    return this.findById(id, userId);
  },

  async setDefault(id, userId) {
    return db.transaction(async (tx) => {
      await tx.execute('UPDATE addresses SET is_default = 0 WHERE user_id = ?', [Number(userId)]);
      await tx.execute('UPDATE addresses SET is_default = 1 WHERE id = ? AND user_id = ?', [Number(id), Number(userId)]);
    });
  },

  async remove(id, userId) {
    return db.execute('DELETE FROM addresses WHERE id = ? AND user_id = ?', [Number(id), Number(userId)]);
  },
};

module.exports = Address;
