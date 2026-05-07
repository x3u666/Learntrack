// ============================================================
// LearnTrack — контекст учебной сессии
// Хранит активную сессию, считает таймер, управляет паузами
// ============================================================

import { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react'
import type { ReactNode } from 'react'
import { sessionsApi } from '../api'
import type { Session } from '../types'

// ─── Типы ────────────────────────────────────────────────────

interface SessionContextValue {
  session: Session | null
  isLoading: boolean
  elapsedSec: number        // чистое время текущей сессии в секундах (без пауз)
  isPaused: boolean
  start: (roadmapId?: number | null) => Promise<void>
  pause: () => Promise<void>
  resume: () => Promise<void>
  end: () => Promise<void>
}

// ─── Context ─────────────────────────────────────────────────

const SessionContext = createContext<SessionContextValue | null>(null)

// ─── Helpers ─────────────────────────────────────────────────

function calcElapsed(session: Session): number {
  if (!session) return 0

  const now = Date.now()
  const total = now - new Date(session.started_at).getTime()

  // Вычитаем все завершённые паузы
  const pausedMs = session.pauses.reduce((sum, p) => {
    const start = new Date(p.start).getTime()
    const end = p.end ? new Date(p.end).getTime() : now
    return sum + (end - start)
  }, 0)

  return Math.max(0, Math.round((total - pausedMs) / 1000))
}

function getIsPaused(session: Session | null): boolean {
  if (!session) return false
  const last = session.pauses[session.pauses.length - 1]
  return !!last && !last.end
}

// ─── Provider ─────────────────────────────────────────────────

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [elapsedSec, setElapsedSec] = useState(0)
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const isPaused = getIsPaused(session)

  // Запускаем / останавливаем тик таймера
  const startTimer = useCallback((s: Session) => {
    if (timerRef.current) clearInterval(timerRef.current)
    setElapsedSec(calcElapsed(s))
    timerRef.current = setInterval(() => {
      setElapsedSec(calcElapsed(s))
    }, 1000)
  }, [])

  const stopTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  // При монтировании — загружаем активную сессию
  useEffect(() => {
    sessionsApi.getActive()
      .then((s) => {
        setSession(s)
        if (s && !getIsPaused(s)) startTimer(s)
      })
      .catch(() => {})
      .finally(() => setIsLoading(false))

    return () => stopTimer()
  }, [startTimer, stopTimer])

  // ─── Методы ──────────────────────────────────────────────

  const start = useCallback(async (roadmapId?: number | null) => {
    const s = await sessionsApi.start(roadmapId)
    setSession(s)
    startTimer(s)
  }, [startTimer])

  const pause = useCallback(async () => {
    if (!session) return
    const s = await sessionsApi.pause(session.id)
    stopTimer()
    setSession(s)
  }, [session, stopTimer])

  const resume = useCallback(async () => {
    if (!session) return
    const s = await sessionsApi.resume(session.id)
    setSession(s)
    startTimer(s)
  }, [session, startTimer])

  const end = useCallback(async () => {
    if (!session) return
    await sessionsApi.end(session.id)
    stopTimer()
    setSession(null)
    setElapsedSec(0)
  }, [session, stopTimer])

  return (
    <SessionContext.Provider value={{ session, isLoading, elapsedSec, isPaused, start, pause, resume, end }}>
      {children}
    </SessionContext.Provider>
  )
}

// ─── Hook ────────────────────────────────────────────────────

export function useSession() {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be used within SessionProvider')
  return ctx
}