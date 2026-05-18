import { NextRequest, NextResponse } from "next/server";
import {
  insertOrder,
  markOrderTgFailed,
  markOrderTgSent,
} from "@/lib/db";

/**
 * POST /api/order
 *
 * Принимает форму предзаказа. Делает две вещи:
 *
 *   1) Сохраняет заявку в PostgreSQL (Timeweb, РФ — соответствие 152-ФЗ).
 *      Это первичный канал — если БД доступна, заявка точно не теряется.
 *
 *   2) Параллельно/после — шлёт сообщение в Telegram (личка владельца).
 *      Из-за нестабильности api.telegram.org из RU-ДЦ используется retry
 *      с таймаутом (см. sendTelegramWithRetry ниже). Статус доставки
 *      записывается обратно в БД (поля tg_sent / tg_attempts).
 *
 * Переменные окружения:
 *   DATABASE_URL        — postgres URL (Timeweb БД)
 *   TELEGRAM_BOT_TOKEN  — токен бота из @BotFather
 *   TELEGRAM_CHAT_ID    — числовой ID чата (личка владельца)
 *
 * Если DATABASE_URL не задан — продолжаем работать только через TG
 * (как было до M5). Если TELEGRAM_BOT_TOKEN не задан — заявка только
 * в БД (если та работает). Если оба не заданы — 200 с предупреждением.
 */

interface OrderPayload {
  name: string;
  phone: string;
  contactMethod: "telegram" | "whatsapp" | "max" | "phone";
  contactHandle?: string;
  products: string;
  city: string;
  address?: string;
  comment?: string;
}

const CONTACT_LABELS: Record<OrderPayload["contactMethod"], string> = {
  telegram: "Telegram",
  whatsapp: "WhatsApp",
  max: "Max",
  phone: "Звонок",
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatMessage(payload: OrderPayload): string {
  const lines: string[] = [];
  lines.push("🌿 <b>Новая заявка с сайта БегоНия Venus</b>");
  lines.push("");
  lines.push(`<b>Имя:</b> ${escapeHtml(payload.name)}`);
  lines.push(`<b>Телефон:</b> ${escapeHtml(payload.phone)}`);
  lines.push(`<b>Способ связи:</b> ${CONTACT_LABELS[payload.contactMethod]}`);
  if (payload.contactHandle) {
    lines.push(`<b>Контакт:</b> ${escapeHtml(payload.contactHandle)}`);
  }
  lines.push("");
  lines.push(`<b>Что хочет:</b>`);
  lines.push(escapeHtml(payload.products));
  lines.push("");
  lines.push(`<b>Город:</b> ${escapeHtml(payload.city)}`);
  if (payload.address) {
    lines.push(`<b>Адрес:</b> ${escapeHtml(payload.address)}`);
  }
  if (payload.comment) {
    lines.push("");
    lines.push(`<b>Комментарий:</b>`);
    lines.push(escapeHtml(payload.comment));
  }
  return lines.join("\n");
}

export async function POST(req: NextRequest) {
  let payload: OrderPayload;
  try {
    payload = (await req.json()) as OrderPayload;
  } catch {
    return NextResponse.json({ error: "Некорректный запрос" }, { status: 400 });
  }

  if (!payload.name || !payload.phone || !payload.products || !payload.city) {
    return NextResponse.json(
      { error: "Заполните имя, телефон, сорта и город" },
      { status: 400 }
    );
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  const message = formatMessage(payload);

  // 1) Сохраняем в БД (первичный канал — не теряется при сбое TG).
  const dbResult = await insertOrder({
    name: payload.name,
    phone: payload.phone,
    contact_method: payload.contactMethod,
    contact_handle: payload.contactHandle ?? null,
    products: payload.products,
    city: payload.city,
    address: payload.address ?? null,
    comment: payload.comment ?? null,
  });

  if (!dbResult.ok) {
    console.warn(
      `[api/order] DB insert failed: ${dbResult.error ?? "unknown"}. ` +
        `Заявка будет отправлена только в Telegram.`
    );
  }

  // 2) Шлём в Telegram (если есть конфиг). Если БД сохранила — даже
  //    провал TG не теряет заявку, владелец увидит её позже из БД.
  if (!token || !chatId) {
    console.warn(
      "[api/order] TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID не настроены. Заявка:\n" +
        message
    );
    if (dbResult.ok) {
      return NextResponse.json({ ok: true, warning: "telegram-not-configured" });
    }
    return NextResponse.json({ ok: true, warning: "telegram-and-db-not-configured" });
  }

  const tg = await sendTelegramWithRetry(token, chatId, message);

  if (dbResult.ok && dbResult.id) {
    if (tg.ok) {
      await markOrderTgSent(dbResult.id, tg.attempts);
    } else {
      await markOrderTgFailed(dbResult.id, tg.attempts, tg.lastError);
    }
  }

  if (tg.ok) {
    return NextResponse.json({ ok: true });
  }

  // TG упал. Если БД сохранила — заявка не потеряна, отвечаем клиенту 200,
  // чтобы он увидел подтверждение и не дёргал форму. Владелец позже
  // подтянет такие заявки из БД.
  if (dbResult.ok) {
    console.error(
      `[api/order] TG не доставил (БД сохранила, id=${dbResult.id}, ` +
        `попыток ${tg.attempts}):`,
      tg.lastError
    );
    return NextResponse.json({
      ok: true,
      warning: "telegram-failed-saved-to-db",
    });
  }

  // Совсем плохо — ни БД, ни TG. Логируем заявку полностью,
  // возвращаем 502 чтобы клиент попробовал ещё раз.
  console.error(
    `[api/order] И БД, и Telegram упали. Заявка:\n${message}\n` +
      `DB error: ${dbResult.error}\n` +
      `TG error: ${tg.lastError}`
  );
  return NextResponse.json(
    {
      error:
        "Не удалось сохранить заявку. Попробуйте ещё раз или напишите нам напрямую в Telegram.",
    },
    { status: 502 }
  );
}

type TgSendResult =
  | { ok: true; attempts: number }
  | { ok: false; attempts: number; lastError: string };

/**
 * Отправляет в Telegram с retry + timeout. Нужно потому что из RU-ДЦ (Timeweb, Москва)
 * api.telegram.org иногда отвечает с большой задержкой или временно не доступен.
 */
async function sendTelegramWithRetry(
  token: string,
  chatId: string,
  message: string,
  maxAttempts = 3,
  perAttemptTimeoutMs = 6000
): Promise<TgSendResult> {
  let lastError = "unknown";
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), perAttemptTimeoutMs);
    try {
      const tgRes = await fetch(
        `https://api.telegram.org/bot${token}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: chatId,
            text: message,
            parse_mode: "HTML",
            disable_web_page_preview: true,
          }),
          signal: ctrl.signal,
        }
      );
      clearTimeout(timer);

      if (tgRes.ok) return { ok: true, attempts: attempt };

      const body = await tgRes.text().catch(() => "<no body>");
      lastError = `HTTP ${tgRes.status}: ${body}`;
      console.warn(`[api/order] TG attempt ${attempt} failed: ${lastError}`);
    } catch (err) {
      clearTimeout(timer);
      lastError = err instanceof Error ? err.message : String(err);
      console.warn(`[api/order] TG attempt ${attempt} threw: ${lastError}`);
    }

    if (attempt < maxAttempts) {
      await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
  return { ok: false, attempts: maxAttempts, lastError };
}
