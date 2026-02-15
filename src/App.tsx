import { useState, useCallback, useEffect, useRef } from 'react'
import type { Document, Theme, ViewMode } from './types'
import { loadDocs, saveDocs, createDoc, loadActiveId, saveActiveId } from './store'
import { useMarkdown, countWords } from './useMarkdown'
import 'highlight.js/styles/github.css'

function App() {
  const [docs, setDocs] = useState<Document[]>(loadDocs)
  const [activeId, setActiveId] = useState(() => {
    const saved = loadActiveId()
    const d = loadDocs()
    return saved && d.find(x => x.id === saved) ? saved : d[0]?.id ?? ''
  })
  const [theme, setTheme] = useState<Theme>(() =>
    (localStorage.getItem('md-theme') as Theme) || 'light'
  )
  const [viewMode, setViewMode] = useState<ViewMode>('split')
  const [focusMode, setFocusMode] = useState(false)
  const [splitPos, setSplitPos] = useState(50)
  const [menuOpen, setMenuOpen] = useState(false)
  const editorRef = useRef<HTMLTextAreaElement>(null)
  const resizerActive = useRef(false)

  const activeDoc = docs.find(d => d.id === activeId) || docs[0]
  const html = useMarkdown(activeDoc?.content || '')
  const stats = countWords(activeDoc?.content || '')

  // Persist
  useEffect(() => { saveDocs(docs) }, [docs])
  useEffect(() => { saveActiveId(activeId) }, [activeId])
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    localStorage.setItem('md-theme', theme)
  }, [theme])

  const updateContent = useCallback((content: string) => {
    setDocs(prev => prev.map(d =>
      d.id === activeId ? { ...d, content, updatedAt: Date.now(), title: extractTitle(content) || d.title } : d
    ))
  }, [activeId])

  const addDoc = () => {
    const doc = createDoc()
    setDocs(prev => [...prev, doc])
    setActiveId(doc.id)
    setTimeout(() => editorRef.current?.focus(), 50)
  }

  const closeDoc = (id: string) => {
    if (docs.length <= 1) return
    const idx = docs.findIndex(d => d.id === id)
    const next = docs.filter(d => d.id !== id)
    setDocs(next)
    if (activeId === id) setActiveId(next[Math.min(idx, next.length - 1)].id)
  }

  const insertFormat = (before: string, after = '') => {
    const ta = editorRef.current
    if (!ta) return
    const start = ta.selectionStart
    const end = ta.selectionEnd
    const text = ta.value
    const selected = text.slice(start, end)
    const newText = text.slice(0, start) + before + selected + after + text.slice(end)
    updateContent(newText)
    setTimeout(() => {
      ta.focus()
      ta.selectionStart = start + before.length
      ta.selectionEnd = end + before.length
    }, 0)
  }

  // Keyboard shortcuts
  const handleKeyDown = (e: React.KeyboardEvent) => {
    const mod = e.metaKey || e.ctrlKey
    if (!mod) return
    const key = e.key.toLowerCase()
    const shortcuts: Record<string, () => void> = {
      b: () => insertFormat('**', '**'),
      i: () => insertFormat('*', '*'),
      k: () => insertFormat('[', '](url)'),
      '`': () => insertFormat('`', '`'),
      e: () => { e.preventDefault(); exportHtml() },
    }
    if (shortcuts[key]) { e.preventDefault(); shortcuts[key]() }
  }

  const exportHtml = () => {
    const fullHtml = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${activeDoc.title}</title><style>body{font-family:Inter,-apple-system,sans-serif;max-width:800px;margin:40px auto;padding:0 20px;line-height:1.75;color:#1a1a2e}pre{background:#f8f9fa;padding:16px;border-radius:8px;overflow-x:auto}code{font-family:monospace;font-size:0.875em}table{border-collapse:collapse;width:100%}th,td{border:1px solid #dee2e6;padding:8px 12px;text-align:left}th{background:#f8f9fa}</style></head><body>${html}</body></html>`
    const blob = new Blob([fullHtml], { type: 'text/html' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${activeDoc.title || 'document'}.html`
    a.click()
    URL.revokeObjectURL(url)
    setMenuOpen(false)
  }

  const copyHtml = () => {
    navigator.clipboard.writeText(html)
    setMenuOpen(false)
  }

  // Resizer
  const startResize = (e: React.MouseEvent) => {
    e.preventDefault()
    resizerActive.current = true
    const move = (ev: MouseEvent) => {
      if (!resizerActive.current) return
      const pct = (ev.clientX / window.innerWidth) * 100
      setSplitPos(Math.min(80, Math.max(20, pct)))
    }
    const up = () => { resizerActive.current = false; window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up) }
    window.addEventListener('mousemove', move)
    window.addEventListener('mouseup', up)
  }

  const toolbarButtons = [
    { label: 'B', title: 'Bold (⌘B)', fn: () => insertFormat('**', '**') },
    { label: 'I', title: 'Italic (⌘I)', fn: () => insertFormat('*', '*'), style: { fontStyle: 'italic' } as React.CSSProperties },
    { label: 'S', title: 'Strikethrough', fn: () => insertFormat('~~', '~~'), style: { textDecoration: 'line-through' } as React.CSSProperties },
    'sep',
    { label: 'H1', title: 'Heading 1', fn: () => insertFormat('# ') },
    { label: 'H2', title: 'Heading 2', fn: () => insertFormat('## ') },
    { label: 'H3', title: 'Heading 3', fn: () => insertFormat('### ') },
    'sep',
    { label: '🔗', title: 'Link (⌘K)', fn: () => insertFormat('[', '](url)') },
    { label: '🖼', title: 'Image', fn: () => insertFormat('![alt](', ')') },
    { label: '< >', title: 'Code (⌘`)', fn: () => insertFormat('`', '`') },
    { label: '```', title: 'Code Block', fn: () => insertFormat('```\n', '\n```') },
    'sep',
    { label: '•', title: 'Bullet List', fn: () => insertFormat('- ') },
    { label: '1.', title: 'Numbered List', fn: () => insertFormat('1. ') },
    { label: '☐', title: 'Task List', fn: () => insertFormat('- [ ] ') },
    { label: '⊞', title: 'Table', fn: () => insertFormat('| Header | Header |\n|--------|--------|\n| Cell | Cell |\n') },
  ]

  return (
    <div className={focusMode ? 'focus-mode' : ''} style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Tabs */}
      <div className="tabs">
        {docs.map(d => (
          <button
            key={d.id}
            className={`tab ${d.id === activeId ? 'active' : ''}`}
            onClick={() => setActiveId(d.id)}
          >
            {d.title || 'Untitled'}
            {docs.length > 1 && (
              <span className="tab-close" onClick={e => { e.stopPropagation(); closeDoc(d.id) }}>×</span>
            )}
          </button>
        ))}
        <button className="tab-new" onClick={addDoc} title="New document">+</button>
      </div>

      {/* Toolbar */}
      <div className="toolbar">
        {toolbarButtons.map((btn, i) =>
          btn === 'sep' ? <div key={i} className="toolbar-separator" /> :
          <button key={i} title={(btn as any).title} onClick={(btn as any).fn} style={(btn as any).style}>
            {(btn as any).label}
          </button>
        )}

        <div className="toolbar-spacer" />
        <span className="word-count">{stats.words}w {stats.chars}c</span>

        {/* View mode buttons */}
        <button title="Editor only" className={viewMode === 'editor' ? 'active' : ''} onClick={() => { setViewMode('editor'); setFocusMode(false) }}>✏️</button>
        <button title="Split view" className={viewMode === 'split' ? 'active' : ''} onClick={() => { setViewMode('split'); setFocusMode(false) }}>⬜⬜</button>
        <button title="Preview only" className={viewMode === 'preview' ? 'active' : ''} onClick={() => { setViewMode('preview'); setFocusMode(false) }}>👁</button>

        <div className="toolbar-separator" />

        <button title="Focus mode" className={focusMode ? 'active' : ''} onClick={() => setFocusMode(f => !f)}>🎯</button>
        <button title="Toggle theme" onClick={() => setTheme(t => t === 'light' ? 'dark' : 'light')}>
          {theme === 'light' ? '🌙' : '☀️'}
        </button>

        <div className="dropdown">
          <button onClick={() => setMenuOpen(m => !m)} title="Export">⬇️</button>
          {menuOpen && (
            <div className="dropdown-menu">
              <button className="dropdown-item" onClick={exportHtml}>Export as HTML</button>
              <button className="dropdown-item" onClick={copyHtml}>Copy HTML to clipboard</button>
            </div>
          )}
        </div>
      </div>

      {/* Main */}
      <div className="main">
        {viewMode !== 'preview' && (
          <div className="editor-pane" style={{ width: viewMode === 'split' ? `${splitPos}%` : '100%' }}>
            <textarea
              ref={editorRef}
              className="editor-textarea"
              value={activeDoc?.content || ''}
              onChange={e => updateContent(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Start writing markdown..."
              spellCheck={false}
            />
          </div>
        )}

        {viewMode === 'split' && (
          <div className="resizer" onMouseDown={startResize} />
        )}

        {viewMode !== 'editor' && (
          <div className="preview-pane" style={{ flex: 1 }}>
            <div className="preview-content" dangerouslySetInnerHTML={{ __html: html }} />
          </div>
        )}
      </div>
    </div>
  )
}

function extractTitle(content: string): string {
  const match = content.match(/^#\s+(.+)/m)
  return match ? match[1].slice(0, 40) : ''
}

export default App
