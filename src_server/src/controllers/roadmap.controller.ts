// ============================================================
// LearnTrack — контроллер роадмапов
// Валидация входных данных через zod + вызов сервиса
// ============================================================

import { Request, Response } from 'express'
import { z } from 'zod'
import {
  getAllRoadmaps,
  getRoadmapById,
  createRoadmap,
  updateRoadmap,
  archiveRoadmap,
  restoreRoadmap,
  deleteRoadmap,
  reorderChapters,
} from '../services/roadmap.service'

// ─── Схемы валидации ──────────────────────────────────────────

const createSchema = z.object({
  title: z.string().min(1, 'Название обязательно').max(100),
  description: z.string().max(500).optional(),
  cover_emoji: z.string().max(10).optional(),
})

const updateSchema = z.object({
  title: z.string().min(1).max(100).optional(),
  description: z.string().max(500).nullable().optional(),
  cover_emoji: z.string().max(10).nullable().optional(),
  is_active: z.union([z.literal(0), z.literal(1)]).optional(),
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

// GET /api/v1/roadmaps
export function list(req: Request, res: Response): void {
  const roadmaps = getAllRoadmaps()
  res.json({ data: roadmaps })
}

// GET /api/v1/roadmaps/:id
export function detail(req: Request, res: Response): void {
  const id = parseId(req.params.id)
  if (!id) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const roadmap = getRoadmapById(id)
  if (!roadmap) {
    res.status(404).json({ error: 'Роадмап не найден' })
    return
  }

  res.json({ data: roadmap })
}

// POST /api/v1/roadmaps
export function create(req: Request, res: Response): void {
  const parsed = createSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(422).json({ error: 'Ошибка валидации', details: parsed.error.flatten() })
    return
  }

  const roadmap = createRoadmap(parsed.data)
  res.status(201).json({ data: roadmap })
}

// PATCH /api/v1/roadmaps/:id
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

  const roadmap = updateRoadmap(id, parsed.data)
  if (!roadmap) {
    res.status(404).json({ error: 'Роадмап не найден' })
    return
  }

  res.json({ data: roadmap })
}

// POST /api/v1/roadmaps/:id/archive
export function archive(req: Request, res: Response): void {
  const id = parseId(req.params.id)
  if (!id) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const roadmap = archiveRoadmap(id)
  if (!roadmap) {
    res.status(404).json({ error: 'Роадмап не найден' })
    return
  }

  res.json({ data: roadmap })
}

// POST /api/v1/roadmaps/:id/restore
export function restore(req: Request, res: Response): void {
  const id = parseId(req.params.id)
  if (!id) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const roadmap = restoreRoadmap(id)
  if (!roadmap) {
    res.status(404).json({ error: 'Роадмап не найден' })
    return
  }

  res.json({ data: roadmap })
}

// DELETE /api/v1/roadmaps/:id
export function remove(req: Request, res: Response): void {
  const id = parseId(req.params.id)
  if (!id) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const ok = deleteRoadmap(id)
  if (!ok) {
    res.status(404).json({ error: 'Роадмап не найден' })
    return
  }

  res.status(204).send()
}

// POST /api/v1/roadmaps/:id/reorder-chapters
export function reorderChaptersHandler(req: Request, res: Response): void {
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

  const ok = reorderChapters(id, parsed.data.items)
  if (!ok) {
    res.status(404).json({ error: 'Роадмап не найден' })
    return
  }

  res.status(204).send()
}