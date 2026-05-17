# Supabase для БегоНия Venus

Хранилище заявок с сайта. Сейчас сайт работает и без Supabase — если переменные окружения не настроены, заявки летят только в Telegram.

## Что настроить (один раз)

1. **Создать проект** на https://supabase.com (вход через GitHub)
   - Name: `begonia`
   - Database password: записать!
   - Region: ближайший к РФ (Frankfurt / East EU)

2. **Завести таблицу** `orders`
   - SQL Editor → New query → вставить содержимое `supabase/migrations/001_orders.sql` → Run

3. **Скопировать ключи** в Vercel
   - Supabase → Settings → API
   - В Vercel → Project → Settings → Environment Variables добавить:
     - `NEXT_PUBLIC_SUPABASE_URL` = Project URL
     - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = anon public key
     - `SUPABASE_SERVICE_ROLE_KEY` = service_role key (secret)
   - Redeploy

4. **Проверить** — отправить заявку с сайта, открыть Supabase → Table Editor → `orders`. Заявка должна появиться.

## Структура таблицы `orders`

| Колонка          | Тип         | Описание                                       |
|------------------|-------------|------------------------------------------------|
| `id`             | uuid        | Уникальный номер заявки (auto)                 |
| `created_at`     | timestamptz | Когда отправлена (auto)                        |
| `name`           | text        | Имя клиента                                    |
| `phone`          | text        | Телефон                                        |
| `contact_method` | text        | `telegram` / `whatsapp` / `max` / `phone`      |
| `contact_handle` | text        | Telegram/WhatsApp хэндл, если указан           |
| `products`       | text        | Какие сорта хочет                              |
| `city`           | text        | Город доставки                                 |
| `address`        | text        | Адрес (опционально)                            |
| `comment`        | text        | Комментарий                                    |
| `status`         | text        | `new` / `in_progress` / `sent` / `done` / `cancelled` |
| `notes`          | text        | Заметки владельца по заявке                    |
| `tg_delivered`   | boolean     | Удалось ли отправить в Telegram                |

## Безопасность

- На таблице включён **Row Level Security**.
- Запись идёт через **service_role key** на сервере (`/api/order`).
- Чтение/правка из браузера потребует авторизации через Supabase Auth — это сделаем в админке (M5, часть 2).
