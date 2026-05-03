# LearnTrack

Персональное веб-приложение для структурированного контроля самообучения по роадмапам.

## Стек технологий

**Frontend:** React 18 + TypeScript + Vite + shadcn/ui + Tailwind CSS v4  
**Backend:** Node.js 22 + Express + TypeScript + SQLite (better-sqlite3)  
**Инфраструктура:** Docker + docker-compose + Nginx

## Структура проекта

```
learntrack/
├── client/
│   └── src/
│       ├── api/index.ts               — fetch-клиент ко всем эндпоинтам
│       ├── components/
│       │   ├── ui/button.tsx          — shadcn кнопка
│       │   ├── Layout.tsx             — обёртка с sidebar + Outlet
│       │   └── Sidebar.tsx            — навигация, список роадмапов, блок сессии с таймером
│       ├── context/
│       │   ├── RoadmapContext.tsx     — глобальный стейт (список + текущий роадмап)
│       │   └── SessionContext.tsx     — стейт активной сессии, таймер, пауза/продолжение
│       ├── hooks/
│       │   ├── useRoadmapMutations.ts — CRUD роадмапов и глав
│       │   └── useTaskMutations.ts    — CRUD тасков, complete/undo/skip
│       ├── pages/
│       │   ├── RoadmapListPage.tsx    — список роадмапов, создание, архив
│       │   ├── RoadmapDetailPage.tsx  — аккордеон глав + таски + прогресс
│       │   └── TaskPage.tsx           — просмотр таска, выполнение, undo, skip
│       ├── types/index.ts             — все клиентские TypeScript-типы
│       ├── App.tsx                    — роутинг (React Router v6), провайдеры
│       └── index.css                  — Tailwind v4 + shadcn пресет Lyra
├── server/
│   └── src/
│       ├── controllers/
│       │   ├── roadmap.controller.ts  — валидация zod + вызов сервиса
│       │   ├── chapter.controller.ts
│       │   ├── task.controller.ts     — complete/undo/skip + status (правило долга)
│       │   ├── session.controller.ts  — старт/пауза/продолжение/завершение сессий
│       │   └── stats.controller.ts
│       ├── db/
│       │   ├── init.ts                — подключение БД + CREATE TABLE (8 таблиц)
│       │   └── queries.ts             — все prepared statements
│       ├── middleware/
│       │   └── errorHandler.ts        — глобальный обработчик ошибок Express
│       ├── routes/
│       │   ├── index.ts               — сборка всех роутов под /api/v1
│       │   ├── roadmaps.ts
│       │   ├── chapters.ts
│       │   ├── tasks.ts
│       │   ├── sessions.ts            — роуты сессий
│       │   └── stats.ts
│       ├── services/
│       │   ├── roadmap.service.ts     — сборка полного роадмапа, CRUD
│       │   ├── chapter.service.ts     — CRUD глав, нормализация order_index
│       │   ├── task.service.ts        — CRUD тасков, XP, стрики, уровень, правило долга
│       │   ├── session.service.ts     — логика сессий, подсчёт чистого времени
│       │   └── stats.service.ts       — статистика, достижения
│       ├── types/index.ts             — все серверные TypeScript-типы и DTO
│       └── index.ts                   — Express app, middleware, старт сервера
├── docker-compose.yml
├── nginx.conf
└── README.md
```

## Запуск

```bash
docker compose up --build
```

После запуска:
- Фронтенд: http://localhost
- API health-check: http://localhost/api/v1/health

---

## Что сделано

### Этап 0 — Инфраструктура
- Монорепозиторий, Docker (3 контейнера: client, server, nginx), reverse proxy
- Vite + React + TypeScript + Tailwind v4 + shadcn/ui (пресет Lyra, JetBrains Mono)
- Express + TypeScript + better-sqlite3 + zod + cors
- Схема БД: все 8 таблиц (roadmaps, chapters, tasks, task_completions, sessions, streaks, achievements, user_stats)
- Файл БД хранится в server/data/, монтируется как volume

### Этап 1 — CRUD роадмапов, layout, базовые страницы

**Бэкенд:**
- `types/index.ts` — все серверные интерфейсы и DTO
- `db/queries.ts` — все prepared statements для 8 таблиц
- `services/roadmap.service.ts` — список с прогрессом, полный роадмап за 2 SQL-запроса (без N+1), CRUD, архивирование, reorder глав в транзакции
- `services/chapter.service.ts` — CRUD глав, автонормализация order_index, reorder тасков
- `services/task.service.ts` — CRUD тасков, выполнение (транзакция: completion + XP + streak), undo с откатом XP, skip, формула уровня, проверка достижений
- `services/stats.service.ts` — агрегация статистики, 11 достижений, streak-календарь
- Контроллеры и роуты под `/api/v1`: roadmaps / chapters / tasks / stats

**Фронтенд:**
- `types/index.ts` — клиентские типы
- `api/index.ts` — fetch-wrapper с ApiError, методы для всех эндпоинтов
- `context/RoadmapContext.tsx` — стейт списка и текущего роадмапа
- `hooks/useRoadmapMutations.ts` + `useTaskMutations.ts` — мутации с автоинвалидацией
- `Layout.tsx` + `Sidebar.tsx` — коллапсируемый сайдбар, прогресс-бары роадмапов
- `RoadmapListPage.tsx` — список, создание, архивирование, удаление
- `RoadmapDetailPage.tsx` — аккордеон глав, строки тасков со статусами
- `TaskPage.tsx` — просмотр таска, выбор сложности, заметка, complete/undo/skip, попап XP

### Этап 2 — Правило долга + учебные сессии

**Правило долга (блокировка тасков):**
- `db/queries.ts` — добавлен `taskQueries.getFirstSkippedInRoadmap` (SQL: первое skipped-задание в роадмапе)
- `services/task.service.ts` — добавлена функция `getTaskAvailability(taskId)`: проверяет наличие долга (skipped-заданий) в роадмапе и возвращает `{ canComplete, reason, skippedTaskId }`
- `controllers/task.controller.ts` — добавлен хэндлер `status` (GET `/:id/status`); в хэндлер `complete` добавлена проверка правила долга (возвращает 403 если есть долг)
- `routes/tasks.ts` — зарегистрирован `GET /:id/status` (стоит выше `GET /:id` чтобы не перехватывался)

**Учебные сессии (бэкенд):**
- `db/queries.ts` — в `sessionQueries` добавлены `getById` и `getAll`
- `services/session.service.ts` — новый файл: `getActiveSession`, `getAllSessions`, `startSession`, `pauseSession`, `resumeSession`, `endSession`. Считает чистое время (total - паузы), обновляет `streaks.session_sec` при завершении
- `controllers/session.controller.ts` — новый файл: хэндлеры `active`, `list`, `start`, `pause`, `resume`, `end`
- `routes/sessions.ts` — новый файл: `GET /active`, `GET /`, `POST /start`, `POST /:id/pause`, `POST /:id/resume`, `POST /:id/end`
- `routes/index.ts` — подключён `sessionsRouter` под `/sessions`

**Учебные сессии (фронтенд):**
- `types/index.ts` — добавлены типы `Session`, `SessionPause`, `TaskAvailability`
- `api/index.ts` — добавлен `sessionsApi` (start/pause/resume/end/getActive/getAll), в `tasksApi` добавлен `getStatus`
- `context/SessionContext.tsx` — новый файл: хранит активную сессию, считает `elapsedSec` через `setInterval` (вычитает паузы), методы `start/pause/resume/end`
- `App.tsx` — обёрнут в `<SessionProvider>`
- `Sidebar.tsx` — добавлен блок сессии: если сессия активна — таймер `MM:SS` + кнопки «Пауза» / «Стоп»; если нет — кнопка «⏱ Начать сессию». В свёрнутом сайдбаре — иконка статуса

---

## Следующий шаг

Этап 2, пункт 3 — корректный XP по типу задания и сложности (practice+hard=40, theory+easy=8 и т.д.)

### Этап 2, пункт 3 — Корректный XP по типу и сложности

- `services/task.service.ts` — добавлена таблица `XP_TABLE` и функция `calcXp(type, difficulty)`:
  - practice: easy=15, medium=25, hard=40
  - theory: easy=8, medium=12, hard=18
- `completeTask` — XP теперь считается динамически через `calcXp(task.type, dto.difficulty)` вместо фиксированного `task.xp_reward`
- `undoTask` — откат XP теперь считается через `calcXp(task.type, existing.difficulty)` из реального completion, а не из `task.xp_reward`

---

## Следующий шаг

Этап 2, пункт 4 — стрики (проверка корректности расчёта current_streak и longest_streak)

### Этап 3, пункт 1 — Маскот-крабик (компонент + анимации + логика mood)

**Новые файлы:**
- `client/src/assets/mascot/` — PNG-картинки крабика без фона:
  - `crab_coffe.png` — крабик с кофе (mood: idle)
  - `crab_love.png` — крабик с сердечком (mood: happy)
  - `crab_celebrate.png` — крабик с бенгальским огнём (mood: celebrate)
  - `crab_normal.png` — обычный крабик (mood: think, walk)
  - `crab_shiny.png` — крабик с глазами > < (mood: alert)
- `client/src/components/mascot/Mascot.tsx` — компонент маскота: принимает `mood`, `phrase`, `size`. Маппинг mood → PNG. Рендерит картинку с CSS-анимацией и пузырёк с фразой
- `client/src/components/mascot/mascot.css` — 6 CSS-анимаций по mood:
  - `idle` — плавное покачивание
  - `happy` — прыжок с покачиванием
  - `alert` — резкое качание (долг)
  - `celebrate` — бурный танец (ачивка/глава)
  - `think` — медленное раскачивание (нет активности 2+ дня)
  - `walk` — движение влево-вправо (активная сессия)
- `client/src/hooks/useMascot.ts` — хук логики маскота: определяет mood по приоритетам (celebrate → alert → think → walk → happy → idle), выбирает случайную фразу из массивов по контексту (время суток для idle, mood-фразы для остальных). Принимает `hasDebt`, `lastActiveDate`, `justCompleted`, `justCelebrated`. Использует `useSession` для определения walk-состояния

**Обновлённые файлы:**
- `client/src/pages/TaskPage.tsx` — добавлен `useMascot` с полной логикой: `justCompleted` (3 сек после выполнения), `justCelebrated` (5 сек после ачивки), `hasDebt` если статус blocked. Крабик отображается под кнопкой undo
- `client/src/pages/RoadmapDetailPage.tsx` — добавлен `useMascot` с `hasDebt` (есть skipped/blocked таски в главах). Крабик в шапке справа от прогресс-бара, size=60
- `client/src/pages/RoadmapListPage.tsx` — добавлен `useMascot()` без параметров (idle + фраза по времени суток). Крабик в шапке рядом с кнопкой «+ Новый», size=50

---

## Следующий шаг

Этап 3, пункт 2 — система ачивок: страница ачивок + триггеры разблокировки + уведомление

### Исправление багов (сессия после этапа 3.1)

Найдено и исправлено 8 несоответствий между кодом и ТЗ:

**#1 — Формула уровней (`services/task.service.ts`):**
- Было: `floor(sqrt(totalXp / 100)) + 1` — квадратная прогрессия (уровень 2 = 100 XP)
- Стало: явная таблица `LEVEL_THRESHOLDS` по ТЗ (уровень 2 = 200, 3 = 300, ..., 10 = 1000 XP)

**#2 — `total_session_sec` не обновлялся (`db/queries.ts`, `services/session.service.ts`):**
- Добавлен `statsQueries.afterSessionEnd` (SQL: `total_session_sec = total_session_sec + ?`)
- Вызывается в `endSession()` после завершения каждой сессии

**#3 — Объединены оба набора ачивок (`services/stats.service.ts`, `db/queries.ts`):**
- Было: 11 ачивок только из кода (tasks_10/50/100, level_5/10, xp_1000 и т.д.)
- Стало: 19 ачивок — объединение кода и ТЗ. Добавлены: `chapter_done`, `roadmap_done`, `no_debt`, `speed_run`, `hard_worker`, `time_100`, `note_taker`, `streak_14`
- Добавлен `achievementHelperQueries` в `db/queries.ts` — 6 SQL-запросов для проверки сложных условий (завершённая глава, завершённый роадмап, 5 заданий за день, 3 подряд hard, 10 заметок, неделя без долга)
- Добавлено поле `description` во все определения ачивок и в ответ `getAllAchievementDefs()`

**#4 — Алиас `DELETE /:id/completion` (`routes/tasks.ts`):**
- Добавлен алиас по ТЗ; основной маршрут `POST /:id/undo` сохранён

**#5 — Алиасы `PUT /reorder` (`routes/roadmaps.ts`, `routes/chapters.ts`):**
- Добавлены алиасы по ТЗ; основные маршруты `POST /:id/reorder-chapters` и `POST /:id/reorder-tasks` сохранены

**#6 — Shadowing переменной `xp` (`services/task.service.ts`):**
- Убрано дублирующее `const xp = calcXp(...)` внутри транзакции в `completeTask`; используется внешнее объявление

**#7 — `getTaskAvailability` для уже выполненных тасков (`services/task.service.ts`, `controllers/task.controller.ts`, `types/index.ts`):**
- Добавлено поле `alreadyDone: boolean` в интерфейс `TaskAvailability` (сервер и клиент)
- Разделены кейсы: "уже выполнено/пропущено" (`alreadyDone: true, skippedTaskId: null`) и "заблокировано долгом" (`skippedTaskId: number`)
- Контроллер `complete` теперь блокирует только при `skippedTaskId !== null`, не при `alreadyDone`

**#8 — Отсутствующие маршруты статистики (`routes/stats.ts`, `controllers/stats.controller.ts`, `services/stats.service.ts`, `db/queries.ts`):**
- Добавлены `GET /stats/activity` и `GET /stats/roadmap/:id`
- Добавлен `activityQueries` в `db/queries.ts`: `getLastNDays`, `difficultyDistribution`, `roadmapProgress`, `chapterProgress`, `roadmapSessionTime`
- Добавлены сервисные функции `getActivityData(days)` и `getRoadmapStats(roadmapId)`
- Клиент: добавлены `statsApi.getActivity()` и `statsApi.getRoadmapStats()` в `api/index.ts`
- Клиент: добавлены типы `ActivityDay`, `DifficultyCount`, `ActivityData`, `ChapterProgressItem`, `RoadmapStatsData` в `types/index.ts`

---

## Следующий шаг

Этап 3, пункт 2 — система ачивок: страница ачивок + триггеры разблокировки + уведомление
