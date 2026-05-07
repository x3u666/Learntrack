// ============================================================
// LearnTrack — серверные типы
// Все интерфейсы отражают схему БД из ТЗ 1:1
// ============================================================

// ─── Roadmap ─────────────────────────────────────────────────

export interface Roadmap {
  id: number;
  title: string;
  description: string | null;
  cover_emoji: string | null;
  is_active: number; // 1 = active, 0 = archived
  created_at: string;
  updated_at: string;
}

export interface CreateRoadmapDto {
  title: string;
  description?: string;
  cover_emoji?: string;
}

export interface UpdateRoadmapDto {
  title?: string
  description?: string | null
  cover_emoji?: string | null
  is_active?: number
}

// ─── Chapter ─────────────────────────────────────────────────

export interface Chapter {
  id: number;
  roadmap_id: number;
  title: string;
  description: string | null;
  order_index: number;
  created_at: string;
}

export interface CreateChapterDto {
  roadmap_id: number;
  title: string;
  description?: string;
  order_index?: number;
}

export interface UpdateChapterDto {
  title?: string
  description?: string | null
  order_index?: number
}

export interface ReorderItem {
  id: number;
  order_index: number;
}

// ─── Task ────────────────────────────────────────────────────

export type TaskType = 'practice' | 'theory';
export type TaskStatus = 'not_started' | 'completed' | 'skipped' | 'blocked';

export interface TaskLink {
  title: string;
  url: string;
}

export interface Task {
  id: number;
  chapter_id: number;
  title: string;
  description: string | null;
  type: TaskType;
  xp_reward: number;
  order_index: number;
  links: string | null; // JSON string of TaskLink[]
  created_at: string;
}

// Task с распарсенными links
export interface TaskWithLinks extends Omit<Task, 'links'> {
  links: TaskLink[] | null;
}

export interface CreateTaskDto {
  chapter_id: number;
  title: string;
  description?: string;
  type: TaskType;
  xp_reward?: number;
  order_index?: number;
  links?: TaskLink[];
}

export interface UpdateTaskDto {
  title?: string;
  description?: string | null;
  type?: TaskType;
  xp_reward?: number;
  order_index?: number;
  links?: TaskLink[] | null;
}

// ─── TaskCompletion ───────────────────────────────────────────

export type CompletionStatus = 'completed' | 'skipped';
export type Difficulty = 'easy' | 'medium' | 'hard';

export interface TaskCompletion {
  id: number;
  task_id: number;
  status: CompletionStatus;
  note: string | null;
  difficulty: Difficulty | null;
  completed_at: string;
}

export interface CompleteTaskDto {
  note?: string;
  difficulty: Difficulty; // обязательна по ТЗ
}

export interface SkipTaskDto {
  note?: string;
}

// ─── Полный роадмап (для GET /:id) ───────────────────────────

export interface TaskWithStatus extends TaskWithLinks {
  completion: TaskCompletion | null;
  status: TaskStatus;
}

export interface ChapterWithTasks extends Chapter {
  tasks: TaskWithStatus[];
  total_tasks: number;
  completed_tasks: number;
}

export interface RoadmapFull extends Roadmap {
  chapters: ChapterWithTasks[];
  total_tasks: number;
  completed_tasks: number;
}

// ─── Session ─────────────────────────────────────────────────

export interface SessionPause {
  start: string;
  end: string | null;
}

export interface Session {
  id: number;
  roadmap_id: number | null;
  started_at: string;
  ended_at: string | null;
  pauses: string | null; // JSON string of SessionPause[]
  net_duration_sec: number | null;
}

export interface SessionWithPauses extends Omit<Session, 'pauses'> {
  pauses: SessionPause[]
  roadmap_title?: string | null
}

// ─── Stats ───────────────────────────────────────────────────

export interface UserStats {
  id: number;
  total_xp: number;
  level: number;
  current_streak: number;
  longest_streak: number;
  total_tasks_done: number;
  total_session_sec: number;
  last_active_date: string | null;
}

export interface StreakDay {
  date: string;
  tasks_done: number;
  session_sec: number;
}

export interface Achievement {
  id: number;
  achievement_key: string;
  unlocked_at: string;
}

// ─── API Response helpers ─────────────────────────────────────

export interface ApiError {
  error: string;
  details?: unknown;
}

// Статус доступности задания (GET /tasks/:id/status)
export interface TaskAvailability {
  canComplete: boolean;
  reason: string | null;       // null если доступно
  skippedTaskId: number | null; // id долга, если заблокировано
  alreadyDone: boolean;        // true если уже завершено/пропущено
}