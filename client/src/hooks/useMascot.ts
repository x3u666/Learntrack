// ============================================================
// LearnTrack — хук логики маскота
// Определяет mood по приоритетам из ТЗ и выбирает фразу
// ============================================================

import { useState, useEffect } from 'react'
import type { MascotMood } from '../components/mascot/Mascot'
import { useSession } from '../context/SessionContext'

// ─── Фразы по контексту ───────────────────────────────────────

const PHRASES: Record<string, string[]> = {
  morning: [
    'Доброе утро! Сегодня покорим ещё один раздел 🦀',
    'С добрым утром! Крабик уже готов к работе',
    'Утро — лучшее время для нового задания!',
  ],
  day: [
    'Продуктивного дня! Задания сами себя не выполнят',
    'Середина дня — самое время для практики',
    'Крабик верит в тебя. Вперёд!',
  ],
  evening: [
    'Вечерняя сессия — это сила. Поехали!',
    'Вечером учится лучше всего. Факт.',
    'Финальный рывок дня — самый важный 🦀',
  ],
  celebrate: [
    'Новая ачивка разблокирована! Ты крут!',
    'Глава закрыта! Крабик гордится тобой!',
    'Это просто эпично! 🎉',
  ],
  alert: [
    'Эй, есть незакрытый долг! Я слежу 👀',
    'Долг не отпустит тебя... Закрой его!',
    'Пропущенное задание ждёт. Крабик напоминает 🦀',
  ],
  think: [
    'Куда пропал? Роадмап скучает по тебе...',
    'Нет активности 2+ дня. Крабик грустит',
    'Возвращайся! Задания ждут тебя',
  ],
  walk: [
    'Сессия идёт! Крабик топает рядом 🦀',
    'Учимся вместе. Крабик не отстаёт!',
    'Тик-так, время учёбы идёт!',
  ],
  happy: [
    'Отлично! XP в копилку. Продолжай!',
    'Задание выполнено! Крабик доволен 🦀',
    'Так держать! Ещё одно?',
  ],
  idle: [
    'Крабик готов к работе. А ты?',
    'Выбери задание и начнём!',
    'Роадмап сам себя не пройдёт 🦀',
  ],
}

function getRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function getTimeContext(): 'morning' | 'day' | 'evening' {
  const h = new Date().getHours()
  if (h < 12) return 'morning'
  if (h < 18) return 'day'
  return 'evening'
}

// ─── Параметры для хука ───────────────────────────────────────

interface UseMascotOptions {
  hasDebt?: boolean           // есть пропущенные задания
  lastActiveDate?: string | null  // из user_stats
  justCompleted?: boolean     // только что выполнил задание
  justCelebrated?: boolean    // только что получил ачивку / закрыл главу
}

interface UseMascotResult {
  mood: MascotMood
  phrase: string
}

// ─── Хук ─────────────────────────────────────────────────────

export function useMascot(options: UseMascotOptions = {}): UseMascotResult {
  const { hasDebt = false, lastActiveDate, justCompleted = false, justCelebrated = false } = options
  const { session } = useSession()

  const [mood, setMood] = useState<MascotMood>('idle')
  const [phrase, setPhrase] = useState('')

  useEffect(() => {
    // Приоритет состояний по ТЗ (от высшего к низшему):
    // celebrate → alert → think → walk → happy → idle

    let newMood: MascotMood = 'idle'

    if (justCelebrated) {
      newMood = 'celebrate'
    } else if (hasDebt) {
      newMood = 'alert'
    } else if (lastActiveDate) {
      const daysSinceActive = Math.floor(
        (Date.now() - new Date(lastActiveDate).getTime()) / (1000 * 60 * 60 * 24)
      )
      if (daysSinceActive >= 2) {
        newMood = 'think'
      } else if (session && !session.ended_at) {
        newMood = 'walk'
      } else if (justCompleted) {
        newMood = 'happy'
      }
    } else if (session && !session.ended_at) {
      newMood = 'walk'
    } else if (justCompleted) {
      newMood = 'happy'
    }

    setMood(newMood)

    // Выбираем фразу по mood, с fallback на время суток для idle
    const phraseKey = newMood === 'idle' ? getTimeContext() : newMood
    setPhrase(getRandom(PHRASES[phraseKey] ?? PHRASES.idle))
  }, [hasDebt, lastActiveDate, justCompleted, justCelebrated, session])

  return { mood, phrase }
}