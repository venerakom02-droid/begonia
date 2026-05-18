-- M5 · Хранение заявок: таблица orders.
-- Раскатывается вручную (или через любой SQL-клиент) на Timeweb PostgreSQL,
-- который размещён в РФ-датацентре (соответствие 152-ФЗ).

CREATE TABLE IF NOT EXISTS orders (
  id              BIGSERIAL PRIMARY KEY,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  name            TEXT NOT NULL,
  phone           TEXT NOT NULL,
  contact_method  TEXT NOT NULL,
  contact_handle  TEXT,
  products        TEXT NOT NULL,
  city            TEXT NOT NULL,
  address         TEXT,
  comment         TEXT,
  -- Статус отправки в Telegram (для retry/мониторинга):
  tg_sent         BOOLEAN NOT NULL DEFAULT FALSE,
  tg_attempts     INTEGER NOT NULL DEFAULT 0,
  tg_last_error   TEXT
);

CREATE INDEX IF NOT EXISTS idx_orders_created_at
  ON orders (created_at DESC);

-- Частичный индекс для быстрого поиска недоставленных заявок
-- (на случай если позже сделаем background worker / cron):
CREATE INDEX IF NOT EXISTS idx_orders_tg_pending
  ON orders (created_at)
  WHERE tg_sent = FALSE;
