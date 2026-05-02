// ============================================================
// LearnTrack — контроллер статистики
// ============================================================

import { Request, Response } from 'express'
import { getStats, getAllAchievementDefs } from '../services/stats.service'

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