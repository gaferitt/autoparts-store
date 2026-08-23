-- ============================================================================
-- AutoParts Store — PostgreSQL schema
-- ============================================================================
-- Design notes:
--  * vehicles       — catalog of make/model/year/engine combinations, keyed by
--                      a normalized VIN pattern (WMI + VDS) so a VIN search can
--                      resolve to a vehicle without storing every real VIN.
--  * parts          — sellable items with OEM/article numbers and stock.
--  * compatibility  — many-to-many bridge between parts and vehicles (fitment).
--  * orders / order_items — checkout data, one order can hold many parts.
--  * vin_requests   — leads captured by the "Заявка на VIN-подбор" form.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto"; -- for gen_random_uuid()

-- ----------------------------------------------------------------------------
-- VEHICLES
-- ----------------------------------------------------------------------------
CREATE TABLE vehicles (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    make            VARCHAR(60)  NOT NULL,
    model           VARCHAR(80)  NOT NULL,
    year_from       SMALLINT     NOT NULL,
    year_to         SMALLINT     NOT NULL,
    engine_code     VARCHAR(40)  NOT NULL,
    engine_label    VARCHAR(120) NOT NULL,       -- e.g. "1.6 MPI 90 л.с."
    body_type       VARCHAR(40),
    -- WMI (World Manufacturer Identifier, VIN chars 1-3) + VDS (chars 4-8)
    -- pattern used to resolve a VIN to a vehicle line without storing real VINs
    vin_wmi         VARCHAR(3)   NOT NULL,
    vin_vds_pattern VARCHAR(6)   NOT NULL,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_vehicles_make_model ON vehicles (make, model);
CREATE INDEX idx_vehicles_vin_lookup ON vehicles (vin_wmi, vin_vds_pattern);

-- ----------------------------------------------------------------------------
-- PARTS
-- ----------------------------------------------------------------------------
CREATE TABLE parts (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku             VARCHAR(40)  NOT NULL UNIQUE,   -- internal article number
    oem_number      VARCHAR(60),                    -- manufacturer OEM number
    name            VARCHAR(200) NOT NULL,
    category        VARCHAR(40)  NOT NULL
                        CHECK (category IN ('engine', 'suspension', 'brakes', 'maintenance')),
    brand           VARCHAR(60)  NOT NULL,
    price_cents     INTEGER      NOT NULL CHECK (price_cents >= 0),
    currency        CHAR(3)      NOT NULL DEFAULT 'KZT',
    stock_qty       INTEGER      NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
    warehouse       VARCHAR(60)  NOT NULL DEFAULT 'Центральный склад',
    image_url       TEXT,
    description     TEXT,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_parts_category ON parts (category);
CREATE INDEX idx_parts_brand ON parts (brand);
CREATE INDEX idx_parts_name_trgm ON parts USING gin (name gin_trgm_ops);
-- requires: CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- ----------------------------------------------------------------------------
-- COMPATIBILITY (fitment bridge table)
-- ----------------------------------------------------------------------------
CREATE TABLE compatibility (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    part_id     UUID NOT NULL REFERENCES parts(id)    ON DELETE CASCADE,
    vehicle_id  UUID NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
    notes       VARCHAR(200),
    UNIQUE (part_id, vehicle_id)
);

CREATE INDEX idx_compat_vehicle ON compatibility (vehicle_id);
CREATE INDEX idx_compat_part ON compatibility (part_id);

-- ----------------------------------------------------------------------------
-- ORDERS
-- ----------------------------------------------------------------------------
CREATE TABLE orders (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number    VARCHAR(20)  NOT NULL UNIQUE,      -- human-readable e.g. AP-2026-000123
    customer_name   VARCHAR(120) NOT NULL,
    phone           VARCHAR(30)  NOT NULL,
    email           VARCHAR(120),
    delivery_city   VARCHAR(80),
    delivery_address TEXT,
    comment         TEXT,
    status          VARCHAR(20)  NOT NULL DEFAULT 'new'
                        CHECK (status IN ('new', 'confirmed', 'paid', 'shipped', 'completed', 'cancelled')),
    total_cents     INTEGER      NOT NULL CHECK (total_cents >= 0),
    currency        CHAR(3)      NOT NULL DEFAULT 'KZT',
    telegram_notified BOOLEAN    NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE order_items (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id    UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    part_id     UUID NOT NULL REFERENCES parts(id),
    sku         VARCHAR(40)  NOT NULL,   -- denormalized snapshot at time of order
    name        VARCHAR(200) NOT NULL,
    unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents >= 0),
    quantity    INTEGER      NOT NULL CHECK (quantity > 0),
    line_total_cents INTEGER NOT NULL CHECK (line_total_cents >= 0)
);

CREATE INDEX idx_order_items_order ON order_items (order_id);

-- ----------------------------------------------------------------------------
-- VIN LEAD REQUESTS ("Заявка на VIN-подбор")
-- ----------------------------------------------------------------------------
CREATE TABLE vin_requests (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vin             VARCHAR(17)  NOT NULL,
    name            VARCHAR(120) NOT NULL,
    phone           VARCHAR(30)  NOT NULL,
    part_needed     VARCHAR(200),
    comment         TEXT,
    status          VARCHAR(20)  NOT NULL DEFAULT 'new'
                        CHECK (status IN ('new', 'processing', 'resolved')),
    telegram_notified BOOLEAN    NOT NULL DEFAULT false,
    created_at      TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_vin_requests_vin ON vin_requests (vin);

-- ----------------------------------------------------------------------------
-- Sample seed data (small subset, for demo/dev purposes)
-- ----------------------------------------------------------------------------
INSERT INTO vehicles (make, model, year_from, year_to, engine_code, engine_label, body_type, vin_wmi, vin_vds_pattern) VALUES
('Toyota', 'Camry', 2018, 2023, '2AR-FE', '2.5 MPI 181 л.с.', 'Седан', 'JTN', 'BK46A0'),
('Toyota', 'Corolla', 2019, 2024, 'M20A-FKS', '2.0 Dual VVT-i 152 л.с.', 'Седан', 'JTD', 'BE1EA0'),
('Kia', 'Rio', 2017, 2023, 'G4FA', '1.4 MPI 100 л.с.', 'Седан', 'XWK', 'B41E10'),
('Hyundai', 'Tucson', 2018, 2024, 'G4NA', '2.0 MPI 156 л.с.', 'Кроссовер', 'KMH', 'JU2M10'),
('Volkswagen', 'Polo', 2016, 2022, 'CFNA', '1.6 MPI 105 л.с.', 'Седан', 'WVW', 'ZZZ6RA'),
('Chevrolet', 'Cruze', 2015, 2019, 'F16D4', '1.6 MPI 109 л.с.', 'Седан', 'XUF', 'JF69B0');

INSERT INTO parts (sku, oem_number, name, category, brand, price_cents, stock_qty, warehouse, description) VALUES
('EN-10021', '13070-0H010', 'Комплект поршневых колец', 'engine', 'Toyota Genuine', 3490000, 12, 'Алматы, центральный склад', 'Оригинальный ремкомплект поршневых колец, стандартный размер'),
('EN-10088', '90919-01216', 'Свеча зажигания', 'engine', 'NGK', 180000, 240, 'Алматы, центральный склад', 'Иридиевая свеча зажигания, комплект 1 шт.'),
('EN-10133', '17801-0T041', 'Воздушный фильтр двигателя', 'maintenance', 'Denso', 420000, 85, 'Астана, филиал', 'Фильтрующий элемент воздушного фильтра'),
('SU-20044', '48509-09370', 'Амортизатор передний, правый', 'suspension', 'KYB Excel-G', 2870000, 18, 'Алматы, центральный склад', 'Газомасляный амортизатор передней стойки'),
('SU-20099', '48761-02180', 'Рычаг подвески передний нижний', 'suspension', 'Febest', 1560000, 9, 'Алматы, центральный склад', 'Рычаг подвески в сборе с сайлентблоками'),
('BR-30011', '04465-06121', 'Колодки тормозные передние', 'brakes', 'Akebono', 1990000, 60, 'Алматы, центральный склад', 'Комплект передних тормозных колодок, 4 шт.'),
('BR-30076', '43512-06210', 'Тормозной диск передний', 'brakes', 'Zimmermann', 1740000, 32, 'Астана, филиал', 'Вентилируемый тормозной диск, 1 шт.'),
('MT-40015', '08880-10905', 'Моторное масло 5W-30, 4л', 'maintenance', 'Toyota Genuine', 1290000, 150, 'Алматы, центральный склад', 'Синтетическое моторное масло, канистра 4 литра'),
('MT-40027', '90915-YZZD4', 'Масляный фильтр', 'maintenance', 'Toyota Genuine', 320000, 300, 'Алматы, центральный склад', 'Оригинальный масляный фильтр'),
('EN-10201', '23670-09380', 'Форсунка топливная', 'engine', 'Denso', 4650000, 6, 'Алматы, центральный склад', 'Топливная форсунка common rail, оригинал');

-- link a couple of parts to vehicles for compatibility demo
INSERT INTO compatibility (part_id, vehicle_id, notes)
SELECT p.id, v.id, 'Проверено по VIN-каталогу'
FROM parts p, vehicles v
WHERE p.sku = 'MT-40027' AND v.make = 'Toyota';

INSERT INTO compatibility (part_id, vehicle_id, notes)
SELECT p.id, v.id, 'Проверено по VIN-каталогу'
FROM parts p, vehicles v
WHERE p.sku = 'BR-30011' AND v.make IN ('Toyota', 'Kia');
