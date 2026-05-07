import { Router } from 'express'
import { importRoadmapHandler } from '../controllers/import.controller'

const router = Router()

router.post('/', importRoadmapHandler)

export default router