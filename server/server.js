/**
 * AutoParts Store — API server
 * ---------------------------------------------------------------------------
 * Minimal Express bootstrap that wires up the three API modules:
 *   GET  /api/parts        — filter/search parts catalog
 *   GET  /api/vin/:vin      — resolve a VIN to a vehicle + compatible parts
 *   POST /api/orders        — persist an order and notify Telegram
 *   POST /api/vin-requests   — persist a "VIN pick" lead and notify Telegram
 *
 * Run with:  node server.js   (requires DATABASE_URL and TELEGRAM_* env vars,
 * see .env.example)
 * ---------------------------------------------------------------------------
 */
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const partsRouter = require('./api/parts');
const vinRouter = require('./api/vin');
const ordersRouter = require('./api/orders');

const app = express();
app.use(cors());
app.use(express.json());

// Single shared PG connection pool, passed into routers via app.locals
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
});
app.locals.db = pool;

app.get('/api/health', (_req, res) => res.json({ ok: true, service: 'autoparts-api' }));

app.use('/api/parts', partsRouter);
app.use('/api/vin', vinRouter);
app.use('/api/orders', ordersRouter);

// generic error handler
app.use((err, _req, res, _next) => {
  console.error('[api-error]', err);
  res.status(err.status || 500).json({ error: err.message || 'Internal error' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`AutoParts API listening on :${PORT}`));

module.exports = app;
