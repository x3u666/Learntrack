import { Router } from 'express'
import * as statsController from '../controllers/stats.controller'

const router = Router()

router.get('/',               statsController.stats)
router.get('/achievements',   statsController.achievements)

export default router