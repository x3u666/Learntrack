import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useRoadmaps } from '../context/RoadmapContext'
import { useChapterMutations } from '../hooks/useRoadmapMutations'
import { Button } from '../components/ui/button'
import { cn } from '../lib/utils'
import type { ChapterWithTasks, TaskWithStatus, CreateChapterDto, UpdateChapterDto } from '../types'
import Mascot from '../components/mascot/Mascot'
import { useMascot } from '../hooks/useMascot'

// ─── Прогресс-бар ─────────────────────────────────────────────

function ProgressBar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1 bg-border rounded-full overflow-hidden">
        <div
          className="h-full bg-primary transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-xs text-muted-foreground font-mono shrink-0">
        {value}/{max}
      </span>
    </div>
  )
}

// ─── Бейдж статуса таска ──────────────────────────────────────

function StatusBadge({ status }: { status: TaskWithStatus['status'] }) {
  const map = {
    completed: { label: '✓', className: 'text-primary' },
    skipped:   { label: '—', className: 'text-muted-foreground' },
    not_started: { label: '○', className: 'text-muted-foreground' },
    blocked:   { label: '⊘', className: 'text-destructive' },
  }
  const { label, className } = map[status]
  return <span className={cn('font-mono text-xs w-4 shrink-0', className)}>{label}</span>
}

// ─── Строка таска ─────────────────────────────────────────────

interface TaskRowProps {
  task: TaskWithStatus
  onClick: () => void
}

function TaskRow({ task, onClick }: TaskRowProps) {
  const isCompleted = task.status === 'completed'
  const isSkipped = task.status === 'skipped'

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-3 px-4 py-2 text-left text-xs hover:bg-muted/50 transition-colors border-b border-border last:border-b-0',
        isCompleted && 'opacity-60',
      )}
    >
      <StatusBadge status={task.status} />

      <div className="flex-1 min-w-0">
        <span
          className={cn(
            'font-mono',
            isCompleted && 'line-through',
            isSkipped && 'text-muted-foreground',
          )}
        >
          {task.title}
        </span>
      </div>

      <div className="flex items-center gap-2 shrink-0 text-muted-foreground">
        <span title={task.type === 'practice' ? 'Практика' : 'Теория'}>
          {task.type === 'practice' ? '⚡' : '📚'}
        </span>
        <span className="font-mono">{task.xp_reward}xp</span>
      </div>
    </button>
  )
}

// ─── Форма главы ──────────────────────────────────────────────

interface ChapterFormProps {
  initial?: { title: string; description: string }
  onSubmit: (title: string, description: string) => Promise<void>
  onCancel: () => void
  loading: boolean
  submitLabel: string
}

function ChapterForm({ initial, onSubmit, onCancel, loading, submitLabel }: ChapterFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')

  return (
    <div className="flex flex-col gap-2 p-3 border-t border-border bg-muted/30">
      <input
        type="text"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder="Название главы"
        className="bg-transparent border border-border px-2 py-1 text-xs font-mono focus:outline-none focus:border-ring w-full"
        autoFocus
        maxLength={100}
      />
      <input
        type="text"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Описание (необязательно)"
        className="bg-transparent border border-border px-2 py-1 text-xs font-mono focus:outline-none focus:border-ring w-full"
        maxLength={500}
      />
      <div className="flex gap-2 justify-end">
        <Button variant="ghost" size="xs" onClick={onCancel} disabled={loading}>
          Отмена
        </Button>
        <Button
          size="xs"
          onClick={() => onSubmit(title.trim(), description.trim())}
          disabled={loading || !title.trim()}
        >
          {loading ? '...' : submitLabel}
        </Button>
      </div>
    </div>
  )
}

// ─── Аккордеон главы ──────────────────────────────────────────

interface ChapterAccordionProps {
  chapter: ChapterWithTasks
  roadmapId: number
  onTaskClick: (taskId: number) => void
  onChapterUpdated: () => void
}

function ChapterAccordion({
  chapter,
  roadmapId,
  onTaskClick,
  onChapterUpdated,
}: ChapterAccordionProps) {
  const [open, setOpen] = useState(true)
  const [editing, setEditing] = useState(false)
  const { loading, updateChapter, deleteChapter } = useChapterMutations(roadmapId)

  async function handleUpdate(title: string, description: string) {
    const dto: UpdateChapterDto = { title, description: description || null }
    const result = await updateChapter(chapter.id, dto)
    if (result) {
      setEditing(false)
      onChapterUpdated()
    }
  }

  async function handleDelete() {
    if (!confirm(`Удалить главу «${chapter.title}»? Все задания будут удалены.`)) return
    await deleteChapter(chapter.id)
    onChapterUpdated()
  }

  return (
    <div className="border border-border">
      {/* Header главы */}
      <div className="flex items-center gap-2 px-3 py-2 bg-muted/30 group">
        <button
          onClick={() => setOpen((v) => !v)}
          className="flex-1 flex items-center gap-2 text-left min-w-0"
        >
          <span className="text-xs text-muted-foreground font-mono w-3 shrink-0">
            {open ? '▾' : '▸'}
          </span>
          <span className="font-mono text-xs font-semibold truncate">{chapter.title}</span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <ProgressBar value={chapter.completed_tasks} max={chapter.total_tasks} />

          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={() => setEditing((v) => !v)}
              title="Редактировать"
            >
              ✏️
            </Button>
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={handleDelete}
              disabled={loading}
              title="Удалить"
            >
              🗑
            </Button>
          </div>
        </div>
      </div>

      {/* Форма редактирования */}
      {editing && (
        <ChapterForm
          initial={{ title: chapter.title, description: chapter.description ?? '' }}
          onSubmit={handleUpdate}
          onCancel={() => setEditing(false)}
          loading={loading}
          submitLabel="Сохранить"
        />
      )}

      {/* Список тасков */}
      {open && (
        <div>
          {chapter.tasks.length === 0 ? (
            <div className="px-4 py-3 text-xs text-muted-foreground">
              Нет заданий. Добавь первое.
            </div>
          ) : (
            chapter.tasks.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onClick={() => onTaskClick(task.id)}
              />
            ))
          )}
        </div>
      )}
    </div>
  )
}

// ─── Страница ─────────────────────────────────────────────────

export default function RoadmapDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { currentRoadmap, currentLoading, currentError, fetchRoadmap, clearCurrentRoadmap } =
    useRoadmaps()

  const roadmapId = Number(id)
  const { loading: chapterLoading, error: chapterError, createChapter } =
    useChapterMutations(roadmapId)

  const [showAddChapter, setShowAddChapter] = useState(false)

  // ↓ useMascot перенесён СЮДА — до всех ранних return'ов
  const chapters = currentRoadmap?.chapters ?? []
  const hasDebt = chapters.some((ch) =>
    ch.tasks.some((t) => t.status === 'skipped' || t.status === 'blocked')
  )
  const { mood, phrase } = useMascot({ hasDebt })

  useEffect(() => {
    if (roadmapId) fetchRoadmap(roadmapId)
    return () => clearCurrentRoadmap()
  }, [roadmapId, fetchRoadmap, clearCurrentRoadmap])

  async function handleCreateChapter(title: string, description: string) {
    const dto: Omit<CreateChapterDto, 'roadmap_id'> = {
      title,
      description: description || undefined,
    }
    const result = await createChapter(dto)
    if (result) setShowAddChapter(false)
  }

  function handleRefresh() {
    fetchRoadmap(roadmapId)
  }

  if (currentLoading) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
        Загрузка...
      </div>
    )
  }

  if (currentError) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3">
        <div className="text-destructive text-sm">{currentError}</div>
        <Button variant="outline" size="sm" onClick={() => navigate('/roadmaps')}>
          ← Назад
        </Button>
      </div>
    )
  }

  if (!currentRoadmap) return null

if (!currentRoadmap) return null

  const { total_tasks, completed_tasks } = currentRoadmap  

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 flex flex-col gap-6">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <button
          onClick={() => navigate('/roadmaps')}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors text-left"
        >
          ← Все роадмапы
        </button>

        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-2xl shrink-0">
              {currentRoadmap.cover_emoji ?? '📖'}
            </span>
            <h1 className="font-mono text-lg font-semibold truncate">
              {currentRoadmap.title}
            </h1>
          </div>

          <div className="flex gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/roadmaps/${roadmapId}/edit`)}
            >
              ✏️ Редактировать
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowAddChapter((v) => !v)}
              disabled={chapterLoading}
            >
              + Глава
            </Button>
          </div>
        </div>

        {currentRoadmap.description && (
          <p className="text-xs text-muted-foreground">{currentRoadmap.description}</p>
        )}

        {/* Общий прогресс */}
        <ProgressBar value={completed_tasks} max={total_tasks} />
        <div className="flex justify-end">
          <Mascot mood={mood} phrase={phrase} size={60} />
        </div>
      </div>

      {/* Форма добавления главы */}
      {showAddChapter && (
        <ChapterForm
          onSubmit={handleCreateChapter}
          onCancel={() => setShowAddChapter(false)}
          loading={chapterLoading}
          submitLabel="Добавить"
        />
      )}

      {/* Ошибка */}
      {chapterError && (
        <div className="text-xs text-destructive border border-destructive/30 px-3 py-2">
          {chapterError}
        </div>
      )}

      {/* Главы */}
      {chapters.length === 0 ? (
        <div className="border border-dashed border-border p-8 text-center text-muted-foreground text-sm">
          <div className="text-3xl mb-2">📂</div>
          <div>Нет глав. Добавь первую!</div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {chapters.map((chapter) => (
            <ChapterAccordion
              key={chapter.id}
              chapter={chapter}
              roadmapId={roadmapId}
              onTaskClick={(taskId) => navigate(`/tasks/${taskId}`)}
              onChapterUpdated={handleRefresh}
            />
          ))}
        </div>
      )}
    </div>
  )
}