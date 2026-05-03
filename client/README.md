# React + TypeScript + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])
```

### Этап 3, пункт 2 — Система ачивок: страница + toast-уведомление

**Новые файлы:**
- `client/src/pages/AchievementsPage.tsx` — страница `/achievements`: прогресс-бар, секции «Получено» / «Не получено», карточки с эмодзи, датой получения и описанием условия
- `client/src/components/AchievementToast.tsx` — всплывающее уведомление в правом нижнем углу при разблокировке ачивки: показывает по одной, с анимацией fade+slide, автоматически переключает если ачивок несколько

**Обновлённые файлы:**
- `client/src/pages/TaskPage.tsx` — подключён `AchievementToast`; ачивки убраны из `CompletePopup` (теперь только XP и уровень); исправлено нарушение Rules of Hooks — `useState` для `justCompleted`, `justCelebrated`, `toastAchievements` перенесены до всех ранних `return`
- `client/src/App.tsx` — добавлен роут `/achievements`; убран неиспользуемый импорт `Navigate`
- `client/src/components/Sidebar.tsx` — добавлен пункт навигации «🏆 Достижения»

---

### Этап 3, пункт 3 — Дашборд

**Новые файлы:**
- `client/src/pages/DashboardPage.tsx` — главный экран: 4 карточки статистики (стрик, XP за неделю, время за неделю, задания за неделю), блок активной сессии с таймером и кнопками, блок «Продолжить» (следующее задание или предупреждение о долге), блок крабика с уровнем и прогресс-баром XP, тепловая карта 3×10 последних 30 дней

**Обновлённые файлы:**
- `server/src/db/queries.ts` — добавлен `dashboardQueries`: `getNextTask`, `getFirstDebt`, `getWeeklyStats`, `getWeeklyXp`
- `server/src/services/stats.service.ts` — добавлена функция `getDashboardData()`, интерфейсы `DashboardNextTask`, `DashboardDebt`, `DashboardData`
- `server/src/controllers/stats.controller.ts` — добавлен хэндлер `dashboard` (`GET /stats/dashboard`)
- `server/src/routes/stats.ts` — зарегистрирован `GET /dashboard` (первым, до остальных маршрутов)
- `client/src/types/index.ts` — добавлены типы `DashboardNextTask`, `DashboardDebt`, `DashboardData`
- `client/src/api/index.ts` — добавлен `statsApi.getDashboard()`
- `client/src/App.tsx` — корневой маршрут `/` теперь рендерит `DashboardPage` вместо редиректа на `/roadmaps`
- `client/src/components/Sidebar.tsx` — добавлен пункт навигации «🏠 Дашборд» первым в списке

---

## Следующий шаг

Этап 4, пункт 1 — Страница статистики: тепловая карта, столбчатый и круговой графики, история сессий