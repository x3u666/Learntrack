import { useNavigate, useLocation } from 'react-router-dom'
import { useRoadmaps } from '../context/RoadmapContext'
import { Button } from './ui/button'
import { cn } from '../lib/utils'

interface SidebarProps {
  open: boolean
  onToggle: () => void
}

export default function Sidebar({ open, onToggle }: SidebarProps) {
  const { roadmaps, roadmapsLoading } = useRoadmaps()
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
        {/* Главная */}
        <SidebarItem
          open={open}
          emoji="📋"
          label="Роадмапы"
          active={isActive('/roadmaps')}
          onClick={() => navigate('/roadmaps')}
        />

        {/* Активные роадмапы */}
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

        {/* Архив */}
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

      {/* Footer — статистика */}
      {open && (
        <div className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
          <div className="flex items-center gap-1">
            <span>🔥</span>
            <span>Стрик загружается...</span>
          </div>
        </div>
      )}
    </aside>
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

function SidebarItem({
  open,
  emoji,
  label,
  active,
  muted,
  progress,
  onClick,
}: SidebarItemProps) {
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