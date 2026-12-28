# Публичный релиз: ранбук

Репозиторий становится публичным через **свежую чистую историю**: снимок
текущего дерева `main`, без приватной истории разработки. Приватная история
остаётся в архивной репе. Этот файл описывает шаги до flip; сам flip
выполняет **владелец**.

Не запускайте `git filter-repo` и не переписывайте историю текущей репы.

## (а) Снимок чистого дерева `main`

Цель — получить дерево без личных файлов, без `specs/`, без внутренних
хостов в документации и без секретов.

В приватной репе перед снапшотом проверьте дерево: `git archive` кладёт
tarball без `.git`, поэтому `git ls-files` в распакованном снимке недоступен.

```bash
git checkout main
git pull
git ls-files
```

`git ls-files` исходной репы не должен содержать удалённые в этом дереве
пути и не должен тащить `.env`.

Вариант 1 — архив файлов (без `.git`). После распаковки нужен новый git-репозиторий
с веткой `public-main` и первым коммитом — иначе `git push` из шага (б) завершится
ошибкой:

```bash
git checkout main
git pull
git archive --format=tar.gz --prefix=tg-kollega-referal-hub/ HEAD \
  > /tmp/tg-kollega-referal-hub-public.tar.gz
mkdir -p /tmp/tg-kollega-referal-hub-public
tar -xzf /tmp/tg-kollega-referal-hub-public.tar.gz \
  -C /tmp/tg-kollega-referal-hub-public
cd /tmp/tg-kollega-referal-hub-public/tg-kollega-referal-hub
git init
git checkout -b public-main
git add .
git commit -m "chore: public snapshot of main"
```

Вариант 2 — новый orphan-коммит в отдельном каталоге (история из одного
коммита, дерево = текущий `main`):

```bash
git checkout main
git pull
SNAP=$(mktemp -d)
git archive HEAD | tar -x -C "$SNAP"
cd "$SNAP"
git init
git checkout --orphan public-main
git add -A
git commit -m "chore: public snapshot of main"
```

После распаковки архива (вариант 1) проверьте список файлов снимка
(`find` / `ls`): в нём не должно быть удалённых путей и `.env`.
У orphan-репо (вариант 2) ту же проверку можно повторить через `git ls-files`.

## (б) Новый публичный репозиторий

1. Создайте **новый** пустой репозиторий (отдельный от текущей приватной
   репы). Не делайте fork и не пушьте orphan-историю поверх приватного
   `main`.
2. Залейте снимок:

```bash
# из каталога снимка (вариант 1 после init/commit или вариант 2)
git remote add origin <PUBLIC_REPO_URL>
git push -u origin public-main:main
```

3. Текущая приватная репа **не удаляется** и **не переводится в public**.
   Она остаётся архивом: тикеты, MR, specs и история разработки.

`<PUBLIC_REPO_URL>` подставьте после создания репы. В README clone-URL —
нейтральный placeholder `https://git.example.org/<owner>/tg-kollega-referal-hub.git`.

## (в) Чек-лист перед flip

Владелец проходит список на **снимке**, который уйдёт в публичную репу.

- [ ] Нет секретов: `.env` не в дереве; в tracked-файлах нет токенов,
      паролей, ключей, `REGISTRY_PASSWORD` и содержимого `.env`.
      `.env.example` содержит только учебные значения.
- [ ] Нет внутренних хостов в пользовательской документации: в `README.md`
      нет домена вашего инстанса. Clone-URL — placeholder.
- [ ] `LICENSE`, `NOTICE`, `SECURITY.md`, `CONTRIBUTING.md` на месте.
- [ ] Личный файл `chat-🤝 План найма через рефералы.txt` отсутствует.
- [ ] Каталог `specs/` отсутствует. Runtime-сиды лежат в `src/lib/seeds/`.
- [ ] `npm test` и `npm run type-check` зелёные на Node 22.
- [ ] `src/`, `migrations/`, `compose.yaml` соответствуют релизу 1.1.0
      (приложение читает Postgres напрямую, миграции `0001–0011`).

### Оставленные вхождения внутренних имён (конфиг / правообладатель / решение владельца)

Эти вхождения **не** правятся в этом шаге подготовки дерева:

| Файл | Вхождение | Почему оставлено |
|---|---|---|
| `astro-security.mjs` | домен вашего инстанса (см. `astro-security.mjs`) | Security-конфиг: `astroAllowedDomains` / `security.allowedDomains` для SSR за reverse proxy. Это allowlist доверенных origin, не URL сборки и не clone-URL. Смена хоста прода — отдельное решение владельца. |
| `.gitea/workflows/docker-push.yml` | `<ваш-gitea-домен>` (IMAGE, REGISTRY_HOST, label `org.opencontainers.image.source`, комментарий про прод-образ) | Имя текущего container registry. Файл не редактировался: замена — решение владельца. Предложение: `ghcr.io/<owner>/tg-kollega-referal-hub` и `REGISTRY_HOST=ghcr.io` (или иной публичный registry). |
| `LICENSE` | `Copyright 2026 <имя правообладателя>` (строка 189) | Имя правообладателя, не домен — допустимо. |
| `NOTICE` | `Copyright 2026 <имя правообладателя>` (строка 2) | Имя правообладателя, не домен — допустимо. |

### Открытые пункты

1. **Registry в `docker-push.yml`.** Перед публичным CI заменить
   `<ваш-gitea-домен>` на выбранный владельцем registry (например
   `ghcr.io/<owner>/tg-kollega-referal-hub`). Workflow `.gitea/workflows/ci.yml`
   в этот чек-лист не входит.
2. **Прод-хост в `astro-security.mjs`.** Если публичный self-host не должен
   содержать `<ваш-prod-домен>`, владелец задаёт свой origin в
   `allowedDomains` (или выносит список в env). До этого решения строка
   остаётся как security-конфиг текущего деплоя.

## (г) Кто выполняет flip

Flip (создание публичной репы, push снимка, смена visibility) выполняет
**владелец**. Исполнители готовят дерево и этот ранбук.

Приватная репа остаётся **архивом**: её не делают public, историю не
переписывают, ветки не удаляют ради публикации.
