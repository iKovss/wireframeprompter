import { Grid2X2, Hand, MousePointer2, Slash, Square, Type } from 'lucide-react'
import type { Tool } from '@/core'

export const tools: Array<{ id: Tool; label: string; shortLabel: string; shortcut: string; icon: typeof MousePointer2 }> = [
  { id: 'select', label: 'Выделение', shortLabel: 'Выбор', shortcut: 'V', icon: MousePointer2 },
  { id: 'rectangle', label: 'Прямоугольник', shortLabel: 'Блок', shortcut: 'R', icon: Square },
  { id: 'square', label: 'Квадрат', shortLabel: 'Квадрат', shortcut: 'Q', icon: Grid2X2 },
  { id: 'line', label: 'Линия', shortLabel: 'Линия', shortcut: 'L', icon: Slash },
  { id: 'text', label: 'Текст', shortLabel: 'Текст', shortcut: 'T', icon: Type },
  { id: 'pan', label: 'Панорамирование', shortLabel: 'Рука', shortcut: 'H', icon: Hand },
]
