# Security Policy

## Reporting a vulnerability

Please do NOT open a public issue for security reports.
Contact the maintainers directly (see the repository admin contacts on Gitea) —
we will respond and fix before any public disclosure.

## Self-host trust model (important limitation)

This project ships a single-tenant self-host stack (`compose.yaml`):

- **One Postgres superuser, created from env.** The stack runs a single
  Postgres instance whose database, user and password come from `POSTGRES_*`
  in `.env` (the postgres container creates them on first start; re-runs never
  create a second one). There are no additional app users or scoped service
  accounts: whoever holds these credentials has full rights over the data.
- **The app talks to Postgres directly over SQL.** There is no admin panel or
  middleware layer in the stack; every query runs with the `POSTGRES_USER`
  credentials passed as libpq fields (`PG*`). Roles and permissions are not
  provisioned for self-host. Postgres has no published port in `compose.yaml` —
  do not expose it to the public internet; reach it via SSH tunnel or VPN.
- **Anyone who can reach the app can only do what the Telegram initData
  membership check allows**: the app verifies the Telegram user is an active
  member of the configured chat before issuing a session.

## What this means in practice

1. Fill `.env` with a strong, unique value (`openssl rand -base64 32`) for
   `POSTGRES_PASSWORD`.
2. Never commit your `.env`; secrets come from the environment only.
3. Treat the published `APP_PORT` as the only public surface. Postgres must
   stay off the public internet.
4. Telegram bot token and chat id (`TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`)
   define who can log in — rotating the bot token revokes all app sessions.
