-- ──────────────────────────────────────────────────────────────────────────
-- Таблица заявок с сайта (через /api/order).
-- Запустить один раз в Supabase → SQL Editor.
-- ──────────────────────────────────────────────────────────────────────────

create table if not exists public.orders (
  id              uuid primary key default gen_random_uuid(),
  created_at      timestamptz not null default now(),

  -- что пришло из формы
  name            text not null,
  phone           text not null,
  contact_method  text not null check (contact_method in ('telegram','whatsapp','max','phone')),
  contact_handle  text,
  products        text not null,
  city            text not null,
  address         text,
  comment         text,

  -- статус ведения
  status          text not null default 'new' check (status in ('new','in_progress','sent','done','cancelled')),
  notes           text,

  -- произошла ли отправка в Telegram (для отладки)
  tg_delivered    boolean not null default false
);

create index if not exists orders_created_at_idx  on public.orders (created_at desc);
create index if not exists orders_status_idx      on public.orders (status);

-- Включаем RLS. Записывать будет server через service_role (RLS обходится),
-- а читать — только аутентифицированные пользователи через политику ниже.
alter table public.orders enable row level security;

-- Политика: владелец проекта (любой авторизованный) видит все заявки.
-- Когда подключим админ-логин, можно усилить до конкретного email.
drop policy if exists "Authenticated can read orders" on public.orders;
create policy "Authenticated can read orders"
  on public.orders
  for select
  to authenticated
  using (true);

drop policy if exists "Authenticated can update orders" on public.orders;
create policy "Authenticated can update orders"
  on public.orders
  for update
  to authenticated
  using (true)
  with check (true);
