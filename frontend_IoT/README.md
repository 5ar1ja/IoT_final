# frontend_IoT

Веб-интерфейс на **React + TypeScript + Vite** для бэкенда `backend_IoT` (мониторинг артериального давления и пульса с ESP8266 + кардиологический AI-анализ DeepSeek).

## Возможности

- **JWT-аутентификация**: регистрация, вход (`/api/user/login/`), автоматическое обновление `access` токена (`/api/user/token/refresh/`).
- **Дашборд**: сводные показатели (последний замер, среднее АД, пульс, эпизоды аритмии), интерактивный график динамики `SYS / DIA / Pulse` и таблица недавних замеров.
- **История замеров**: фильтрация по контексту (`rest`, `after_exercise`, `stress`, `after_coffee`, `after_medication`, `morning`, `evening`), руке (`left`/`right`), категории АД и признаку аритмии.
- **Создание замеров**: форма с валидацией (`SYS > DIA`), авто-расчётом `MAP` и пульсового давления, выбором симптомов и опциональной генерацией демо-телеметрии ESP8266 (`ppi_ms`, `oscillation_wave`).
- **Детали замера и телеметрия**:
  - Редактирование контекста, симптомов, флага аритмии и заметок (`PATCH /api/measurements/<id>/`).
  - График осциллометрической волны (`oscillation_wave`) и межпульсовых интервалов (`ppi_ms`).
  - Запуск и просмотр AI-анализа DeepSeek (`GET/POST /api/ai/measurements/<id>/`).
- **Профиль и биометрия**: управление данными пользователя и медицинскими параметрами (`birth_date`, `gender`, `weight_kg`, `height_cm`, `has_hypertension`) с расчётом возраста и ИМТ.

## Запуск

1. Запустите `backend_IoT` (по умолчанию на `http://127.0.0.1:8000`):
   ```bash
   cd ../backend_IoT
   python manage.py runserver
   ```
2. Установите зависимости и запустите dev-сервер `frontend_IoT`:
   ```bash
   npm install
   npm run dev
   ```
3. Откройте `http://localhost:5173`. Запросы `/api/*` автоматически проксируются через Vite на `http://127.0.0.1:8000` (настраивается в `.env` через `VITE_API_PROXY_TARGET`).

## Скрипты

- `npm run dev` — запуск dev-сервера Vite
- `npm run build` — проверка типов (`tsc -b`) и production-сборка
- `npm run lint` — проверка TypeScript без сборки
- `npm run test` — запуск unit-тестов Vitest
