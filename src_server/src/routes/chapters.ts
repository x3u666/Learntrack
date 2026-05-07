import { Router } from 'express'
import * as chapterController from '../controllers/chapter.controller'

const router = Router()

router.post('/',                       chapterController.create)
router.patch('/:id',                   chapterController.update)
router.delete('/:id',                  chapterController.remove)
router.post('/:id/reorder-tasks',      chapterController.reorderTasksHandler)  // основной
router.put('/reorder',                 chapterController.reorderTasksHandler)   // алиас по ТЗ

export default router