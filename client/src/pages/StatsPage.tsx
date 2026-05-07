import { useEffect, useState } from 'react'
import { statsApi, sessionsApi } from '../api'
import type { ActivityData, Session } from '../types'
import Mascot from '../components/mascot/Mascot'
import { useMascot } from '../hooks/useMascot'

// ─── Helpers ──────────────────────────────────────────────────

function formatDuration(sec: number): string {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  if (h > 0) return `${h}ч ${m}м`
  if (m > 0) return `${m}м`
  return `${sec}с`
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
  })
}

function formatDateFull(iso: string): string {
  return new Date(iso).toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// ─── Тепловая карта 3×10 ─────────────────────────────────────

function HeatMap({ days }: { days: ActivityData['days'] }) {
  const map = new Map(days.map((d) => [d.date, d.tasks_done]))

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

  // 3 строки по 10 ячеек
  const rows = [cells.slice(0, 10), cells.slice(10, 20), cells.slice(20, 30)]

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-col gap-1">
        {rows.map((row, ri) => (
          <div key={ri} className="flex gap-1">
            {row.map((cell) => (
              <div
                key={cell.date}
                title={`${cell.date}: ${cell.count} заданий`}
                className={`h-7 flex-1 rounded-sm transition-colors ${intensity(cell.count)}`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-1 justify-end">
        <span className="text-[10px] text-muted-foreground">Меньше</span>
        {['bg-muted/40', 'bg-primary/30', 'bg-primary/60', 'bg-primary'].map((cls) => (
          <div key={cls} className={`h-3 w-3 rounded-sm ${cls}`} />
        ))}
        <span className="text-[10px] text-muted-foreground">Больше</span>
      </div>
    </div>
  )
}

// ─── Столбчатая диаграмма (время учёбы) ──────────────────────

function BarChart({ days }: { days: ActivityData['days'] }) {
  const last10 = [...days].slice(-10)
  const maxSec = Math.max(...last10.map((d) => d.session_sec), 1)

  return (
    <div className="flex items-end gap-1 h-32">
      {last10.map((d) => {
        const pct = (d.session_sec / maxSec) * 100
        return (
          <div key={d.date} className="flex flex-col items-center gap-1 flex-1">
            <div
              className="w-full bg-primary/70 rounded-sm transition-all duration-300"
              style={{ height: `${Math.max(pct, d.session_sec > 0 ? 4 : 0)}%` }}
              title={`${formatDate(d.date)}: ${formatDuration(d.session_sec)}`}
            />
            <span className="text-[9px] text-muted-foreground font-mono" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)', lineHeight: 1 }}>
              {formatDate(d.date)}
            </span>
          </div>
        )
      })}
    </div>
  )
}

// ─── Круговая диаграмма (сложность) ──────────────────────────

const DIFFICULTY_COLORS: Record<string, string> = {
  easy:   '#22c55e',
  medium: '#f59e0b',
  hard:   '#ef4444',
  null:   '#6b7280',
}

const DIFFICULTY_LABELS: Record<string, string> = {
  easy:   'Лёгкое',
  medium: 'Среднее',
  hard:   'Сложное',
  null:   'Без оценки',
}

function PieChart({ data }: { data: ActivityData['difficulty_distribution'] }) {
  const total = data.reduce((s, d) => s + d.cnt, 0)

  if (total === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-xs text-muted-foreground">
        Нет данных
      </div>
    )
  }

  // SVG donut
  const size = 100
  const r = 36
  const cx = 50
  const cy = 50
  const circumference = 2 * Math.PI * r

  let offset = 0
  const segments = data.map((d) => {
    const pct = d.cnt / total
    const seg = { ...d, pct, offset, color: DIFFICULTY_COLORS[d.difficulty] ?? '#6b7280' }
    offset += pct
    return seg
  })

  return (
    <div className="flex items-center gap-6">
      <svg viewBox={`0 0 ${size} ${size}`} className="w-28 h-28 shrink-0 -rotate-90">
        {segments.map((seg) => (
          <circle
            key={seg.difficulty}
            r={r}
            cx={cx}
            cy={cy}
            fill="none"
            stroke={seg.color}
            strokeWidth={20}
            strokeDasharray={`${seg.pct * circumference} ${circumference}`}
            strokeDashoffset={-seg.offset * circumference}
          />
        ))}
      </svg>
      <div className="flex flex-col gap-1.5">
        {segments.map((seg) => (
          <div key={seg.difficulty} className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: seg.color }} />
            <span className="text-xs text-muted-foreground">
              {DIFFICULTY_LABELS[seg.difficulty] ?? seg.difficulty}
            </span>
            <span className="text-xs font-mono ml-auto pl-4">
              {seg.cnt} <span className="text-muted-foreground">({Math.round(seg.pct * 100)}%)</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── Таблица сессий ───────────────────────────────────────────

function SessionsTable({ sessions }: { sessions: Session[] }) {
  if (sessions.length === 0) {
    return (
      <p className="text-xs text-muted-foreground py-4 text-center">
        Сессий пока нет
      </p>
    )
  }

  const finished = sessions.filter((s) => s.ended_at).slice().reverse()

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs font-mono">
        <thead>
          <tr className="border-b border-border text-muted-foreground">
            <th className="text-left py-2 pr-4 font-normal">Дата</th>
            <th className="text-left py-2 pr-4 font-normal">Роадмап</th>
            <th className="text-right py-2 pr-4 font-normal">Длительность</th>
            <th className="text-right py-2 font-normal">Перерывы</th>
          </tr>
        </thead>
        <tbody>
          {finished.map((s) => {
            const pauses = s.pauses.filter((p) => p.end)
            const pauseSec = pauses.reduce((acc, p) => {
              if (!p.end) return acc
              return acc + Math.round((new Date(p.end).getTime() - new Date(p.start).getTime()) / 1000)
            }, 0)
            return (
              <tr key={s.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                <td className="py-2 pr-4 text-muted-foreground">
                  {formatDateFull(s.started_at)}
                </td>
                <td className="py-2 pr-4 truncate max-w-[140px]">
                  {s.roadmap_title ?? <span className="text-muted-foreground">—</span>}
                </td>
                <td className="py-2 pr-4 text-right">
                  {s.net_duration_sec ? formatDuration(s.net_duration_sec) : '—'}
                </td>
                <td className="py-2 text-right text-muted-foreground">
                  {pauses.length > 0 ? `${pauses.length}× ${formatDuration(pauseSec)}` : '—'}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

// ─── Секция ───────────────────────────────────────────────────

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{title}</span>
      <div className="border border-border p-4">
        {children}
      </div>
    </section>
  )
}

// ─── StatsPage ────────────────────────────────────────────────

export default function StatsPage() {
  const [activity, setActivity] = useState<ActivityData | null>(null)
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)

  const { mood, phrase } = useMascot({})

  useEffect(() => {
    Promise.all([
      statsApi.getActivity(30),
      sessionsApi.getAll(),
    ]).then(([act, sess]) => {
      setActivity(act)
      setSessions(sess)
    }).finally(() => setLoading(false))
  }, [])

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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-mono text-lg font-semibold">Статистика</h1>
          <p className="text-xs text-muted-foreground mt-0.5">Аналитика активности и прогресса</p>
        </div>
        <Mascot mood={mood} phrase={phrase} size={52} />
      </div>

      {/* Тепловая карта */}
      <Section title="Активность за 30 дней">
        {activity ? <HeatMap days={activity.days} /> : <p className="text-xs text-muted-foreground">Нет данных</p>}
      </Section>

      {/* Время учёбы */}
      <Section title="Время учёбы — последние 10 дней">
        {activity && activity.days.length > 0
          ? <BarChart days={activity.days} />
          : <p className="text-xs text-muted-foreground">Нет данных</p>
        }
      </Section>

      {/* Сложность */}
      <Section title="Распределение по сложности">
        {activity
          ? <PieChart data={activity.difficulty_distribution} />
          : <p className="text-xs text-muted-foreground">Нет данных</p>
        }
      </Section>

      {/* История сессий */}
      <Section title="История сессий">
        <SessionsTable sessions={sessions} />
      </Section>

    </div>
  )
}
