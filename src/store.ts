import type { Document } from './types'

const STORAGE_KEY = 'md-previewer-docs'
const ACTIVE_KEY = 'md-previewer-active'

const DEFAULT_CONTENT = `# Welcome to Markdown Previewer

A clean, real-time markdown editor. Start typing on the left!

## Features

- **Bold**, *italic*, ~~strikethrough~~
- [Links](https://example.com)
- Tables, task lists, code blocks
- Dark mode, focus mode, export

## Code Example

\`\`\`javascript
function greet(name) {
  return \`Hello, \${name}!\`;
}
\`\`\`

## Table

| Feature | Status |
|---------|--------|
| GFM Support | ✅ |
| Syntax Highlighting | ✅ |
| Dark Mode | ✅ |
| Export HTML | ✅ |

## Task List

- [x] Build editor
- [x] Add preview
- [ ] Write your first document!
`

export function createDoc(title = 'Untitled'): Document {
  return {
    id: crypto.randomUUID(),
    title,
    content: '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
  }
}

export function loadDocs(): Document[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const docs = JSON.parse(raw)
      if (Array.isArray(docs) && docs.length > 0) return docs
    }
  } catch {}
  const doc = createDoc('Welcome')
  doc.content = DEFAULT_CONTENT
  return [doc]
}

export function saveDocs(docs: Document[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(docs))
}

export function loadActiveId(): string | null {
  return localStorage.getItem(ACTIVE_KEY)
}

export function saveActiveId(id: string) {
  localStorage.setItem(ACTIVE_KEY, id)
}
