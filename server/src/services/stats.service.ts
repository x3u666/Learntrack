// ============================================================
// LearnTrack — сервис статистики
// Агрегация: stats, streak-календарь, achievements
// ============================================================

import { statsQueries, streakQueries, achievementQueries } from '../db/queries'
import type { UserStats, StreakDay, Achievement } from '../types'

// ─── Типы ответов ─────────────────────────────────────────────

export interface StatsResponse {
  stats: UserStats
  streak_calendar: StreakDay[]
  achievements: Achievement[]
}

export interface AchievementUnlockResult {
  achievement: Achievement
  isNew: boolean
}

// ─── Определения достижений ───────────────────────────────────
// Все возможные achievement_key и условия их разблокировки

interface AchievementDef {
  key: string
  label: string
  check: (stats: UserStats, streaks: StreakDay[]) => boolean
}

const ACHIEVEMENT_DEFS: AchievementDef[] = [
  {
    key: 'first_task',
    label: 'Первый шаг',
    check: (s) => s.total_tasks_done >= 1,
  },
  {
    key: 'tasks_10',
    label: 'Десятка',
    check: (s) => s.total_tasks_done >= 10,
  },
  {
    key: 'tasks_50',
    label: 'Полтинник',
    check: (s) => s.total_tasks_done >= 50,
  },
  {
    key: 'tasks_100',
    label: 'Сотня',
    check: (s) => s.total_tasks_done >= 100,
  },
  {
    key: 'streak_3',
    label: '3 дня подряд',
    check: (s) => s.current_streak >= 3,
  },
  {
    key: 'streak_7',
    label: 'Неделя без пропусков',
    check: (s) => s.current_streak >= 7,
  },
  {
    key: 'streak_30',
    label: 'Месяц без пропусков',
    check: (s) => s.current_streak >= 30,
  },
  {
    key: 'level_5',
    label: 'Уровень 5',
    check: (s) => s.level >= 5,
  },
  {
    key: 'level_10',
    label: 'Уровень 10',
    check: (s) => s.level >= 10,
  },
  {
    key: 'xp_1000',
    label: '1000 XP',
    check: (s) => s.total_xp >= 1000,
  },
  {
    key: 'active_days_10',
    label: '10 активных дней',
    check: (_, streaks) => streaks.filter((d) => d.tasks_done > 0).length >= 10,
  },
]

// ─── Получить полную статистику ───────────────────────────────

export function getStats(): StatsResponse {
  const stats = statsQueries.get.get() as UserStats
  const streak_calendar = streakQueries.getLast30Days.all() as StreakDay[]
  const achievements = achievementQueries.getAll.all() as Achievement[]

  return { stats, streak_calendar, achievements }
}

// ─── Проверить и разблокировать достижения ────────────────────
// Вызывается после каждого выполнения задания

export function checkAndUnlockAchievements(): AchievementUnlockResult[] {
  const stats = statsQueries.get.get() as UserStats
  const streaks = streakQueries.getLast30Days.all() as StreakDay[]
  const unlocked = achievementQueries.getAll.all() as Achievement[]
  const unlockedKeys = new Set(unlocked.map((a) => a.achievement_key))

  const results: AchievementUnlockResult[] = []
  const ts = new Date().toISOString()

  for (const def of ACHIEVEMENT_DEFS) {
    if (unlockedKeys.has(def.key)) {
      // Уже разблокировано — возвращаем как not-new
      const existing = unlocked.find((a) => a.achievement_key === def.key)!
      results.push({ achievement: existing, isNew: false })
      continue
    }

    if (def.check(stats, streaks)) {
      achievementQueries.unlock.run(def.key, ts)
      const fresh = achievementQueries.getByKey.get(def.key) as Achievement
      results.push({ achievement: fresh, isNew: true })
    }
  }

  // Возвращаем только новые — чтобы контроллер мог отдать их клиенту
  return results.filter((r) => r.isNew)
}

// ─── Получить одно достижение по ключу ────────────────────────

export function getAchievementByKey(key: string): Achievement | null {
  return (achievementQueries.getByKey.get(key) as Achievement | undefined) ?? null
}

// ─── Все определения достижений (для клиента) ─────────────────
// Клиент может показать все достижения, включая ещё не разблокированные

export function getAllAchievementDefs(): Array<{
  key: string
  label: string
  unlocked: boolean
  unlocked_at: string | null
}> {
  const unlocked = achievementQueries.getAll.all() as Achievement[]
  const unlockedMap = new Map(unlocked.map((a) => [a.achievement_key, a.unlocked_at]))

  return ACHIEVEMENT_DEFS.map((def) => ({
    key: def.key,
    label: def.label,
    unlocked: unlockedMap.has(def.key),
    unlocked_at: unlockedMap.get(def.key) ?? null,
  }))
}