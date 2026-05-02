# LearnTrack

Персональное веб-приложение для структурированного контроля самообучения по роадмапам.

## Стек технологий

**Frontend:** React 18 + TypeScript + Vite + shadcn/ui + Tailwind CSS v4  
**Backend:** Node.js 22 + Express + TypeScript + SQLite (better-sqlite3)  
**Инфраструктура:** Docker + docker-compose + Nginx

## Структура проекта
learntrack/
├── client/         — React-приложение
├── server/         — Express API
├── docker-compose.yml
├── nginx.conf
└── README.md

## Запуск

```bash
docker compose up --build
```

После запуска:
- Фронтенд: http://localhost
- API health-check: http://localhost/api/v1/health

## Что сделано

- Инициализирован монорепозиторий со структурой директорий по ТЗ
- Настроен клиент: Vite + React + TypeScript + Tailwind v4 + shadcn/ui (Radix, пресет Lyra)
- Настроен сервер: Express + TypeScript + better-sqlite3 + zod + cors
- Создана схема БД: все 8 таблиц (roadmaps, chapters, tasks, task_completions, sessions, streaks, achievements, user_stats)
- Настроена Docker-инфраструктура: три контейнера (client, server, nginx), reverse proxy
- Файл БД хранится в server/data/ и монтируется как volume

## Следующий шаг

Этап 1 по ТЗ — CRUD роадмапов, layout с sidebar, базовые страницы.