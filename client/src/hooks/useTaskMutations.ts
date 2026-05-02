// ============================================================
// LearnTrack — мутации тасков
// ============================================================

import { useState, useCallback } from 'react'
import { tasksApi } from '../api'
import { useRoadmaps } from '../context/RoadmapContext'
import type {
  CreateTaskDto,
  UpdateTaskDto,
  CompleteTaskDto,
  CompleteTaskResponse,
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

export function useTaskMutations(roadmapId: number) {
  const { invalidateRoadmap } = useRoadmaps()
  const { loading, error, run } = useMutationState()

  // Последний результат complete — для показа попапа с XP/достижениями
  const [lastCompleteResult, setLastCompleteResult] =
    useState<CompleteTaskResponse | null>(null)

  const createTask = useCallback(
    async (dto: Omit<CreateTaskDto, never>) => {
      const result = await run(() => tasksApi.create(dto))
      if (result) await invalidateRoadmap(roadmapId)
      return result
    },
    [run, invalidateRoadmap, roadmapId],
  )

  const updateTask = useCallback(
    async (id: number, dto: UpdateTaskDto) => {
      const result = await run(() => tasksApi.update(id, dto))
      if (result) await invalidateRoadmap(roadmapId)
      return result
    },
    [run, invalidateRoadmap, roadmapId],
  )

  const deleteTask = useCallback(
    async (id: number) => {
      const result = await run(() => tasksApi.remove(id))
      if (result === null) await invalidateRoadmap(roadmapId)
      return result
    },
    [run, invalidateRoadmap, roadmapId],
  )

  const completeTask = useCallback(
    async (id: number, dto: CompleteTaskDto) => {
      const result = await run(() => tasksApi.complete(id, dto))
      if (result) {
        setLastCompleteResult(result)
        await invalidateRoadmap(roadmapId)
      }
      return result
    },
    [run, invalidateRoadmap, roadmapId],
  )

  const undoTask = useCallback(
    async (id: number) => {
      const result = await run(() => tasksApi.undo(id))
      if (result) await invalidateRoadmap(roadmapId)
      return result
    },
    [run, invalidateRoadmap, roadmapId],
  )

  const skipTask = useCallback(
    async (id: number, note?: string) => {
      const result = await run(() => tasksApi.skip(id, note))
      if (result) await invalidateRoadmap(roadmapId)
      return result
    },
    [run, invalidateRoadmap, roadmapId],
  )

  const clearLastCompleteResult = useCallback(() => {
    setLastCompleteResult(null)
  }, [])

  return {
    loading,
    error,
    lastCompleteResult,
    clearLastCompleteResult,
    createTask,
    updateTask,
    deleteTask,
    completeTask,
    undoTask,
    skipTask,
  }
}