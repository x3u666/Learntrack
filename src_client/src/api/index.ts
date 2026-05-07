// ============================================================
// LearnTrack — API-клиент
// Все запросы к серверу через единый fetch-wrapper
// ============================================================

import type {
  RoadmapWithProgress,
  RoadmapFull,
  Roadmap,
  Chapter,
  Task,
  TaskWithStatus,
  TaskCompletion,
  TaskAvailability,
  Session,
  StatsResponse,
  AchievementDef,
  CompleteTaskResponse,
  UndoTaskResponse,
  CreateRoadmapDto,
  UpdateRoadmapDto,
  CreateChapterDto,
  UpdateChapterDto,
  CreateTaskDto,
  UpdateTaskDto,
  CompleteTaskDto,
  ReorderItem,
  ApiResponse,
  ActivityData,
  RoadmapStatsData,
  DashboardData,
} from '../types'

// ─── Base ─────────────────────────────────────────────────────

const BASE = '/api/v1'

class ApiError extends Error {
  status: number
  details?: unknown

  constructor(status: number, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
  }
}

async function request<T>(
  path: string,
  options?: RequestInit,
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  })

  // 204 No Content — возвращаем null
  if (res.status === 204) return null as T

  const json = await res.json()

  if (!res.ok) {
    throw new ApiError(res.status, json.error ?? 'Неизвестная ошибка', json.details)
  }

  return (json as ApiResponse<T>).data
}

function json(body: unknown): RequestInit {
  return {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }
}

// ─── Roadmaps ─────────────────────────────────────────────────

export const roadmapsApi = {
  getAll(): Promise<RoadmapWithProgress[]> {
    return request('/roadmaps')
  },

  getById(id: number): Promise<RoadmapFull> {
    return request(`/roadmaps/${id}`)
  },

  create(dto: CreateRoadmapDto): Promise<Roadmap> {
    return request('/roadmaps', { method: 'POST', ...json(dto) })
  },

  update(id: number, dto: UpdateRoadmapDto): Promise<Roadmap> {
    return request(`/roadmaps/${id}`, { method: 'PATCH', ...json(dto) })
  },

  remove(id: number): Promise<null> {
    return request(`/roadmaps/${id}`, { method: 'DELETE' })
  },

  archive(id: number): Promise<Roadmap> {
    return request(`/roadmaps/${id}/archive`, { method: 'POST' })
  },

  restore(id: number): Promise<Roadmap> {
    return request(`/roadmaps/${id}/restore`, { method: 'POST' })
  },

  reorderChapters(id: number, items: ReorderItem[]): Promise<null> {
    return request(`/roadmaps/${id}/reorder-chapters`, { method: 'POST', ...json({ items }) })
  },
}

// ─── Chapters ─────────────────────────────────────────────────

export const chaptersApi = {
  create(dto: CreateChapterDto): Promise<Chapter> {
    return request('/chapters', { method: 'POST', ...json(dto) })
  },

  update(id: number, dto: UpdateChapterDto): Promise<Chapter> {
    return request(`/chapters/${id}`, { method: 'PATCH', ...json(dto) })
  },

  remove(id: number): Promise<null> {
    return request(`/chapters/${id}`, { method: 'DELETE' })
  },

  reorderTasks(id: number, items: ReorderItem[]): Promise<null> {
    return request(`/chapters/${id}/reorder-tasks`, { method: 'POST', ...json({ items }) })
  },
}

// ─── Tasks ────────────────────────────────────────────────────

export const tasksApi = {
  getById(id: number): Promise<TaskWithStatus> {
    return request(`/tasks/${id}`)
  },

  create(dto: CreateTaskDto): Promise<Task> {
    return request('/tasks', { method: 'POST', ...json(dto) })
  },

  update(id: number, dto: UpdateTaskDto): Promise<Task> {
    return request(`/tasks/${id}`, { method: 'PATCH', ...json(dto) })
  },

  remove(id: number): Promise<null> {
    return request(`/tasks/${id}`, { method: 'DELETE' })
  },

  complete(id: number, dto: CompleteTaskDto): Promise<CompleteTaskResponse> {
    return request(`/tasks/${id}/complete`, { method: 'POST', ...json(dto) })
  },

  undo(id: number): Promise<UndoTaskResponse> {
    return request(`/tasks/${id}/undo`, { method: 'POST' })
  },

  skip(id: number, note?: string): Promise<TaskCompletion> {
    return request(`/tasks/${id}/skip`, { method: 'POST', ...json({ note }) })
  },

  getStatus(id: number): Promise<TaskAvailability> {
    return request(`/tasks/${id}/status`)
  },
}

// ─── Stats ────────────────────────────────────────────────────

export const statsApi = {
  getStats(): Promise<StatsResponse> {
    return request('/stats')
  },

  getAchievements(): Promise<AchievementDef[]> {
    return request('/stats/achievements')
  },

  getActivity(days = 30): Promise<ActivityData> {
    return request(`/stats/activity?days=${days}`)
  },

  getRoadmapStats(id: number): Promise<RoadmapStatsData> {
    return request(`/stats/roadmap/${id}`)
  },

  getDashboard(): Promise<DashboardData> {
  return request('/stats/dashboard')
  },

}

// ─── Sessions ─────────────────────────────────────────────────

export const sessionsApi = {
  getActive(): Promise<Session | null> {
    return request('/sessions/active')
  },

  getAll(): Promise<Session[]> {
    return request('/sessions')
  },

  start(roadmapId?: number | null): Promise<Session> {
    return request('/sessions/start', { method: 'POST', ...json({ roadmap_id: roadmapId ?? null }) })
  },

  pause(id: number): Promise<Session> {
    return request(`/sessions/${id}/pause`, { method: 'POST' })
  },

  resume(id: number): Promise<Session> {
    return request(`/sessions/${id}/resume`, { method: 'POST' })
  },

  end(id: number): Promise<Session> {
    return request(`/sessions/${id}/end`, { method: 'POST' })
  },
}

// ─── Import ───────────────────────────────────────────────────

export const importApi = {
  import(content: string, format: 'json' | 'markdown'): Promise<{ id: number }> {
    return request('/import', { method: 'POST', ...json({ content, format }) })
  },
}

// ─── Export error class для обработки в компонентах ──────────

export { ApiError }