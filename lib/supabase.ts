import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase server-client.
 *
 * Использует service_role ключ — обходит RLS, нужен для записи заявок
 * на сервере (в /api/order). Никогда не отдавай этот ключ на фронт.
 *
 * Переменные окружения (Vercel → Project Settings → Environment Variables):
 *   NEXT_PUBLIC_SUPABASE_URL          — Project URL
 *   SUPABASE_SERVICE_ROLE_KEY         — service_role ключ (secret)
 *
 * Если переменные не настроены — getSupabaseAdmin() возвращает null,
 * и /api/order продолжает работать через Telegram, как раньше.
 */

let _adminClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient | null {
  if (_adminClient) return _adminClient;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    return null;
  }

  _adminClient = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return _adminClient;
}
