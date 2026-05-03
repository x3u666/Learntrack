import { Router } from 'express'
import { stats, achievements, activity, roadmapStats, dashboard } from '../controllers/stats.controller'

const router = Router()

router.get('/dashboard',   dashboard)
router.get('/',            stats)
router.get('/achievements', achievements)
router.get('/activity',    activity)
router.get('/roadmap/:id', roadmapStats)

export default router