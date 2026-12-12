const db = require('../config/database');

const Brand = {
  async findAll() {
    return db.query(
      `SELECT b.*, (SELECT COUNT(*) FROM products p WHERE p.brand_id = b.id) AS product_count
       FROM brands b
       ORDER BY b.id ASC`
    );
  },

  async findById(id) {
    return db.queryOne('SELECT * FROM brands WHERE id = ?', [id]);
  },

  async create({ name, description = '', logo_url = '/images/brands/yamaha.svg' }) {
    const res = await db.execute(
      `INSERT INTO brands (name, description, logo_url) VALUES (?, ?, ?)`,
      [name.trim(), description.trim(), logo_url || '/images/brands/yamaha.svg']
    );
    return this.findById(res.insertId);
  },

  async update(id, { name, description, logo_url }) {
    const current = await this.findById(id);
    if (!current) return null;
    await db.execute(
      `UPDATE brands SET name = ?, description = ?, logo_url = ? WHERE id = ?`,
      [
        name !== undefined ? name.trim() : current.name,
        description !== undefined ? description.trim() : current.description,
        logo_url !== undefined ? logo_url : current.logo_url,
        id,
      ]
    );
    return this.findById(id);
  },

  async remove(id) {
    return db.execute('DELETE FROM brands WHERE id = ?', [id]);
  },
};

module.exports = Brand;
