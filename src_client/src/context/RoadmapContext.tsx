// ============================================================
// LearnTrack — глобальный контекст
// Хранит список роадмапов и текущий открытый роадмап
// Минимальный стейт — не кешируем всё подряд
// ============================================================

import { createContext, useContext, useState, useCallback } from 'react'
import type { ReactNode } from 'react'
import { roadmapsApi } from '../api'
import type { RoadmapWithProgress, RoadmapFull } from '../types'

// ─── Типы ─────────────────────────────────────────────────────

interface RoadmapContextValue {
  // Список роадмапов (sidebar + главная)
  roadmaps: RoadmapWithProgress[]
  roadmapsLoading: boolean
  roadmapsError: string | null
  fetchRoadmaps: () => Promise<void>

  // Текущий открытый роадмап
  currentRoadmap: RoadmapFull | null
  currentLoading: boolean
  currentError: string | null
  fetchRoadmap: (id: number) => Promise<void>
  clearCurrentRoadmap: () => void

  // Инвалидация после мутаций
  invalidateRoadmap: (id: number) => Promise<void>
  invalidateList: () => Promise<void>
}

// ─── Context ──────────────────────────────────────────────────

const RoadmapContext = createContext<RoadmapContextValue | null>(null)

// ─── Provider ─────────────────────────────────────────────────

export function RoadmapProvider({ children }: { children: ReactNode }) {
  const [roadmaps, setRoadmaps] = useState<RoadmapWithProgress[]>([])
  const [roadmapsLoading, setRoadmapsLoading] = useState(false)
  const [roadmapsError, setRoadmapsError] = useState<string | null>(null)

  const [currentRoadmap, setCurrentRoadmap] = useState<RoadmapFull | null>(null)
  const [currentLoading, setCurrentLoading] = useState(false)
  const [currentError, setCurrentError] = useState<string | null>(null)

  // ─── Список ───────────────────────────────────────────────

  const fetchRoadmaps = useCallback(async () => {
    setRoadmapsLoading(true)
    setRoadmapsError(null)
    try {
      const data = await roadmapsApi.getAll()
      setRoadmaps(data)
    } catch (e) {
      setRoadmapsError(e instanceof Error ? e.message : 'Ошибка загрузки')
    } finally {
      setRoadmapsLoading(false)
    }
  }, [])

  // ─── Текущий роадмап ──────────────────────────────────────

  const fetchRoadmap = useCallback(async (id: number) => {
    setCurrentLoading(true)
    setCurrentError(null)
    try {
      const data = await roadmapsApi.getById(id)
      setCurrentRoadmap(data)
    } catch (e) {
      setCurrentError(e instanceof Error ? e.message : 'Ошибка загрузки')
    } finally {
      setCurrentLoading(false)
    }
  }, [])

  const clearCurrentRoadmap = useCallback(() => {
    setCurrentRoadmap(null)
    setCurrentError(null)
  }, [])

  // ─── Инвалидация ──────────────────────────────────────────
  // Вызывается после любой мутации — перезагружает свежие данные

  const invalidateRoadmap = useCallback(async (id: number) => {
    try {
      const data = await roadmapsApi.getById(id)
      setCurrentRoadmap(data)
      // Обновляем прогресс в списке без полного рефетча
      setRoadmaps((prev) =>
        prev.map((r) =>
          r.id === id
            ? { ...r, completed: data.completed_tasks, total: data.total_tasks }
            : r,
        ),
      )
    } catch {
      // Тихая ошибка — UI не ломаем, просто данные могут быть чуть устаревшими
    }
  }, [])

  const invalidateList = useCallback(async () => {
    try {
      const data = await roadmapsApi.getAll()
      setRoadmaps(data)
    } catch {
      // Тихая ошибка
    }
  }, [])

  return (
    <RoadmapContext.Provider
      value={{
        roadmaps,
        roadmapsLoading,
        roadmapsError,
        fetchRoadmaps,
        currentRoadmap,
        currentLoading,
        currentError,
        fetchRoadmap,
        clearCurrentRoadmap,
        invalidateRoadmap,
        invalidateList,
      }}
    >
      {children}
    </RoadmapContext.Provider>
  )
}

// ─── Hook ─────────────────────────────────────────────────────

export function useRoadmaps(): RoadmapContextValue {
  const ctx = useContext(RoadmapContext)
  if (!ctx) throw new Error('useRoadmaps must be used within RoadmapProvider')
  return ctx
}