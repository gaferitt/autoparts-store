/**
 * GET /api/parts
 * ---------------------------------------------------------------------------
 * Filters the `parts` table by category / brand / free-text search / vehicle
 * fitment, driven entirely by the schema in schema.sql.
 *
 * Query params (all optional, combinable):
 *   category   engine | suspension | brakes | maintenance
 *   brand      exact brand name
 *   q          free-text search across name / sku / oem_number (ILIKE)
 *   vehicleId  UUID — only parts listed in `compatibility` for this vehicle
 *   inStock    "1" to only return stock_qty > 0
 *   sort       price_asc | price_desc | name
 *   page, pageSize
 * ---------------------------------------------------------------------------
 */
const express = require('express');
const router = express.Router();

const SORT_MAP = {
  price_asc: 'price_cents ASC',
  price_desc: 'price_cents DESC',
  name: 'name ASC',
};

router.get('/', async (req, res, next) => {
  try {
    const db = req.app.locals.db;
    const {
      category,
      brand,
      q,
      vehicleId,
      inStock,
      sort = 'name',
      page = '1',
      pageSize = '24',
    } = req.query;

    const where = [];
    const params = [];

    if (category) {
      params.push(category);
      where.push(`p.category = $${params.length}`);
    }
    if (brand) {
      params.push(brand);
      where.push(`p.brand = $${params.length}`);
    }
    if (q) {
      params.push(`%${q}%`);
      where.push(
        `(p.name ILIKE $${params.length} OR p.sku ILIKE $${params.length} OR p.oem_number ILIKE $${params.length})`
      );
    }
    if (inStock === '1') {
      where.push('p.stock_qty > 0');
    }

    let joinClause = '';
    if (vehicleId) {
      params.push(vehicleId);
      joinClause = `INNER JOIN compatibility c ON c.part_id = p.id AND c.vehicle_id = $${params.length}`;
    }

    const whereClause = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const orderClause = SORT_MAP[sort] || SORT_MAP.name;

    const limit = Math.min(parseInt(pageSize, 10) || 24, 100);
    const offset = (Math.max(parseInt(page, 10) || 1, 1) - 1) * limit;

    const sql = `
      SELECT p.id, p.sku, p.oem_number, p.name, p.category, p.brand,
             p.price_cents, p.currency, p.stock_qty, p.warehouse, p.image_url
      FROM parts p
      ${joinClause}
      ${whereClause}
      ORDER BY ${orderClause}
      LIMIT ${limit} OFFSET ${offset};
    `;

    const countSql = `SELECT COUNT(*)::int AS total FROM parts p ${joinClause} ${whereClause};`;

    const [rowsResult, countResult] = await Promise.all([
      db.query(sql, params),
      db.query(countSql, params),
    ]);

    res.json({
      items: rowsResult.rows,
      total: countResult.rows[0].total,
      page: Number(page),
      pageSize: limit,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/parts/:id — single part detail with compatible vehicles
router.get('/:id', async (req, res, next) => {
  try {
    const db = req.app.locals.db;
    const { id } = req.params;

    const partResult = await db.query(`SELECT * FROM parts WHERE id = $1`, [id]);
    if (!partResult.rows.length) return res.status(404).json({ error: 'Part not found' });

    const compatResult = await db.query(
      `SELECT v.make, v.model, v.year_from, v.year_to, v.engine_label
       FROM compatibility c
       JOIN vehicles v ON v.id = c.vehicle_id
       WHERE c.part_id = $1`,
      [id]
    );

    res.json({ ...partResult.rows[0], compatibleVehicles: compatResult.rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
