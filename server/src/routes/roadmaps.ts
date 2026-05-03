import { Router } from 'express'
import * as roadmapController from '../controllers/roadmap.controller'

const router = Router()

router.get('/',                        roadmapController.list)
router.get('/:id',                     roadmapController.detail)
router.post('/',                       roadmapController.create)
router.patch('/:id',                   roadmapController.update)
router.delete('/:id',                  roadmapController.remove)
router.post('/:id/archive',            roadmapController.archive)
router.post('/:id/restore',            roadmapController.restore)
router.post('/:id/reorder-chapters',   roadmapController.reorderChaptersHandler)  // основной
router.put('/reorder',                 roadmapController.reorderChaptersHandler)   // алиас по ТЗ

export default router