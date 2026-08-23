# AutoParts Store

Полноценный демо-проект интернет-магазина автозапчастей: продающий фронтенд с
подбором по VIN, каталог с фильтрацией, корзина, а также готовый бэкенд
(Node/Express + PostgreSQL) с интеграцией Telegram Bot API для уведомлений о
заказах.

## Структура проекта

```
autoparts-store/
├── index.html              # Главная страница (Hero, VIN-виджет, каталог, формы)
├── css/
│   └── styles.css          # Дизайн-система: цвета, типографика, компоненты
├── js/
│   └── app.js               # Данные каталога, фильтрация, корзина, VIN-логика,
│                             # панель Dev Tools — работает автономно (без бэкенда)
└── server/                  # Бэкенд — Node.js / Express / PostgreSQL
    ├── schema.sql            # Схема БД: vehicles, parts, compatibility, orders...
    ├── server.js              # Точка входа Express-приложения
    ├── package.json
    ├── .env.example           # Шаблон переменных окружения
    └── api/
        ├── parts.js            # GET /api/parts — фильтр каталога
        ├── vin.js               # GET /api/vin/:vin — резолвинг VIN → авто + запчасти
        └── orders.js            # POST /api/orders, POST /api/orders/vin-request
                                   # (сохранение в БД + уведомление в Telegram)
```

## Быстрый старт (фронтенд)

Фронтенд полностью автономен и не требует сборки или сервера — все данные
каталога и логика подбора смоделированы прямо в `js/app.js` (слой
`Api.*`), с той же логикой фильтрации/VIN-резолвинга, что и на бэкенде.

```bash
# просто открыть index.html в браузере, либо поднять локальный http-сервер:
cd autoparts-store
python3 -m http.server 8080
# -> http://localhost:8080
```

Демо-VIN для проверки виджета (пропишите в поле VIN):
- `JTNBK46A003123456` → Toyota Camry
- `JTDBE1EA003654321` → Toyota Corolla
- `XWKB41E10J112233` → Kia Rio

## Запуск бэкенда (для продакшена)

1. Поднимите PostgreSQL и примените схему:
   ```bash
   createdb autoparts
   psql autoparts -f server/schema.sql
   ```
2. Настройте переменные окружения:
   ```bash
   cd server
   cp .env.example .env
   # укажите DATABASE_URL, TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID
   ```
3. Установите зависимости и запустите сервер:
   ```bash
   npm install
   npm start
   # API поднимется на http://localhost:4000
   ```
4. В `js/app.js` замените тела функций объекта `Api` на реальные
   `fetch('/api/...')` вызовы — структура запросов/ответов уже совпадает
   с эндпоинтами `server/api/*.js`.

## Telegram-уведомления

Создайте бота через [@BotFather](https://t.me/BotFather), получите
`TELEGRAM_BOT_TOKEN`, добавьте бота в чат/канал для уведомлений и узнайте
`TELEGRAM_CHAT_ID` (например через `@userinfobot` или метод `getUpdates`).
При каждом новом заказе или заявке на VIN-подбор сервер отправит сообщение
в этот чат.

## Панель Dev Tools / Архитектура

На сайте есть плавающая кнопка (шестерёнка, правый нижний угол) — открывает
панель с стеком технологий, схемой БД и списком API-эндпоинтов. Панель
предназначена для демонстрации архитектуры проекта заказчикам в портфолио.
