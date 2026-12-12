const db = require('../config/database');
const Product = require('./Product');

function ownerFilter({ userId, sessionId }) {
  if (userId) {
    return { sql: 'ci.user_id = ?', rawSql: 'user_id = ?', param: Number(userId) };
  }
  return { sql: 'ci.user_id IS NULL AND ci.session_id = ?', rawSql: 'user_id IS NULL AND session_id = ?', param: String(sessionId || '') };
}

const Cart = {
  async getItems({ userId, sessionId }) {
    const owner = ownerFilter({ userId, sessionId });
    if (!owner.param) return [];

    const rows = await db.query(
      `SELECT
         ci.id AS cart_item_id,
         ci.quantity AS cart_quantity,
         p.*,
         COALESCE(i.quantity, 0) AS stock,
         c.name AS category_name,
         c.slug AS category_slug,
         c.icon AS category_icon,
         b.name AS brand_name,
         b.logo_url AS brand_logo_url
       FROM cart_items ci
       INNER JOIN products p ON p.id = ci.product_id
       LEFT JOIN inventory i ON i.product_id = p.id
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN brands b ON b.id = p.brand_id
       WHERE ${owner.sql}
       ORDER BY ci.id ASC`,
      [owner.param]
    );

    return rows.map((row) => ({
      id: row.cart_item_id,
      product: Product.hydrate(row),
      quantity: Number(row.cart_quantity),
    }));
  },

  async getCount({ userId, sessionId }) {
    const owner = ownerFilter({ userId, sessionId });
    if (!owner.param) return 0;
    const row = await db.queryOne(
      `SELECT COALESCE(SUM(quantity), 0) AS total FROM cart_items WHERE ${owner.rawSql}`,
      [owner.param]
    );
    return Number(row?.total || 0);
  },

  async addItem({ userId, sessionId, productId, quantity = 1 }) {
    const qty = Math.max(1, parseInt(quantity, 10) || 1);
    const product = await Product.findById(productId);
    if (!product) {
      throw new Error('Sản phẩm không tồn tại.');
    }

    const owner = ownerFilter({ userId, sessionId });
    const existing = await db.queryOne(
      `SELECT id, quantity FROM cart_items WHERE ${owner.rawSql} AND product_id = ?`,
      [owner.param, Number(productId)]
    );

    const maxQty = product.stock > 0 ? product.stock : 99;
    if (existing) {
      const nextQty = Math.min(maxQty, Number(existing.quantity) + qty);
      await db.execute(
        `UPDATE cart_items SET quantity = ?, updated_at = datetime('now') WHERE id = ?`,
        [nextQty, existing.id]
      );
    } else {
      const clamped = Math.min(maxQty, qty);
      await db.execute(
        `INSERT INTO cart_items (user_id, session_id, product_id, quantity) VALUES (?, ?, ?, ?)`,
        [userId ? Number(userId) : null, userId ? null : String(sessionId), Number(productId), clamped]
      );
    }
    return this.getItems({ userId, sessionId });
  },

  async updateQuantity({ userId, sessionId, productId, quantity }) {
    const qty = parseInt(quantity, 10) || 0;
    const owner = ownerFilter({ userId, sessionId });
    if (qty <= 0) {
      await db.execute(
        `DELETE FROM cart_items WHERE ${owner.rawSql} AND product_id = ?`,
        [owner.param, Number(productId)]
      );
    } else {
      const product = await Product.findById(productId);
      const maxQty = product && product.stock > 0 ? product.stock : 99;
      await db.execute(
        `UPDATE cart_items SET quantity = ?, updated_at = datetime('now') WHERE ${owner.rawSql} AND product_id = ?`,
        [Math.min(maxQty, qty), owner.param, Number(productId)]
      );
    }
    return this.getItems({ userId, sessionId });
  },

  async removeItem({ userId, sessionId, productId }) {
    const owner = ownerFilter({ userId, sessionId });
    await db.execute(
      `DELETE FROM cart_items WHERE ${owner.rawSql} AND product_id = ?`,
      [owner.param, Number(productId)]
    );
    return this.getItems({ userId, sessionId });
  },

  async clear({ userId, sessionId }) {
    const owner = ownerFilter({ userId, sessionId });
    if (!owner.param) return;
    await db.execute(`DELETE FROM cart_items WHERE ${owner.rawSql}`, [owner.param]);
  },

  async mergeGuestCartToUser(sessionId, userId) {
    if (!sessionId || !userId) return;
    const guestItems = await db.query(
      'SELECT * FROM cart_items WHERE user_id IS NULL AND session_id = ?',
      [String(sessionId)]
    );
    if (guestItems.length === 0) return;

    await db.transaction(async (tx) => {
      for (const item of guestItems) {
        const existing = await tx.queryOne(
          'SELECT id, quantity FROM cart_items WHERE user_id = ? AND product_id = ?',
          [Number(userId), item.product_id]
        );
        if (existing) {
          await tx.execute(
            `UPDATE cart_items SET quantity = quantity + ?, updated_at = datetime('now') WHERE id = ?`,
            [item.quantity, existing.id]
          );
          await tx.execute('DELETE FROM cart_items WHERE id = ?', [item.id]);
        } else {
          await tx.execute(
            `UPDATE cart_items SET user_id = ?, session_id = NULL, updated_at = datetime('now') WHERE id = ?`,
            [Number(userId), item.id]
          );
        }
      }
    });
  },
};

module.exports = Cart;
