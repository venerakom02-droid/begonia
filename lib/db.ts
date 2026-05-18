import { Pool } from "pg";

/**
 * Подключение к Timeweb PostgreSQL.
 *
 * Переменная окружения DATABASE_URL должна быть в формате:
 *   postgresql://USER:PASSWORD@HOST:PORT/DBNAME?sslmode=require
 *
 * Если DATABASE_URL не задана — экспортируется null. API-маршрут /api/order
 * сам корректно отработает этот случай (заявка пойдёт только в Telegram,
 * в логе появится предупреждение).
 *
 * Используем Pool, а не Client, потому что Next.js серверлесс/долгоживущие
 * процессы могут переиспользовать соединения между запросами.
 */

declare global {
  // eslint-disable-next-line no-var
  var __pgPool: Pool | null | undefined;
}

function buildPool(): Pool | null {
  const url = process.env.DATABASE_URL;
  if (!url) return null;

  // Timeweb выдаёт self-signed-сертификат → rejectUnauthorized: false.
  // Это безопасно, потому что трафик всё равно идёт по TLS внутри их
  // частной сети + БД доступна только по белому списку (App Platform).
  const needsSsl = /sslmode=require/i.test(url) || url.includes("timeweb");

  return new Pool({
    connectionString: url,
    ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}

export function getPool(): Pool | null {
  if (typeof globalThis.__pgPool === "undefined") {
    globalThis.__pgPool = buildPool();
  }
  return globalThis.__pgPool ?? null;
}

export interface OrderRow {
  name: string;
  phone: string;
  contact_method: string;
  contact_handle: string | null;
  products: string;
  city: string;
  address: string | null;
  comment: string | null;
}

export interface InsertOrderResult {
  ok: boolean;
  id?: number;
  error?: string;
}

export async function insertOrder(row: OrderRow): Promise<InsertOrderResult> {
  const pool = getPool();
  if (!pool) {
    return { ok: false, error: "DATABASE_URL is not configured" };
  }
  try {
    const res = await pool.query<{ id: number }>(
      `INSERT INTO orders
         (name, phone, contact_method, contact_handle,
          products, city, address, comment)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id`,
      [
        row.name,
        row.phone,
        row.contact_method,
        row.contact_handle,
        row.products,
        row.city,
        row.address,
        row.comment,
      ]
    );
    return { ok: true, id: res.rows[0]?.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function markOrderTgSent(
  id: number,
  attempts: number
): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  try {
    await pool.query(
      `UPDATE orders
         SET tg_sent = TRUE,
             tg_attempts = $2,
             tg_last_error = NULL
       WHERE id = $1`,
      [id, attempts]
    );
  } catch (err) {
    console.warn("[lib/db] markOrderTgSent failed:", err);
  }
}

export async function markOrderTgFailed(
  id: number,
  attempts: number,
  lastError: string
): Promise<void> {
  const pool = getPool();
  if (!pool) return;
  try {
    await pool.query(
      `UPDATE orders
         SET tg_attempts = $2,
             tg_last_error = $3
       WHERE id = $1`,
      [id, attempts, lastError.slice(0, 1000)]
    );
  } catch (err) {
    console.warn("[lib/db] markOrderTgFailed failed:", err);
  }
}
