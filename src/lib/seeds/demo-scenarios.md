# Demo scenarios checklist

Демо-данные загружаются командой `npm run seed:demo` из каталога `apps/telegram-referal-miniapp`.

Повторный запуск идемпотентен. Полный сброс NPC-данных: `npm run seed:demo -- --reset-demo`.

**Пользователь для проверки:** `telegram_id=900000001` (`@demo_tr`, Демо Тестов), роль `both`.

## Возможности

- [ ] **Каталог** — 5+ чужих published-вакансий (Анна, Игорь, Ольга)
- [ ] **Skill match** — на «Senior Frontend» бейдж совпадения (Next.js, React)
- [ ] **Хочу реф** — отклик на вакансию без активной заявки (например, после `withdrawn` на QA Lead)
- [ ] **Мои возможности** — published + draft + archived + deletable
- [ ] **Удаление** — «Вакансия без заявок» удаляется; «Лид системной аналитики» — нет (есть заявки)

## Заявки — исходящие (demo как соискатель)

| demoKey | Статус | Что проверить |
|---------|--------|---------------|
| req-out-new | new | ожидание ответа реферера |
| req-out-seen | seen | реферер просмотрел |
| req-out-referred | referred | можно завершить или отозвать |
| req-out-withdrawn | withdrawn | повторный отклик на ту же вакансию |
| req-out-rejected | rejected | терминальный статус |
| req-out-completed | completed | доступен отзыв |

## Заявки — входящие (demo как реферер на «Лид системной аналитики»)

| demoKey | Кандидат | Статус | Особенности |
|---------|----------|--------|-------------|
| req-in-new | Мария | new | «Просмотрено» / «Отклонить» |
| req-in-seen | Пётр | seen | **анонимный** профиль |
| req-in-referred | Ольга | referred | «Завершено» + отзыв |
| req-in-rejected | Елена | rejected | терминальный |
| req-in-completed | Дмитрий | completed | отзыв реферера уже есть |

## Отзывы

- [ ] Dropdown — `req-in-referred` без отзыва demo (можно оставить)
- [ ] «Мои отзывы» — отзывы demo на исходящую completed и входящую completed
- [ ] «Обо мне» — отзыв Игоря на исходящую completed

## Профиль

- [ ] Роль `both` — видны «Мои возможности» и отклики
- [ ] Skills: Next.js, React, TypeScript; search_status: active
- [ ] Смена роли доступна (`role_changed_at` не заблокирован)

## NPC-персонажи

| telegram_id | Имя | Роль |
|-------------|-----|------|
| 900000002 | Анна Реферова | referrer |
| 900000003 | Игорь Реферер | referrer |
| 900000004 | Мария Соискатель | candidate |
| 900000005 | Пётр Кандидат | candidate (anonymous) |
| 900000006 | Ольга Дуал | both |
| 900000007 | Елена Соискатель | candidate |
| 900000008 | Дмитрий Кандидат | candidate |
