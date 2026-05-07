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


// Первое пропущенное задание раньше taskId по порядку (для not_started заданий)
  getFirstSkippedInRoadmap: db.prepare(`
    SELECT t.id
    FROM chapters c
    JOIN tasks t ON t.chapter_id = c.id
    JOIN task_completions tc ON tc.task_id = t.id
    JOIN tasks t2 ON t2.id = ?
    JOIN chapters c2 ON c2.id = t2.chapter_id
    WHERE c.roadmap_id = ?
      AND tc.status = 'skipped'
      AND t.id != ?
      AND (c.order_index < c2.order_index
        OR (c.order_index = c2.order_index AND t.order_index < t2.order_index))
    ORDER BY c.order_index ASC, t.order_index ASC
    LIMIT 1
  `),

  // Любое пропущенное задание в роадмапе (для not_started заданий)
  getAnySkippedInRoadmap: db.prepare(`
    SELECT t.id
    FROM chapters c
    JOIN tasks t ON t.chapter_id = c.id
    JOIN task_completions tc ON tc.task_id = t.id
    WHERE c.roadmap_id = ?
      AND tc.status = 'skipped'
      AND t.id != ?
    ORDER BY c.order_index ASC, t.order_index ASC
    LIMIT 1
    OFFSET 1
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

  afterSessionEnd: db.prepare(`
    UPDATE user_stats
    SET total_session_sec = total_session_sec + ?
    WHERE id = 1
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

// ─── Achievement helpers ──────────────────────────────────────

export const achievementHelperQueries = {
  // Есть ли хотя бы одна завершённая глава (все таски completed)
  hasCompletedChapter: db.prepare(`
    SELECT COUNT(*) AS cnt
    FROM chapters c
    WHERE (
      SELECT COUNT(*) FROM tasks t WHERE t.chapter_id = c.id
    ) > 0
    AND (
      SELECT COUNT(*) FROM tasks t WHERE t.chapter_id = c.id
    ) = (
      SELECT COUNT(*) FROM tasks t
      JOIN task_completions tc ON tc.task_id = t.id
      WHERE t.chapter_id = c.id AND tc.status = 'completed'
    )
  `),

  // Есть ли хотя бы один завершённый роадмап (все главы завершены)
  hasCompletedRoadmap: db.prepare(`
    SELECT COUNT(*) AS cnt
    FROM roadmaps r
    WHERE (
      SELECT COUNT(*) FROM chapters c WHERE c.roadmap_id = r.id
    ) > 0
    AND (
      SELECT COUNT(*) FROM tasks t
      JOIN chapters c ON t.chapter_id = c.id
      WHERE c.roadmap_id = r.id
    ) > 0
    AND (
      SELECT COUNT(*) FROM tasks t
      JOIN chapters c ON t.chapter_id = c.id
      WHERE c.roadmap_id = r.id
    ) = (
      SELECT COUNT(*) FROM tasks t
      JOIN chapters c ON t.chapter_id = c.id
      JOIN task_completions tc ON tc.task_id = t.id
      WHERE c.roadmap_id = r.id AND tc.status = 'completed'
    )
  `),

  // Выполнено ли 5+ заданий за один календарный день
  hasSpeedRun: db.prepare(`
    SELECT COUNT(*) AS cnt
    FROM (
      SELECT DATE(completed_at) AS day, COUNT(*) AS done
      FROM task_completions
      WHERE status = 'completed'
      GROUP BY DATE(completed_at)
      HAVING done >= 5
    )
  `),

    // 3+ заданий подряд с оценкой 'hard'
  hasHardWorker: db.prepare(`
    SELECT COUNT(*) AS cnt
    FROM (
      SELECT tc1.id
      FROM task_completions tc1
      WHERE tc1.status = 'completed'
        AND tc1.difficulty = 'hard'
        AND (
          SELECT COUNT(*) FROM task_completions tc2
          WHERE tc2.status = 'completed'
            AND tc2.difficulty = 'hard'
            AND tc2.completed_at <= tc1.completed_at
        ) >= 3
        AND NOT EXISTS (
          SELECT 1 FROM task_completions tc3
          WHERE tc3.status = 'completed'
            AND tc3.difficulty != 'hard'
            AND tc3.completed_at > (
              SELECT MAX(tc4.completed_at) FROM task_completions tc4
              WHERE tc4.status = 'completed'
                AND tc4.difficulty = 'hard'
                AND tc4.completed_at < tc1.completed_at
            )
            AND tc3.completed_at < tc1.completed_at
        )
      LIMIT 1
    )
  `),

  // Заметки к 10+ заданиям
  hasNoteTaker: db.prepare(`
    SELECT COUNT(*) AS cnt
    FROM task_completions
    WHERE status = 'completed'
      AND note IS NOT NULL
      AND TRIM(note) != ''
  `),

  // Нет ни одного skipped за последние 7 дней
  hasNoDebt: db.prepare(`
    SELECT COUNT(*) AS cnt
    FROM task_completions
    WHERE status = 'skipped'
      AND completed_at >= DATE('now', '-7 days')
  `),
}

// ─── Sessions ─────────────────────────────────────────────────

export const sessionQueries = {
  getActive: db.prepare(`
    SELECT * FROM sessions
    WHERE ended_at IS NULL
    LIMIT 1
  `),

    getById: db.prepare(`
    SELECT * FROM sessions WHERE id = ?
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

  getAll: db.prepare(`
    SELECT s.*, r.title as roadmap_title
    FROM sessions s
    LEFT JOIN roadmaps r ON s.roadmap_id = r.id
    WHERE s.ended_at IS NOT NULL
    ORDER BY s.started_at DESC
    LIMIT 50
  `),
}

// ─── Activity / Roadmap stats ─────────────────────────────────

export const activityQueries = {
  // Активность по дням для графиков (последние N дней через bind)
  // Используем getLast30Days из streakQueries, плюс вот этот для произвольного числа дней
  getLastNDays: db.prepare(`
    SELECT date, tasks_done, session_sec
    FROM streaks
    ORDER BY date DESC
    LIMIT ?
  `),

  // Распределение сложности выполненных заданий
  difficultyDistribution: db.prepare(`
    SELECT difficulty, COUNT(*) AS cnt
    FROM task_completions
    WHERE status = 'completed' AND difficulty IS NOT NULL
    GROUP BY difficulty
  `),

  // Прогресс роадмапа: total / completed / skipped, разбивка по главам
  roadmapProgress: db.prepare(`
    SELECT
      r.id           AS roadmap_id,
      r.title        AS roadmap_title,
      COUNT(t.id)    AS total_tasks,
      COUNT(CASE WHEN tc.status = 'completed' THEN 1 END) AS completed_tasks,
      COUNT(CASE WHEN tc.status = 'skipped'   THEN 1 END) AS skipped_tasks
    FROM roadmaps r
    LEFT JOIN chapters c ON c.roadmap_id = r.id
    LEFT JOIN tasks t ON t.chapter_id = c.id
    LEFT JOIN task_completions tc ON tc.task_id = t.id
    WHERE r.id = ?
    GROUP BY r.id
  `),

  // Прогресс по главам внутри роадмапа
  chapterProgress: db.prepare(`
    SELECT
      c.id           AS chapter_id,
      c.title        AS chapter_title,
      c.order_index,
      COUNT(t.id)    AS total_tasks,
      COUNT(CASE WHEN tc.status = 'completed' THEN 1 END) AS completed_tasks,
      COUNT(CASE WHEN tc.status = 'skipped'   THEN 1 END) AS skipped_tasks
    FROM chapters c
    LEFT JOIN tasks t ON t.chapter_id = c.id
    LEFT JOIN task_completions tc ON tc.task_id = t.id
    WHERE c.roadmap_id = ?
    GROUP BY c.id
    ORDER BY c.order_index ASC
  `),

  // Суммарное время сессий по роадмапу
  roadmapSessionTime: db.prepare(`
    SELECT COALESCE(SUM(net_duration_sec), 0) AS total_sec
    FROM sessions
    WHERE roadmap_id = ? AND ended_at IS NOT NULL
  `),
}

// ─── Dashboard ────────────────────────────────────────────────
export const dashboardQueries = {
  // Следующее невыполненное задание (первое not_started без долга)
  getNextTask: db.prepare(`
    SELECT t.id, t.title, t.type, t.xp_reward,
           c.title as chapter_title, r.id as roadmap_id, r.title as roadmap_title
    FROM tasks t
    JOIN chapters c ON t.chapter_id = c.id
    JOIN roadmaps r ON c.roadmap_id = r.id
    WHERE r.is_active = 1
      AND NOT EXISTS (
        SELECT 1 FROM task_completions tc WHERE tc.task_id = t.id
      )
    ORDER BY r.id, c.order_index, t.order_index
    LIMIT 1
  `),

  // Первое skipped задание (долг)
  getFirstDebt: db.prepare(`
    SELECT t.id, t.title, r.id as roadmap_id
    FROM tasks t
    JOIN chapters c ON t.chapter_id = c.id
    JOIN roadmaps r ON c.roadmap_id = r.id
    JOIN task_completions tc ON tc.task_id = t.id
    WHERE tc.status = 'skipped' AND r.is_active = 1
    ORDER BY r.id, c.order_index, t.order_index
    LIMIT 1
  `),

  // XP и задания за последние 7 дней
  getWeeklyStats: db.prepare(`
    SELECT
      COALESCE(SUM(s.tasks_done), 0) as tasks_this_week,
      COALESCE(SUM(s.session_sec), 0) as session_sec_this_week
    FROM streaks s
    WHERE s.date >= date('now', '-6 days')
  `),

  getWeeklyXp: db.prepare(`
    SELECT COALESCE(SUM(
      CASE
        WHEN t.type = 'practice' AND tc.difficulty = 'easy' THEN 15
        WHEN t.type = 'practice' AND tc.difficulty = 'medium' THEN 25
        WHEN t.type = 'practice' AND tc.difficulty = 'hard' THEN 40
        WHEN t.type = 'theory' AND tc.difficulty = 'easy' THEN 8
        WHEN t.type = 'theory' AND tc.difficulty = 'medium' THEN 12
        WHEN t.type = 'theory' AND tc.difficulty = 'hard' THEN 18
        ELSE 10
      END
    ), 0) as xp_this_week
    FROM task_completions tc
    JOIN tasks t ON t.id = tc.task_id
    WHERE tc.status = 'completed'
      AND date(tc.completed_at) >= date('now', '-6 days')
  `),
}