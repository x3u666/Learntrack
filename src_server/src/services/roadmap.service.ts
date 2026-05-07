// ============================================================
// LearnTrack — сервис роадмапов
// Бизнес-логика: сборка полного роадмапа, CRUD, прогресс
// ============================================================

import { roadmapQueries, chapterQueries, taskQueries, now } from '../db/queries'
import type {
  Roadmap,
  RoadmapFull,
  ChapterWithTasks,
  TaskWithStatus,
  TaskWithLinks,
  TaskCompletion,
  CreateRoadmapDto,
  UpdateRoadmapDto,
  ReorderItem,
} from '../types'
import { db } from '../db/init'
// ─── Helpers ─────────────────────────────────────────────────

function parseLinks(raw: string | null): TaskWithLinks['links'] {
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

function deriveStatus(completion: TaskCompletion | null): TaskWithStatus['status'] {
  if (!completion) return 'not_started'
  if (completion.status === 'completed') return 'completed'
  if (completion.status === 'skipped') return 'skipped'
  return 'not_started'
}

// ─── Список роадмапов ─────────────────────────────────────────

export function getAllRoadmaps(): (Roadmap & { total: number; completed: number })[] {
  const roadmaps = roadmapQueries.getAll.all() as Roadmap[]

  return roadmaps.map((r) => {
    const progress = roadmapQueries.getProgress.get(r.id) as {
      total: number
      completed: number
    }
    return { ...r, total: progress.total, completed: progress.completed }
  })
}

// ─── Полный роадмап (для страницы роадмапа) ──────────────────

export function getRoadmapById(id: number): RoadmapFull | null {
  const roadmap = roadmapQueries.getById.get(id) as Roadmap | undefined
  if (!roadmap) return null

  // Один запрос — все таски со статусом выполнения
  const rows = taskQueries.getByRoadmapWithCompletion.all(id) as any[]


  // Группируем таски по chapter_id
  const chapterMap = new Map<number, TaskWithStatus[]>()

  for (const row of rows) {
    const chapterId = row.chapter_id as number

    const completion: TaskCompletion | null = row.completion_id
      ? {
          id: row.completion_id as number,
          task_id: row.id as number,
          status: row.completion_status as TaskCompletion['status'],
          note: row.completion_note as string | null,
          difficulty: row.completion_difficulty as TaskCompletion['difficulty'],
          completed_at: row.completed_at as string,
        }
      : null

    const task: TaskWithStatus = {
      id: row.id as number,
      chapter_id: chapterId,
      title: row.title as string,
      description: row.description as string | null,
      type: row.type as TaskWithLinks['type'],
      xp_reward: row.xp_reward as number,
      order_index: row.order_index as number,
      links: parseLinks(row.links as string | null),
      created_at: row.created_at as string,
      completion,
      status: deriveStatus(completion),
    }

    if (!chapterMap.has(chapterId)) chapterMap.set(chapterId, [])
    chapterMap.get(chapterId)!.push(task)
  }

  // Загружаем главы и собираем финальную структуру
  const chaptersRaw = chapterQueries.getByRoadmap.all(id) as any[]

  let totalTasks = 0
  let completedTasks = 0

  const chapters: ChapterWithTasks[] = chaptersRaw.map((c) => {
    const tasks = chapterMap.get(c.id as number) ?? []
    const chapterCompleted = tasks.filter((t) => t.status === 'completed').length

    totalTasks += tasks.length
    completedTasks += chapterCompleted

    return {
      id: c.id as number,
      roadmap_id: c.roadmap_id as number,
      title: c.title as string,
      description: c.description as string | null,
      order_index: c.order_index as number,
      created_at: c.created_at as string,
      tasks,
      total_tasks: tasks.length,
      completed_tasks: chapterCompleted,
    }
  })

  return {
    ...roadmap,
    chapters,
    total_tasks: totalTasks,
    completed_tasks: completedTasks,
  }
}

// ─── Создание ─────────────────────────────────────────────────

export function createRoadmap(dto: CreateRoadmapDto): Roadmap {
  const ts = now()
  const result = roadmapQueries.create.run(
    dto.title,
    dto.description ?? null,
    dto.cover_emoji ?? null,
    ts,
    ts,
  )
  return roadmapQueries.getById.get(result.lastInsertRowid as number) as Roadmap
}

// ─── Обновление ───────────────────────────────────────────────

export function updateRoadmap(id: number, dto: UpdateRoadmapDto): Roadmap | null {
  const existing = roadmapQueries.getById.get(id) as Roadmap | undefined
  if (!existing) return null

  roadmapQueries.update.run(
    dto.title ?? null,
    dto.description ?? null,
    dto.cover_emoji ?? null,
    dto.is_active ?? null,
    now(),
    id,
  )

  return roadmapQueries.getById.get(id) as Roadmap
}

// ─── Архивирование / восстановление ──────────────────────────

export function archiveRoadmap(id: number): Roadmap | null {
  return updateRoadmap(id, { is_active: 0 })
}

export function restoreRoadmap(id: number): Roadmap | null {
  return updateRoadmap(id, { is_active: 1 })
}

// ─── Удаление ─────────────────────────────────────────────────

export function deleteRoadmap(id: number): boolean {
  const existing = roadmapQueries.getById.get(id) as Roadmap | undefined
  if (!existing) return false
  roadmapQueries.remove.run(id)
  return true
}

// ─── Переупорядочивание глав ──────────────────────────────────

export function reorderChapters(roadmapId: number, items: ReorderItem[]): boolean {
  const roadmap = roadmapQueries.getById.get(roadmapId) as Roadmap | undefined
  if (!roadmap) return false

  const transaction = db.transaction((items: ReorderItem[]) => {
    for (const item of items) {
      chapterQueries.updateOrderIndex.run(item.order_index, item.id)
    }
  })

  transaction(items)
  return true
}