const db = require('../config/database');
const Product = require('./Product');

const Feedback = {
  async findByProduct(productId) {
    const rows = await db.query(
      `SELECT f.*, u.name AS user_name
       FROM feedbacks f
       LEFT JOIN users u ON u.id = f.user_id
       WHERE f.product_id = ?
       ORDER BY f.created_at DESC, f.id DESC`,
      [Number(productId)]
    );

    return rows.map((r) => ({
      id: r.id,
      order_id: r.order_id,
      product_id: r.product_id,
      user_id: r.user_id,
      rating: Number(r.rating),
      comment: r.comment,
      created_at: r.created_at,
      user: { id: r.user_id, name: r.user_name || 'Khách hàng' },
    }));
  },

  async findAll({ rating, q } = {}) {
    const clauses = [];
    const params = [];

    if (rating && Number(rating) >= 1 && Number(rating) <= 5) {
      clauses.push('f.rating = ?');
      params.push(Number(rating));
    }
    if (q && q.trim()) {
      const like = `%${q.trim().toLowerCase()}%`;
      clauses.push('(LOWER(f.comment) LIKE ? OR LOWER(COALESCE(p.name, \'\')) LIKE ? OR LOWER(COALESCE(u.name, \'\')) LIKE ?)');
      params.push(like, like, like);
    }

    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const rows = await db.query(
      `SELECT
         f.*,
         u.name AS user_name,
         u.email AS user_email,
         p.name AS product_name,
         p.slug AS product_slug,
         p.image_url AS product_image_url
       FROM feedbacks f
       LEFT JOIN users u ON u.id = f.user_id
       LEFT JOIN products p ON p.id = f.product_id
       ${whereSql}
       ORDER BY f.created_at DESC, f.id DESC`,
      params
    );

    return rows.map((r) => ({
      id: r.id,
      order_id: r.order_id,
      product_id: r.product_id,
      user_id: r.user_id,
      rating: Number(r.rating),
      comment: r.comment,
      created_at: r.created_at,
      user: { id: r.user_id, name: r.user_name || 'Khách hàng', email: r.user_email || '' },
      product: {
        id: r.product_id,
        name: r.product_name || 'Sản phẩm',
        slug: r.product_slug || '',
        image_url: r.product_image_url || '/images/instruments/yamaha-f310.jpg',
      },
    }));
  },

  async create({ userId, productId, orderId = null, rating, comment }) {
    const cleanRating = Math.min(5, Math.max(1, parseInt(rating, 10) || 5));
    const res = await db.execute(
      `INSERT INTO feedbacks (order_id, product_id, user_id, rating, comment)
       VALUES (?, ?, ?, ?, ?)`,
      [orderId ? Number(orderId) : null, Number(productId), Number(userId), cleanRating, String(comment || '').trim()]
    );
    await Product.recalcRating(productId);
    return res.insertId;
  },

  async remove(id) {
    const existing = await db.queryOne('SELECT id, product_id FROM feedbacks WHERE id = ?', [Number(id)]);
    if (!existing) return { affectedRows: 0 };
    const res = await db.execute('DELETE FROM feedbacks WHERE id = ?', [Number(id)]);
    if (existing.product_id) {
      await Product.recalcRating(existing.product_id);
    }
    return res;
  },
};

module.exports = Feedback;
