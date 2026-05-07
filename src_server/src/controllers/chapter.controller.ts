// ============================================================
// LearnTrack — контроллер глав
// ============================================================

import { Request, Response } from 'express'
import { z } from 'zod'
import {
  createChapter,
  updateChapter,
  deleteChapter,
  reorderTasks,
} from '../services/chapter.service'

// ─── Схемы валидации ──────────────────────────────────────────

const createSchema = z.object({
  roadmap_id: z.number().int().positive(),
  title: z.string().min(1, 'Название обязательно').max(100),
  description: z.string().max(500).optional(),
  order_index: z.number().int().min(0).optional(),
})

const updateSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  description: z.string().max(500).nullable().optional(),
  order_index: z.number().int().min(0).optional(),
})

const reorderSchema = z.object({
  items: z
    .array(
      z.object({
        id: z.number().int().positive(),
        order_index: z.number().int().min(0),
      }),
    )
    .min(1),
})

// ─── Helpers ─────────────────────────────────────────────────

function parseId(raw: string | string[]): number | null {
  if (Array.isArray(raw)) return null
  const n = parseInt(raw, 10)
  return isNaN(n) || n <= 0 ? null : n
}

// ─── Handlers ─────────────────────────────────────────────────

// POST /api/v1/chapters
export function create(req: Request, res: Response): void {
  const parsed = createSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(422).json({ error: 'Ошибка валидации', details: parsed.error.flatten() })
    return
  }

  const chapter = createChapter(parsed.data)
  if (!chapter) {
    res.status(404).json({ error: 'Роадмап не найден' })
    return
  }

  res.status(201).json({ data: chapter })
}

// PATCH /api/v1/chapters/:id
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

  const chapter = updateChapter(id, parsed.data)
  if (!chapter) {
    res.status(404).json({ error: 'Глава не найдена' })
    return
  }

  res.json({ data: chapter })
}

// DELETE /api/v1/chapters/:id
export function remove(req: Request, res: Response): void {
  const id = parseId(req.params.id)
  if (!id) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const ok = deleteChapter(id)
  if (!ok) {
    res.status(404).json({ error: 'Глава не найдена' })
    return
  }

  res.status(204).send()
}

// POST /api/v1/chapters/:id/reorder-tasks
export function reorderTasksHandler(req: Request, res: Response): void {
  const id = parseId(req.params.id)
  if (!id) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const parsed = reorderSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(422).json({ error: 'Ошибка валидации', details: parsed.error.flatten() })
    return
  }

  const ok = reorderTasks(id, parsed.data.items)
  if (!ok) {
    res.status(404).json({ error: 'Глава не найдена' })
    return
  }

  res.status(204).send()
}