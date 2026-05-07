import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { statsApi } from '../api'
import { useSession } from '../context/SessionContext'
import { Button } from '../components/ui/button'
import { cn } from '../lib/utils'
import type { DashboardData, StreakDay } from '../types'
import Mascot from '../components/mascot/Mascot'
import { useMascot } from '../hooks/useMascot'

// ─── Уровни ──────────────────────────────────────────────────

const LEVEL_NAMES: Record<number, string> = {
  1: 'Новичок', 2: 'Стажёр', 3: 'Практикант', 4: 'Джуниор',
  5: 'Мидл', 6: 'Сеньор', 7: 'Тимлид', 8: 'Архитектор',
  9: 'Гуру', 10: 'Крабовый мастер 🦀',
}

const LEVEL_THRESHOLDS = [0, 0, 200, 300, 400, 500, 600, 700, 800, 900, 1000]

// ─── Форматирование ───────────────────────────────────────────

function formatTime(sec: number): string {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  if (h > 0) return `${h}ч ${m}м`
  return `${m}м`
}

function formatTimerMM(sec: number): string {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

// ─── Тепловая карта ───────────────────────────────────────────

function HeatMap({ days }: { days: StreakDay[] }) {
  // Строим map дата→tasks_done
  const map = new Map(days.map((d) => [d.date, d.tasks_done]))

  // Последние 30 дней — 3 строки по 10
  const cells: { date: string; count: number }[] = []
  for (let i = 29; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const key = d.toISOString().slice(0, 10)
    cells.push({ date: key, count: map.get(key) ?? 0 })
  }

  const maxCount = Math.max(...cells.map((c) => c.count), 1)

  function intensity(count: number): string {
    if (count === 0) return 'bg-muted/40'
    const ratio = count / maxCount
    if (ratio < 0.33) return 'bg-primary/30'
    if (ratio < 0.66) return 'bg-primary/60'
    return 'bg-primary'
  }

  // 3 строки по 10
  const rows = [cells.slice(0, 10), cells.slice(10, 20), cells.slice(20, 30)]

  return (
    <div className="flex flex-col gap-1">
      {rows.map((row, ri) => (
        <div key={ri} className="flex gap-1">
          {row.map((cell) => (
            <div
              key={cell.date}
              title={`${cell.date}: ${cell.count} заданий`}
              className={cn('w-[11px] h-[11px] rounded-[2px]', intensity(cell.count))}
            />
          ))}
        </div>
      ))}
      <div className="flex items-center gap-1 mt-1">
        <span className="text-[10px] text-muted-foreground">Меньше</span>
        {['bg-muted/40', 'bg-primary/30', 'bg-primary/60', 'bg-primary'].map((cls) => (
          <div key={cls} className={cn('w-[11px] h-[11px] rounded-[2px]', cls)} />
        ))}
        <span className="text-[10px] text-muted-foreground">Больше</span>
      </div>
    </div>
  )
}

// ─── Карточка статистики ──────────────────────────────────────

function StatCard({ emoji, label, value }: { emoji: string; label: string; value: string }) {
  return (
    <div className="border border-border p-3 flex flex-col gap-1">
      <div className="flex items-center gap-1.5">
        <span>{emoji}</span>
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{label}</span>
      </div>
      <span className="font-mono text-lg font-semibold">{value}</span>
    </div>
  )
}

// ─── Страница ─────────────────────────────────────────────────

export default function DashboardPage() {
  const navigate = useNavigate()
  const { session, elapsedSec, isPaused, start, pause, resume, end } = useSession()

  const [data, setData] = useState<DashboardData | null>(null)
  const [loading, setLoading] = useState(true)

  const { mood, phrase } = useMascot({
    hasDebt: !!data?.debt,
    lastActiveDate: data?.stats.last_active_date ?? null,
  })

  useEffect(() => {
    statsApi.getDashboard()
      .then(setData)
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
        Загрузка...
      </div>
    )
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
        Не удалось загрузить данные
      </div>
    )
  }

  const { stats, streak_calendar, next_task, debt, xp_this_week, tasks_this_week, session_sec_this_week } = data

  // XP прогресс до следующего уровня
  const currentThreshold = LEVEL_THRESHOLDS[stats.level] ?? 0
  const nextThreshold = LEVEL_THRESHOLDS[stats.level + 1] ?? currentThreshold
  const xpInLevel = stats.total_xp - currentThreshold
  const xpForNext = nextThreshold - currentThreshold
  const xpPct = xpForNext > 0 ? Math.min(100, Math.round((xpInLevel / xpForNext) * 100)) : 100

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 flex flex-col gap-6">

      {/* Заголовок */}
      <h1 className="font-mono text-lg font-semibold">Дашборд</h1>

      {/* 4 карточки статистики */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <StatCard emoji="🔥" label="Стрик" value={`${stats.current_streak} дн.`} />
        <StatCard emoji="⚡" label="XP за неделю" value={`+${xp_this_week}`} />
        <StatCard emoji="⏱" label="Время за неделю" value={formatTime(session_sec_this_week)} />
        <StatCard emoji="✅" label="Заданий за неделю" value={String(tasks_this_week)} />
      </div>

      {/* Блок сессии */}
      <div className="border border-border p-4 flex flex-col gap-3">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
          Учебная сессия
        </span>

        {session ? (
          <div className="flex items-center justify-between gap-4">
            <div className="flex flex-col">
              <span className="font-mono text-2xl tabular-nums">
                {formatTimerMM(elapsedSec)}
              </span>
              <span className="text-xs text-muted-foreground">
                {isPaused ? 'На паузе' : 'Идёт'}
              </span>
            </div>
            <div className="flex gap-2">
              {isPaused ? (
                <Button variant="outline" size="sm" onClick={resume}>▶ Продолжить</Button>
              ) : (
                <Button variant="outline" size="sm" onClick={pause}>⏸ Пауза</Button>
              )}
              <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={end}>
                Завершить
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="outline" size="sm" className="self-start" onClick={() => start(null)}>
            ⏱ Начать сессию
          </Button>
        )}
      </div>

      {/* Средняя строка: «Продолжить» + Крабик */}
      <div className="grid grid-cols-2 gap-3">

        {/* Блок следующего задания */}
        <div className="border border-border p-4 flex flex-col gap-3">
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Продолжить
          </span>

          {debt ? (
            <div className="flex flex-col gap-2">
              <div className="text-xs text-destructive border border-destructive/30 px-3 py-2">
                ⚠ Есть долг — сначала выполни пропущенное
              </div>
              <button
                onClick={() => navigate(`/tasks/${debt.id}`)}
                className="text-xs font-mono text-left hover:text-primary transition-colors"
              >
                → {debt.title}
              </button>
            </div>
          ) : next_task ? (
            <div className="flex flex-col gap-2">
              <div className="text-[10px] text-muted-foreground font-mono">
                {next_task.roadmap_title} · {next_task.chapter_title}
              </div>
              <button
                onClick={() => navigate(`/tasks/${next_task.id}`)}
                className="text-xs font-mono text-left hover:text-primary transition-colors line-clamp-2"
              >
                → {next_task.title}
              </button>
              <span className="text-[10px] text-muted-foreground">
                {next_task.type === 'practice' ? '⚡ практика' : '📚 теория'} · {next_task.xp_reward} xp
              </span>
            </div>
          ) : (
            <div className="text-xs text-muted-foreground">
              Все задания выполнены 🎉
            </div>
          )}
        </div>

        {/* Блок крабика + уровень */}
        <div className="border border-border p-4 flex flex-col gap-3 items-center justify-center">
          <Mascot mood={mood} phrase={phrase} size={64} />
          <div className="w-full flex flex-col gap-1">
            <div className="flex justify-between text-xs font-mono">
              <span>Ур. {stats.level} · {LEVEL_NAMES[stats.level] ?? ''}</span>
              <span className="text-muted-foreground">{xpInLevel}/{xpForNext} xp</span>
            </div>
            <div className="h-1 bg-border rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${xpPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Тепловая карта */}
      <div className="border border-border p-4 flex flex-col gap-3">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
          Активность — последние 30 дней
        </span>
        <HeatMap days={streak_calendar} />
      </div>

    </div>
  )
}