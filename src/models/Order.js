const db = require('../config/database');
const Voucher = require('./Voucher');

async function attachOrderItems(orders) {
  if (!orders || orders.length === 0) return [];
  const ids = orders.map((o) => o.id);
  const rows = await db.query(
    `SELECT
       oi.*,
       p.name AS product_name,
       p.slug AS product_slug,
       p.sku AS product_sku,
       p.image_url AS product_image_url
     FROM order_items oi
     LEFT JOIN products p ON p.id = oi.product_id
     WHERE oi.order_id IN (${ids.map(() => '?').join(', ')})
     ORDER BY oi.id ASC`,
    ids
  );

  const byOrder = new Map();
  for (const r of rows) {
    if (!byOrder.has(r.order_id)) byOrder.set(r.order_id, []);
    byOrder.get(r.order_id).push({
      id: r.id,
      product_id: r.product_id,
      quantity: Number(r.quantity),
      price: Number(r.price),
      product: {
        id: r.product_id,
        name: r.product_name || 'Sản phẩm đã ngừng kinh doanh',
        slug: r.product_slug || '',
        sku: r.product_sku || '',
        image_url: r.product_image_url || '/images/instruments/yamaha-f310.jpg',
      },
    });
  }

  return orders.map((o) => ({
    ...o,
    total_amount: Number(o.total_amount),
    discount_amount: Number(o.discount_amount),
    shipping_fee: Number(o.shipping_fee),
    final_amount: Number(o.final_amount),
    items: byOrder.get(o.id) || [],
  }));
}

const Order = {
  async findAll({ status, q, limit } = {}) {
    const clauses = [];
    const params = [];
    if (status && ['pending', 'confirmed', 'preparing', 'shipping', 'completed', 'cancelled'].includes(status)) {
      clauses.push('status = ?');
      params.push(status);
    }
    if (q && q.trim()) {
      const like = `%${q.trim().toLowerCase()}%`;
      clauses.push('(CAST(id AS TEXT) LIKE ? OR LOWER(recipient_name) LIKE ? OR recipient_phone LIKE ?)');
      params.push(like, like, like);
    }
    const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
    const limitSql = limit ? `LIMIT ${Number(limit)}` : '';
    const rows = await db.query(`SELECT * FROM orders ${whereSql} ORDER BY created_at DESC, id DESC ${limitSql}`, params);
    return attachOrderItems(rows);
  },

  async findByUser(userId) {
    const rows = await db.query(
      'SELECT * FROM orders WHERE user_id = ? ORDER BY created_at DESC, id DESC',
      [Number(userId)]
    );
    return attachOrderItems(rows);
  },

  async findById(id) {
    const row = await db.queryOne('SELECT * FROM orders WHERE id = ?', [Number(id)]);
    if (!row) return null;
    const [hydrated] = await attachOrderItems([row]);
    return hydrated;
  },

  async createFromCheckout({ userId, sessionId, addressId, recipientName, recipientPhone, shippingAddress, paymentMethod = 'cod', voucherCode = '', note = '' }) {
    const Cart = require('./Cart');
    const cartItems = await Cart.getItems({ userId, sessionId });
    if (cartItems.length === 0) {
      throw new Error('Giỏ hàng của bạn đang trống.');
    }

    let finalName = recipientName;
    let finalPhone = recipientPhone;
    let finalAddress = shippingAddress;

    if (addressId && userId) {
      const addr = await db.queryOne('SELECT * FROM addresses WHERE id = ? AND user_id = ?', [Number(addressId), Number(userId)]);
      if (addr) {
        finalName = addr.recipient_name;
        finalPhone = addr.phone;
        finalAddress = addr.address;
      }
    }

    if (!finalName || !finalPhone || !finalAddress) {
      throw new Error('Vui lòng chọn hoặc nhập đầy đủ địa chỉ giao hàng.');
    }

    const subtotal = cartItems.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
    let discountAmount = 0;
    let voucherId = null;

    if (voucherCode && voucherCode.trim()) {
      const check = await Voucher.validateAndCalculate(voucherCode, subtotal);
      if (check.valid && check.voucher) {
        voucherId = check.voucher.id;
        discountAmount = check.discount;
      }
    }

    const shippingFee = subtotal >= 5000000 ? 0 : 50000;
    const finalAmount = Math.max(0, subtotal - discountAmount + shippingFee);
    const method = ['cod', 'mock_payment', 'bank_qr'].includes(paymentMethod) ? paymentMethod : 'cod';
    const paymentStatus = 'unpaid';

    const orderId = await db.transaction(async (tx) => {
      // Verify & reserve stock for each item
      for (const item of cartItems) {
        const inv = await tx.queryOne('SELECT quantity FROM inventory WHERE product_id = ?', [item.product.id]);
        const currentStock = Number(inv?.quantity || 0);
        if (currentStock < item.quantity) {
          throw new Error(`Sản phẩm "${item.product.name}" chỉ còn ${currentStock} chiếc trong kho.`);
        }
        const nextStock = currentStock - item.quantity;
        await tx.execute(
          `UPDATE inventory SET quantity = ?, updated_at = datetime('now') WHERE product_id = ?`,
          [nextStock, item.product.id]
        );
        if (nextStock === 0) {
          await tx.execute(`UPDATE products SET status = 'out_of_stock', updated_at = datetime('now') WHERE id = ?`, [item.product.id]);
        }
      }

      // Create order
      const orderRes = await tx.execute(
        `INSERT INTO orders (
          user_id, voucher_id, total_amount, discount_amount, shipping_fee, final_amount,
          status, payment_method, payment_status, shipping_address, recipient_name, recipient_phone, note
        ) VALUES (?, ?, ?, ?, ?, ?, 'pending', ?, ?, ?, ?, ?, ?)`,
        [
          Number(userId), voucherId, subtotal, discountAmount, shippingFee, finalAmount,
          method, paymentStatus, String(finalAddress).trim(), String(finalName).trim(), String(finalPhone).trim(), String(note || '').trim(),
        ]
      );

      // Insert order items
      for (const item of cartItems) {
        await tx.execute(
          `INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)`,
          [orderRes.insertId, item.product.id, item.quantity, item.product.price]
        );
      }

      // Increment voucher usage
      if (voucherId) {
        await tx.execute('UPDATE vouchers SET used_count = used_count + 1 WHERE id = ?', [voucherId]);
      }

      // Clear user cart
      await tx.execute('DELETE FROM cart_items WHERE user_id = ?', [Number(userId)]);

      return orderRes.insertId;
    });

    return this.findById(orderId);
  },

  async updateStatus(id, nextStatus) {
    const allowed = ['pending', 'confirmed', 'preparing', 'shipping', 'completed', 'cancelled'];
    if (!allowed.includes(nextStatus)) {
      throw new Error('Trạng thái đơn hàng không hợp lệ.');
    }
    const order = await this.findById(id);
    if (!order) return null;

    await db.transaction(async (tx) => {
      // Restore stock if cancelling a non-cancelled order
      if (nextStatus === 'cancelled' && order.status !== 'cancelled') {
        for (const item of order.items) {
          await tx.execute(
            `UPDATE inventory SET quantity = quantity + ?, updated_at = datetime('now') WHERE product_id = ?`,
            [item.quantity, item.product_id]
          );
          await tx.execute(
            `UPDATE products SET status = 'active', updated_at = datetime('now') WHERE id = ? AND status = 'out_of_stock'`,
            [item.product_id]
          );
        }
      }

      const paymentStatus = nextStatus === 'completed'
        ? 'paid'
        : (nextStatus === 'cancelled' && order.payment_status === 'paid' ? 'refunded' : order.payment_status);

      await tx.execute(
        `UPDATE orders SET status = ?, payment_status = ?, updated_at = datetime('now') WHERE id = ?`,
        [nextStatus, paymentStatus, Number(id)]
      );
    });

    return this.findById(id);
  },

  async cancelByCustomer(orderId, userId) {
    const order = await this.findById(orderId);
    if (!order || order.user_id !== Number(userId)) {
      throw new Error('Không tìm thấy đơn hàng.');
    }
    if (order.status !== 'pending') {
      throw new Error('Chỉ có thể hủy đơn hàng đang ở trạng thái chờ xác nhận.');
    }
    return this.updateStatus(orderId, 'cancelled');
  },

  async confirmBankPayment(orderId, user) {
    const order = await this.findById(orderId);
    if (!order) {
      throw new Error('Không tìm thấy đơn hàng.');
    }
    const isAdmin = user && ['admin', 'staff'].includes(user.role);
    if (!isAdmin && order.user_id !== Number(user?.id)) {
      throw new Error('Bạn không có quyền xác nhận đơn hàng này.');
    }
    if (order.status === 'cancelled') {
      throw new Error('Đơn hàng đã bị hủy.');
    }

    const nextStatus = order.status === 'pending' ? 'confirmed' : order.status;
    await db.execute(
      `UPDATE orders SET payment_status = 'paid', status = ?, updated_at = datetime('now') WHERE id = ?`,
      [nextStatus, Number(orderId)]
    );
    return this.findById(orderId);
  },

  async getDashboardStats() {
    const [revRow, todayRevRow, ordersRow, todayOrdersRow, pendingRow, custRow, todayCustRow, prodRow, lowStockRow, statusRows, dailyRows] = await Promise.all([
      db.queryOne(`SELECT COALESCE(SUM(final_amount), 0) AS total FROM orders WHERE status != 'cancelled'`),
      db.queryOne(`SELECT COALESCE(SUM(final_amount), 0) AS total FROM orders WHERE status != 'cancelled' AND date(created_at) = date('now')`),
      db.queryOne(`SELECT COUNT(*) AS cnt FROM orders`),
      db.queryOne(`SELECT COUNT(*) AS cnt FROM orders WHERE date(created_at) = date('now')`),
      db.queryOne(`SELECT COUNT(*) AS cnt FROM orders WHERE status = 'pending'`),
      db.queryOne(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'customer'`),
      db.queryOne(`SELECT COUNT(*) AS cnt FROM users WHERE role = 'customer' AND date(created_at) = date('now')`),
      db.queryOne(`SELECT COUNT(*) AS cnt FROM products WHERE status != 'inactive'`),
      db.queryOne(`SELECT COUNT(*) AS cnt FROM inventory WHERE quantity <= 5`),
      db.query(`SELECT status, COUNT(*) AS cnt FROM orders GROUP BY status`),
      db.query(
        `SELECT date(created_at) AS day, COALESCE(SUM(final_amount), 0) AS revenue
         FROM orders
         WHERE status != 'cancelled'
         GROUP BY date(created_at)
         ORDER BY day DESC
         LIMIT 7`
      ),
    ]);

    const statusMap = {};
    for (const r of statusRows) statusMap[r.status] = Number(r.cnt);

    const statusBreakdown = [
      { label: 'Hoàn thành', key: 'completed', count: statusMap.completed || 0, highlight: true },
      { label: 'Đang giao', key: 'shipping', count: (statusMap.shipping || 0) + (statusMap.preparing || 0) + (statusMap.confirmed || 0), highlight: false },
      { label: 'Chờ xử lý', key: 'pending', count: statusMap.pending || 0, highlight: false },
      { label: 'Đã hủy', key: 'cancelled', count: statusMap.cancelled || 0, highlight: false },
    ];

    const revenue7Days = dailyRows
      .reverse()
      .map((r) => ({
        label: r.day ? r.day.slice(5).replace('-', '/') : '',
        valueMillions: Math.round((Number(r.revenue) / 1000000) * 10) / 10,
      }));

    const revenue = Number(revRow?.total || 0);
    const todayRevenue = Number(todayRevRow?.total || 0);

    return {
      revenue,
      totalRevenue: revenue,
      todayRevenue,
      revenueToday: todayRevenue,
      totalOrders: Number(ordersRow?.cnt || 0),
      todayOrders: Number(todayOrdersRow?.cnt || 0),
      ordersToday: Number(todayOrdersRow?.cnt || 0),
      totalCustomers: Number(custRow?.cnt || 0),
      todayCustomers: Number(todayCustRow?.cnt || 0),
      totalProducts: Number(prodRow?.cnt || 0),
      pendingOrders: Number(pendingRow?.cnt || 0),
      lowStockProducts: Number(lowStockRow?.cnt || 0),
      statusBreakdown,
      revenue7Days,
    };
  },
};

module.exports = Order;
