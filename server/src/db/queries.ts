// ============================================================
// LearnTrack — все SQL-запросы к БД
// better-sqlite3 не поддерживает generics в prepare() —
// типизируем через as на уровне сервисов
// ============================================================

import { db } from './init'

// ─── Helpers ─────────────────────────────────────────────────

export function now(): string {
  return new Date().toISOString()
}

// ─── Roadmaps ────────────────────────────────────────────────

export const roadmapQueries = {
  getAll: db.prepare(`
    SELECT * FROM roadmaps
    ORDER BY is_active DESC, created_at DESC
  `),

  getById: db.prepare(`
    SELECT * FROM roadmaps WHERE id = ?
  `),

  getProgress: db.prepare(`
    SELECT
      COUNT(t.id)                                          AS total,
      COUNT(CASE WHEN tc.status = 'completed' THEN 1 END) AS completed
    FROM chapters c
    JOIN tasks t ON t.chapter_id = c.id
    LEFT JOIN task_completions tc ON tc.task_id = t.id
    WHERE c.roadmap_id = ?
  `),

  create: db.prepare(`
    INSERT INTO roadmaps (title, description, cover_emoji, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)
  `),

  update: db.prepare(`
    UPDATE roadmaps
    SET title       = COALESCE(?, title),
        description = COALESCE(?, description),
        cover_emoji = COALESCE(?, cover_emoji),
        is_active   = COALESCE(?, is_active),
        updated_at  = ?
    WHERE id = ?
  `),

  remove: db.prepare(`
    DELETE FROM roadmaps WHERE id = ?
  `),
}

// ─── Chapters ────────────────────────────────────────────────

export const chapterQueries = {
  getByRoadmap: db.prepare(`
    SELECT * FROM chapters
    WHERE roadmap_id = ?
    ORDER BY order_index ASC
  `),

  getById: db.prepare(`
    SELECT * FROM chapters WHERE id = ?
  `),

  getMaxOrderIndex: db.prepare(`
    SELECT MAX(order_index) AS max_order
    FROM chapters
    WHERE roadmap_id = ?
  `),

  getProgress: db.prepare(`
    SELECT
      COUNT(t.id)                                          AS total,
      COUNT(CASE WHEN tc.status = 'completed' THEN 1 END) AS completed
    FROM tasks t
    LEFT JOIN task_completions tc ON tc.task_id = t.id
    WHERE t.chapter_id = ?
  `),

  create: db.prepare(`
    INSERT INTO chapters (roadmap_id, title, description, order_index, created_at)
    VALUES (?, ?, ?, ?, ?)
  `),

  update: db.prepare(`
    UPDATE chapters
    SET title       = COALESCE(?, title),
        description = COALESCE(?, description),
        order_index = COALESCE(?, order_index)
    WHERE id = ?
  `),

  updateOrderIndex: db.prepare(`
    UPDATE chapters SET order_index = ? WHERE id = ?
  `),

  remove: db.prepare(`
    DELETE FROM chapters WHERE id = ?
  `),
}

// ─── Tasks ───────────────────────────────────────────────────

export const taskQueries = {
  getByChapter: db.prepare(`
    SELECT * FROM tasks
    WHERE chapter_id = ?
    ORDER BY order_index ASC
  `),

  getById: db.prepare(`
    SELECT * FROM tasks WHERE id = ?
  `),

  getByRoadmapWithCompletion: db.prepare(`
    SELECT
      t.*,
      tc.id         AS completion_id,
      tc.status     AS completion_status,
      tc.note       AS completion_note,
      tc.difficulty AS completion_difficulty,
      tc.completed_at
    FROM chapters c
    JOIN tasks t ON t.chapter_id = c.id
    LEFT JOIN task_completions tc ON tc.task_id = t.id
    WHERE c.roadmap_id = ?
    ORDER BY c.order_index ASC, t.order_index ASC
  `),

  getMaxOrderIndex: db.prepare(`
    SELECT MAX(order_index) AS max_order
    FROM tasks
    WHERE chapter_id = ?
  `),

  create: db.prepare(`
    INSERT INTO tasks
      (chapter_id, title, description, type, xp_reward, order_index, links, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `),

  update: db.prepare(`
    UPDATE tasks
    SET title       = COALESCE(?, title),
        description = COALESCE(?, description),
        type        = COALESCE(?, type),
        xp_reward   = COALESCE(?, xp_reward),
        order_index = COALESCE(?, order_index),
        links       = COALESCE(?, links)
    WHERE id = ?
  `),

  updateOrderIndex: db.prepare(`
    UPDATE tasks SET order_index = ? WHERE id = ?
  `),

  remove: db.prepare(`
    DELETE FROM tasks WHERE id = ?
  `),
}

// ─── Task Completions ─────────────────────────────────────────

export const completionQueries = {
  getByTask: db.prepare(`
    SELECT * FROM task_completions
    WHERE task_id = ?
    ORDER BY completed_at DESC
  `),

  getLatestByTask: db.prepare(`
    SELECT * FROM task_completions
    WHERE task_id = ?
    ORDER BY completed_at DESC
    LIMIT 1
  `),

  isCompleted: db.prepare(`
    SELECT COUNT(*) AS cnt
    FROM task_completions
    WHERE task_id = ? AND status = 'completed'
  `),

  create: db.prepare(`
    INSERT INTO task_completions (task_id, status, note, difficulty, completed_at)
    VALUES (?, ?, ?, ?, ?)
  `),

  removeByTask: db.prepare(`
    DELETE FROM task_completions WHERE task_id = ?
  `),
}

// ─── User Stats ───────────────────────────────────────────────

export const statsQueries = {
  get: db.prepare(`
    SELECT * FROM user_stats WHERE id = 1
  `),

  afterTaskComplete: db.prepare(`
    UPDATE user_stats
    SET total_xp         = total_xp + ?,
        total_tasks_done = total_tasks_done + 1,
        last_active_date = ?
    WHERE id = 1
  `),

  afterTaskUndo: db.prepare(`
    UPDATE user_stats
    SET total_xp         = MAX(0, total_xp - ?),
        total_tasks_done = MAX(0, total_tasks_done - 1)
    WHERE id = 1
  `),

  updateStreak: db.prepare(`
    UPDATE user_stats
    SET current_streak = ?,
        longest_streak = MAX(longest_streak, ?)
    WHERE id = 1
  `),

  updateLevel: db.prepare(`
    UPDATE user_stats SET level = ? WHERE id = 1
  `),
}

// ─── Streaks ──────────────────────────────────────────────────

export const streakQueries = {
  getByDate: db.prepare(`
    SELECT * FROM streaks WHERE date = ?
  `),

  getLast30Days: db.prepare(`
    SELECT * FROM streaks
    ORDER BY date DESC
    LIMIT 30
  `),

  upsert: db.prepare(`
    INSERT INTO streaks (date, tasks_done, session_sec)
    VALUES (?, ?, ?)
    ON CONFLICT(date) DO UPDATE SET
      tasks_done  = tasks_done  + excluded.tasks_done,
      session_sec = session_sec + excluded.session_sec
  `),
}

// ─── Achievements ─────────────────────────────────────────────

export const achievementQueries = {
  getAll: db.prepare(`
    SELECT * FROM achievements ORDER BY unlocked_at DESC
  `),

  getByKey: db.prepare(`
    SELECT * FROM achievements WHERE achievement_key = ?
  `),

  unlock: db.prepare(`
    INSERT OR IGNORE INTO achievements (achievement_key, unlocked_at)
    VALUES (?, ?)
  `),
}

// ─── Sessions ─────────────────────────────────────────────────

export const sessionQueries = {
  getActive: db.prepare(`
    SELECT * FROM sessions
    WHERE ended_at IS NULL
    LIMIT 1
  `),

  getByRoadmap: db.prepare(`
    SELECT * FROM sessions
    WHERE roadmap_id = ?
    ORDER BY started_at DESC
  `),

  create: db.prepare(`
    INSERT INTO sessions (roadmap_id, started_at)
    VALUES (?, ?)
  `),

  end: db.prepare(`
    UPDATE sessions
    SET ended_at         = ?,
        net_duration_sec = ?,
        pauses           = ?
    WHERE id = ?
  `),

  updatePauses: db.prepare(`
    UPDATE sessions SET pauses = ? WHERE id = ?
  `),
}