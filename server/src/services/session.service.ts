// ============================================================
// LearnTrack — сервис учебных сессий
// старт / пауза / продолжение / завершение
// ============================================================

import { sessionQueries, streakQueries, statsQueries, now } from '../db/queries'
import type { Session, SessionWithPauses, SessionPause } from '../types'

// ─── Helpers ─────────────────────────────────────────────────

function parseSession(raw: Session): SessionWithPauses {
  let pauses: SessionPause[] = []
  try {
    pauses = raw.pauses ? JSON.parse(raw.pauses) : []
  } catch {
    pauses = []
  }
  return { ...raw, pauses }
}

function calcNetDuration(session: SessionWithPauses, endedAt: string): number {
  const totalMs =
    new Date(endedAt).getTime() - new Date(session.started_at).getTime()

  const pausedMs = session.pauses.reduce((sum, p) => {
    if (!p.end) return sum
    return sum + (new Date(p.end).getTime() - new Date(p.start).getTime())
  }, 0)

  return Math.max(0, Math.round((totalMs - pausedMs) / 1000))
}

function todayDate(): string {
  return new Date().toISOString().slice(0, 10)
}

// ─── Получить активную сессию ─────────────────────────────────

export function getActiveSession(): SessionWithPauses | null {
  const raw = sessionQueries.getActive.get() as Session | undefined
  if (!raw) return null
  return parseSession(raw)
}

// ─── Получить все сессии ──────────────────────────────────────

export function getAllSessions(): SessionWithPauses[] {
  const rows = (sessionQueries.getAll?.all() ?? []) as Session[]
  return rows.map(parseSession)
}

// ─── Старт сессии ─────────────────────────────────────────────

export function startSession(roadmapId: number | null): SessionWithPauses | null {
  // Нельзя запустить вторую сессию пока активна первая
  const active = sessionQueries.getActive.get() as Session | undefined
  if (active) return null

  const result = sessionQueries.create.run(roadmapId, now())
  const raw = sessionQueries.getById.get(result.lastInsertRowid as number) as Session | undefined
  if (!raw) return null

  return parseSession(raw)
}

// ─── Пауза ───────────────────────────────────────────────────

export function pauseSession(id: number): SessionWithPauses | null {
  const raw = sessionQueries.getById.get(id) as Session | undefined
  if (!raw || raw.ended_at) return null

  const session = parseSession(raw)

  // Уже на паузе (последняя пауза без end)
  const lastPause = session.pauses[session.pauses.length - 1]
  if (lastPause && !lastPause.end) return session // идемпотентно

  session.pauses.push({ start: now(), end: null })
  sessionQueries.updatePauses.run(JSON.stringify(session.pauses), id)

  return session
}

// ─── Продолжение ─────────────────────────────────────────────

export function resumeSession(id: number): SessionWithPauses | null {
  const raw = sessionQueries.getById.get(id) as Session | undefined
  if (!raw || raw.ended_at) return null

  const session = parseSession(raw)

  const lastPause = session.pauses[session.pauses.length - 1]
  if (!lastPause || lastPause.end) return session // не на паузе — идемпотентно

  lastPause.end = now()
  sessionQueries.updatePauses.run(JSON.stringify(session.pauses), id)

  return session
}

// ─── Завершение ───────────────────────────────────────────────

export function endSession(id: number): SessionWithPauses | null {
  const raw = sessionQueries.getById.get(id) as Session | undefined
  if (!raw || raw.ended_at) return null

  const session = parseSession(raw)

  // Если была активная пауза — закрываем её
  const lastPause = session.pauses[session.pauses.length - 1]
  if (lastPause && !lastPause.end) {
    lastPause.end = now()
  }

  const endedAt = now()
  const netSec = calcNetDuration(session, endedAt)

  sessionQueries.end.run(endedAt, netSec, JSON.stringify(session.pauses), id)

  // Обновляем streak-запись дня (session_sec)
  streakQueries.upsert.run(todayDate(), 0, netSec)

  // Обновляем суммарное время учёбы в user_stats
  statsQueries.afterSessionEnd.run(netSec)

  const updated = sessionQueries.getById.get(id) as Session
  return parseSession(updated)
}