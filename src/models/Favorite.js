const db = require('../config/database');
const Product = require('./Product');

const Favorite = {
  async findByUser(userId) {
    const rows = await db.query(
      `SELECT
         p.*,
         COALESCE(i.quantity, 0) AS stock,
         c.name AS category_name,
         c.slug AS category_slug,
         c.icon AS category_icon,
         b.name AS brand_name,
         b.logo_url AS brand_logo_url
       FROM favorites f
       INNER JOIN products p ON p.id = f.product_id
       LEFT JOIN inventory i ON i.product_id = p.id
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN brands b ON b.id = p.brand_id
       WHERE f.user_id = ?
       ORDER BY f.created_at DESC`,
      [Number(userId)]
    );
    return rows.map(Product.hydrate);
  },

  async getProductIdsByUser(userId) {
    if (!userId) return [];
    const rows = await db.query('SELECT product_id FROM favorites WHERE user_id = ?', [Number(userId)]);
    return rows.map((r) => Number(r.product_id));
  },

  async countByUser(userId) {
    if (!userId) return 0;
    const row = await db.queryOne('SELECT COUNT(*) AS cnt FROM favorites WHERE user_id = ?', [Number(userId)]);
    return Number(row?.cnt || 0);
  },

  async toggle(userId, productId) {
    const existing = await db.queryOne(
      'SELECT id FROM favorites WHERE user_id = ? AND product_id = ?',
      [Number(userId), Number(productId)]
    );
    let favorited = false;
    if (existing) {
      await db.execute('DELETE FROM favorites WHERE id = ?', [existing.id]);
      favorited = false;
    } else {
      await db.execute('INSERT INTO favorites (user_id, product_id) VALUES (?, ?)', [Number(userId), Number(productId)]);
      favorited = true;
    }
    const count = await this.countByUser(userId);
    return { favorited, count };
  },
};

module.exports = Favorite;
