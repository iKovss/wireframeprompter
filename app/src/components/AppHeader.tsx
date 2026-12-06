import { useEffect, useRef } from 'react'
import {
  FilePlus2,
  FolderOpen,
  GitCompareArrows,
  Hand,
  Keyboard,
  LayoutTemplate,
  Moon,
  MousePointer2,
  Save,
  Slash,
  Square,
  Sun,
  Type,
} from 'lucide-react'
import { HeaderToolSelect } from '@/components/HeaderToolSelect'
import { WireFrameLogo } from '@/components/WireFrameLogo'
import type { LayoutDocument, Tool } from '@/core'
import type { HostAdapter } from '@/platform/host'

const cursorTools = [
  { value: 'select' as Tool, label: 'Выделение', icon: MousePointer2 },
  { value: 'pan' as Tool, label: 'Панорамирование', icon: Hand },
]
const drawingTools = [
  { value: 'line' as Tool, label: 'Линия', icon: Slash },
  { value: 'text' as Tool, label: 'Текстовый блок', icon: Type },
]

interface AppHeaderProps {
  document: LayoutDocument
  host: HostAdapter
  reviewOpen: boolean
  proposalsCount: number
  saveStatus: 'saved' | 'saving'
  theme: 'light' | 'dark'
  view: 'draw' | 'prompt'
  tool: Tool
  onNameChange: (name: string) => void
  onReviewOpen: () => void
  onNew: () => void
  onOpenExample: () => void
  onHelpOpen: () => void
  onToolChange: (tool: Tool) => void
  onThemeToggle: () => void
  onSave: () => void
  onEmptyReview: () => void
}

export function AppHeader({
  document,
  host,
  reviewOpen,
  proposalsCount,
  saveStatus,
  theme,
  view,
  tool,
  onNameChange,
  onReviewOpen,
  onNew,
  onOpenExample,
  onHelpOpen,
  onToolChange,
  onThemeToggle,
  onSave,
  onEmptyReview,
}: AppHeaderProps) {
  const headerRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const closeMenus = (event: PointerEvent) => {
      const target = event.target as Node
      headerRef.current?.querySelectorAll<HTMLDetailsElement>('details[open]').forEach((details) => {
        if (!details.contains(target)) details.removeAttribute('open')
      })
    }
    window.document.addEventListener('pointerdown', closeMenus, true)
    return () => window.document.removeEventListener('pointerdown', closeMenus, true)
  }, [])

  return (
    <header ref={headerRef} className="app-header">
      <div className="brand" aria-label="WireFramePrompter"><span className="brand-mark"><WireFrameLogo /></span></div>
      {!reviewOpen && (
        <div className="header-leading" role="toolbar" aria-label="Файл и инструменты">
          <details className="project-menu open-menu">
            <summary className="icon-button" title="Открыть" aria-label="Открыть"><FolderOpen size={17} /></summary>
            <div className="menu-popover">
              <button onClick={(event) => { host.pickProject(); event.currentTarget.closest('details')?.removeAttribute('open') }}><FolderOpen size={16} />Макет</button>
              <button onClick={(event) => { onOpenExample(); event.currentTarget.closest('details')?.removeAttribute('open') }}><LayoutTemplate size={16} />Шаблон</button>
            </div>
          </details>
          <button className="icon-button" title="Новый проект" aria-label="Новый проект" onClick={onNew}><FilePlus2 size={17} /></button>
          <span className="header-divider" />
          <HeaderToolSelect label="Режим курсора" value={tool === 'pan' ? 'pan' : 'select'} active={tool === 'select' || tool === 'pan'} options={cursorTools} onChange={onToolChange} />
          <button className={`icon-button ${tool === 'rectangle' ? 'active' : ''}`} title="Прямоугольник (R)" aria-label="Прямоугольник" aria-pressed={tool === 'rectangle'} onClick={() => onToolChange('rectangle')}><Square size={17} /></button>
          <HeaderToolSelect label="Тип элемента" value={tool === 'text' ? 'text' : 'line'} active={tool === 'line' || tool === 'text'} options={drawingTools} onChange={onToolChange} />
        </div>
      )}
      <div className="header-project">
        <input aria-label="Название проекта" value={document.name} onChange={(event) => onNameChange(event.target.value)} />
        <span className={`save-state ${saveStatus}`}>
          {saveStatus === 'saving' && <span className="saving-dot" />}
          {saveStatus === 'saved' ? (host.mode === 'browser' ? '' : 'В workspace') : 'Сохранение'}
        </span>
      </div>
      <div className="header-actions">
        {view === 'draw' && <button aria-label="Предложения макетов" className={`button subtle proposals-button ${proposalsCount ? 'has-proposals' : ''}`} onClick={proposalsCount ? onReviewOpen : onEmptyReview}><GitCompareArrows size={16} /><span>Предложения</span>{proposalsCount > 0 && <b>{proposalsCount}</b>}</button>}
        <button className="icon-button help-button" title="Горячие клавиши" aria-label="Горячие клавиши" onClick={onHelpOpen}><Keyboard size={17} /></button>
        <button className="icon-button theme-button" title="Переключить тему" aria-label="Переключить тему" onClick={onThemeToggle}>{theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}</button>
        <button className="icon-button save-button" aria-label="Сохранить проект" title="Сохранить проект" onClick={onSave}><Save size={16} /></button>
      </div>
    </header>
  )
}
