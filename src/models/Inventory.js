const db = require('../config/database');
const Product = require('./Product');

const Inventory = {
  async findAll() {
    const products = await Product.findAll({ includeInactive: true, sort: 'id' });
    return products.map((p) => ({
      product: p,
      quantity: p.stock,
      lowStock: p.stock <= 5,
    }));
  },

  async updateStock(productId, quantity) {
    const qty = Math.max(0, parseInt(quantity, 10) || 0);
    await db.transaction(async (tx) => {
      const existing = await tx.queryOne('SELECT id FROM inventory WHERE product_id = ?', [Number(productId)]);
      if (existing) {
        await tx.execute(
          `UPDATE inventory SET quantity = ?, updated_at = datetime('now') WHERE product_id = ?`,
          [qty, Number(productId)]
        );
      } else {
        await tx.execute(`INSERT INTO inventory (product_id, quantity) VALUES (?, ?)`, [Number(productId), qty]);
      }

      if (qty === 0) {
        await tx.execute(`UPDATE products SET status = 'out_of_stock', updated_at = datetime('now') WHERE id = ? AND status = 'active'`, [Number(productId)]);
      } else {
        await tx.execute(`UPDATE products SET status = 'active', updated_at = datetime('now') WHERE id = ? AND status = 'out_of_stock'`, [Number(productId)]);
      }
    });
    return Product.findById(productId);
  },

  async countLowStock(threshold = 5) {
    const row = await db.queryOne(
      `SELECT COUNT(*) AS cnt FROM inventory WHERE quantity <= ?`,
      [threshold]
    );
    return Number(row?.cnt || 0);
  },
};

module.exports = Inventory;
