// ─── Import Service ───────────────────────────────────────────
// Парсит JSON или Markdown и создаёт роадмап с главами и заданиями

import { db } from '../db/init'
import { roadmapQueries, chapterQueries, taskQueries } from '../db/queries'
import type { TaskType } from '../types'

// ─── Типы входных данных ──────────────────────────────────────

interface ImportTask {
  title: string
  type?: TaskType
  description?: string
}

interface ImportChapter {
  title: string
  tasks: ImportTask[]
}

interface ImportData {
  title: string
  description?: string
  cover_emoji?: string
  chapters: ImportChapter[]
}

// ─── Парсер JSON ──────────────────────────────────────────────

function parseJson(raw: string): ImportData {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('Невалидный JSON')
  }

  if (typeof parsed !== 'object' || parsed === null) throw new Error('JSON должен быть объектом')
  const obj = parsed as Record<string, unknown>

  if (typeof obj.title !== 'string' || !obj.title.trim()) throw new Error('Поле title обязательно')
  if (!Array.isArray(obj.chapters)) throw new Error('Поле chapters должно быть массивом')

  const chapters: ImportChapter[] = obj.chapters.map((ch: unknown, ci: number) => {
    if (typeof ch !== 'object' || ch === null) throw new Error(`Глава ${ci + 1}: некорректный формат`)
    const c = ch as Record<string, unknown>
    if (typeof c.title !== 'string' || !c.title.trim()) throw new Error(`Глава ${ci + 1}: поле title обязательно`)
    if (!Array.isArray(c.tasks)) throw new Error(`Глава ${ci + 1}: поле tasks должно быть массивом`)

    const tasks: ImportTask[] = c.tasks.map((t: unknown, ti: number) => {
      if (typeof t !== 'object' || t === null) throw new Error(`Глава ${ci + 1}, задание ${ti + 1}: некорректный формат`)
      const task = t as Record<string, unknown>
      if (typeof task.title !== 'string' || !task.title.trim()) throw new Error(`Глава ${ci + 1}, задание ${ti + 1}: поле title обязательно`)
      const type = task.type === 'theory' ? 'theory' : 'practice'
      return {
        title: task.title.trim(),
        type,
        description: typeof task.description === 'string' ? task.description.trim() : undefined,
      }
    })

    return { title: c.title.trim(), tasks }
  })

  return {
    title: obj.title.trim(),
    description: typeof obj.description === 'string' ? obj.description.trim() : undefined,
    cover_emoji: typeof obj.cover_emoji === 'string' ? obj.cover_emoji.trim() : undefined,
    chapters,
  }
}

// ─── Парсер Markdown ──────────────────────────────────────────
// Формат:
// # Название роадмапа
// ## Название главы
// - [ ] Задание (theory)
// - [ ] Задание

function parseMarkdown(raw: string): ImportData {
  const lines = raw.split('\n').map((l) => l.trimEnd())

  let title = ''
  const chapters: ImportChapter[] = []
  let currentChapter: ImportChapter | null = null

  for (const line of lines) {
    if (line.startsWith('# ')) {
      title = line.slice(2).trim()
      continue
    }

    if (line.startsWith('## ')) {
      if (currentChapter) chapters.push(currentChapter)
      currentChapter = { title: line.slice(3).trim(), tasks: [] }
      continue
    }

    // Строка задания: - [ ] Название (type)
    const taskMatch = line.match(/^[-*]\s*\[[ x]?\]\s*(.+)/)
    if (taskMatch && currentChapter) {
      let taskTitle = taskMatch[1].trim()
      let type: TaskType = 'practice'

      // Определяем тип по суффиксу (theory) или (practice)
      const typeMatch = taskTitle.match(/\((\w+)\)\s*$/)
      if (typeMatch) {
        if (typeMatch[1] === 'theory') type = 'theory'
        taskTitle = taskTitle.slice(0, typeMatch.index).trim()
      }

      currentChapter.tasks.push({ title: taskTitle, type })
    }
  }

  if (currentChapter) chapters.push(currentChapter)

  if (!title) throw new Error('Не найден заголовок H1 (# Название)')
  if (chapters.length === 0) throw new Error('Не найдено ни одной главы (## Название)')

  return { title, chapters }
}

// ─── Основная функция импорта ─────────────────────────────────

export function importRoadmap(raw: string, format: 'json' | 'markdown'): { id: number } {
  const data = format === 'json' ? parseJson(raw) : parseMarkdown(raw)

  const result = db.transaction(() => {
    const now = new Date().toISOString()

    // Создаём роадмап
    const roadmapResult = roadmapQueries.create.run(
      data.title,
      data.description ?? null,
      data.cover_emoji ?? '📖',
      now,
      now,
    )
    const roadmapId = roadmapResult.lastInsertRowid as number

    // Создаём главы и задания
    data.chapters.forEach((chapter, chapterIndex) => {
      const chapterResult = chapterQueries.create.run(roadmapId, chapter.title, null, chapterIndex, now)
      const chapterId = chapterResult.lastInsertRowid as number

      chapter.tasks.forEach((task, taskIndex) => {
        taskQueries.create.run(
          chapterId,
          task.title,
          task.description ?? null,
          task.type ?? 'practice',
          10,
          taskIndex,
          null,
          now,
        )
      })
    })

    return { id: roadmapId }
  })()

  return result
}