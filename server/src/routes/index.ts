import { Router } from 'express'
import roadmapsRouter from './roadmaps'
import chaptersRouter from './chapters'
import tasksRouter    from './tasks'
import statsRouter    from './stats'

const router = Router()

router.use('/roadmaps',  roadmapsRouter)
router.use('/chapters',  chaptersRouter)
router.use('/tasks',     tasksRouter)
router.use('/stats',     statsRouter)

export default router