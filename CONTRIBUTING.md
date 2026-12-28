# Contributing

Спасибо за интерес к «Коллега³». Ниже — как собрать проект, прогнать проверки
и прислать изменения.

## Окружение

- Node **22** (зафиксирован в `.nvmrc` и `engines.node`; на других мажорах падают тесты).
- npm 10/11 с закоммиченным `package-lock.json` (pnpm и yarn не используются).
- Docker с compose — для полного self-host-стека.

## Сборка и проверки

```bash
npm ci                # установка строго по package-lock.json
npm run dev           # astro dev на порту 4324 (нужен заполненный .env)
npm run build         # astro build → dist/
npm test              # vitest run
npm run type-check    # tsc --noEmit
```

Полный self-host стек — см. [README](README.md):
`cp .env.example .env`, заполнить, `docker compose up -d`.

## Как присылать изменения

1. Ветка от `main` с осмысленным именем (`feat/...`, `fix/...`, `docs/...`).
2. Коммиты — по [Conventional Commits](https://www.conventionalcommits.org/):
   `feat(db):`, `fix(app):`, `chore(compose):`, `docs(readme):` — как в истории репозитория.
3. Перед MR: `npm test` и `npm run type-check` зелёные.
4. Открывайте MR в `main` в Gitea-репозитории; изменения принимаются через ревью.
5. Не коммитьте `.env`, токены и ключи — секреты только через переменные окружения.
   Проверяйте дифф перед пушем.

## Лицензия

Отправляя изменения, вы соглашаетесь лицензировать их под
[Apache-2.0](LICENSE), как и остальной проект.
