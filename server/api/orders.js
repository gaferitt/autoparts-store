/**
 * POST /api/orders          — create an order from the cart
 * POST /api/orders/vin-request  — create a "Заявка на VIN-подбор" lead
 * ---------------------------------------------------------------------------
 * Both endpoints write to Postgres inside a transaction, then fire a
 * best-effort Telegram notification (failure to notify never fails the
 * request — the order is already safely stored).
 * ---------------------------------------------------------------------------
 */
const express = require('express');
const router = express.Router();

const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_CHAT_ID = process.env.TELEGRAM_CHAT_ID;

/** Sends a plain-text message to the shop's Telegram chat. Never throws. */
async function notifyTelegram(text) {
  if (!TELEGRAM_BOT_TOKEN || !TELEGRAM_CHAT_ID) {
    console.warn('[telegram] skipped — TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID not configured');
    return;
  }
  try {
    const url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: TELEGRAM_CHAT_ID,
        text,
        parse_mode: 'HTML',
      }),
    });
    if (!resp.ok) {
      console.error('[telegram] non-200 response', resp.status, await resp.text());
    }
  } catch (err) {
    console.error('[telegram] failed to send notification', err);
  }
}

function generateOrderNumber() {
  const year = new Date().getFullYear();
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `AP-${year}-${rand}`;
}

function validateOrderPayload(body) {
  const errors = [];
  if (!body.customerName || body.customerName.trim().length < 2) errors.push('Укажите имя');
  if (!body.phone || !/^\+?[0-9\s\-()]{7,20}$/.test(body.phone)) errors.push('Некорректный телефон');
  if (body.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) errors.push('Некорректный email');
  if (!Array.isArray(body.items) || body.items.length === 0) errors.push('Корзина пуста');
  return errors;
}

// ---------------------------------------------------------------------------
// POST /api/orders
// ---------------------------------------------------------------------------
router.post('/', async (req, res, next) => {
  const db = req.app.locals.db;
  const client = await db.connect();
  try {
    const errors = validateOrderPayload(req.body);
    if (errors.length) return res.status(400).json({ error: errors.join('; ') });

    const { customerName, phone, email, deliveryCity, deliveryAddress, comment, items } = req.body;

    await client.query('BEGIN');

    // Re-read current prices/stock from DB rather than trusting client-side totals
    const partIds = items.map((i) => i.partId);
    const { rows: dbParts } = await client.query(
      `SELECT id, sku, name, price_cents, stock_qty FROM parts WHERE id = ANY($1::uuid[])`,
      [partIds]
    );
    const partsById = Object.fromEntries(dbParts.map((p) => [p.id, p]));

    let totalCents = 0;
    const lineItems = [];
    for (const item of items) {
      const part = partsById[item.partId];
      if (!part) throw Object.assign(new Error(`Товар ${item.partId} не найден`), { status: 400 });
      if (item.quantity < 1) throw Object.assign(new Error('Некорректное количество'), { status: 400 });
      if (part.stock_qty < item.quantity) {
        throw Object.assign(new Error(`Недостаточно на складе: ${part.name}`), { status: 409 });
      }
      const lineTotal = part.price_cents * item.quantity;
      totalCents += lineTotal;
      lineItems.push({ ...part, quantity: item.quantity, lineTotal });
    }

    const orderNumber = generateOrderNumber();
    const { rows: orderRows } = await client.query(
      `INSERT INTO orders (order_number, customer_name, phone, email, delivery_city, delivery_address, comment, total_cents)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id, order_number, created_at`,
      [orderNumber, customerName, phone, email || null, deliveryCity || null, deliveryAddress || null, comment || null, totalCents]
    );
    const order = orderRows[0];

    for (const li of lineItems) {
      await client.query(
        `INSERT INTO order_items (order_id, part_id, sku, name, unit_price_cents, quantity, line_total_cents)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [order.id, li.id, li.sku, li.name, li.price_cents, li.quantity, li.lineTotal]
      );
      await client.query(`UPDATE parts SET stock_qty = stock_qty - $1 WHERE id = $2`, [li.quantity, li.id]);
    }

    await client.query('COMMIT');

    const summary = lineItems.map((li) => `• ${li.name} × ${li.quantity} — ${(li.lineTotal / 100).toLocaleString('ru-RU')} ₸`).join('\n');
    notifyTelegram(
      `🛒 <b>Новый заказ ${order.order_number}</b>\n` +
      `Клиент: ${customerName}\nТелефон: ${phone}\n${deliveryCity ? `Город: ${deliveryCity}\n` : ''}` +
      `\n${summary}\n\n<b>Итого: ${(totalCents / 100).toLocaleString('ru-RU')} ₸</b>`
    ).then(() => client.query(`UPDATE orders SET telegram_notified = true WHERE id = $1`, [order.id]).catch(() => {}));

    res.status(201).json({ orderNumber: order.order_number, totalCents, createdAt: order.created_at });
  } catch (err) {
    await client.query('ROLLBACK');
    next(err);
  } finally {
    client.release();
  }
});

// ---------------------------------------------------------------------------
// POST /api/orders/vin-request — "Заявка на VIN-подбор" lead form
// ---------------------------------------------------------------------------
router.post('/vin-request', async (req, res, next) => {
  try {
    const db = req.app.locals.db;
    const { vin, name, phone, partNeeded, comment } = req.body;

    const errors = [];
    if (!vin || !/^[A-HJ-NPR-Z0-9]{17}$/i.test(vin.trim())) errors.push('VIN должен содержать 17 символов');
    if (!name || name.trim().length < 2) errors.push('Укажите имя');
    if (!phone || !/^\+?[0-9\s\-()]{7,20}$/.test(phone)) errors.push('Некорректный телефон');
    if (errors.length) return res.status(400).json({ error: errors.join('; ') });

    const { rows } = await db.query(
      `INSERT INTO vin_requests (vin, name, phone, part_needed, comment)
       VALUES ($1,$2,$3,$4,$5) RETURNING id, created_at`,
      [vin.trim().toUpperCase(), name.trim(), phone.trim(), partNeeded || null, comment || null]
    );

    notifyTelegram(
      `🔧 <b>Новая заявка на VIN-подбор</b>\nVIN: <code>${vin.trim().toUpperCase()}</code>\n` +
      `Имя: ${name}\nТелефон: ${phone}\n${partNeeded ? `Нужна деталь: ${partNeeded}\n` : ''}${comment ? `Комментарий: ${comment}` : ''}`
    ).then(() => db.query(`UPDATE vin_requests SET telegram_notified = true WHERE id = $1`, [rows[0].id]).catch(() => {}));

    res.status(201).json({ id: rows[0].id, createdAt: rows[0].created_at });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
