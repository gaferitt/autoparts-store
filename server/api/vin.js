/**
 * GET /api/vin/:vin
 * ---------------------------------------------------------------------------
 * Resolves a 17-character VIN to a vehicle line and its compatible parts.
 *
 * Real VIN decoding normally calls an external decoder (e.g. NHTSA vPIC API)
 * to resolve WMI/VDS to make/model/engine; here we demonstrate the local-DB
 * side of that flow: once we know WMI (chars 1-3) + VDS (chars 4-8), we look
 * up the matching row in `vehicles` and join through `compatibility`.
 * ---------------------------------------------------------------------------
 */
const express = require('express');
const router = express.Router();

const VIN_REGEX = /^[A-HJ-NPR-Z0-9]{17}$/i; // VIN excludes I, O, Q

function isValidVin(vin) {
  return typeof vin === 'string' && VIN_REGEX.test(vin.trim());
}

router.get('/:vin', async (req, res, next) => {
  try {
    const db = req.app.locals.db;
    const vin = req.params.vin.trim().toUpperCase();

    if (!isValidVin(vin)) {
      return res.status(400).json({ error: 'Некорректный VIN. Ожидается 17 символов (без I, O, Q).' });
    }

    const wmi = vin.slice(0, 3);
    const vds = vin.slice(3, 9);

    const vehicleResult = await db.query(
      `SELECT * FROM vehicles WHERE vin_wmi = $1 AND vin_vds_pattern = $2 LIMIT 1`,
      [wmi, vds]
    );

    if (!vehicleResult.rows.length) {
      return res.status(404).json({
        error: 'Не удалось распознать автомобиль по VIN. Оставьте заявку — менеджер подберёт запчасти вручную.',
        vin,
      });
    }

    const vehicle = vehicleResult.rows[0];

    const partsResult = await db.query(
      `SELECT p.id, p.sku, p.oem_number, p.name, p.category, p.brand, p.price_cents, p.stock_qty
       FROM compatibility c
       JOIN parts p ON p.id = c.part_id
       WHERE c.vehicle_id = $1
       ORDER BY p.category, p.name`,
      [vehicle.id]
    );

    res.json({ vin, vehicle, compatibleParts: partsResult.rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
