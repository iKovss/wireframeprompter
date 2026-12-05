import {
  Braces,
  Check,
  ChevronDown,
  Download,
  FilePlus2,
  FolderOpen,
  GitCompareArrows,
  Keyboard,
  LayoutTemplate,
  Moon,
  Redo2,
  Save,
  Sun,
  Undo2,
} from 'lucide-react'
import type { LayoutDocument } from '@/core'
import type { HostAdapter } from '@/platform/host'

interface AppHeaderProps {
  document: LayoutDocument
  host: HostAdapter
  reviewOpen: boolean
  proposalsCount: number
  saveStatus: 'saved' | 'saving'
  theme: 'light' | 'dark'
  canUndo: boolean
  canRedo: boolean
  onNameChange: (name: string) => void
  onReviewOpen: () => void
  onNew: () => void
  onOpenExample: () => void
  onHelpOpen: () => void
  onUndo: () => void
  onRedo: () => void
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
  canUndo,
  canRedo,
  onNameChange,
  onReviewOpen,
  onNew,
  onOpenExample,
  onHelpOpen,
  onUndo,
  onRedo,
  onThemeToggle,
  onSave,
  onEmptyReview,
}: AppHeaderProps) {
  return (
    <header className="app-header">
      <div className="brand" aria-label="WireFramePrompter">
        <span className="brand-mark"><Braces size={20} /></span>
        <span className="brand-name">WireFramePrompter</span>
        <span className="brand-caption">{reviewOpen ? 'ИИ → ревью' : 'макет → промпт'}</span>
      </div>
      <div className="header-project">
        <input aria-label="Название проекта" value={document.name} onChange={(event) => onNameChange(event.target.value)} />
        <span className={`save-state ${saveStatus}`}>
          {saveStatus === 'saved' ? <Check size={13} /> : <span className="saving-dot" />}
          {saveStatus === 'saved' ? (host.mode === 'browser' ? 'В браузере' : 'В workspace') : 'Сохранение'}
        </span>
      </div>
      <div className="header-actions">
        <button aria-label="Предложения макетов" className={`button subtle proposals-button ${proposalsCount ? 'has-proposals' : ''}`} onClick={proposalsCount ? onReviewOpen : onEmptyReview}><GitCompareArrows size={16} /><span>Предложения</span>{proposalsCount > 0 && <b>{proposalsCount}</b>}</button>
        <button className="button subtle new-button" onClick={onNew}><FilePlus2 size={16} /><span>Новый</span></button>
        <button className="button subtle open-button" onClick={host.pickProject}><FolderOpen size={16} /><span>Открыть</span></button>
        <details className="project-menu">
          <summary className="button subtle"><span>Ещё</span><ChevronDown size={15} /></summary>
          <div className="menu-popover">
            <button onClick={onOpenExample}><LayoutTemplate size={16} />Открыть пример</button>
            <button onClick={() => host.exportProject(document)}><Download size={16} />Экспорт проекта</button>
            <button onClick={onHelpOpen}><Keyboard size={16} />Горячие клавиши</button>
          </div>
        </details>
        <span className="header-divider" />
        <button className="icon-button" disabled={!canUndo} title="Отменить (Ctrl+Z)" aria-label="Отменить" onClick={onUndo}><Undo2 size={17} /></button>
        <button className="icon-button" disabled={!canRedo} title="Повторить (Ctrl+Shift+Z)" aria-label="Повторить" onClick={onRedo}><Redo2 size={17} /></button>
        <button className="icon-button theme-button" title="Переключить тему" aria-label="Переключить тему" onClick={onThemeToggle}>{theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}</button>
        <button className="button primary save-button" onClick={onSave}><Save size={16} /><span>Сохранить</span></button>
      </div>
    </header>
  )
}
