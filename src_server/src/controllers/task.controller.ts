// ============================================================
// LearnTrack — контроллер тасков
// CRUD + complete / undo / skip + проверка достижений
// ============================================================

import { Request, Response } from 'express'
import { z } from 'zod'
import {
  getTaskWithStatus,
  getTaskAvailability,
  createTask,
  updateTask,
  deleteTask,
  completeTask,
  undoTask,
  skipTask,
} from '../services/task.service'
import { checkAndUnlockAchievements } from '../services/stats.service'

// ─── Схемы валидации ──────────────────────────────────────────

const createSchema = z.object({
  chapter_id: z.number().int().positive(),
  title: z.string().min(1, 'Название обязательно').max(200),
  description: z.string().max(2000).optional(),
  type: z.enum(['practice', 'theory']),
  xp_reward: z.number().int().min(1).max(1000).optional(),
  order_index: z.number().int().min(0).optional(),
  links: z
    .array(
      z.object({
        title: z.string().min(1).max(200),
        url: z.string().url('Некорректный URL'),
      }),
    )
    .max(10)
    .optional(),
})

const updateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  type: z.enum(['practice', 'theory']).optional(),
  xp_reward: z.number().int().min(1).max(1000).optional(),
  order_index: z.number().int().min(0).optional(),
  links: z
    .array(
      z.object({
        title: z.string().min(1).max(200),
        url: z.string().url('Некорректный URL'),
      }),
    )
    .max(10)
    .nullable()
    .optional(),
})

const completeSchema = z.object({
  difficulty: z.enum(['easy', 'medium', 'hard']),
  note: z.string().max(1000).optional(),
})

const skipSchema = z.object({
  note: z.string().max(1000).optional(),
})

// ─── Helpers ─────────────────────────────────────────────────

function parseId(raw: string | string[]): number | null {
  if (Array.isArray(raw)) return null
  const n = parseInt(raw, 10)
  return isNaN(n) || n <= 0 ? null : n
}

// ─── Handlers ─────────────────────────────────────────────────

// GET /api/v1/tasks/:id
export function detail(req: Request, res: Response): void {
  const id = parseId(req.params.id)
  if (!id) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const task = getTaskWithStatus(id)
  if (!task) {
    res.status(404).json({ error: 'Задание не найдено' })
    return
  }

  res.json({ data: task })
}

// GET /api/v1/tasks/:id/status
export function status(req: Request, res: Response): void {
  const id = parseId(req.params.id)
  if (!id) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const availability = getTaskAvailability(id)
  if (!availability) {
    res.status(404).json({ error: 'Задание не найдено' })
    return
  }

  res.json({ data: availability })
}

// POST /api/v1/tasks
export function create(req: Request, res: Response): void {
  const parsed = createSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(422).json({ error: 'Ошибка валидации', details: parsed.error.flatten() })
    return
  }

  const task = createTask(parsed.data)
  if (!task) {
    res.status(404).json({ error: 'Глава не найдена' })
    return
  }

  res.status(201).json({ data: task })
}

// PATCH /api/v1/tasks/:id
export function update(req: Request, res: Response): void {
  const id = parseId(req.params.id)
  if (!id) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const parsed = updateSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(422).json({ error: 'Ошибка валидации', details: parsed.error.flatten() })
    return
  }

  const task = updateTask(id, parsed.data)
  if (!task) {
    res.status(404).json({ error: 'Задание не найдено' })
    return
  }

  res.json({ data: task })
}

// DELETE /api/v1/tasks/:id
export function remove(req: Request, res: Response): void {
  const id = parseId(req.params.id)
  if (!id) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const ok = deleteTask(id)
  if (!ok) {
    res.status(404).json({ error: 'Задание не найдено' })
    return
  }

  res.status(204).send()
}

// POST /api/v1/tasks/:id/complete
export function complete(req: Request, res: Response): void {
  const id = parseId(req.params.id)
  if (!id) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const availability = getTaskAvailability(id)
  if (availability) {
    // Заблокировано долгом — возвращаем 403 со ссылкой на долг
    if (!availability.canComplete && availability.skippedTaskId !== null) {
      res.status(403).json({
        error: availability.reason,
        skipped_task_id: availability.skippedTaskId,
      })
      return
    }
    // Уже выполнено/пропущено — пропускаем блокировку, completeTask вернёт идемпотентный ответ
  }

  const parsed = completeSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(422).json({ error: 'Ошибка валидации', details: parsed.error.flatten() })
    return
  }

  const result = completeTask(id, parsed.data)
  if (!result) {
    res.status(404).json({ error: 'Задание не найдено' })
    return
  }

  // Проверяем достижения после каждого выполнения
  const newAchievements = checkAndUnlockAchievements()

  res.json({
    data: {
      completion: result.completion,
      xp_gained: result.xpGained,
      new_level: result.newLevel,
      streak_day: result.streakDay,
      new_achievements: newAchievements,
    },
  })
}

// POST /api/v1/tasks/:id/undo
export function undo(req: Request, res: Response): void {
  const id = parseId(req.params.id)
  if (!id) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const result = undoTask(id)
  if (!result) {
    res.status(404).json({ error: 'Задание не найдено или не выполнено' })
    return
  }

  res.json({
    data: {
      xp_lost: result.xpLost,
      new_level: result.newLevel,
    },
  })
}

// POST /api/v1/tasks/:id/skip
export function skip(req: Request, res: Response): void {
  const id = parseId(req.params.id)
  if (!id) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const parsed = skipSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(422).json({ error: 'Ошибка валидации', details: parsed.error.flatten() })
    return
  }

  const completion = skipTask(id, parsed.data.note)
  if (!completion) {
    res.status(409).json({ error: 'Задание уже выполнено или не найдено' })
    return
  }

  res.json({ data: completion })
}