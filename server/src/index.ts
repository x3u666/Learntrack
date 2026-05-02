import express from 'express'
import cors from 'cors'
import { initDb } from './db/init'
import apiRouter from './routes'
import { errorHandler } from './middleware/errorHandler'

const app = express()
const PORT = process.env.PORT ?? 3000

// ─── Middleware ───────────────────────────────────────────────

app.use(cors())
app.use(express.json())

// ─── Health check ─────────────────────────────────────────────

app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'ok', ts: new Date().toISOString() })
})

// ─── API роуты ────────────────────────────────────────────────

app.use('/api/v1', apiRouter)

// ─── Глобальный обработчик ошибок (всегда последний) ─────────

app.use(errorHandler)

// ─── Старт ────────────────────────────────────────────────────

initDb()

app.listen(PORT, () => {
  console.log(`LearnTrack server running on port ${PORT}`)
})