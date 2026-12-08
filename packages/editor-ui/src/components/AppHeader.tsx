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
  RectangleHorizontal,
  Save,
  Slash,
  Square,
  Sun,
  Type,
} from 'lucide-react'
import { HeaderToolSelect } from '@/components/HeaderToolSelect'
import { WireFrameLogo } from '@/components/WireFrameLogo'
import { t } from '@/i18n'
import type { LayoutDocument, Tool } from '@/core'
import type { HostAdapter } from '@/platform/host'

const cursorTools = [
  { value: 'select' as Tool, label: t('tool.select'), icon: MousePointer2 },
  { value: 'pan' as Tool, label: t('tool.pan'), icon: Hand },
]
const drawingTools = [
  { value: 'text' as Tool, label: t('tool.textBlock'), icon: Type },
  { value: 'button' as Tool, label: t('tool.button'), icon: RectangleHorizontal },
  { value: 'line' as Tool, label: t('tool.line'), icon: Slash },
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
        <div className="header-leading" role="toolbar" aria-label={t('header.fileTools')}>
          <details className="project-menu open-menu">
            <summary className="icon-button" title={t('header.open')} aria-label={t('header.open')}><FolderOpen size={17} /></summary>
            <div className="menu-popover">
              <button onClick={(event) => { host.pickProject(); event.currentTarget.closest('details')?.removeAttribute('open') }}><FolderOpen size={16} />{t('header.openLayout')}</button>
              <button onClick={(event) => { onOpenExample(); event.currentTarget.closest('details')?.removeAttribute('open') }}><LayoutTemplate size={16} />{t('header.template')}</button>
            </div>
          </details>
          <button className="icon-button" title={t('header.newProject')} aria-label={t('header.newProject')} onClick={onNew}><FilePlus2 size={17} /></button>
          <span className="header-divider" />
          <HeaderToolSelect label={t('header.cursorMode')} value={tool === 'pan' ? 'pan' : 'select'} active={tool === 'select' || tool === 'pan'} options={cursorTools} onChange={onToolChange} />
          <button className={`icon-button ${tool === 'rectangle' ? 'active' : ''}`} title={t('header.rectangleShortcut')} aria-label={t('tool.rectangle')} aria-pressed={tool === 'rectangle'} onClick={() => onToolChange('rectangle')}><Square size={17} /></button>
          <HeaderToolSelect label={t('header.elementType')} value={tool} active={['line', 'text', 'button'].includes(tool)} options={drawingTools} onChange={onToolChange} />
        </div>
      )}
      <div className="header-project">
        <input aria-label={t('header.projectName')} value={document.name} onChange={(event) => onNameChange(event.target.value)} />
        <span className={`save-state ${saveStatus}`}>
          {saveStatus === 'saving' && <span className="saving-dot" />}
          {saveStatus === 'saving' ? t('header.saving') : ''}
        </span>
      </div>
      <div className="header-actions">
        {view === 'draw' && <button aria-label={t('header.proposalsAria')} className={`button subtle proposals-button ${proposalsCount ? 'has-proposals' : ''}`} onClick={proposalsCount ? onReviewOpen : onEmptyReview}><GitCompareArrows size={16} /><span>{t('header.proposals')}</span>{proposalsCount > 0 && <b>{proposalsCount}</b>}</button>}
        <button className="icon-button help-button" title={t('header.shortcuts')} aria-label={t('header.shortcuts')} onClick={onHelpOpen}><Keyboard size={17} /></button>
        <button className="icon-button theme-button" title={t('header.theme')} aria-label={t('header.theme')} onClick={onThemeToggle}>{theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}</button>
        <button className="icon-button save-button" aria-label={t('header.save')} title={t('header.save')} onClick={onSave}><Save size={16} /></button>
      </div>
    </header>
  )
}
