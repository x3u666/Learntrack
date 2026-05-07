import { useNavigate, useLocation } from 'react-router-dom'
import { useRoadmaps } from '../context/RoadmapContext'
import { useSession } from '../context/SessionContext'
import { Button } from './ui/button'
import { cn } from '../lib/utils'

interface SidebarProps {
  open: boolean
  onToggle: () => void
}

// ─── Форматирование времени ────────────────────────────────────

function formatTime(sec: number): string {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = sec % 60
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function Sidebar({ open, onToggle }: SidebarProps) {
  const { roadmaps, roadmapsLoading } = useRoadmaps()
  const { session, elapsedSec, isPaused, isLoading: sessionLoading, start, pause, resume, end } = useSession()
  const navigate = useNavigate()
  const location = useLocation()

  const activeRoadmaps = roadmaps.filter((r) => r.is_active === 1)
  const archivedRoadmaps = roadmaps.filter((r) => r.is_active === 0)

  function isActive(path: string) {
    return location.pathname === path
  }

  return (
    <aside
      className={cn(
        'flex flex-col h-full border-r border-border bg-sidebar text-sidebar-foreground transition-all duration-200 shrink-0',
        open ? 'w-60' : 'w-12',
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-3 border-b border-border">
        {open && (
          <span className="font-mono text-sm font-semibold tracking-tight truncate">
            LearnTrack
          </span>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onToggle}
          className="shrink-0"
          title={open ? 'Свернуть' : 'Развернуть'}
        >
          {open ? '←' : '→'}
        </Button>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-2">

        <SidebarItem
          open={open}
          emoji="🏠"
          label="Дашборд"
          active={isActive('/')}
          onClick={() => navigate('/')}
        />

        <SidebarItem
          open={open}
          emoji="📋"
          label="Роадмапы"
          active={isActive('/roadmaps')}
          onClick={() => navigate('/roadmaps')}
        />

        <SidebarItem
          open={open}
          emoji="📊"
          label="Статистика"
          active={isActive('/stats')}
          onClick={() => navigate('/stats')}
        />

        {/* Добавить сюда: */}
        <SidebarItem
          open={open}
          emoji="🏆"
          label="Достижения"
          active={isActive('/achievements')}
          onClick={() => navigate('/achievements')}
        />

        {open && activeRoadmaps.length > 0 && (
          <div className="mt-3 mb-1 px-3">
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
              Активные
            </span>
          </div>
        )}

        {roadmapsLoading && open && (
          <div className="px-3 py-1 text-xs text-muted-foreground">Загрузка...</div>
        )}

        {activeRoadmaps.map((r) => {
          const progress = r.total > 0 ? Math.round((r.completed / r.total) * 100) : 0
          return (
            <SidebarItem
              key={r.id}
              open={open}
              emoji={r.cover_emoji ?? '📖'}
              label={r.title}
              active={isActive(`/roadmaps/${r.id}`)}
              progress={progress}
              onClick={() => navigate(`/roadmaps/${r.id}`)}
            />
          )
        })}

        {open && archivedRoadmaps.length > 0 && (
          <>
            <div className="mt-3 mb-1 px-3">
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                Архив
              </span>
            </div>
            {archivedRoadmaps.map((r) => (
              <SidebarItem
                key={r.id}
                open={open}
                emoji={r.cover_emoji ?? '📖'}
                label={r.title}
                active={isActive(`/roadmaps/${r.id}`)}
                muted
                onClick={() => navigate(`/roadmaps/${r.id}`)}
              />
            ))}
          </>
        )}
      </nav>

      {/* Session block */}
      <div className="border-t border-border px-3 py-2">
        {!sessionLoading && (
          <>
            {session ? (
              <SessionBlock
                open={open}
                elapsedSec={elapsedSec}
                isPaused={isPaused}
                onPause={pause}
                onResume={resume}
                onEnd={end}
              />
            ) : (
              <NoSessionBlock open={open} onStart={() => start(null)} />
            )}
          </>
        )}
      </div>
    </aside>
  )
}

// ─── SessionBlock ─────────────────────────────────────────────

interface SessionBlockProps {
  open: boolean
  elapsedSec: number
  isPaused: boolean
  onPause: () => void
  onResume: () => void
  onEnd: () => void
}

function SessionBlock({ open, elapsedSec, isPaused, onPause, onResume, onEnd }: SessionBlockProps) {
  if (!open) {
    return (
      <div className="flex justify-center py-1" title="Сессия активна">
        <span className="text-sm">{isPaused ? '⏸' : '▶️'}</span>
      </div>
    )
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
          {isPaused ? 'На паузе' : 'Сессия'}
        </span>
        <span className="font-mono text-xs tabular-nums text-foreground">
          {formatTime(elapsedSec)}
        </span>
      </div>
      <div className="flex gap-1">
        {isPaused ? (
          <Button variant="outline" size="sm" className="flex-1 h-6 text-xs" onClick={onResume}>
            ▶ Продолжить
          </Button>
        ) : (
          <Button variant="outline" size="sm" className="flex-1 h-6 text-xs" onClick={onPause}>
            ⏸ Пауза
          </Button>
        )}
        <Button variant="ghost" size="sm" className="h-6 text-xs text-muted-foreground" onClick={onEnd}>
          Стоп
        </Button>
      </div>
    </div>
  )
}

// ─── NoSessionBlock ───────────────────────────────────────────

function NoSessionBlock({ open, onStart }: { open: boolean; onStart: () => void }) {
  if (!open) {
    return (
      <div className="flex justify-center py-1" title="Начать сессию">
        <button onClick={onStart} className="text-sm opacity-50 hover:opacity-100 transition-opacity">
          ⏱
        </button>
      </div>
    )
  }

  return (
    <Button variant="outline" size="sm" className="w-full h-7 text-xs" onClick={onStart}>
      ⏱ Начать сессию
    </Button>
  )
}

// ─── SidebarItem ──────────────────────────────────────────────

interface SidebarItemProps {
  open: boolean
  emoji: string
  label: string
  active?: boolean
  muted?: boolean
  progress?: number
  onClick: () => void
}

function SidebarItem({ open, emoji, label, active, muted, progress, onClick }: SidebarItemProps) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-center gap-2 px-3 py-1.5 text-xs transition-colors text-left',
        active
          ? 'bg-sidebar-accent text-sidebar-accent-foreground'
          : 'hover:bg-sidebar-accent/50 text-sidebar-foreground',
        muted && 'opacity-50',
      )}
      title={!open ? label : undefined}
    >
      <span className="shrink-0 text-sm">{emoji}</span>

      {open && (
        <div className="flex-1 min-w-0">
          <div className="truncate">{label}</div>
          {progress !== undefined && (
            <div className="mt-0.5 h-0.5 w-full bg-border rounded-full overflow-hidden">
              <div
                className="h-full bg-sidebar-primary transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </div>
      )}
    </button>
  )
}