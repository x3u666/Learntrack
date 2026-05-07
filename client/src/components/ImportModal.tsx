import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { importApi } from '../api'
import { Button } from './ui/button'
import { cn } from '../lib/utils'

interface ImportModalProps {
  onClose: () => void
}

type Format = 'json' | 'markdown'

const JSON_EXAMPLE = `{
  "title": "Мой роадмап",
  "cover_emoji": "🚀",
  "chapters": [
    {
      "title": "Глава 1",
      "tasks": [
        { "title": "Первое задание", "type": "theory" },
        { "title": "Второе задание", "type": "practice" }
      ]
    }
  ]
}`

const MD_EXAMPLE = `# Мой роадмап

## Глава 1
- [ ] Первое задание (theory)
- [ ] Второе задание (practice)

## Глава 2
- [ ] Ещё задание`

export default function ImportModal({ onClose }: ImportModalProps) {
  const navigate = useNavigate()
  const [format, setFormat] = useState<Format>('json')
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    const ext = file.name.split('.').pop()?.toLowerCase()
    if (ext === 'md') setFormat('markdown')
    else if (ext === 'json') setFormat('json')

    const reader = new FileReader()
    reader.onload = (ev) => {
      setContent(ev.target?.result as string)
      setError(null)
    }
    reader.readAsText(file)
  }

  async function handleImport() {
    if (!content.trim()) {
      setError('Вставьте содержимое или загрузите файл')
      return
    }
    setLoading(true)
    setError(null)
    try {
      const result = await importApi.import(content, format)
      onClose()
      navigate(`/roadmaps/${result.id}/edit`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка импорта')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-card border border-border w-full max-w-lg flex flex-col gap-4 p-6">

        {/* Шапка */}
        <div className="flex items-center justify-between">
          <h2 className="font-mono text-sm font-semibold">Импорт роадмапа</h2>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Выбор формата */}
        <div className="flex gap-2">
          {(['json', 'markdown'] as Format[]).map((f) => (
            <button
              key={f}
              onClick={() => setFormat(f)}
              className={cn(
                'flex-1 py-1.5 text-xs font-mono border transition-colors',
                format === f
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border text-muted-foreground hover:bg-muted/50',
              )}
            >
              {f === 'json' ? '{ } JSON' : '# Markdown'}
            </button>
          ))}
        </div>

        {/* Загрузка файла */}
        <label className="flex items-center gap-2 border border-dashed border-border px-3 py-2 cursor-pointer hover:bg-muted/30 transition-colors">
          <span className="text-xs text-muted-foreground font-mono">📂 Загрузить файл</span>
          <input
            type="file"
            accept=".json,.md"
            onChange={handleFileUpload}
            className="hidden"
          />
        </label>

        {/* Текстовое поле */}
        <div className="flex flex-col gap-1">
          <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
            Или вставьте текст
          </span>
          <textarea
            value={content}
            onChange={(e) => { setContent(e.target.value); setError(null) }}
            placeholder={format === 'json' ? JSON_EXAMPLE : MD_EXAMPLE}
            className="bg-transparent border border-border px-3 py-2 text-xs font-mono resize-none focus:outline-none focus:border-ring w-full h-48"
          />
        </div>

        {/* Ошибка */}
        {error && (
          <div className="text-xs text-destructive border border-destructive/30 px-3 py-2 font-mono">
            {error}
          </div>
        )}

        {/* Кнопки */}
        <div className="flex gap-2 justify-end">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={loading}>
            Отмена
          </Button>
          <Button size="sm" onClick={handleImport} disabled={loading || !content.trim()}>
            {loading ? 'Импорт...' : '↑ Импортировать'}
          </Button>
        </div>

      </div>
    </div>
  )
}