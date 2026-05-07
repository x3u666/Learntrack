import { useEffect, useState } from 'react'
import { cn } from '../lib/utils'
import type { AchievementDef } from '../types'

const EMOJI_MAP: Record<string, string> = {
  first_step:    '🐣',
  tasks_10:      '✅',
  tasks_50:      '💪',
  tasks_100:     '🏆',
  streak_3:      '🔥',
  streak_7:      '⚡',
  streak_14:     '🌟',
  streak_30:     '💎',
  level_5:       '🎯',
  level_10:      '👑',
  xp_1000:       '💰',
  active_days_10:'📅',
  time_100:      '⏰',
  chapter_done:  '📖',
  roadmap_done:  '🗺️',
  speed_run:     '🚀',
  hard_worker:   '🔨',
  note_taker:    '📝',
  no_debt:       '😇',
}

interface AchievementToastProps {
  achievements: AchievementDef[]
  onDone: () => void
}

export default function AchievementToast({ achievements, onDone }: AchievementToastProps) {
  const [index, setIndex] = useState(0)
  const [visible, setVisible] = useState(true)

  useEffect(() => {
    if (achievements.length === 0) return
    setVisible(true)

    const timer = setTimeout(() => {
      setVisible(false)
      setTimeout(() => {
        if (index + 1 < achievements.length) {
          setIndex((i) => i + 1)
          setVisible(true)
        } else {
          onDone()
        }
      }, 300)
    }, 3500)

    return () => clearTimeout(timer)
  }, [index, achievements])

  if (achievements.length === 0) return null

  const current = achievements[index]
  const emoji = EMOJI_MAP[current.key] ?? '🎖️'

  return (
    <div
      className={cn(
        'fixed bottom-6 right-6 z-50 flex items-center gap-3 border border-border bg-background px-4 py-3 shadow-lg transition-all duration-300 max-w-xs',
        visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2',
      )}
    >
      <span className="text-2xl shrink-0">{emoji}</span>
      <div className="flex flex-col min-w-0">
        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
          Достижение разблокировано!
        </span>
        <span className="font-mono text-xs font-semibold">{current.label}</span>
        <span className="text-xs text-muted-foreground">{current.description}</span>
      </div>
    </div>
  )
}