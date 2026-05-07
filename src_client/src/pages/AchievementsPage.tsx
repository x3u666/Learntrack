import { useEffect, useState } from 'react'
import { statsApi } from '../api'
import type { AchievementDef } from '../types'
import { cn } from '../lib/utils'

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

export default function AchievementsPage() {
  const [achievements, setAchievements] = useState<AchievementDef[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    statsApi.getAchievements()
      .then(setAchievements)
      .finally(() => setLoading(false))
  }, [])

  const unlocked = achievements.filter((a) => a.unlocked)
  const locked = achievements.filter((a) => !a.unlocked)

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
        Загрузка...
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-8 flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="font-mono text-lg font-semibold">Достижения</h1>
        <p className="text-xs text-muted-foreground">
          {unlocked.length} из {achievements.length} разблокировано
        </p>
      </div>

      {/* Прогресс-бар */}
      <div className="h-1 bg-border rounded-full overflow-hidden">
        <div
          className="h-full bg-primary transition-all duration-500"
          style={{ width: `${achievements.length > 0 ? (unlocked.length / achievements.length) * 100 : 0}%` }}
        />
      </div>

      {/* Разблокированные */}
      {unlocked.length > 0 && (
        <section className="flex flex-col gap-2">
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Получено
          </span>
          <div className="flex flex-col gap-2">
            {unlocked.map((a) => (
              <AchievementCard key={a.key} achievement={a} />
            ))}
          </div>
        </section>
      )}

      {/* Заблокированные */}
      {locked.length > 0 && (
        <section className="flex flex-col gap-2">
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Не получено
          </span>
          <div className="flex flex-col gap-2">
            {locked.map((a) => (
              <AchievementCard key={a.key} achievement={a} locked />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function AchievementCard({ achievement, locked }: { achievement: AchievementDef; locked?: boolean }) {
  const emoji = EMOJI_MAP[achievement.key] ?? '🎖️'
  const date = achievement.unlocked_at
    ? new Date(achievement.unlocked_at).toLocaleDateString('ru-RU', {
        day: 'numeric', month: 'long', year: 'numeric',
      })
    : null

  return (
    <div
      className={cn(
        'flex items-center gap-3 border border-border px-4 py-3 transition-colors',
        locked ? 'opacity-40' : 'bg-muted/20',
      )}
    >
      <span className="text-2xl shrink-0">{locked ? '🔒' : emoji}</span>
      <div className="flex-1 min-w-0">
        <div className="font-mono text-xs font-semibold">{achievement.label}</div>
        <div className="text-xs text-muted-foreground">{achievement.description}</div>
      </div>
      {date && (
        <div className="text-[10px] text-muted-foreground shrink-0 font-mono">{date}</div>
      )}
    </div>
  )
}