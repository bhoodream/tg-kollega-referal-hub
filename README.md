# Коллега³ — Telegram Referral Hub

Telegram Mini App: реферальный хаб IT-сообщества — соискатели и рефереры, вакансии,
заявки, профили. Работает внутри Telegram как мини-приложение бота.

Стек: Astro 7 (SSR) + React 19 + Tailwind 4, PostgreSQL 18 — приложение читает и
пишет в базу напрямую через SQL. Разворачивается одной командой
`docker compose up -d`.

## 1. Что нужно

- **Docker** с compose (проверено на Docker 29 / Compose v5; подойдёт любой свежий).
- **Node 22** — для скриптов настройки бота (шаг 3) и демо-данных (раздел 5); сервер сам живёт в контейнере.
  Нужен именно 22: на новее падают тесты (`happy-dom` + `vitest`), см. `.nvmrc`.
- **Бот из [@BotFather](https://t.me/BotFather)** — токен бота.
- **Чат-сообщество** (`TELEGRAM_CHAT_ID`) — доступ в хаб получают его активные участники.
- **Домен с HTTPS** — для продакшена: Telegram открывает мини-апп и шлёт вебхуки только
  по HTTPS. Для локальной пробы достаточно `http://localhost:8080` (вебхуки тогда не
  настраиваются).

## 2. Быстрый старт

```bash
git clone https://git.example.org/<owner>/tg-kollega-referal-hub.git kollega
cd kollega
cp .env.example .env
```

Заполните в `.env` минимум:

| Переменная | Чем заполнить |
|---|---|
| `POSTGRES_PASSWORD` | придумайте сильный пароль |
| `TELEGRAM_BOT_TOKEN` | токен из BotFather (шаг 3) |
| `TELEGRAM_CHAT_ID` | id чата-сообщества (см. шаг 3) |
| `TELEGRAM_WEBAPP_URL` | публичный HTTPS-адрес хаба (`http://localhost:8080` для локальной пробы) |
| `TELEGRAM_WEBHOOK_SECRET` | случайная строка из `A-Z a-z 0-9 _ -` |

Ссылка на резюме хранится в профиле как внешний `cv_url` (HTTPS). Хост ссылки
проверяется по allowlist `TR_ALLOWED_CV_HOSTS` (через запятую). Если переменная
пуста, используются распространённые хосты: `hh.ru`, `linkedin.com`, `habr.com`,
`superjob.ru`, `github.com`, `gitlab.com`, `drive.google.com`, `docs.google.com`,
`dropbox.com`, `notion.so`, `notion.site`, `disk.yandex.ru`, `rabota.ru`,
`zarplata.ru`, `getmatch.ru`. Поддомены разрешённого хоста тоже принимаются.
Ссылка с хостом вне списка не сохраняется и не открывается в интерфейсе.

Поднимите стек:

```bash
docker compose up -d
```

Одной командой поднимутся и настроятся: Postgres → миграции `0001–0011` (схема `tr_*`
и словари) → приложение (читает базу напрямую по SQL).

- Хаб: `http://localhost:8080` (или ваш `APP_PORT`)
- Повторный `docker compose up -d` безопасен: миграции пропускают уже применённое,
  приложение стартует только после готовности postgres и успешных миграций.

## 3. Настройка бота

1. **Создайте бота**: в Telegram напишите [@BotFather](https://t.me/BotFather) команду
   `/newbot`, получите токен вида `123456:ABC-DEF...` и положите его в `.env`
   (`TELEGRAM_BOT_TOKEN`), затем `docker compose up -d` ещё раз.

2. **Menu button** (кнопка, открывающая мини-апп из чата): у BotFather команда
   `/setmenubutton` → выберите бота → URL = ваш `TELEGRAM_WEBAPP_URL` (для продакшена —
   HTTPS-домен). Там же задайте название кнопки.

3. **`TELEGRAM_CHAT_ID` чата-сообщества.** Добавьте бота в чат, напишите что-нибудь
   в чат и на сервере выполните:

   ```bash
   npm ci
   npm run bot:chat-id
   ```

   Скрипт `scripts/getBotChatId.mjs` читает `TELEGRAM_BOT_TOKEN` из `.env`, вызывает
   `getUpdates` и печатает только `chat_id` (у супергруппы вид `-100…`). Положите
   значение в `.env`. `getUpdates` работает только пока вебхук не установлен или
   после `deleteWebhook`. Если вебхук уже стоит, сначала снимите его, получите
   `chat_id`, затем снова зарегистрируйте вебхук.

4. **Команды бота** (справка `/` в чате) и **вебхук** ставятся скриптами из репозитория.
   Скрипты читают `.env` и требуют установленных зависимостей:

   ```bash
   npm ci
   npm run register:bot-commands   # справочник команд бота
   npm run register:bot-webhook    # вебхук на $TELEGRAM_WEBAPP_URL/api/support/telegram-webhook
   ```

   Вебхук-скрипт требует `TELEGRAM_WEBHOOK_SECRET` только из символов `A-Za-z0-9_-`;
   флаг `--drop-pending` сбрасывает накопившиеся обновления. Telegram принимает вебхуки
   только по HTTPS и только на порты 443/80/88/8443 — для продакшена поставьте
   reverse proxy с TLS перед `APP_PORT`.

## 4. Первый вход в хаб

Доступ получают **участники чата-сообщества** (`TELEGRAM_CHAT_ID`):

1. Пользователь вступает в чат (если ещё не в нём).
2. Открывает мини-апп через menu button бота.
3. Приложение проверяет подпись `initData` токеном бота и запрашивает у Telegram
   статус участника (`getChatMember`); активный участник получает сессию,
   вышедший/кикнутый — отказ.

**Пустой справочник компаний.** На свежей установке `GET /api/dictionaries/companies`
отдаёт `[]`, а `POST /api/opportunities` без `companyId` отвечает
`400 «companyId and title are required»`. Заведите компанию до публикации первой
возможности:

```bash
curl -sS -X POST https://<ваш-домен>/api/dictionaries/companies \
  -H 'Content-Type: application/json' \
  -H "X-Telegram-Init-Data: <initData>" \
  -d '{"name": "Ваша компания"}'
```

## 5. Демо-данные

Скрипты `npm run seed:demo` и `npm run purge:demo` читают `.env` и пишут в Postgres
напрямую. Нужны установленные зависимости (`npm ci`) и доступ к базе:
`DATABASE_URL` либо набор `PGHOST`, `PGUSER`, `PGPASSWORD`, `PGDATABASE`
(при необходимости `PGPORT`). В `compose.yaml` порт Postgres наружу не опубликован —
укажите хост, с которого скрипт реально достучится до базы.

```bash
npm ci
npm run seed:demo                      # идемпотентный засев NPC (telegram_id 900000001…)
npm run seed:demo -- --reset-demo      # сначала очистить демо-диапазон, затем засеять
npm run purge:demo                     # dry-run: показать, что будет удалено
npm run purge:demo -- --execute        # удалить демо-диапазон telegram_id 900000001–900000099
```

## 6. Обновление и бэкап БД

Обновление:

```bash
git pull
docker compose up -d --build
```

Миграции накатываются автоматически одноразовым контейнером при старте; уже
применённые пропускаются. Код приложения пересобирается при `--build`.

Бэкап (логический дамп). Имя пользователя и база подставляются внутри
контейнера — значения берутся из `.env` стека, а не из переменных вашей
оболочки:

```bash
docker compose exec postgres sh -c 'pg_dump -U "${POSTGRES_USER:-hub}" "${POSTGRES_DB:-hub}"' > kollega-backup.sql
```

Восстановление в чистый volume (например, после `docker compose down -v`).
Сначала убедитесь, что дамп полный, — **до** удаления volume: в конце файла
должны быть строка «PostgreSQL database dump complete» и завершающий `\unrestrict`:

```bash
tail -n 10 kollega-backup.sql
```

Поднимите только postgres (`--wait` держит команду, пока база реально не готова
принимать подключения — на свежем volume это не мгновение) и залейте дамп
в пустую базу. Флаг `ON_ERROR_STOP=1` останавливает восстановление на первой
ошибке — не игнорируйте его вывод:

```bash
docker compose up -d --wait postgres
docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "${POSTGRES_USER:-hub}" "${POSTGRES_DB:-hub}" < /dev/stdin' < kollega-backup.sql
```

Накатите миграции одноразовым контейнером (`run --rm` завершается сам,
не цепляясь к долгоживущему postgres) и запустите приложение:

```bash
docker compose run --rm migrate
docker compose up -d
```

## 7. Troubleshooting

- **Webhook 401.** Telegram ответил 401 на `setWebhook` — неверный `TELEGRAM_BOT_TOKEN`.
  Если вебхук стоит, но апдейты не доходят — не совпадает `TELEGRAM_WEBHOOK_SECRET`
  (приложение молча отбрасывает апдейты с чужим секретом); пересмотрите значение,
  перезапустите `npm run register:bot-webhook` и `docker compose up -d`.

- **`Unauthorized` при `npm run register:*`.** Неверный `TELEGRAM_BOT_TOKEN` (или бот
  отозван в BotFather) — сверните токен и повторите.

- **Поменяли `POSTGRES_PASSWORD` в `.env`, а БД перестала подниматься.** Пароль
  postgres-контейнера применяется только при создании volume. На существующем volume
  смените его средствами Postgres (`ALTER USER`) либо пересоздайте volume:
  `docker compose down -v && docker compose up -d` (данные будут потеряны — сначала
  сделайте дамп, см. раздел 6).

- **Telegram недоступен без прокси** (сервер не открывает `api.telegram.org`):
  задайте `TELEGRAM_HTTPS_PROXY` (HTTP-прокси), например `http://vpn-proxy:10809` —
  приложение пустит через него только вызовы Bot API. Локально обычно оставляют пустым.
  Обратная ситуация — `ENOTFOUND vpn-proxy` в логах значит, что прокси прописан, а хост
  с этим именем не существует: очистите переменную.

- **`npm install` падает на npm 10** с `TypeError: ... edgesOut`. Известный баг арбориста
  npm 10 на этом дереве зависимостей: используйте `npm ci` (по закоммиченному
  `package-lock.json`) или обновите npm (`npm i -g npm@11`).

- **Порты заняты.** Поменяйте `APP_PORT` в `.env` и повторите
  `docker compose up -d`.

## Лицензия

См. [LICENSE](LICENSE) (Apache-2.0), [NOTICE](NOTICE) — состав компонентов и
[SECURITY.md](SECURITY.md) — модель доверия self-host.
