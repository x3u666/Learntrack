// ============================================================
// LearnTrack — сервис глав
// CRUD глав, переупорядочивание тасков внутри главы
// ============================================================

import { db } from '../db/init'
import { chapterQueries, roadmapQueries, taskQueries, now } from '../db/queries'
import type {
  Chapter,
  ChapterWithTasks,
  TaskWithStatus,
  TaskWithLinks,
  TaskCompletion,
  CreateChapterDto,
  UpdateChapterDto,
  ReorderItem,
} from '../types'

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

// ─── Получить главу с тасками ─────────────────────────────────

export function getChapterWithTasks(chapterId: number): ChapterWithTasks | null {
  const chapter = chapterQueries.getById.get(chapterId) as Chapter | undefined
  if (!chapter) return null

  const rows = taskQueries.getByChapter.all(chapterId) as any[]

  const tasks: TaskWithStatus[] = rows.map((row) => {
    // getByChapter не джойнит completions — completion будет null
    // Полный статус нужен только на странице роадмапа (там используем getRoadmapById)
    return {
      id: row.id,
      chapter_id: row.chapter_id,
      title: row.title,
      description: row.description,
      type: row.type,
      xp_reward: row.xp_reward,
      order_index: row.order_index,
      links: parseLinks(row.links),
      created_at: row.created_at,
      completion: null,
      status: 'not_started' as const,
    }
  })

  const completed = tasks.filter((t) => t.status === 'completed').length

  return {
    ...chapter,
    tasks,
    total_tasks: tasks.length,
    completed_tasks: completed,
  }
}

// ─── Создание ─────────────────────────────────────────────────

export function createChapter(dto: CreateChapterDto): Chapter | null {
  // Проверяем существование роадмапа
  const roadmap = roadmapQueries.getById.get(dto.roadmap_id)
  if (!roadmap) return null

  // Если order_index не передан — ставим в конец
  let orderIndex = dto.order_index
  if (orderIndex === undefined) {
    const max = chapterQueries.getMaxOrderIndex.get(dto.roadmap_id) as {
      max_order: number | null
    }
    orderIndex = (max.max_order ?? -1) + 1
  }

  const result = chapterQueries.create.run(
    dto.roadmap_id,
    dto.title,
    dto.description ?? null,
    orderIndex,
    now(),
  )

  return chapterQueries.getById.get(result.lastInsertRowid as number) as Chapter
}

// ─── Обновление ───────────────────────────────────────────────

export function updateChapter(id: number, dto: UpdateChapterDto): Chapter | null {
  const existing = chapterQueries.getById.get(id) as Chapter | undefined
  if (!existing) return null

  chapterQueries.update.run(
    dto.title ?? null,
    dto.description ?? null,
    dto.order_index ?? null,
    id,
  )

  return chapterQueries.getById.get(id) as Chapter
}

// ─── Удаление ─────────────────────────────────────────────────

export function deleteChapter(id: number): boolean {
  const existing = chapterQueries.getById.get(id) as Chapter | undefined
  if (!existing) return false

  // CASCADE в схеме БД удалит все tasks и их completions автоматически
  chapterQueries.remove.run(id)

  // Нормализуем order_index оставшихся глав роадмапа
  const siblings = chapterQueries.getByRoadmap.all(existing.roadmap_id) as Chapter[]
  const reorder = db.transaction((chapters: Chapter[]) => {
    chapters.forEach((c, idx) => {
      chapterQueries.updateOrderIndex.run(idx, c.id)
    })
  })
  reorder(siblings)

  return true
}

// ─── Переупорядочивание тасков внутри главы ───────────────────

export function reorderTasks(chapterId: number, items: ReorderItem[]): boolean {
  const chapter = chapterQueries.getById.get(chapterId) as Chapter | undefined
  if (!chapter) return false

  const transaction = db.transaction((items: ReorderItem[]) => {
    for (const item of items) {
      taskQueries.updateOrderIndex.run(item.order_index, item.id)
    }
  })

  transaction(items)
  return true
}