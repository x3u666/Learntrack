// ============================================================
// LearnTrack — глобальный обработчик ошибок Express
// Ловит всё что не поймали контроллеры
// ============================================================

import { Request, Response, NextFunction } from 'express'

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  // next обязателен для сигнатуры error middleware в Express
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction,
): void {
  console.error('[ErrorHandler]', err)

  // better-sqlite3 бросает обычные Error с понятными message
  if (err instanceof Error) {
    // Constraint violation (UNIQUE, FK и т.д.)
    if (err.message.includes('UNIQUE constraint failed')) {
      res.status(409).json({ error: 'Конфликт: запись уже существует' })
      return
    }
    if (err.message.includes('FOREIGN KEY constraint failed')) {
      res.status(409).json({ error: 'Конфликт: связанная запись не существует' })
      return
    }
  }

  res.status(500).json({ error: 'Внутренняя ошибка сервера' })
}