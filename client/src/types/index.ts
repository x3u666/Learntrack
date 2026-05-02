// ============================================================
// LearnTrack — клиентские типы
// Зеркалят серверные, но адаптированы для фронта:
// - все даты как string (ISO)
// - links всегда распарсены (не JSON-строка)
// - добавлены UI-специфичные типы
// ============================================================

// ─── Roadmap ─────────────────────────────────────────────────

export interface Roadmap {
  id: number
  title: string
  description: string | null
  cover_emoji: string | null
  is_active: number
  created_at: string
  updated_at: string
}

export interface RoadmapWithProgress extends Roadmap {
  total: number
  completed: number
}

// ─── Chapter ─────────────────────────────────────────────────

export interface Chapter {
  id: number
  roadmap_id: number
  title: string
  description: string | null
  order_index: number
  created_at: string
}

export interface ChapterWithTasks extends Chapter {
  tasks: TaskWithStatus[]
  total_tasks: number
  completed_tasks: number
}

// ─── Task ────────────────────────────────────────────────────

export type TaskType = 'practice' | 'theory'
export type TaskStatus = 'not_started' | 'completed' | 'skipped' | 'blocked'
export type Difficulty = 'easy' | 'medium' | 'hard'

export interface TaskLink {
  title: string
  url: string
}

export interface Task {
  id: number
  chapter_id: number
  title: string
  description: string | null
  type: TaskType
  xp_reward: number
  order_index: number
  links: TaskLink[] | null
  created_at: string
}

export interface TaskCompletion {
  id: number
  task_id: number
  status: 'completed' | 'skipped'
  note: string | null
  difficulty: Difficulty | null
  completed_at: string
}

export interface TaskWithStatus extends Task {
  completion: TaskCompletion | null
  status: TaskStatus
}

// ─── Полный роадмап ───────────────────────────────────────────

export interface RoadmapFull extends Roadmap {
  chapters: ChapterWithTasks[]
  total_tasks: number
  completed_tasks: number
}

// ─── Stats ───────────────────────────────────────────────────

export interface UserStats {
  id: number
  total_xp: number
  level: number
  current_streak: number
  longest_streak: number
  total_tasks_done: number
  total_session_sec: number
  last_active_date: string | null
}

export interface StreakDay {
  date: string
  tasks_done: number
  session_sec: number
}

export interface Achievement {
  id: number
  achievement_key: string
  unlocked_at: string
}

export interface AchievementDef {
  key: string
  label: string
  unlocked: boolean
  unlocked_at: string | null
}

export interface StatsResponse {
  stats: UserStats
  streak_calendar: StreakDay[]
  achievements: Achievement[]
}

// ─── API responses ────────────────────────────────────────────

export interface CompleteTaskResponse {
  completion: TaskCompletion
  xp_gained: number
  new_level: number | null
  streak_day: string
  new_achievements: AchievementDef[]
}

export interface UndoTaskResponse {
  xp_lost: number
  new_level: number | null
}

// ─── DTO (запросы к API) ──────────────────────────────────────

export interface CreateRoadmapDto {
  title: string
  description?: string
  cover_emoji?: string
}

export interface UpdateRoadmapDto {
  title?: string
  description?: string | null
  cover_emoji?: string | null
  is_active?: number
}

export interface CreateChapterDto {
  roadmap_id: number
  title: string
  description?: string
  order_index?: number
}

export interface UpdateChapterDto {
  title?: string
  description?: string | null
  order_index?: number
}

export interface CreateTaskDto {
  chapter_id: number
  title: string
  description?: string
  type: TaskType
  xp_reward?: number
  order_index?: number
  links?: TaskLink[]
}

export interface UpdateTaskDto {
  title?: string
  description?: string | null
  type?: TaskType
  xp_reward?: number
  order_index?: number
  links?: TaskLink[] | null
}

export interface CompleteTaskDto {
  difficulty: Difficulty
  note?: string
}

export interface ReorderItem {
  id: number
  order_index: number
}

// ─── UI-специфичные типы ──────────────────────────────────────

// Для sidebar навигации
export interface NavItem {
  id: number
  title: string
  cover_emoji: string | null
  is_active: number
}

// Общий тип ответа API
export interface ApiResponse<T> {
  data: T
}

export interface ApiError {
  error: string
  details?: unknown
}