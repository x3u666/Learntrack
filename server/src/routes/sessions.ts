import { Router } from 'express'
import * as sessionController from '../controllers/session.controller'

const router = Router()

router.get('/active',      sessionController.active)
router.get('/',            sessionController.list)
router.post('/start',      sessionController.start)
router.post('/:id/pause',  sessionController.pause)
router.post('/:id/resume', sessionController.resume)
router.post('/:id/end',    sessionController.end)

export default router