import { useMemo } from 'react'
import { Marked } from 'marked'
import hljs from 'highlight.js'

const marked = new Marked({
  gfm: true,
  breaks: true,
  renderer: {
    code({ text, lang }: { text: string; lang?: string }) {
      const language = lang && hljs.getLanguage(lang) ? lang : 'plaintext'
      const highlighted = hljs.highlight(text, { language }).value
      return `<pre><code class="hljs language-${language}">${highlighted}</code></pre>`
    },
  },
})

export function useMarkdown(content: string): string {
  return useMemo(() => {
    try {
      return marked.parse(content) as string
    } catch {
      return '<p>Error rendering markdown</p>'
    }
  }, [content])
}

export function countWords(text: string): { words: number; chars: number } {
  const trimmed = text.trim()
  return {
    words: trimmed ? trimmed.split(/\s+/).length : 0,
    chars: text.length,
  }
}
