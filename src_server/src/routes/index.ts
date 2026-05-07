import { Router } from 'express'
import roadmapsRouter from './roadmaps'
import chaptersRouter from './chapters'
import tasksRouter    from './tasks'
import statsRouter    from './stats'
import sessionsRouter from './sessions'
import importRouter   from './import'

const router = Router()

router.use('/roadmaps',  roadmapsRouter)
router.use('/chapters',  chaptersRouter)
router.use('/tasks',     tasksRouter)
router.use('/stats',     statsRouter)
router.use('/sessions',  sessionsRouter)
router.use('/import',    importRouter)

export default router