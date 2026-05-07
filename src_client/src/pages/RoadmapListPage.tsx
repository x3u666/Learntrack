import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useRoadmaps } from '../context/RoadmapContext'
import { useRoadmapMutations } from '../hooks/useRoadmapMutations'
import { Button } from '../components/ui/button'
import { cn } from '../lib/utils'
import type { RoadmapWithProgress, CreateRoadmapDto } from '../types'
import Mascot from '../components/mascot/Mascot'
import { useMascot } from '../hooks/useMascot'

// ─── Форма создания роадмапа ──────────────────────────────────

interface CreateFormProps {
  onSubmit: (dto: CreateRoadmapDto) => Promise<void>
  onCancel: () => void
  loading: boolean
}

function CreateRoadmapForm({ onSubmit, onCancel, loading }: CreateFormProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [emoji, setEmoji] = useState('📖')

  async function handleSubmit() {
    if (!title.trim()) return
    await onSubmit({
      title: title.trim(),
      description: description.trim() || undefined,
      cover_emoji: emoji,
    })
  }

  return (
    <div className="border border-border p-4 flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={emoji}
          onChange={(e) => setEmoji(e.target.value)}
          className="w-12 text-center bg-muted border border-border px-1 py-1 text-sm font-mono focus:outline-none focus:border-ring"
          maxLength={2}
        />
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Название роадмапа"
          className="flex-1 bg-transparent border border-border px-2 py-1 text-sm font-mono focus:outline-none focus:border-ring"
          autoFocus
          maxLength={100}
        />
      </div>
      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Описание (необязательно)"
        className="bg-transparent border border-border px-2 py-1 text-sm font-mono resize-none focus:outline-none focus:border-ring"
        rows={2}
        maxLength={500}
      />
      <div className="flex gap-2 justify-end">
        <Button variant="ghost" size="sm" onClick={onCancel} disabled={loading}>
          Отмена
        </Button>
        <Button
          size="sm"
          onClick={handleSubmit}
          disabled={loading || !title.trim()}
        >
          {loading ? 'Создание...' : 'Создать'}
        </Button>
      </div>
    </div>
  )
}

// ─── Карточка роадмапа ────────────────────────────────────────

interface RoadmapCardProps {
  roadmap: RoadmapWithProgress
  onOpen: () => void
  onArchive: () => void
  onRestore: () => void
  onDelete: () => void
}

function RoadmapCard({
  roadmap,
  onOpen,
  onArchive,
  onRestore,
  onDelete,
}: RoadmapCardProps) {
  const progress =
    roadmap.total > 0 ? Math.round((roadmap.completed / roadmap.total) * 100) : 0
  const isActive = roadmap.is_active === 1

  return (
    <div
      className={cn(
        'border border-border p-4 flex flex-col gap-2 cursor-pointer hover:bg-muted/50 transition-colors group',
        !isActive && 'opacity-60',
      )}
      onClick={onOpen}
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xl shrink-0">{roadmap.cover_emoji ?? '📖'}</span>
          <div className="min-w-0">
            <h2 className="font-mono text-sm font-semibold truncate">{roadmap.title}</h2>
            {roadmap.description && (
              <p className="text-xs text-muted-foreground truncate mt-0.5">
                {roadmap.description}
              </p>
            )}
          </div>
        </div>

        {/* Действия — показываем при hover */}
        <div
          className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
          onClick={(e) => e.stopPropagation()}
        >
          {isActive ? (
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={onArchive}
              title="Архивировать"
            >
              📦
            </Button>
          ) : (
            <Button
              variant="ghost"
              size="icon-xs"
              onClick={onRestore}
              title="Восстановить"
            >
              ♻️
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-xs"
            onClick={onDelete}
            title="Удалить"
          >
            🗑
          </Button>
        </div>
      </div>

      {/* Прогресс */}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1 bg-border rounded-full overflow-hidden">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <span className="text-xs text-muted-foreground shrink-0 font-mono">
          {roadmap.completed}/{roadmap.total}
        </span>
      </div>
    </div>
  )
}

// ─── Страница ─────────────────────────────────────────────────

export default function RoadmapListPage() {
  const navigate = useNavigate()
  const { roadmaps, roadmapsLoading, roadmapsError } = useRoadmaps()
  const { loading, error, createRoadmap, archiveRoadmap, restoreRoadmap, deleteRoadmap } =
    useRoadmapMutations()

  const [showCreateForm, setShowCreateForm] = useState(false)

  const activeRoadmaps = roadmaps.filter((r) => r.is_active === 1)
  const archivedRoadmaps = roadmaps.filter((r) => r.is_active === 0)
  const { mood, phrase } = useMascot()

  async function handleCreate(dto: CreateRoadmapDto) {
    const result = await createRoadmap(dto)
    if (result) {
      setShowCreateForm(false)
      navigate(`/roadmaps/${result.id}`)
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Удалить роадмап? Это действие нельзя отменить.')) return
    await deleteRoadmap(id)
  }

  if (roadmapsLoading) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
        Загрузка...
      </div>
    )
  }

  if (roadmapsError) {
    return (
      <div className="flex items-center justify-center h-full text-destructive text-sm">
        {roadmapsError}
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="font-mono text-lg font-semibold">Роадмапы</h1>
        <div className="flex items-center gap-3">
          <Mascot mood={mood} phrase={phrase} size={50} />
          <Button
            size="sm"
            onClick={() => setShowCreateForm((v) => !v)}
            disabled={loading}
          >
            {showCreateForm ? 'Отмена' : '+ Новый'}
          </Button>
        </div>
      </div>

      {/* Форма создания */}
      {showCreateForm && (
        <CreateRoadmapForm
          onSubmit={handleCreate}
          onCancel={() => setShowCreateForm(false)}
          loading={loading}
        />
      )}

      {/* Ошибка мутации */}
      {error && (
        <div className="text-xs text-destructive border border-destructive/30 px-3 py-2">
          {error}
        </div>
      )}

      {/* Пустое состояние */}
      {roadmaps.length === 0 && !showCreateForm && (
        <div className="border border-dashed border-border p-8 text-center text-muted-foreground text-sm">
          <div className="text-3xl mb-2">📭</div>
          <div>Нет роадмапов. Создай первый!</div>
        </div>
      )}

      {/* Активные */}
      {activeRoadmaps.length > 0 && (
        <div className="flex flex-col gap-2">
          {activeRoadmaps.map((r) => (
            <RoadmapCard
              key={r.id}
              roadmap={r}
              onOpen={() => navigate(`/roadmaps/${r.id}`)}
              onArchive={() => archiveRoadmap(r.id)}
              onRestore={() => restoreRoadmap(r.id)}
              onDelete={() => handleDelete(r.id)}
            />
          ))}
        </div>
      )}

      {/* Архив */}
      {archivedRoadmaps.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Архив
          </div>
          {archivedRoadmaps.map((r) => (
            <RoadmapCard
              key={r.id}
              roadmap={r}
              onOpen={() => navigate(`/roadmaps/${r.id}`)}
              onArchive={() => archiveRoadmap(r.id)}
              onRestore={() => restoreRoadmap(r.id)}
              onDelete={() => handleDelete(r.id)}
            />
          ))}
        </div>
      )}
    </div>
  )
}