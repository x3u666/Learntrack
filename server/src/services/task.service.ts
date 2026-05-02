// ============================================================
// LearnTrack — сервис тасков
// CRUD тасков + выполнение/отмена + XP + стрики + уровень
// ============================================================

import { db } from '../db/init'
import {
  taskQueries,
  chapterQueries,
  completionQueries,
  statsQueries,
  streakQueries,
  now,
} from '../db/queries'
import type {
  Task,
  TaskWithLinks,
  TaskWithStatus,
  TaskCompletion,
  CreateTaskDto,
  UpdateTaskDto,
  CompleteTaskDto,
} from '../types'

// ─── XP / Level helpers ───────────────────────────────────────

// Формула уровня: level = floor(sqrt(total_xp / 100)) + 1
// level 1 = 0 xp, level 2 = 100 xp, level 3 = 400 xp, level 4 = 900 xp
function calcLevel(totalXp: number): number {
  return Math.floor(Math.sqrt(totalXp / 100)) + 1
}

// ─── Streak helpers ───────────────────────────────────────────

function todayDate(): string {
  return new Date().toISOString().slice(0, 10) // "YYYY-MM-DD"
}

function yesterdayDate(): string {
  const d = new Date()
  d.setDate(d.getDate() - 1)
  return d.toISOString().slice(0, 10)
}

// Пересчитывает current_streak и longest_streak после выполнения задания
function recalcStreak(): void {
  const stats = statsQueries.get.get() as {
    current_streak: number
    longest_streak: number
    last_active_date: string | null
  }

  const today = todayDate()
  const yesterday = yesterdayDate()
  const last = stats.last_active_date

  let newStreak: number

  if (last === today) {
    // Уже был активен сегодня — стрик не меняется
    newStreak = stats.current_streak
  } else if (last === yesterday) {
    // Активен вчера — продолжаем стрик
    newStreak = stats.current_streak + 1
  } else {
    // Пропуск или первый раз — сбрасываем
    newStreak = 1
  }

  statsQueries.updateStreak.run(newStreak, newStreak)
}

// ─── Link helpers ─────────────────────────────────────────────

function parseLinks(raw: string | null): TaskWithLinks['links'] {
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function serializeLinks(links: TaskWithLinks['links']): string | null {
  if (!links || links.length === 0) return null
  return JSON.stringify(links)
}

// ─── Получить таск с completion ───────────────────────────────

export function getTaskWithStatus(taskId: number): TaskWithStatus | null {
  const task = taskQueries.getById.get(taskId) as Task | undefined
  if (!task) return null

  const completion = (completionQueries.getLatestByTask.get(taskId) as TaskCompletion | undefined) ?? null

  const status: TaskWithStatus['status'] = completion
    ? (completion.status as TaskWithStatus['status'])
    : 'not_started'

  return {
    ...task,
    links: parseLinks(task.links),
    completion,
    status,
  }
}

// ─── Создание ─────────────────────────────────────────────────

export function createTask(dto: CreateTaskDto): Task | null {
  const chapter = chapterQueries.getById.get(dto.chapter_id)
  if (!chapter) return null

  let orderIndex = dto.order_index
  if (orderIndex === undefined) {
    const max = taskQueries.getMaxOrderIndex.get(dto.chapter_id) as {
      max_order: number | null
    }
    orderIndex = (max.max_order ?? -1) + 1
  }

  const result = taskQueries.create.run(
    dto.chapter_id,
    dto.title,
    dto.description ?? null,
    dto.type,
    dto.xp_reward ?? 10,
    orderIndex,
    serializeLinks(dto.links ?? null),
    now(),
  )

  return taskQueries.getById.get(result.lastInsertRowid as number) as Task
}

// ─── Обновление ───────────────────────────────────────────────

export function updateTask(id: number, dto: UpdateTaskDto): Task | null {
  const existing = taskQueries.getById.get(id) as Task | undefined
  if (!existing) return null

  taskQueries.update.run(
    dto.title ?? null,
    dto.description ?? null,
    dto.type ?? null,
    dto.xp_reward ?? null,
    dto.order_index ?? null,
    dto.links !== undefined ? serializeLinks(dto.links) : null,
    id,
  )

  return taskQueries.getById.get(id) as Task
}

// ─── Удаление ─────────────────────────────────────────────────

export function deleteTask(id: number): boolean {
  const existing = taskQueries.getById.get(id) as Task | undefined
  if (!existing) return false

  // CASCADE удалит completions автоматически
  taskQueries.remove.run(id)

  // Нормализуем order_index оставшихся тасков в главе
  const siblings = taskQueries.getByChapter.all(existing.chapter_id) as Task[]
  const reorder = db.transaction((tasks: Task[]) => {
    tasks.forEach((t, idx) => {
      taskQueries.updateOrderIndex.run(idx, t.id)
    })
  })
  reorder(siblings)

  return true
}

// ─── Выполнение задания ───────────────────────────────────────

export interface CompleteTaskResult {
  completion: TaskCompletion
  xpGained: number
  newLevel: number | null // null если уровень не изменился
  streakDay: string
}

export function completeTask(
  taskId: number,
  dto: CompleteTaskDto,
): CompleteTaskResult | null {
  const task = taskQueries.getById.get(taskId) as Task | undefined
  if (!task) return null

  // Идемпотентность: если уже выполнен — возвращаем существующий completion
  const existing = completionQueries.getLatestByTask.get(taskId) as TaskCompletion | undefined
  if (existing?.status === 'completed') {
    const stats = statsQueries.get.get() as { level: number }
    return {
      completion: existing,
      xpGained: 0,
      newLevel: null,
      streakDay: todayDate(),
    }
  }

  const today = todayDate()

  // Всё в одной транзакции — атомарно
  const transaction = db.transaction(() => {
    // 1. Записываем completion
    const result = completionQueries.create.run(
      taskId,
      'completed',
      dto.note ?? null,
      dto.difficulty,
      now(),
    )

    // 2. Обновляем stats (XP + tasks_done + last_active_date)
    statsQueries.afterTaskComplete.run(task.xp_reward, today)

    // 3. Обновляем streak-запись дня
    streakQueries.upsert.run(today, 1, 0)

    return result.lastInsertRowid as number
  })

  const completionId = transaction()

  // Пересчёт стрика — после транзакции, читаем свежие данные
  recalcStreak()

  // Пересчёт уровня
  const freshStats = statsQueries.get.get() as {
    total_xp: number
    level: number
  }
  const newCalcLevel = calcLevel(freshStats.total_xp)
  let newLevel: number | null = null

  if (newCalcLevel !== freshStats.level) {
    statsQueries.updateLevel.run(newCalcLevel)
    newLevel = newCalcLevel
  }

  const completion = completionQueries.getByTask.all(taskId)[0] as TaskCompletion

  return {
    completion,
    xpGained: task.xp_reward,
    newLevel,
    streakDay: today,
  }
}

// ─── Отмена выполнения (undo) ─────────────────────────────────

export interface UndoTaskResult {
  xpLost: number
  newLevel: number | null
}

export function undoTask(taskId: number): UndoTaskResult | null {
  const task = taskQueries.getById.get(taskId) as Task | undefined
  if (!task) return null

  const existing = completionQueries.getLatestByTask.get(taskId) as TaskCompletion | undefined
  if (!existing || existing.status !== 'completed') return null

  const transaction = db.transaction(() => {
    completionQueries.removeByTask.run(taskId)
    statsQueries.afterTaskUndo.run(task.xp_reward)
  })

  transaction()

  // Пересчёт уровня после потери XP
  const freshStats = statsQueries.get.get() as {
    total_xp: number
    level: number
  }
  const newCalcLevel = calcLevel(freshStats.total_xp)
  let newLevel: number | null = null

  if (newCalcLevel !== freshStats.level) {
    statsQueries.updateLevel.run(newCalcLevel)
    newLevel = newCalcLevel
  }

  return {
    xpLost: task.xp_reward,
    newLevel,
  }
}

// ─── Пропуск задания ──────────────────────────────────────────

export function skipTask(
  taskId: number,
  note?: string,
): TaskCompletion | null {
  const task = taskQueries.getById.get(taskId) as Task | undefined
  if (!task) return null

  // Нельзя пропустить уже выполненное
  const existing = completionQueries.getLatestByTask.get(taskId) as TaskCompletion | undefined
  if (existing?.status === 'completed') return null

  // Если уже пропущено — обновляем заметку (удаляем старый, создаём новый)
  if (existing?.status === 'skipped') {
    completionQueries.removeByTask.run(taskId)
  }

  completionQueries.create.run(
    taskId,
    'skipped',
    note ?? null,
    null,
    now(),
  )

  return completionQueries.getLatestByTask.get(taskId) as TaskCompletion
}