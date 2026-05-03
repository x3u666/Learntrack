// ============================================================
// LearnTrack — контроллер статистики
// ============================================================

import { Request, Response } from 'express'
import { getStats, getAllAchievementDefs, getActivityData, getRoadmapStats } from '../services/stats.service'
import { getDashboardData } from '../services/stats.service'


// GET /api/v1/stats
export function stats(req: Request, res: Response): void {
  const data = getStats()
  res.json({ data })
}

// GET /api/v1/stats/achievements
export function achievements(req: Request, res: Response): void {
  const data = getAllAchievementDefs()
  res.json({ data })
}

// GET /api/v1/stats/activity
// Активность по дням для графиков (последние N дней)
export function activity(req: Request, res: Response): void {
  const rawDays = req.query.days
  const dayStr = Array.isArray(rawDays) ? String(rawDays[0]) : String(rawDays ?? '30')
  const days = Math.min(parseInt(dayStr, 10) || 30, 90)
  const data = getActivityData(days)
  res.json({ data })
}

// GET /api/v1/stats/roadmap/:id
// Прогресс по конкретному роадмапу
export function roadmapStats(req: Request, res: Response): void {
  const raw = req.params.id
  const id = parseInt(Array.isArray(raw) ? raw[0] : raw, 10)
  if (isNaN(id) || id <= 0) {
    res.status(400).json({ error: 'Некорректный id' })
    return
  }

  const data = getRoadmapStats(id)
  if (!data) {
    res.status(404).json({ error: 'Роадмап не найден' })
    return
  }

  res.json({ data })
}

// GET /api/v1/stats/dashboard
export function dashboard(req: Request, res: Response): void {
  const data = getDashboardData()
  res.json({ data })
}