// ============================================================
// LearnTrack — сервис статистики
// Агрегация: stats, streak-календарь, achievements
// ============================================================

import { statsQueries, streakQueries, achievementQueries, achievementHelperQueries, activityQueries } from '../db/queries'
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
  description: string
  check: (stats: UserStats, streaks: StreakDay[]) => boolean
}

const ACHIEVEMENT_DEFS: AchievementDef[] = [
  // ── Прогресс заданий ─────────────────────────────────────────
  {
    key: 'first_step',
    label: 'Первый шаг',
    description: 'Выполнить первое задание',
    check: (s) => s.total_tasks_done >= 1,
  },
  {
    key: 'tasks_10',
    label: 'Десятка',
    description: 'Выполнить 10 заданий',
    check: (s) => s.total_tasks_done >= 10,
  },
  {
    key: 'tasks_50',
    label: 'Полтинник',
    description: 'Выполнить 50 заданий',
    check: (s) => s.total_tasks_done >= 50,
  },
  {
    key: 'tasks_100',
    label: 'Сотня',
    description: 'Выполнить 100 заданий',
    check: (s) => s.total_tasks_done >= 100,
  },
  // ── Стрики ───────────────────────────────────────────────────
  {
    key: 'streak_3',
    label: 'На волне',
    description: '3 дня подряд',
    check: (s) => s.current_streak >= 3,
  },
  {
    key: 'streak_7',
    label: 'Неделя силы',
    description: '7 дней подряд',
    check: (s) => s.current_streak >= 7,
  },
  {
    key: 'streak_14',
    label: 'Две недели',
    description: '14 дней подряд',
    check: (s) => s.current_streak >= 14,
  },
  {
    key: 'streak_30',
    label: 'Месяц огня',
    description: '30 дней подряд',
    check: (s) => s.current_streak >= 30,
  },
  // ── Уровни и XP ──────────────────────────────────────────────
  {
    key: 'level_5',
    label: 'Уровень 5',
    description: 'Достичь 5-го уровня',
    check: (s) => s.level >= 5,
  },
  {
    key: 'level_10',
    label: 'Уровень 10',
    description: 'Достичь 10-го уровня',
    check: (s) => s.level >= 10,
  },
  {
    key: 'xp_1000',
    label: '1000 XP',
    description: 'Набрать 1000 XP суммарно',
    check: (s) => s.total_xp >= 1000,
  },
  // ── Активность ───────────────────────────────────────────────
  {
    key: 'active_days_10',
    label: '10 активных дней',
    description: '10 дней с хотя бы одним выполненным заданием',
    check: (_, streaks) => streaks.filter((d) => d.tasks_done > 0).length >= 10,
  },
  {
    key: 'time_100',
    label: '100 часов',
    description: 'Суммарно 100 часов учёбы',
    check: (s) => s.total_session_sec >= 100 * 3600,
  },
  // ── Глава и роадмап ──────────────────────────────────────────
  {
    key: 'chapter_done',
    label: 'Глава закрыта',
    description: 'Завершить первую главу целиком',
    check: () => {
      const row = achievementHelperQueries.hasCompletedChapter.get() as { cnt: number }
      return row.cnt > 0
    },
  },
  {
    key: 'roadmap_done',
    label: 'Роадмап пройден',
    description: 'Завершить весь роадмап',
    check: () => {
      const row = achievementHelperQueries.hasCompletedRoadmap.get() as { cnt: number }
      return row.cnt > 0
    },
  },
  // ── Качество ─────────────────────────────────────────────────
  {
    key: 'speed_run',
    label: 'Спидран',
    description: '5 заданий за один день',
    check: () => {
      const row = achievementHelperQueries.hasSpeedRun.get() as { cnt: number }
      return row.cnt > 0
    },
  },
  {
    key: 'hard_worker',
    label: 'Трудяга',
    description: '3 задания с оценкой «Сложное» подряд',
    check: () => {
      const row = achievementHelperQueries.hasHardWorker.get() as { cnt: number }
      return row.cnt > 0
    },
  },
  {
    key: 'note_taker',
    label: 'Конспектолог',
    description: 'Заметки к 10 заданиям',
    check: () => {
      const row = achievementHelperQueries.hasNoteTaker.get() as { cnt: number }
      return row.cnt >= 10
    },
  },
  {
    key: 'no_debt',
    label: 'Чистая совесть',
    description: 'Неделя без единого долга',
    check: () => {
      const row = achievementHelperQueries.hasNoDebt.get() as { cnt: number }
      return row.cnt === 0
    },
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
  description: string
  unlocked: boolean
  unlocked_at: string | null
}> {
  const unlocked = achievementQueries.getAll.all() as Achievement[]
  const unlockedMap = new Map(unlocked.map((a) => [a.achievement_key, a.unlocked_at]))

  return ACHIEVEMENT_DEFS.map((def) => ({
    key: def.key,
    label: def.label,
    description: def.description,
    unlocked: unlockedMap.has(def.key),
    unlocked_at: unlockedMap.get(def.key) ?? null,
  }))
}

// ─── Активность по дням (для графиков) ───────────────────────

export interface ActivityDay {
  date: string
  tasks_done: number
  session_sec: number
}

export interface DifficultyCount {
  difficulty: string
  cnt: number
}

export interface ActivityData {
  days: ActivityDay[]
  difficulty_distribution: DifficultyCount[]
}

export function getActivityData(days = 30): ActivityData {
  const actDays = activityQueries.getLastNDays.all(days) as ActivityDay[]
  const difficulty_distribution = activityQueries.difficultyDistribution.all() as DifficultyCount[]
  return { days: actDays, difficulty_distribution }
}

// ─── Статистика роадмапа ──────────────────────────────────────

export interface ChapterProgressItem {
  chapter_id: number
  chapter_title: string
  order_index: number
  total_tasks: number
  completed_tasks: number
  skipped_tasks: number
}

export interface RoadmapStatsData {
  roadmap_id: number
  roadmap_title: string
  total_tasks: number
  completed_tasks: number
  skipped_tasks: number
  total_session_sec: number
  chapters: ChapterProgressItem[]
}

export function getRoadmapStats(roadmapId: number): RoadmapStatsData | null {
  const progress = activityQueries.roadmapProgress.get(roadmapId) as {
    roadmap_id: number
    roadmap_title: string
    total_tasks: number
    completed_tasks: number
    skipped_tasks: number
  } | undefined

  if (!progress || !progress.roadmap_id) return null

  const chapters = activityQueries.chapterProgress.all(roadmapId) as ChapterProgressItem[]
  const sessionTime = activityQueries.roadmapSessionTime.get(roadmapId) as { total_sec: number }

  return {
    ...progress,
    total_session_sec: sessionTime.total_sec,
    chapters,
  }
}

// ─── Данные для дашборда ──────────────────────────────────────

import { dashboardQueries } from '../db/queries'

export interface DashboardNextTask {
  id: number
  title: string
  type: string
  xp_reward: number
  chapter_title: string
  roadmap_id: number
  roadmap_title: string
}

export interface DashboardDebt {
  id: number
  title: string
  roadmap_id: number
}

export interface DashboardData {
  stats: UserStats
  streak_calendar: StreakDay[]
  next_task: DashboardNextTask | null
  debt: DashboardDebt | null
  xp_this_week: number
  tasks_this_week: number
  session_sec_this_week: number
}

export function getDashboardData(): DashboardData {
  const stats = statsQueries.get.get() as UserStats
  const streak_calendar = streakQueries.getLast30Days.all() as StreakDay[]
  const next_task = (dashboardQueries.getNextTask.get() as DashboardNextTask | undefined) ?? null
  const debt = (dashboardQueries.getFirstDebt.get() as DashboardDebt | undefined) ?? null
  const weekly = dashboardQueries.getWeeklyStats.get() as { tasks_this_week: number; session_sec_this_week: number }
  const weeklyXp = dashboardQueries.getWeeklyXp.get() as { xp_this_week: number }

  return {
    stats,
    streak_calendar,
    next_task,
    debt,
    xp_this_week: weeklyXp.xp_this_week,
    tasks_this_week: weekly.tasks_this_week,
    session_sec_this_week: weekly.session_sec_this_week,
  }
}