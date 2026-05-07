// ============================================================
// LearnTrack — контроллер сессий
// старт / пауза / продолжение / завершение / список
// ============================================================

import { Request, Response } from 'express'
import { z } from 'zod'
import {
  getActiveSession,
  getAllSessions,
  startSession,
  pauseSession,
  resumeSession,
  endSession,
} from '../services/session.service'

// ─── Схемы валидации ──────────────────────────────────────────

const startSchema = z.object({
  roadmap_id: z.number().int().positive().nullable().optional(),
})

// ─── Helpers ─────────────────────────────────────────────────

function parseId(raw: string | string[]): number | null {
  if (Array.isArray(raw)) return null
  const n = parseInt(raw, 10)
  return isNaN(n) || n <= 0 ? null : n
}

// ─── Handlers ─────────────────────────────────────────────────

// GET /api/v1/sessions/active
export function active(req: Request, res: Response): void {
  const session = getActiveSession()
  res.json({ data: session })
}

// GET /api/v1/sessions
export function list(req: Request, res: Response): void {
  const sessions = getAllSessions()
  res.json({ data: sessions })
}

// POST /api/v1/sessions/start
export function start(req: Request, res: Response): void {
  const parsed = startSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(422).json({ error: 'Ошибка валидации', details: parsed.error.flatten() })
    return
  }

  const session = startSession(parsed.data.roadmap_id ?? null)
  if (!session) {
    res.status(409).json({ error: 'Уже есть активная сессия' })
    return
  }

  res.status(201).json({ data: session })
}

// POST /api/v1/sessions/:id/pause
export function pause(req: Request, res: Response): void {
  const id = parseId(req.params.id)
  if (!id) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const session = pauseSession(id)
  if (!session) {
    res.status(404).json({ error: 'Сессия не найдена или уже завершена' })
    return
  }

  res.json({ data: session })
}

// POST /api/v1/sessions/:id/resume
export function resume(req: Request, res: Response): void {
  const id = parseId(req.params.id)
  if (!id) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const session = resumeSession(id)
  if (!session) {
    res.status(404).json({ error: 'Сессия не найдена или уже завершена' })
    return
  }

  res.json({ data: session })
}

// POST /api/v1/sessions/:id/end
export function end(req: Request, res: Response): void {
  const id = parseId(req.params.id)
  if (!id) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const session = endSession(id)
  if (!session) {
    res.status(404).json({ error: 'Сессия не найдена или уже завершена' })
    return
  }

  res.json({ data: session })
}