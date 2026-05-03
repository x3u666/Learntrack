import { Router } from 'express'
import * as taskController from '../controllers/task.controller'

const router = Router()

router.get('/:id/status',       taskController.status)   // ← ВАЖНО: до /:id
router.get('/:id',              taskController.detail)
router.post('/',                taskController.create)
router.patch('/:id',            taskController.update)
router.delete('/:id',           taskController.remove)
router.post('/:id/complete',    taskController.complete)
router.post('/:id/undo',        taskController.undo)      // основной
router.delete('/:id/completion',taskController.undo)      // алиас по ТЗ
router.post('/:id/skip',        taskController.skip)

export default router