import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import ImportModal from '../components/ImportModal'
import {
  DndContext,
  closestCenter,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import type { DragEndEvent } from '@dnd-kit/core'
import {
  SortableContext,
  verticalListSortingStrategy,
  useSortable,
  arrayMove,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { roadmapsApi, chaptersApi, tasksApi } from '../api'
import { Button } from '../components/ui/button'
import { cn } from '../lib/utils'
import type {
  RoadmapFull,
  ChapterWithTasks,
  TaskWithStatus,
  TaskType,
} from '../types'

// ─── Debounce hook ────────────────────────────────────────────

function useDebounce<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

// ─── Индикатор сохранения ─────────────────────────────────────

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error'

function SaveIndicator({ status }: { status: SaveStatus }) {
  if (status === 'idle') return null
  const map: Record<SaveStatus, { label: string; className: string }> = {
    idle:   { label: '', className: '' },
    saving: { label: 'Сохранение...', className: 'text-muted-foreground' },
    saved:  { label: '✓ Сохранено',   className: 'text-primary' },
    error:  { label: '✗ Ошибка',      className: 'text-destructive' },
  }
  const { label, className } = map[status]
  return <span className={cn('text-xs font-mono transition-all', className)}>{label}</span>
}

// ─── Инлайн-поле ──────────────────────────────────────────────

interface InlineInputProps {
  value: string
  onChange: (v: string) => void
  placeholder?: string
  className?: string
  onBlur?: () => void
}

function InlineInput({ value, onChange, placeholder, className, onBlur }: InlineInputProps) {
  return (
    <input
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onBlur}
      placeholder={placeholder}
      className={cn(
        'bg-transparent border-b border-transparent hover:border-border focus:border-ring focus:outline-none font-mono text-xs w-full transition-colors',
        className,
      )}
    />
  )
}

// ─── Строка задания (sortable) ────────────────────────────────

interface TaskRowProps {
  task: TaskWithStatus
  onUpdate: (id: number, title: string, type: TaskType) => void
  onDelete: (id: number) => void
}

function SortableTaskRow({ task, onUpdate, onDelete }: TaskRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: `task-${task.id}` })

  const style = { transform: CSS.Transform.toString(transform), transition }
  const [title, setTitle] = useState(task.title)
  const [type, setType] = useState<TaskType>(task.type)

  function handleBlur() {
    if (title.trim() && (title !== task.title || type !== task.type)) {
      onUpdate(task.id, title.trim(), type)
    }
  }

  function toggleType() {
    const next: TaskType = type === 'practice' ? 'theory' : 'practice'
    setType(next)
    onUpdate(task.id, title.trim() || task.title, next)
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'flex items-center gap-2 px-3 py-1.5 border-b border-border last:border-b-0 bg-background group',
        isDragging && 'opacity-40 z-50',
      )}
    >
      {/* drag handle */}
      <button
        {...attributes}
        {...listeners}
        className="text-muted-foreground cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity shrink-0 px-0.5"
        title="Перетащить"
      >
        ⣿
      </button>

      <InlineInput
        value={title}
        onChange={setTitle}
        onBlur={handleBlur}
        placeholder="Название задания"
        className="flex-1"
      />

      {/* переключатель типа */}
      <button
        onClick={toggleType}
        title={type === 'practice' ? 'Практика → Теория' : 'Теория → Практика'}
        className={cn(
          'shrink-0 text-[10px] font-mono px-1.5 py-0.5 border transition-colors',
          type === 'practice'
            ? 'border-primary/50 text-primary'
            : 'border-muted-foreground/40 text-muted-foreground',
        )}
      >
        {type === 'practice' ? '⚡ practice' : '📚 theory'}
      </button>

      <button
        onClick={() => onDelete(task.id)}
        className="opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-destructive shrink-0"
        title="Удалить задание"
      >
        ✕
      </button>
    </div>
  )
}

// ─── Блок главы (sortable) ────────────────────────────────────

interface ChapterBlockProps {
  chapter: ChapterWithTasks
  roadmapId: number
  onChapterTitleChange: (id: number, title: string) => void
  onChapterDelete: (id: number) => void
  onTaskUpdate: (chapterId: number, taskId: number, title: string, type: TaskType) => void
  onTaskDelete: (chapterId: number, taskId: number) => void
  onTaskAdd: (chapterId: number) => void
  onTasksReorder: (chapterId: number, tasks: TaskWithStatus[]) => void
}

function SortableChapterBlock({
  chapter,
  onChapterTitleChange,
  onChapterDelete,
  onTaskUpdate,
  onTaskDelete,
  onTaskAdd,
  onTasksReorder,
}: ChapterBlockProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: `chapter-${chapter.id}` })

  const style = { transform: CSS.Transform.toString(transform), transition }
  const [title, setTitle] = useState(chapter.title)

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    )

  function handleTaskDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = chapter.tasks.findIndex((t) => `task-${t.id}` === active.id)
    const newIndex = chapter.tasks.findIndex((t) => `task-${t.id}` === over.id)
    if (oldIndex === -1 || newIndex === -1) return
    onTasksReorder(chapter.id, arrayMove(chapter.tasks, oldIndex, newIndex))
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn('border border-border', isDragging && 'opacity-40')}
    >
      {/* Шапка главы */}
      <div className="flex items-center gap-2 px-3 py-2 bg-muted/40 group">
        <button
          {...attributes}
          {...listeners}
          className="text-muted-foreground cursor-grab active:cursor-grabbing opacity-0 group-hover:opacity-100 transition-opacity shrink-0 px-0.5"
          title="Перетащить главу"
        >
          ⣿
        </button>

        <InlineInput
          value={title}
          onChange={setTitle}
          onBlur={() => {
            if (title.trim() && title !== chapter.title)
              onChapterTitleChange(chapter.id, title.trim())
          }}
          placeholder="Название главы"
          className="flex-1 font-semibold"
        />

        <div className="flex gap-1 shrink-0">
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => onTaskAdd(chapter.id)}
            title="Добавить задание"
          >
            +
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={() => onChapterDelete(chapter.id)}
            title="Удалить главу"
            className="text-muted-foreground hover:text-destructive opacity-0 group-hover:opacity-100 transition-opacity"
          >
            🗑
          </Button>
        </div>
      </div>

      {/* Задания */}
      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleTaskDragEnd}
      >
        <SortableContext
          items={chapter.tasks.map((t) => `task-${t.id}`)}
          strategy={verticalListSortingStrategy}
        >
          {chapter.tasks.length === 0 ? (
            <div className="px-4 py-2 text-xs text-muted-foreground">
              Нет заданий — нажми «+» чтобы добавить
            </div>
          ) : (
            chapter.tasks.map((task) => (
              <SortableTaskRow
                key={task.id}
                task={task}
                onUpdate={(id, t, type) => onTaskUpdate(chapter.id, id, t, type)}
                onDelete={(id) => onTaskDelete(chapter.id, id)}
              />
            ))
          )}
        </SortableContext>
      </DndContext>
    </div>
  )
}

// ─── Страница редактора ───────────────────────────────────────

export default function RoadmapEditorPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const isNew = !id

  const [roadmap, setRoadmap] = useState<RoadmapFull | null>(null)
  const [loading, setLoading] = useState(!isNew)
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle')
  const [showImport, setShowImport] = useState(false)

  // Поля шапки
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [emoji, setEmoji] = useState('📖')

  // Дебаунс автосохранения шапки
  const debouncedTitle = useDebounce(title, 800)
  const debouncedDescription = useDebounce(description, 800)
  const debouncedEmoji = useDebounce(emoji, 800)

  const isFirstRender = useRef(true)
  const roadmapIdRef = useRef<number | null>(null)

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 5 } }),
    )
  // ─── Загрузка роадмапа ────────────────────────────────────

  useEffect(() => {
    if (isNew) return
    roadmapsApi.getById(Number(id)).then((r) => {
      setRoadmap(r)
      setTitle(r.title)
      setDescription(r.description ?? '')
      setEmoji(r.cover_emoji ?? '📖')
      roadmapIdRef.current = r.id
      setLoading(false)
    })
  }, [id, isNew])

  // ─── Создание нового роадмапа ─────────────────────────────

  useEffect(() => {
    if (!isNew) return
    roadmapsApi
      .create({ title: 'Новый роадмап', description: '', cover_emoji: '📖' })
      .then((r) => {
        roadmapIdRef.current = r.id
        setTitle(r.title)
        // Загружаем полный роадмап с главами
        return roadmapsApi.getById(r.id)
      })
      .then((full) => {
        setRoadmap(full)
        navigate(`/roadmaps/${full.id}/edit`, { replace: true })
      })
  }, [isNew])

  // ─── Автосохранение шапки ─────────────────────────────────

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false
      return
    }
    const rid = roadmapIdRef.current
    if (!rid || !debouncedTitle.trim()) return

    setSaveStatus('saving')
    roadmapsApi
      .update(rid, {
        title: debouncedTitle.trim(),
        description: debouncedDescription || null,
        cover_emoji: debouncedEmoji || null,
      })
      .then(() => setSaveStatus('saved'))
      .catch(() => setSaveStatus('error'))
      .finally(() => setTimeout(() => setSaveStatus('idle'), 2000))
  }, [debouncedTitle, debouncedDescription, debouncedEmoji])

  // ─── Добавить главу ───────────────────────────────────────

  async function handleAddChapter() {
    const rid = roadmapIdRef.current
    if (!rid) return
    const chapter = await chaptersApi.create({ roadmap_id: rid, title: 'Новая глава' })
    setRoadmap((prev) =>
      prev
        ? {
            ...prev,
            chapters: [
              ...prev.chapters,
              { ...chapter, tasks: [], total_tasks: 0, completed_tasks: 0, skipped_tasks: 0 },
            ],
          }
        : prev,
    )
  }

  // ─── Обновить название главы ──────────────────────────────

  async function handleChapterTitle(chapterId: number, newTitle: string) {
    await chaptersApi.update(chapterId, { title: newTitle })
    setRoadmap((prev) =>
      prev
        ? {
            ...prev,
            chapters: prev.chapters.map((ch) =>
              ch.id === chapterId ? { ...ch, title: newTitle } : ch,
            ),
          }
        : prev,
    )
  }

  // ─── Удалить главу ────────────────────────────────────────

  async function handleChapterDelete(chapterId: number) {
    if (!confirm('Удалить главу? Все задания будут удалены.')) return
    await chaptersApi.remove(chapterId)
    setRoadmap((prev) =>
      prev
        ? { ...prev, chapters: prev.chapters.filter((ch) => ch.id !== chapterId) }
        : prev,
    )
  }

  // ─── Добавить задание ─────────────────────────────────────

  async function handleTaskAdd(chapterId: number) {
    const task = await tasksApi.create({
      chapter_id: chapterId,
      title: 'Новое задание',
      type: 'practice',
    })
    const taskWithStatus: TaskWithStatus = { ...task, completion: null, status: 'not_started' }
    setRoadmap((prev) =>
      prev
        ? {
            ...prev,
            chapters: prev.chapters.map((ch) =>
              ch.id === chapterId
                ? { ...ch, tasks: [...ch.tasks, taskWithStatus], total_tasks: ch.total_tasks + 1 }
                : ch,
            ),
          }
        : prev,
    )
  }

  // ─── Обновить задание ─────────────────────────────────────

  async function handleTaskUpdate(chapterId: number, taskId: number, newTitle: string, type: TaskType) {
    await tasksApi.update(taskId, { title: newTitle, type })
    setRoadmap((prev) =>
      prev
        ? {
            ...prev,
            chapters: prev.chapters.map((ch) =>
              ch.id === chapterId
                ? {
                    ...ch,
                    tasks: ch.tasks.map((t) =>
                      t.id === taskId ? { ...t, title: newTitle, type } : t,
                    ),
                  }
                : ch,
            ),
          }
        : prev,
    )
  }

  // ─── Удалить задание ──────────────────────────────────────

  async function handleTaskDelete(chapterId: number, taskId: number) {
    if (!confirm('Удалить задание?')) return
    await tasksApi.remove(taskId)
    setRoadmap((prev) =>
      prev
        ? {
            ...prev,
            chapters: prev.chapters.map((ch) =>
              ch.id === chapterId
                ? {
                    ...ch,
                    tasks: ch.tasks.filter((t) => t.id !== taskId),
                    total_tasks: ch.total_tasks - 1,
                  }
                : ch,
            ),
          }
        : prev,
    )
  }

  // ─── Перетащить задания внутри главы ─────────────────────

  async function handleTasksReorder(chapterId: number, newTasks: TaskWithStatus[]) {
    setRoadmap((prev) =>
      prev
        ? {
            ...prev,
            chapters: prev.chapters.map((ch) =>
              ch.id === chapterId ? { ...ch, tasks: newTasks } : ch,
            ),
          }
        : prev,
    )
    const items = newTasks.map((t, i) => ({ id: t.id, order_index: i }))
    await chaptersApi.reorderTasks(chapterId, items)
  }

  // ─── Перетащить главы ─────────────────────────────────────

  function handleChapterDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id || !roadmap) return
    const oldIndex = roadmap.chapters.findIndex((ch) => `chapter-${ch.id}` === active.id)
    const newIndex = roadmap.chapters.findIndex((ch) => `chapter-${ch.id}` === over.id)
    if (oldIndex === -1 || newIndex === -1) return
    const newChapters = arrayMove(roadmap.chapters, oldIndex, newIndex)
    setRoadmap({ ...roadmap, chapters: newChapters })
    const items = newChapters.map((ch, i) => ({ id: ch.id, order_index: i }))
    roadmapsApi.reorderChapters(roadmap.id, items)
  }

  // ─── Рендер ───────────────────────────────────────────────

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground text-sm font-mono">
        Загрузка...
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 flex flex-col gap-6">

      {/* Шапка */}
      <div className="flex items-center justify-between gap-4">
        <button
          onClick={() => navigate(roadmap ? `/roadmaps/${roadmap.id}` : '/roadmaps')}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          ← Назад
        </button>
        <div className="flex items-center gap-3">
          <SaveIndicator status={saveStatus} />
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowImport(true)}
          >
            ↑ Импорт
          </Button>
          <Button
            size="sm"
            onClick={() => navigate(roadmap ? `/roadmaps/${roadmap.id}` : '/roadmaps')}
          >
            Готово
          </Button>
        </div>
        {showImport && <ImportModal onClose={() => setShowImport(false)} />}
      </div>

      {/* Поля роадмапа */}
      <div className="flex flex-col gap-3 border border-border p-4">
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            className="w-12 text-2xl text-center bg-transparent border border-border focus:outline-none focus:border-ring p-1"
            maxLength={2}
            title="Эмодзи"
          />
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Название роадмапа"
            className="flex-1 bg-transparent border-b border-border focus:border-ring focus:outline-none font-mono text-sm font-semibold py-1 transition-colors"
            maxLength={100}
          />
        </div>
        <input
          type="text"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Описание (необязательно)"
          className="bg-transparent border-b border-border focus:border-ring focus:outline-none font-mono text-xs py-1 text-muted-foreground transition-colors w-full"
          maxLength={500}
        />
      </div>

      {/* Главы */}
      {roadmap && (
        <>
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleChapterDragEnd}
          >
            <SortableContext
              items={roadmap.chapters.map((ch) => `chapter-${ch.id}`)}
              strategy={verticalListSortingStrategy}
            >
              <div className="flex flex-col gap-3">
                {roadmap.chapters.map((chapter) => (
                  <SortableChapterBlock
                    key={chapter.id}
                    chapter={chapter}
                    roadmapId={roadmap.id}
                    onChapterTitleChange={handleChapterTitle}
                    onChapterDelete={handleChapterDelete}
                    onTaskUpdate={handleTaskUpdate}
                    onTaskDelete={handleTaskDelete}
                    onTaskAdd={handleTaskAdd}
                    onTasksReorder={handleTasksReorder}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>

          <Button variant="outline" onClick={handleAddChapter} className="w-full">
            + Добавить главу
          </Button>
        </>
      )}
    </div>
  )
}