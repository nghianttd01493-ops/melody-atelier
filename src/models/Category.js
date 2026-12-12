const db = require('../config/database');

const Category = {
  async findAll() {
    return db.query(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status != 'inactive') AS count
       FROM categories c
       ORDER BY c.id ASC`
    );
  },

  async findById(id) {
    return db.queryOne(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS count
       FROM categories c
       WHERE c.id = ?`,
      [id]
    );
  },

  async findBySlug(slug) {
    return db.queryOne(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.status != 'inactive') AS count
       FROM categories c
       WHERE c.slug = ?`,
      [slug]
    );
  },

  async create({ name, slug, icon = 'fas fa-music', description = '', preview_image = '/images/instruments/gibson-lp50s.jpg', preview_caption = '' }) {
    const res = await db.execute(
      `INSERT INTO categories (name, slug, icon, description, preview_image, preview_caption)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [name.trim(), slug.trim().toLowerCase(), icon, description, preview_image, preview_caption || name.trim()]
    );
    return this.findById(res.insertId);
  },

  async update(id, { name, slug, icon, description }) {
    const current = await this.findById(id);
    if (!current) return null;
    await db.execute(
      `UPDATE categories SET name = ?, slug = ?, icon = ?, description = ? WHERE id = ?`,
      [
        name !== undefined ? name.trim() : current.name,
        slug !== undefined ? slug.trim().toLowerCase() : current.slug,
        icon !== undefined ? icon : current.icon,
        description !== undefined ? description : current.description,
        id,
      ]
    );
    return this.findById(id);
  },

  async remove(id) {
    return db.execute('DELETE FROM categories WHERE id = ?', [id]);
  },
};

module.exports = Category;
