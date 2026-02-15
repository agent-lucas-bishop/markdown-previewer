export interface Document {
  id: string
  title: string
  content: string
  createdAt: number
  updatedAt: number
}

export type Theme = 'light' | 'dark'
export type ViewMode = 'split' | 'editor' | 'preview'
