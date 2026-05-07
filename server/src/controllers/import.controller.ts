import type { Request, Response } from 'express'
import { importRoadmap } from '../services/import.service'

export function importRoadmapHandler(req: Request, res: Response): void {
  const { content, format } = req.body

  if (typeof content !== 'string' || !content.trim()) {
    res.status(400).json({ error: 'Поле content обязательно' })
    return
  }

  if (format !== 'json' && format !== 'markdown') {
    res.status(400).json({ error: 'Поле format должно быть json или markdown' })
    return
  }

  try {
    const result = importRoadmap(content, format)
    res.status(201).json({ data: result })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Ошибка импорта'
    res.status(422).json({ error: message })
  }
}