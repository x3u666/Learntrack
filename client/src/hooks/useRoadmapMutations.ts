// ============================================================
// LearnTrack — мутации роадмапов и глав
// Инкапсулирует логику: вызов API + инвалидация + состояние
// ============================================================

import { useState, useCallback } from 'react'
import { roadmapsApi, chaptersApi } from '../api'
import { useRoadmaps } from '../context/RoadmapContext'
import type {
  CreateRoadmapDto,
  UpdateRoadmapDto,
  CreateChapterDto,
  UpdateChapterDto,
  ReorderItem,
} from '../types'

interface MutationState {
  loading: boolean
  error: string | null
}

function useMutationState() {
  const [state, setState] = useState<MutationState>({ loading: false, error: null })

  const run = useCallback(async <T>(fn: () => Promise<T>): Promise<T | null> => {
    setState({ loading: true, error: null })
    try {
      const result = await fn()
      setState({ loading: false, error: null })
      return result
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Неизвестная ошибка'
      setState({ loading: false, error: msg })
      return null
    }
  }, [])

  return { ...state, run }
}

// ─── Роадмапы ─────────────────────────────────────────────────

export function useRoadmapMutations() {
  const { invalidateList, invalidateRoadmap } = useRoadmaps()
  const { loading, error, run } = useMutationState()

  const createRoadmap = useCallback(
    async (dto: CreateRoadmapDto) => {
      const result = await run(() => roadmapsApi.create(dto))
      if (result) await invalidateList()
      return result
    },
    [run, invalidateList],
  )

  const updateRoadmap = useCallback(
    async (id: number, dto: UpdateRoadmapDto) => {
      const result = await run(() => roadmapsApi.update(id, dto))
      if (result) await invalidateList()
      return result
    },
    [run, invalidateList],
  )

  const deleteRoadmap = useCallback(
    async (id: number) => {
      const result = await run(() => roadmapsApi.remove(id))
      // null — успех для DELETE
      if (result === null) await invalidateList()
      return result
    },
    [run, invalidateList],
  )

  const archiveRoadmap = useCallback(
    async (id: number) => {
      const result = await run(() => roadmapsApi.archive(id))
      if (result) await invalidateList()
      return result
    },
    [run, invalidateList],
  )

  const restoreRoadmap = useCallback(
    async (id: number) => {
      const result = await run(() => roadmapsApi.restore(id))
      if (result) await invalidateList()
      return result
    },
    [run, invalidateList],
  )

  const reorderChapters = useCallback(
    async (roadmapId: number, items: ReorderItem[]) => {
      const result = await run(() => roadmapsApi.reorderChapters(roadmapId, items))
      if (result === null) await invalidateRoadmap(roadmapId)
      return result
    },
    [run, invalidateRoadmap],
  )

  return {
    loading,
    error,
    createRoadmap,
    updateRoadmap,
    deleteRoadmap,
    archiveRoadmap,
    restoreRoadmap,
    reorderChapters,
  }
}

// ─── Главы ────────────────────────────────────────────────────

export function useChapterMutations(roadmapId: number) {
  const { invalidateRoadmap } = useRoadmaps()
  const { loading, error, run } = useMutationState()

  const createChapter = useCallback(
    async (dto: Omit<CreateChapterDto, 'roadmap_id'>) => {
      const result = await run(() => chaptersApi.create({ ...dto, roadmap_id: roadmapId }))
      if (result) await invalidateRoadmap(roadmapId)
      return result
    },
    [run, invalidateRoadmap, roadmapId],
  )

  const updateChapter = useCallback(
    async (id: number, dto: UpdateChapterDto) => {
      const result = await run(() => chaptersApi.update(id, dto))
      if (result) await invalidateRoadmap(roadmapId)
      return result
    },
    [run, invalidateRoadmap, roadmapId],
  )

  const deleteChapter = useCallback(
    async (id: number) => {
      const result = await run(() => chaptersApi.remove(id))
      if (result === null) await invalidateRoadmap(roadmapId)
      return result
    },
    [run, invalidateRoadmap, roadmapId],
  )

  const reorderTasks = useCallback(
    async (chapterId: number, items: ReorderItem[]) => {
      const result = await run(() => chaptersApi.reorderTasks(chapterId, items))
      if (result === null) await invalidateRoadmap(roadmapId)
      return result
    },
    [run, invalidateRoadmap, roadmapId],
  )

  return {
    loading,
    error,
    createChapter,
    updateChapter,
    deleteChapter,
    reorderTasks,
  }
}