const db = require('../config/database');

const BASE_SELECT = `
  SELECT
    p.*,
    COALESCE(i.quantity, 0) AS stock,
    c.name AS category_name,
    c.slug AS category_slug,
    c.icon AS category_icon,
    b.name AS brand_name,
    b.logo_url AS brand_logo_url
  FROM products p
  LEFT JOIN inventory i ON i.product_id = p.id
  LEFT JOIN categories c ON c.id = p.category_id
  LEFT JOIN brands b ON b.id = p.brand_id
`;

function parseSpecs(raw) {
  if (!raw) return {};
  if (typeof raw === 'object') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return {};
  }
}

function hydrate(row) {
  if (!row) return null;
  return {
    id: row.id,
    category_id: row.category_id,
    brand_id: row.brand_id,
    name: row.name,
    sku: row.sku,
    slug: row.slug,
    short_description: row.short_description,
    description: row.description,
    specifications: parseSpecs(row.specifications),
    price: Number(row.price),
    original_price: row.original_price != null ? Number(row.original_price) : null,
    discount_percent: row.discount_percent != null ? Number(row.discount_percent) : null,
    image_url: row.image_url,
    modelType: row.model_type || 'acoustic',
    assetId: row.asset_id || null,
    assetStatus: row.asset_status || 'missing',
    assetNote: row.asset_note || '',
    rating: Number(row.rating || 5),
    review_count: Number(row.review_count || 0),
    is_featured: Boolean(row.is_featured),
    status: row.status,
    stock: Number(row.stock ?? 0),
    created_at: row.created_at,
    updated_at: row.updated_at,
    category: row.category_id
      ? { id: row.category_id, name: row.category_name, slug: row.category_slug, icon: row.category_icon }
      : null,
    brand: row.brand_id
      ? { id: row.brand_id, name: row.brand_name, logo_url: row.brand_logo_url }
      : null,
  };
}

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '') || `product-${Date.now()}`;
}

function buildWhere({ q, categorySlug, categoryId, brandIds, minPrice, maxPrice, inStock, includeInactive = false }) {
  const clauses = [];
  const params = [];

  if (!includeInactive) {
    clauses.push(`p.status != 'inactive'`);
  }
  if (q && q.trim()) {
    const like = `%${q.trim().toLowerCase()}%`;
    clauses.push(`(LOWER(p.name) LIKE ? OR LOWER(p.sku) LIKE ? OR LOWER(p.short_description) LIKE ? OR LOWER(COALESCE(b.name, '')) LIKE ?)`);
    params.push(like, like, like, like);
  }
  if (categorySlug) {
    clauses.push(`c.slug = ?`);
    params.push(categorySlug);
  }
  if (categoryId) {
    clauses.push(`p.category_id = ?`);
    params.push(Number(categoryId));
  }
  if (brandIds && brandIds.length > 0) {
    const ids = brandIds.map(Number).filter((n) => Number.isFinite(n) && n > 0);
    if (ids.length > 0) {
      clauses.push(`p.brand_id IN (${ids.map(() => '?').join(', ')})`);
      params.push(...ids);
    }
  }
  if (minPrice !== undefined && minPrice !== '' && !Number.isNaN(Number(minPrice))) {
    clauses.push(`p.price >= ?`);
    params.push(Number(minPrice));
  }
  if (maxPrice !== undefined && maxPrice !== '' && !Number.isNaN(Number(maxPrice))) {
    clauses.push(`p.price <= ?`);
    params.push(Number(maxPrice));
  }
  if (inStock) {
    clauses.push(`COALESCE(i.quantity, 0) > 0 AND p.status != 'out_of_stock'`);
  }

  const whereSql = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
  return { whereSql, params };
}

const Product = {
  hydrate,

  async findAll(options = {}) {
    const { sort = 'newest', limit, offset = 0 } = options;
    const { whereSql, params } = buildWhere(options);

    let orderBy = 'ORDER BY p.id ASC';
    if (sort === 'featured') orderBy = 'ORDER BY p.is_featured DESC, p.rating DESC, p.price DESC';
    else if (sort === 'price_asc') orderBy = 'ORDER BY p.price ASC';
    else if (sort === 'price_desc') orderBy = 'ORDER BY p.price DESC';
    else if (sort === 'newest') orderBy = 'ORDER BY p.created_at DESC, p.id DESC';

    let limitSql = '';
    if (limit) {
      limitSql = 'LIMIT ? OFFSET ?';
      params.push(Number(limit), Number(offset));
    }

    const rows = await db.query(`${BASE_SELECT} ${whereSql} ${orderBy} ${limitSql}`, params);
    return rows.map(hydrate);
  },

  async countAll(options = {}) {
    const { whereSql, params } = buildWhere(options);
    const row = await db.queryOne(
      `SELECT COUNT(*) AS cnt
       FROM products p
       LEFT JOIN inventory i ON i.product_id = p.id
       LEFT JOIN categories c ON c.id = p.category_id
       LEFT JOIN brands b ON b.id = p.brand_id
       ${whereSql}`,
      params
    );
    return Number(row?.cnt || 0);
  },

  async findById(id) {
    const row = await db.queryOne(`${BASE_SELECT} WHERE p.id = ?`, [Number(id)]);
    return hydrate(row);
  },

  async findBySlug(slug) {
    const row = await db.queryOne(`${BASE_SELECT} WHERE p.slug = ?`, [slug]);
    return hydrate(row);
  },

  async findFeatured(limit = 4) {
    const rows = await db.query(
      `${BASE_SELECT}
       WHERE p.status != 'inactive'
       ORDER BY p.is_featured DESC, p.price DESC
       LIMIT ?`,
      [limit]
    );
    return rows.map(hydrate);
  },

  async findNewest(limit = 4) {
    const rows = await db.query(
      `${BASE_SELECT}
       WHERE p.status != 'inactive'
       ORDER BY p.id DESC
       LIMIT ?`,
      [limit]
    );
    return rows.map(hydrate);
  },

  async findRelated(categoryId, excludeId, limit = 4) {
    const rows = await db.query(
      `${BASE_SELECT}
       WHERE p.category_id = ? AND p.id != ? AND p.status != 'inactive'
       ORDER BY p.rating DESC, p.id ASC
       LIMIT ?`,
      [categoryId, excludeId, limit]
    );
    if (rows.length > 0) return rows.map(hydrate);
    const fallback = await db.query(
      `${BASE_SELECT} WHERE p.id != ? AND p.status != 'inactive' ORDER BY p.rating DESC LIMIT ?`,
      [excludeId, limit]
    );
    return fallback.map(hydrate);
  },

  async create(data) {
    const stock = Math.max(0, parseInt(data.stock, 10) || 0);
    const baseSlug = data.slug ? slugify(data.slug) : slugify(data.name);
    const existingSlug = await db.queryOne('SELECT id FROM products WHERE slug = ?', [baseSlug]);
    const finalSlug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
    const status = stock === 0 ? 'out_of_stock' : (data.status || 'active');
    const specsJson = JSON.stringify(data.specifications || {});
    const shortDesc = data.short_description || (data.description ? String(data.description).slice(0, 180) : '');

    const productId = await db.transaction(async (tx) => {
      const res = await tx.execute(
        `INSERT INTO products (
          category_id, brand_id, name, sku, slug,
          short_description, description, specifications,
          price, original_price, discount_percent, image_url,
          model_type, asset_id, asset_status, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          data.category_id ? Number(data.category_id) : null,
          data.brand_id ? Number(data.brand_id) : null,
          String(data.name).trim(),
          String(data.sku).trim().toUpperCase(),
          finalSlug,
          shortDesc,
          String(data.description || '').trim(),
          specsJson,
          Number(data.price) || 0,
          data.original_price ? Number(data.original_price) : null,
          data.discount_percent ? Number(data.discount_percent) : null,
          data.image_url || '/images/instruments/yamaha-f310.jpg',
          data.model_type || 'acoustic',
          data.asset_id || null,
          data.asset_status || 'missing',
          status,
        ]
      );
      await tx.execute(`INSERT INTO inventory (product_id, quantity) VALUES (?, ?)`, [res.insertId, stock]);
      return res.insertId;
    });

    return this.findById(productId);
  },

  async update(id, data) {
    const current = await this.findById(id);
    if (!current) return null;

    const stock = data.stock !== undefined ? Math.max(0, parseInt(data.stock, 10) || 0) : current.stock;
    let status = data.status || current.status;
    if (stock === 0 && status === 'active') status = 'out_of_stock';
    else if (stock > 0 && status === 'out_of_stock') status = 'active';

    const specsJson = data.specifications ? JSON.stringify(data.specifications) : JSON.stringify(current.specifications || {});
    const description = data.description !== undefined ? String(data.description).trim() : current.description;
    const shortDesc = data.short_description !== undefined
      ? data.short_description
      : (current.short_description || description.slice(0, 180));

    await db.transaction(async (tx) => {
      await tx.execute(
        `UPDATE products SET
          category_id = ?, brand_id = ?, name = ?, sku = ?,
          short_description = ?, description = ?, specifications = ?,
          price = ?, image_url = ?, model_type = ?, status = ?,
          updated_at = datetime('now')
        WHERE id = ?`,
        [
          data.category_id !== undefined ? Number(data.category_id) : current.category_id,
          data.brand_id !== undefined ? Number(data.brand_id) : current.brand_id,
          data.name !== undefined ? String(data.name).trim() : current.name,
          data.sku !== undefined ? String(data.sku).trim().toUpperCase() : current.sku,
          shortDesc,
          description,
          specsJson,
          data.price !== undefined ? Number(data.price) : current.price,
          data.image_url !== undefined && data.image_url !== '' ? data.image_url : current.image_url,
          data.model_type !== undefined ? data.model_type : current.modelType,
          status,
          id,
        ]
      );
      await tx.execute(
        `UPDATE inventory SET quantity = ?, updated_at = datetime('now') WHERE product_id = ?`,
        [stock, id]
      );
    });

    return this.findById(id);
  },

  async remove(id) {
    return db.execute('DELETE FROM products WHERE id = ?', [Number(id)]);
  },

  async recalcRating(productId) {
    const stats = await db.queryOne(
      `SELECT COUNT(*) AS cnt, AVG(rating) AS avg_rating FROM feedbacks WHERE product_id = ?`,
      [Number(productId)]
    );
    const cnt = Number(stats?.cnt || 0);
    if (cnt > 0) {
      await db.execute(
        `UPDATE products SET rating = ?, review_count = ? WHERE id = ?`,
        [Math.round(Number(stats.avg_rating) * 10) / 10, cnt, Number(productId)]
      );
    } else {
      await db.execute(
        `UPDATE products SET rating = 5.0, review_count = 0 WHERE id = ?`,
        [Number(productId)]
      );
    }
  },

  async findAccessorySuggestions(cartItems = [], limit = 3) {
    const inCartIds = new Set(
      (cartItems || []).map((it) => Number(it.product?.id || it.product_id || it.id)).filter(Boolean)
    );

    const rows = await db.query(
      `${BASE_SELECT}
       WHERE c.slug = 'phu-kien' AND p.status = 'active' AND COALESCE(i.quantity, 0) > 0
       ORDER BY p.rating DESC, p.review_count DESC`
    );
    const candidates = rows.map(hydrate).filter((p) => !inCartIds.has(p.id));
    if (candidates.length === 0) return [];

    let hasPiano = false;
    let hasElectric = false;
    let hasAcoustic = false;

    for (const item of cartItems || []) {
      const prod = item.product || item;
      const mt = String(prod.modelType || prod.model_type || '').toLowerCase();
      const catSlug = String(prod.category?.slug || '').toLowerCase();
      if (['piano', 'digital_piano', 'keyboard'].includes(mt) || catSlug === 'piano-keyboard') {
        hasPiano = true;
      } else if (mt === 'electric') {
        hasElectric = true;
      } else if (mt === 'acoustic' || catSlug === 'guitar') {
        hasAcoustic = true;
      }
    }

    const prioritySkus = [];
    if (hasPiano) prioritySkus.push('ACC-PDL-RLD');
    if (hasElectric) prioritySkus.push('ACC-CBL-FND3', 'ACC-STD-HRC', 'ACC-TUN-KORG');
    if (hasAcoustic) prioritySkus.push('ACC-STR-EJ16', 'ACC-CAPO-KYS', 'ACC-TUN-KORG', 'ACC-STD-HRC');

    const scored = candidates.map((p) => {
      const idx = prioritySkus.indexOf(p.sku);
      const priority = idx === -1 ? 999 : idx;
      return { product: p, priority };
    });

    scored.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      if (b.product.rating !== a.product.rating) return b.product.rating - a.product.rating;
      return b.product.review_count - a.product.review_count;
    });

    return scored.slice(0, limit).map((s) => s.product);
  },
};

module.exports = Product;
