# @revolyutsiya/toolkit

Набор переиспользуемых утилит для проектов Revolyutsiya, организованных по доменам.

## Установка

```bash
npm install @revolyutsiya/toolkit
```

## Домены

### Environment

Утилиты для работы с переменными окружения.

#### Использование

```typescript
import { getEnv } from '@revolyutsiya/toolkit/environment'
// или
import { getEnv } from '@revolyutsiya/toolkit'
```

#### getEnv

Утилита для получения переменных окружения с поддержкой значения по умолчанию:

```typescript
import { getEnv } from '@revolyutsiya/toolkit/environment'

// С значением по умолчанию
const port = getEnv('PORT', '3000')

// Обязательная переменная (выбросит ошибку, если не установлена)
const apiKey = getEnv('API_KEY')

// Опциональная переменная (используйте пустую строку как дефолт, если нужно)
const cookieKey = getEnv('COOKIE_KEY', '')
```

Утилита автоматически проверяет:
1. `process.env` (для Node.js окружений)
2. `import.meta.env` (для Vite/Astro окружений)

Если переменная не установлена и `defaultValue` не указан, выбрасывается ошибка.
