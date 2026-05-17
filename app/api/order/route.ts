import { NextRequest, NextResponse } from "next/server";

/**
 * POST /api/order
 *
 * Принимает форму предзаказа и пересылает её в Telegram
 * через бота. Для работы нужны переменные окружения:
 *
 *   TELEGRAM_BOT_TOKEN  — токен бота из @BotFather
 *   TELEGRAM_CHAT_ID    — числовой ID чата (личка владельца)
 *
 * Без них API всё равно отвечает 200, чтобы клиент видел подтверждение,
 * но в логи Vercel падает предупреждение. Заявка тогда теряется —
 * настройте переменные в Vercel: Project Settings → Environment Variables.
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

  if (!token || !chatId) {
    console.warn(
      "[api/order] TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID не настроены. Заявка:\n" +
        message
    );
    return NextResponse.json({ ok: true, warning: "telegram-not-configured" });
  }

  const result = await sendTelegramWithRetry(token, chatId, message);
  if (result.ok) {
    return NextResponse.json({ ok: true });
  }

  console.error(
    `[api/order] Telegram не ответил за ${result.attempts} попыток. Заявка:\n${message}`,
    result.lastError
  );
  return NextResponse.json(
    {
      error:
        "Не удалось доставить заявку в Telegram. Попробуйте еще раз или напишите нам напрямую в Telegram.",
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
