import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { tasksApi } from '../api'
import { useTaskMutations } from '../hooks/useTaskMutations'
import { useRoadmaps } from '../context/RoadmapContext'
import { Button } from '../components/ui/button'
import { cn } from '../lib/utils'
import type { TaskWithStatus, Difficulty, CompleteTaskResponse } from '../types'
import Mascot from '../components/mascot/Mascot'
import { useMascot } from '../hooks/useMascot'
import AchievementToast from '../components/AchievementToast'

// ─── Попап с результатом выполнения ──────────────────────────

interface CompletePopupProps {
  result: CompleteTaskResponse
  onClose: () => void
}

function CompletePopup({ result, onClose }: CompletePopupProps) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-card border border-border p-6 max-w-sm w-full mx-4 flex flex-col gap-4">
        <div className="text-center">
          <div className="text-4xl mb-2">🎉</div>
          <h2 className="font-mono text-sm font-semibold">Задание выполнено!</h2>
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-muted-foreground">XP получено</span>
            <span className="text-primary font-semibold">+{result.xp_gained} xp</span>
          </div>

          {result.new_level && (
            <div className="flex items-center justify-between text-xs font-mono border border-primary/30 px-3 py-2 bg-primary/5">
              <span>🆙 Новый уровень!</span>
              <span className="font-semibold">Level {result.new_level}</span>
            </div>
          )}
        </div>

        <Button size="sm" onClick={onClose}>
          Отлично!
        </Button>
      </div>
    </div>
  )
}

// ─── Выбор сложности ─────────────────────────────────────────

interface DifficultyPickerProps {
  value: Difficulty | null
  onChange: (d: Difficulty) => void
}

function DifficultyPicker({ value, onChange }: DifficultyPickerProps) {
  const options: { value: Difficulty; label: string; emoji: string }[] = [
    { value: 'easy',   label: 'Легко',   emoji: '🟢' },
    { value: 'medium', label: 'Средне',  emoji: '🟡' },
    { value: 'hard',   label: 'Сложно',  emoji: '🔴' },
  ]

  return (
    <div className="flex gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            'flex-1 flex flex-col items-center gap-1 border px-3 py-2 text-xs font-mono transition-colors',
            value === o.value
              ? 'border-primary bg-primary/10 text-primary'
              : 'border-border hover:bg-muted/50 text-muted-foreground',
          )}
        >
          <span>{o.emoji}</span>
          <span>{o.label}</span>
        </button>
      ))}
    </div>
  )
}

// ─── Страница ─────────────────────────────────────────────────

export default function TaskPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { currentRoadmap } = useRoadmaps()

  const taskId = Number(id)

  const [task, setTask] = useState<TaskWithStatus | null>(null)
  const [taskLoading, setTaskLoading] = useState(true)
  const [taskError, setTaskError] = useState<string | null>(null)

  const [difficulty, setDifficulty] = useState<Difficulty | null>(null)
  const [note, setNote] = useState('')
  const [showSkipConfirm, setShowSkipConfirm] = useState(false)

  // Хуки маскота — ДО любых ранних return'ов
  const [justCompleted, setJustCompleted] = useState(false)
  const [justCelebrated, setJustCelebrated] = useState(false)
  // Ачивки для toast — отдельно от попапа
  const [toastAchievements, setToastAchievements] = useState<CompleteTaskResponse['new_achievements']>([])

  const roadmapId = currentRoadmap?.id ?? 0
  const {
    loading,
    error,
    lastCompleteResult,
    clearLastCompleteResult,
    completeTask,
    undoTask,
    skipTask,
  } = useTaskMutations(roadmapId)

  const { mood, phrase } = useMascot({
    hasDebt: task?.status === 'blocked',
    justCompleted,
    justCelebrated,
  })

  // Загрузка таска
  useEffect(() => {
    if (!taskId) return
    setTaskLoading(true)
    setTaskError(null)
    tasksApi
      .getById(taskId)
      .then((data) => {
        setTask(data)
        if (data.completion?.difficulty) setDifficulty(data.completion.difficulty)
        if (data.completion?.note) setNote(data.completion.note)
      })
      .catch((e) => setTaskError(e instanceof Error ? e.message : 'Ошибка загрузки'))
      .finally(() => setTaskLoading(false))
  }, [taskId])

  // После успешного complete — обновляем локальный таск и запускаем toast
  useEffect(() => {
    if (!lastCompleteResult) return

    setTask((prev) =>
      prev ? { ...prev, status: 'completed', completion: lastCompleteResult.completion } : prev,
    )

    if (lastCompleteResult.new_achievements.length > 0) {
      setToastAchievements(lastCompleteResult.new_achievements)
      setJustCelebrated(true)
      setTimeout(() => setJustCelebrated(false), 5000)
    } else {
      setJustCompleted(true)
      setTimeout(() => setJustCompleted(false), 3000)
    }
  }, [lastCompleteResult])

  async function handleComplete() {
    if (!difficulty) return
    await completeTask(taskId, { difficulty, note: note.trim() || undefined })
  }

  async function handleUndo() {
    if (!confirm('Отменить выполнение? XP будет возвращён.')) return
    const result = await undoTask(taskId)
    if (result) {
      setTask((prev) => prev ? { ...prev, status: 'not_started', completion: null } : prev)
    }
  }

  async function handleSkip() {
    const result = await skipTask(taskId, note.trim() || undefined)
    if (result) {
      setTask((prev) => prev ? { ...prev, status: 'skipped' } : prev)
      setShowSkipConfirm(false)
    }
  }

  function handlePopupClose() {
    clearLastCompleteResult()
    if (currentRoadmap) navigate(`/roadmaps/${currentRoadmap.id}`)
    else navigate(-1)
  }

  // ─── Render ───────────────────────────────────────────────

  if (taskLoading) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
        Загрузка...
      </div>
    )
  }

  if (taskError || !task) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-3">
        <div className="text-destructive text-sm">{taskError ?? 'Задание не найдено'}</div>
        <Button variant="outline" size="sm" onClick={() => navigate(-1)}>
          ← Назад
        </Button>
      </div>
    )
  }

  const isCompleted = task.status === 'completed'
  const isSkipped = task.status === 'skipped'

  return (
    <>
      {/* Toast для ачивок — показывается поверх всего */}
      {toastAchievements.length > 0 && (
        <AchievementToast
          achievements={toastAchievements}
          onDone={() => setToastAchievements([])}
        />
      )}

      {/* Попап результата (без ачивок — они в toast) */}
      {lastCompleteResult && (
        <CompletePopup result={lastCompleteResult} onClose={handlePopupClose} />
      )}

      <div className="max-w-xl mx-auto px-6 py-8 flex flex-col gap-6">
        {/* Breadcrumb */}
        <button
          onClick={() => navigate(-1)}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors text-left"
        >
          ← Назад
        </button>

        {/* Header */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-muted-foreground border border-border px-1.5 py-0.5">
              {task.type === 'practice' ? '⚡ практика' : '📚 теория'}
            </span>
            <span className="text-xs font-mono text-muted-foreground">
              {task.xp_reward} xp
            </span>
          </div>

          <h1 className="font-mono text-base font-semibold">{task.title}</h1>

          {task.description && (
            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
              {task.description}
            </p>
          )}
        </div>

        {/* Ссылки */}
        {task.links && task.links.length > 0 && (
          <div className="flex flex-col gap-1">
            <span className="text-xs text-muted-foreground font-mono uppercase tracking-wider">
              Материалы
            </span>
            <div className="flex flex-col gap-1">
              {task.links.map((link, i) => (
                <a
                  key={i}
                  href={link.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-mono text-primary hover:underline flex items-center gap-1"
                >
                  <span>↗</span>
                  <span>{link.title}</span>
                </a>
              ))}
            </div>  
          </div>
        )}

        {/* Статус выполненного */}
        {isCompleted && (
          <div className="border border-primary/30 bg-primary/5 px-4 py-3 flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-primary font-semibold">✓ Выполнено</span>
              <span className="text-xs text-muted-foreground font-mono">
                {task.completion?.completed_at
                  ? new Date(task.completion.completed_at).toLocaleDateString('ru-RU')
                  : ''}
              </span>
            </div>
            {task.completion?.difficulty && (
              <span className="text-xs text-muted-foreground font-mono">
                Сложность:{' '}
                {{ easy: 'Легко', medium: 'Средне', hard: 'Сложно' }[task.completion.difficulty]}
              </span>
            )}
            {task.completion?.note && (
              <p className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap">
                {task.completion.note}
              </p>
            )}
          </div>
        )}

        {/* Статус пропущенного */}
        {isSkipped && (
          <div className="border border-border bg-muted/30 px-4 py-3">
            <span className="text-xs font-mono text-muted-foreground">— Пропущено</span>
          </div>
        )}

        {/* Форма выполнения */}
        {!isCompleted && (
          <div className="flex flex-col gap-4 border border-border p-4">
            <div className="flex flex-col gap-2">
              <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                Сложность
              </span>
              <DifficultyPicker value={difficulty} onChange={setDifficulty} />
            </div>

            <div className="flex flex-col gap-2">
              <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider">
                Заметка
              </span>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Что узнал? Что было сложно?"
                className="bg-transparent border border-border px-2 py-1.5 text-xs font-mono resize-none focus:outline-none focus:border-ring w-full"
                rows={3}
                maxLength={1000}
              />
            </div>

            {error && (
              <div className="text-xs text-destructive border border-destructive/30 px-3 py-2">
                {error}
              </div>
            )}

            <div className="flex gap-2">
              <Button
                className="flex-1"
                size="sm"
                onClick={handleComplete}
                disabled={loading || !difficulty}
              >
                {loading ? 'Сохранение...' : '✓ Выполнено'}
              </Button>
            {!isSkipped && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowSkipConfirm((v) => !v)}
                disabled={loading}
              >
                Пропустить
              </Button>
            )}
            </div>

            {showSkipConfirm && (
              <div className="flex items-center justify-between border border-border px-3 py-2 bg-muted/30">
                <span className="text-xs text-muted-foreground font-mono">Пропустить задание?</span>
                <div className="flex gap-2">
                  <Button variant="ghost" size="xs" onClick={() => setShowSkipConfirm(false)}>
                    Нет
                  </Button>
                  <Button size="xs" onClick={handleSkip} disabled={loading}>
                    Да
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Кнопка отмены выполнения */}
        {isCompleted && (
          <Button
            variant="ghost"
            size="sm"
            onClick={handleUndo}
            disabled={loading}
            className="self-start text-muted-foreground"
          >
            ↩ Отменить выполнение
          </Button>
        )}

        {/* Маскот */}
        <div className="flex justify-center pt-2">
          <Mascot mood={mood} phrase={phrase} size={80} />
        </div>
      </div>
    </>
  )
}