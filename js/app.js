/**
 * AutoParts Store — frontend application
 * ---------------------------------------------------------------------------
 * This is a self-contained demo build: DATA below stands in for the
 * PostgreSQL tables defined in /server/schema.sql, and the functions in the
 * "API SIMULATION LAYER" section mirror exactly what /server/api/*.js do
 * server-side (same filtering rules, same VIN WMI/VDS matching logic), so
 * wiring this UI to the real Express API later is a drop-in swap: replace
 * the body of each function in that layer with a `fetch('/api/...')` call.
 * ---------------------------------------------------------------------------
 */
(function () {
  'use strict';

  /* ===========================================================================
     DATA (mirrors schema.sql seed data)
     =========================================================================== */
  const CATEGORIES = [
    { id: 'engine', name: 'Двигатель', desc: 'Поршни, форсунки, свечи', icon: 'M6 3h9v4H6zM6 7v14h9V7M9 11h3M9 15h3' },
    { id: 'suspension', name: 'Подвеска', desc: 'Амортизаторы, рычаги', icon: 'M4 12h4l3-8 4 16 3-8h4' },
    { id: 'brakes', name: 'Тормоза', desc: 'Колодки, диски', icon: 'M12 2a10 10 0 1 0 .001 0M12 7a5 5 0 1 0 .001 0' },
    { id: 'maintenance', name: 'ТО и фильтры', desc: 'Масла, фильтры, свечи', icon: 'M10 2v6l-4 4v10h12V12l-4-4V2z' },
  ];

  const VEHICLES = [
    { id: 'v1', make: 'Toyota', model: 'Camry', yearFrom: 2018, yearTo: 2023, engines: [{ code: '2AR-FE', label: '2.5 MPI 181 л.с.' }], vinWmi: 'JTN', vinVds: 'BK46A0' },
    { id: 'v2', make: 'Toyota', model: 'Corolla', yearFrom: 2019, yearTo: 2024, engines: [{ code: 'M20A-FKS', label: '2.0 Dual VVT-i 152 л.с.' }], vinWmi: 'JTD', vinVds: 'BE1EA0' },
    { id: 'v3', make: 'Kia', model: 'Rio', yearFrom: 2017, yearTo: 2023, engines: [{ code: 'G4FA', label: '1.4 MPI 100 л.с.' }], vinWmi: 'XWK', vinVds: 'B41E10' },
    { id: 'v4', make: 'Hyundai', model: 'Tucson', yearFrom: 2018, yearTo: 2024, engines: [{ code: 'G4NA', label: '2.0 MPI 156 л.с.' }], vinWmi: 'KMH', vinVds: 'JU2M10' },
    { id: 'v5', make: 'Volkswagen', model: 'Polo', yearFrom: 2016, yearTo: 2022, engines: [{ code: 'CFNA', label: '1.6 MPI 105 л.с.' }], vinWmi: 'WVW', vinVds: 'ZZZ6RA' },
    { id: 'v6', make: 'Chevrolet', model: 'Cruze', yearFrom: 2015, yearTo: 2019, engines: [{ code: 'F16D4', label: '1.6 MPI 109 л.с.' }], vinWmi: 'XUF', vinVds: 'JF69B0' },
  ];

  const PARTS = [
    { id: 'p1', sku: 'EN-10021', oem: '13070-0H010', name: 'Комплект поршневых колец', category: 'engine', brand: 'Toyota Genuine', price: 34900, stock: 12, warehouse: 'Алматы, центральный склад', compatVehicleIds: ['v1'] },
    { id: 'p2', sku: 'EN-10088', oem: '90919-01216', name: 'Свеча зажигания NGK Iridium', category: 'engine', brand: 'NGK', price: 1800, stock: 240, warehouse: 'Алматы, центральный склад', compatVehicleIds: ['v1', 'v2', 'v3'] },
    { id: 'p3', sku: 'EN-10133', oem: '17801-0T041', name: 'Воздушный фильтр двигателя', category: 'maintenance', brand: 'Denso', price: 4200, stock: 85, warehouse: 'Астана, филиал', compatVehicleIds: ['v1', 'v2'] },
    { id: 'p4', sku: 'SU-20044', oem: '48509-09370', name: 'Амортизатор передний, правый', category: 'suspension', brand: 'KYB Excel-G', price: 28700, stock: 18, warehouse: 'Алматы, центральный склад', compatVehicleIds: ['v1', 'v2'] },
    { id: 'p5', sku: 'SU-20099', oem: '48761-02180', name: 'Рычаг подвески передний нижний', category: 'suspension', brand: 'Febest', price: 15600, stock: 9, warehouse: 'Алматы, центральный склад', compatVehicleIds: ['v3', 'v4'] },
    { id: 'p6', sku: 'BR-30011', oem: '04465-06121', name: 'Колодки тормозные передние', category: 'brakes', brand: 'Akebono', price: 19900, stock: 60, warehouse: 'Алматы, центральный склад', compatVehicleIds: ['v1', 'v3'] },
    { id: 'p7', sku: 'BR-30076', oem: '43512-06210', name: 'Тормозной диск передний', category: 'brakes', brand: 'Zimmermann', price: 17400, stock: 32, warehouse: 'Астана, филиал', compatVehicleIds: ['v4', 'v5'] },
    { id: 'p8', sku: 'MT-40015', oem: '08880-10905', name: 'Моторное масло 5W-30, 4л', category: 'maintenance', brand: 'Toyota Genuine', price: 12900, stock: 150, warehouse: 'Алматы, центральный склад', compatVehicleIds: ['v1', 'v2'] },
    { id: 'p9', sku: 'MT-40027', oem: '90915-YZZD4', name: 'Масляный фильтр', category: 'maintenance', brand: 'Toyota Genuine', price: 3200, stock: 300, warehouse: 'Алматы, центральный склад', compatVehicleIds: ['v1', 'v2'] },
    { id: 'p10', sku: 'EN-10201', oem: '23670-09380', name: 'Форсунка топливная Common Rail', category: 'engine', brand: 'Denso', price: 46500, stock: 6, warehouse: 'Алматы, центральный склад', compatVehicleIds: ['v4'] },
    { id: 'p11', sku: 'SU-20112', oem: '54613-2K200', name: 'Стойка стабилизатора передняя', category: 'suspension', brand: 'Febest', price: 8900, stock: 0, warehouse: 'Астана, филиал', compatVehicleIds: ['v3', 'v6'] },
    { id: 'p12', sku: 'BR-30140', oem: '58411-2KA10', name: 'Колодки тормозные задние', category: 'brakes', brand: 'Bosch', price: 15400, stock: 44, warehouse: 'Алматы, центральный склад', compatVehicleIds: ['v3', 'v4', 'v6'] },
    { id: 'p13', sku: 'MT-40088', oem: '96182780', name: 'Фильтр салона угольный', category: 'maintenance', brand: 'Bosch', price: 5600, stock: 120, warehouse: 'Алматы, центральный склад', compatVehicleIds: ['v6'] },
    { id: 'p14', sku: 'EN-10305', oem: '06H109119', name: 'Ремень ГРМ, комплект', category: 'engine', brand: 'Gates', price: 22300, stock: 15, warehouse: 'Астана, филиал', compatVehicleIds: ['v5'] },
    { id: 'p15', sku: 'SU-20180', oem: '546501R000', name: 'Сайлентблок рычага задний', category: 'suspension', brand: 'RBI', price: 4300, stock: 55, warehouse: 'Алматы, центральный склад', compatVehicleIds: ['v3'] },
    { id: 'p16', sku: 'BR-30201', oem: '1K0611791', name: 'Суппорт тормозной передний', category: 'brakes', brand: 'ATE', price: 38900, stock: 4, warehouse: 'Алматы, центральный склад', compatVehicleIds: ['v5'] },
  ];

  const fmtPrice = (v) => `${v.toLocaleString('ru-RU')} ₸`;

  /* ===========================================================================
     API SIMULATION LAYER
     Mirrors GET /api/parts, GET /api/vin/:vin, POST /api/orders,
     POST /api/orders/vin-request from /server/api/*.js.
     Swap these bodies for fetch() calls to go live against the real backend.
     =========================================================================== */
  const Api = {
    listParts({ category, brand, q, vehicleId, inStock, sort } = {}) {
      let items = PARTS.slice();
      if (category) items = items.filter((p) => p.category === category);
      if (brand) items = items.filter((p) => p.brand === brand);
      if (vehicleId) items = items.filter((p) => p.compatVehicleIds.includes(vehicleId));
      if (inStock) items = items.filter((p) => p.stock > 0);
      if (q) {
        const needle = q.trim().toLowerCase();
        items = items.filter(
          (p) =>
            p.name.toLowerCase().includes(needle) ||
            p.sku.toLowerCase().includes(needle) ||
            p.oem.toLowerCase().includes(needle)
        );
      }
      if (sort === 'price_asc') items.sort((a, b) => a.price - b.price);
      else if (sort === 'price_desc') items.sort((a, b) => b.price - a.price);
      else items.sort((a, b) => a.name.localeCompare(b.name, 'ru'));
      return { items, total: items.length };
    },

    resolveVin(vin) {
      const clean = vin.trim().toUpperCase();
      if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(clean)) {
        return { error: 'Некорректный VIN. Ожидается 17 символов (без I, O, Q).' };
      }
      const wmi = clean.slice(0, 3);
      const vds = clean.slice(3, 9);
      const vehicle = VEHICLES.find((v) => v.vinWmi === wmi && v.vinVds === vds);
      if (!vehicle) {
        return { error: 'Не удалось распознать автомобиль по этому VIN. Оставьте заявку — менеджер подберёт запчасти вручную.' };
      }
      const parts = PARTS.filter((p) => p.compatVehicleIds.includes(vehicle.id));
      return { vin: clean, vehicle, parts };
    },

    submitOrder(payload) {
      // In production: POST /api/orders -> INSERT INTO orders/order_items, decrement stock, notify Telegram
      const orderNumber = `AP-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
      console.log('[Api.submitOrder] payload sent to POST /api/orders:', payload, '-> order', orderNumber);
      return { orderNumber };
    },

    submitVinRequest(payload) {
      // In production: POST /api/orders/vin-request -> INSERT INTO vin_requests, notify Telegram
      console.log('[Api.submitVinRequest] payload sent to POST /api/orders/vin-request:', payload);
      return { ok: true };
    },
  };

  /* Example demo VINs a visitor can paste into the VIN field to see a real match: */
  const DEMO_VINS = {
    'JTNBK46A003123456': 'Toyota Camry',
    'JTDBE1EA003654321': 'Toyota Corolla',
    'XWKB41E10J112233': 'Kia Rio',
  };

  /* ===========================================================================
     STATE
     =========================================================================== */
  const state = {
    filters: { category: '', brand: '', q: '', inStock: false, sort: 'name', vehicleId: '' },
    cart: [], // [{ partId, quantity }]
  };

  /* ===========================================================================
     RENDER: category strip
     =========================================================================== */
  const catStrip = document.getElementById('cat-strip');
  function renderCategories() {
    catStrip.innerHTML = CATEGORIES.map(
      (c) => `
      <button class="cat-card ${state.filters.category === c.id ? 'active' : ''}" data-cat="${c.id}">
        <span class="cat-card__icon"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="${c.icon}"/></svg></span>
        <h4>${c.name}</h4>
        <span>${c.desc}</span>
      </button>`
    ).join('');
    catStrip.querySelectorAll('.cat-card').forEach((btn) => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.cat;
        state.filters.category = state.filters.category === cat ? '' : cat;
        renderCategories();
        renderProducts();
      });
    });
  }

  /* ===========================================================================
     RENDER: brand filter options
     =========================================================================== */
  const brandFilter = document.getElementById('brand-filter');
  function renderBrandOptions() {
    const brands = [...new Set(PARTS.map((p) => p.brand))].sort((a, b) => a.localeCompare(b, 'ru'));
    brandFilter.innerHTML =
      '<option value="">Все бренды</option>' + brands.map((b) => `<option value="${b}">${b}</option>`).join('');
  }

  /* ===========================================================================
     RENDER: product grid
     =========================================================================== */
  const productGrid = document.getElementById('product-grid');
  const resultsCount = document.getElementById('results-count');

  function stockBadge(stock) {
    if (stock === 0) return { dot: 'dot--out', text: 'Нет в наличии' };
    if (stock < 10) return { dot: 'dot--low', text: `Осталось ${stock} шт.` };
    return { dot: 'dot--ok', text: 'В наличии' };
  }

  function renderProducts() {
    const { items, total } = Api.listParts(state.filters);
    resultsCount.textContent = `${total} ${pluralize(total, 'товар', 'товара', 'товаров')}`;

    if (!items.length) {
      productGrid.innerHTML = `
        <div class="empty-state">
          <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <p>Ничего не найдено. Попробуйте изменить фильтры или поиск.</p>
        </div>`;
      return;
    }

    productGrid.innerHTML = items
      .map((p) => {
        const badge = stockBadge(p.stock);
        return `
        <article class="product-card">
          <div class="product-card__media">
            <span class="product-card__badge">${CATEGORIES.find((c) => c.id === p.category)?.name || p.category}</span>
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>
          </div>
          <div class="product-card__body">
            <span class="product-card__brand">${p.brand}</span>
            <div class="product-card__name">${p.name}</div>
            <div class="product-card__sku">Арт. ${p.sku} · OEM ${p.oem}</div>
            <div class="product-card__stock"><span class="dot ${badge.dot}"></span>${badge.text}</div>
            <div class="product-card__footer">
              <div class="price">${fmtPrice(p.price)}<br><small>${p.warehouse}</small></div>
              <button class="add-btn" data-add="${p.id}" ${p.stock === 0 ? 'disabled' : ''} aria-label="В корзину">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>
              </button>
            </div>
          </div>
        </article>`;
      })
      .join('');

    productGrid.querySelectorAll('[data-add]').forEach((btn) => {
      btn.addEventListener('click', () => addToCart(btn.dataset.add));
    });
  }

  function pluralize(n, one, few, many) {
    const mod10 = n % 10, mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if ([2, 3, 4].includes(mod10) && ![12, 13, 14].includes(mod100)) return few;
    return many;
  }

  /* ===========================================================================
     CATALOG TOOLBAR
     =========================================================================== */
  document.getElementById('search-input').addEventListener('input', (e) => {
    state.filters.q = e.target.value;
    renderProducts();
  });
  brandFilter.addEventListener('change', (e) => {
    state.filters.brand = e.target.value;
    renderProducts();
  });
  document.getElementById('sort-select').addEventListener('change', (e) => {
    state.filters.sort = e.target.value;
    renderProducts();
  });
  document.getElementById('stock-filter').addEventListener('change', (e) => {
    state.filters.inStock = e.target.checked;
    renderProducts();
  });
  document.querySelectorAll('[data-cat-link]').forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      state.filters.category = a.dataset.catLink;
      renderCategories();
      renderProducts();
      document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
    });
  });

  /* ===========================================================================
     CART
     =========================================================================== */
  const cartToggle = document.getElementById('cart-toggle');
  const cartClose = document.getElementById('cart-close');
  const cartDrawer = document.getElementById('cart-drawer');
  const overlay = document.getElementById('overlay');
  const cartBody = document.getElementById('cart-body');
  const cartCount = document.getElementById('cart-count');
  const cartTotalEl = document.getElementById('cart-total');
  const checkoutBtn = document.getElementById('checkout-btn');

  function openDrawer(el) {
    el.classList.add('show');
    overlay.classList.add('show');
  }
  function closeDrawers() {
    cartDrawer.classList.remove('show');
    devtoolsPanel.classList.remove('show');
    overlay.classList.remove('show');
  }
  cartToggle.addEventListener('click', () => openDrawer(cartDrawer));
  cartClose.addEventListener('click', closeDrawers);
  overlay.addEventListener('click', closeDrawers);

  function addToCart(partId) {
    const part = PARTS.find((p) => p.id === partId);
    if (!part || part.stock === 0) return;
    const existing = state.cart.find((i) => i.partId === partId);
    if (existing) {
      if (existing.quantity < part.stock) existing.quantity += 1;
    } else {
      state.cart.push({ partId, quantity: 1 });
    }
    renderCart();
    showToast(`«${part.name}» добавлен в корзину`);
    openDrawer(cartDrawer);
  }

  function changeQty(partId, delta) {
    const item = state.cart.find((i) => i.partId === partId);
    const part = PARTS.find((p) => p.id === partId);
    if (!item) return;
    item.quantity += delta;
    if (item.quantity > part.stock) item.quantity = part.stock;
    if (item.quantity <= 0) {
      state.cart = state.cart.filter((i) => i.partId !== partId);
    }
    renderCart();
  }

  function removeFromCart(partId) {
    state.cart = state.cart.filter((i) => i.partId !== partId);
    renderCart();
  }

  function renderCart() {
    const totalItems = state.cart.reduce((sum, i) => sum + i.quantity, 0);
    cartCount.textContent = totalItems;

    if (!state.cart.length) {
      cartBody.innerHTML = '<div class="drawer__empty" id="cart-empty">Корзина пуста. Добавьте запчасти из каталога.</div>';
      cartTotalEl.textContent = fmtPrice(0);
      checkoutBtn.disabled = true;
      return;
    }

    let total = 0;
    cartBody.innerHTML = state.cart
      .map((item) => {
        const part = PARTS.find((p) => p.id === item.partId);
        const lineTotal = part.price * item.quantity;
        total += lineTotal;
        return `
        <div class="cart-item">
          <div class="cart-item__media"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></div>
          <div class="cart-item__info">
            <div class="cart-item__name">${part.name}</div>
            <div class="cart-item__sku">${part.sku}</div>
            <div class="qty-control">
              <button data-qty-minus="${part.id}" aria-label="Уменьшить">−</button>
              <span>${item.quantity}</span>
              <button data-qty-plus="${part.id}" aria-label="Увеличить">+</button>
            </div>
          </div>
          <div class="cart-item__price">
            <b>${fmtPrice(lineTotal)}</b>
            <button class="remove-link" data-remove="${part.id}">Удалить</button>
          </div>
        </div>`;
      })
      .join('');

    cartTotalEl.textContent = fmtPrice(total);
    checkoutBtn.disabled = false;

    cartBody.querySelectorAll('[data-qty-plus]').forEach((b) => b.addEventListener('click', () => changeQty(b.dataset.qtyPlus, 1)));
    cartBody.querySelectorAll('[data-qty-minus]').forEach((b) => b.addEventListener('click', () => changeQty(b.dataset.qtyMinus, -1)));
    cartBody.querySelectorAll('[data-remove]').forEach((b) => b.addEventListener('click', () => removeFromCart(b.dataset.remove)));
  }

  checkoutBtn.addEventListener('click', () => {
    if (!state.cart.length) return;
    const payload = {
      customerName: 'Гость сайта',
      phone: '+7 700 000 00 00',
      items: state.cart.map((i) => ({ partId: i.partId, quantity: i.quantity })),
    };
    const result = Api.submitOrder(payload);
    showToast(`Заказ ${result.orderNumber} оформлен! Менеджер свяжется с вами.`);
    state.cart = [];
    renderCart();
    closeDrawers();
  });

  /* ===========================================================================
     VIN / SELECTOR WIDGET
     =========================================================================== */
  const tabs = document.querySelectorAll('.vin-widget__tab');
  const panels = document.querySelectorAll('.vin-widget__panel');
  tabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      tabs.forEach((t) => { t.classList.remove('active'); t.setAttribute('aria-selected', 'false'); });
      panels.forEach((p) => p.classList.remove('active'));
      tab.classList.add('active');
      tab.setAttribute('aria-selected', 'true');
      document.querySelector(`.vin-widget__panel[data-panel="${tab.dataset.tab}"]`).classList.add('active');
    });
  });

  const selMake = document.getElementById('sel-make');
  const selModel = document.getElementById('sel-model');
  const selYear = document.getElementById('sel-year');
  const selEngine = document.getElementById('sel-engine');
  const selectorResult = document.getElementById('selector-result');

  function initMakeOptions() {
    const makes = [...new Set(VEHICLES.map((v) => v.make))].sort();
    selMake.innerHTML = '<option value="">Выберите марку</option>' + makes.map((m) => `<option value="${m}">${m}</option>`).join('');
  }
  initMakeOptions();

  selMake.addEventListener('change', () => {
    const make = selMake.value;
    if (!make) {
      resetSelect(selModel, 'Сначала марку');
      resetSelect(selYear, 'Сначала модель');
      resetSelect(selEngine, 'Сначала год');
      return;
    }
    const models = [...new Set(VEHICLES.filter((v) => v.make === make).map((v) => v.model))];
    selModel.innerHTML = '<option value="">Выберите модель</option>' + models.map((m) => `<option value="${m}">${m}</option>`).join('');
    selModel.disabled = false;
    resetSelect(selYear, 'Сначала модель');
    resetSelect(selEngine, 'Сначала год');
  });

  selModel.addEventListener('change', () => {
    const make = selMake.value, model = selModel.value;
    if (!model) { resetSelect(selYear, 'Сначала модель'); resetSelect(selEngine, 'Сначала год'); return; }
    const vehicle = VEHICLES.find((v) => v.make === make && v.model === model);
    const years = [];
    for (let y = vehicle.yearTo; y >= vehicle.yearFrom; y--) years.push(y);
    selYear.innerHTML = '<option value="">Выберите год</option>' + years.map((y) => `<option value="${y}">${y}</option>`).join('');
    selYear.disabled = false;
    resetSelect(selEngine, 'Сначала год');
  });

  selYear.addEventListener('change', () => {
    const make = selMake.value, model = selModel.value;
    if (!selYear.value) { resetSelect(selEngine, 'Сначала год'); return; }
    const vehicle = VEHICLES.find((v) => v.make === make && v.model === model);
    selEngine.innerHTML = '<option value="">Выберите двигатель</option>' + vehicle.engines.map((e) => `<option value="${e.code}">${e.label}</option>`).join('');
    selEngine.disabled = false;
  });

  function resetSelect(select, placeholder) {
    select.innerHTML = `<option value="">${placeholder}</option>`;
    select.disabled = true;
  }

  document.getElementById('selector-submit').addEventListener('click', () => {
    const make = selMake.value, model = selModel.value, year = selYear.value, engine = selEngine.value;
    if (!make || !model || !year || !engine) {
      selectorResult.className = 'vin-result show err';
      selectorResult.innerHTML = 'Заполните все поля: марка, модель, год и двигатель.';
      return;
    }
    const vehicle = VEHICLES.find((v) => v.make === make && v.model === model);
    state.filters.vehicleId = vehicle.id;
    state.filters.category = '';
    const { total } = Api.listParts(state.filters);
    selectorResult.className = 'vin-result show ok';
    selectorResult.innerHTML = `<b>${make} ${model} (${year}), ${engine}</b><br>Найдено ${total} ${pluralize(total, 'подходящая деталь', 'подходящие детали', 'подходящих деталей')}. Каталог обновлён ниже ↓`;
    renderCategories();
    renderProducts();
    document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
  });

  const vinInput = document.getElementById('vin-input');
  const vinError = document.getElementById('vin-error');
  const vinResult = document.getElementById('vin-result');

  vinInput.addEventListener('input', () => {
    vinInput.value = vinInput.value.toUpperCase().replace(/[IOQ]/g, '');
    vinError.textContent = '';
  });

  document.getElementById('vin-submit').addEventListener('click', () => {
    const vin = vinInput.value.trim();
    if (vin.length !== 17) {
      vinError.textContent = `VIN должен содержать 17 символов (сейчас ${vin.length}).`;
      vinResult.classList.remove('show');
      return;
    }
    const res = Api.resolveVin(vin);
    if (res.error) {
      vinResult.className = 'vin-result show err';
      vinResult.innerHTML = res.error;
      return;
    }
    state.filters.vehicleId = res.vehicle.id;
    state.filters.category = '';
    vinResult.className = 'vin-result show ok';
    vinResult.innerHTML = `<b>${res.vehicle.make} ${res.vehicle.model}</b>, ${res.vehicle.engines[0].label}<br>Найдено ${res.parts.length} совместимых деталей. Каталог обновлён ниже ↓`;
    renderCategories();
    renderProducts();
    document.getElementById('catalog').scrollIntoView({ behavior: 'smooth' });
  });

  /* ===========================================================================
     LEAD FORM ("Заявка на VIN-подбор") — with validation
     =========================================================================== */
  const leadForm = document.getElementById('lead-form');
  const leadFields = document.getElementById('lead-form-fields');
  const leadSuccess = document.getElementById('lead-success');

  function setFieldError(id, message) {
    const el = leadForm.querySelector(`[data-error-for="${id}"]`);
    if (el) el.textContent = message || '';
  }

  function validateLeadForm() {
    let valid = true;
    const vin = document.getElementById('lead-vin').value.trim().toUpperCase();
    const name = document.getElementById('lead-name').value.trim();
    const phone = document.getElementById('lead-phone').value.trim();

    if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(vin)) {
      setFieldError('lead-vin', 'VIN должен содержать 17 символов (без I, O, Q).');
      valid = false;
    } else setFieldError('lead-vin', '');

    if (name.length < 2) {
      setFieldError('lead-name', 'Введите имя (минимум 2 символа).');
      valid = false;
    } else setFieldError('lead-name', '');

    if (!/^\+?[0-9\s\-()]{7,20}$/.test(phone)) {
      setFieldError('lead-phone', 'Введите корректный номер телефона.');
      valid = false;
    } else setFieldError('lead-phone', '');

    return valid;
  }

  leadForm.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!validateLeadForm()) return;

    const payload = {
      vin: document.getElementById('lead-vin').value.trim().toUpperCase(),
      name: document.getElementById('lead-name').value.trim(),
      phone: document.getElementById('lead-phone').value.trim(),
      partNeeded: document.getElementById('lead-part').value.trim(),
      comment: document.getElementById('lead-comment').value.trim(),
    };
    Api.submitVinRequest(payload);

    leadFields.style.display = 'none';
    leadSuccess.classList.add('show');
    showToast('Заявка отправлена. Мы свяжемся с вами!');
  });

  /* ===========================================================================
     DEV TOOLS / ARCHITECTURE PANEL
     =========================================================================== */
  const devtoolsToggle = document.getElementById('devtools-toggle');
  const devtoolsClose = document.getElementById('devtools-close');
  const devtoolsPanel = document.getElementById('devtools-panel');
  const footerDevtoolsLink = document.getElementById('footer-devtools-link');

  devtoolsToggle.addEventListener('click', () => openDrawer(devtoolsPanel));
  devtoolsClose.addEventListener('click', closeDrawers);
  footerDevtoolsLink.addEventListener('click', (e) => {
    e.preventDefault();
    openDrawer(devtoolsPanel);
  });

  /* ===========================================================================
     TOAST
     =========================================================================== */
  let toastTimer = null;
  function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3200);
  }

  /* ===========================================================================
     INIT
     =========================================================================== */
  renderCategories();
  renderBrandOptions();
  renderProducts();
  renderCart();

  console.log('%cAutoParts Store demo build', 'color:#ff8a1e; font-weight:bold;');
  console.log('Попробуйте демо-VIN:', Object.keys(DEMO_VINS).join(', '));
})();
