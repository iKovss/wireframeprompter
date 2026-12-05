import { ClipboardPaste, Copy, LockKeyhole, Minus, Plus, Trash2, X } from 'lucide-react'
import { EditorCanvas } from '@/components/EditorCanvas'
import { Inspector } from '@/components/Inspector'
import { OutputPanel } from '@/components/OutputPanel'
import { tools } from '@/components/tools'
import type { LayoutDocument, Tool } from '@/core'
import type { HostAdapter } from '@/platform/host'

interface EditorWorkspaceProps {
  document: LayoutDocument
  host: HostAdapter
  selection: string[]
  tool: Tool
  zoom: number
  canvasKey: number
  mobileView: 'editor' | 'result'
  inspectorOpen: boolean
  focusLabelId: string | null
  clipboardCount: number
  onMobileViewChange: (view: 'editor' | 'result') => void
  onToolChange: (tool: Tool) => void
  onInspectorOpen: (open: boolean) => void
  onSelectionChange: (ids: string[]) => void
  onChange: (document: LayoutDocument, transient?: boolean) => void
  onCommit: (document: LayoutDocument) => void
  onFinishTransient: (original: LayoutDocument) => void
  onZoomChange: (zoom: number) => void
  onResetZoom: () => void
  onEditLabel: (id: string) => void
  onCopy: () => void
  onPaste: () => void
  onDelete: () => void
  onNotice: (message: string, tone?: 'info' | 'error') => void
}

export function EditorWorkspace({
  document,
  host,
  selection,
  tool,
  zoom,
  canvasKey,
  mobileView,
  inspectorOpen,
  focusLabelId,
  clipboardCount,
  onMobileViewChange,
  onToolChange,
  onInspectorOpen,
  onSelectionChange,
  onChange,
  onCommit,
  onFinishTransient,
  onZoomChange,
  onResetZoom,
  onEditLabel,
  onCopy,
  onPaste,
  onDelete,
  onNotice,
}: EditorWorkspaceProps) {
  return (
    <>
      <div className="mobile-view-switch" role="tablist" aria-label="Область приложения">
        <button role="tab" aria-selected={mobileView === 'editor'} className={mobileView === 'editor' ? 'active' : ''} onClick={() => onMobileViewChange('editor')}>Редактор</button>
        <button role="tab" aria-selected={mobileView === 'result'} className={mobileView === 'result' ? 'active' : ''} onClick={() => onMobileViewChange('result')}>Результат</button>
      </div>
      <main className={`workbench mobile-${mobileView}`}>
        <nav className="tool-rail" aria-label="Инструменты рисования">
          {tools.map((item) => {
            const Icon = item.icon
            return <button key={item.id} className={`tool-button ${tool === item.id ? 'active' : ''}`} title={`${item.label} (${item.shortcut})`} aria-label={item.label} aria-pressed={tool === item.id} onClick={() => onToolChange(item.id)}><Icon size={19} /><span className="tool-label-full">{item.label}</span><span className="tool-label-short">{item.shortLabel}</span><kbd>{item.shortcut}</kbd></button>
          })}
          <span className="rail-divider" />
          <button className="tool-button mobile-properties" onClick={() => onInspectorOpen(true)}><LockKeyhole size={19} /><span>Свойства</span></button>
        </nav>
        <section className="editor-area" aria-label="Редактор макета">
          <EditorCanvas
            key={canvasKey}
            document={document}
            selection={selection}
            tool={tool}
            zoom={zoom}
            onSelectionChange={onSelectionChange}
            onChange={onChange}
            onFinishTransient={onFinishTransient}
            onZoomChange={onZoomChange}
            onEditLabel={onEditLabel}
          />
          <div className="editor-toolbar">
            <div className="zoom-controls">
              <button className="icon-button" aria-label="Уменьшить масштаб" onClick={() => onZoomChange(Math.max(0.35, zoom - 0.1))}><Minus size={16} /></button>
              <button className="zoom-value" onClick={onResetZoom} title="Вписать макет">{Math.round(zoom * 100)}%</button>
              <button className="icon-button" aria-label="Увеличить масштаб" onClick={() => onZoomChange(Math.min(3, zoom + 0.1))}><Plus size={16} /></button>
            </div>
            <div className="selection-actions">
              <button className="icon-button" disabled={!selection.length} title="Копировать" aria-label="Копировать элементы" onClick={onCopy}><Copy size={16} /></button>
              <button className="icon-button" disabled={!clipboardCount} title="Вставить" aria-label="Вставить элементы" onClick={onPaste}><ClipboardPaste size={16} /></button>
              <button className="icon-button" disabled={!selection.length} title="Удалить" aria-label="Удалить выбранное" onClick={onDelete}><Trash2 size={16} /></button>
              <button className="button subtle inspector-open" onClick={() => onInspectorOpen(true)}>Свойства</button>
            </div>
          </div>
        </section>
        <aside className={`inspector ${inspectorOpen ? 'is-open' : ''}`} aria-label="Инспектор свойств">
          <div className="drawer-header">
            <strong>Настройки</strong>
            <button className="icon-button" aria-label="Закрыть настройки" onClick={() => onInspectorOpen(false)}><X size={18} /></button>
          </div>
          <Inspector document={document} selection={selection} focusLabelId={focusLabelId} onChange={onCommit} onDelete={onDelete} />
        </aside>
        {inspectorOpen && <button className="drawer-backdrop" aria-label="Закрыть настройки" onClick={() => onInspectorOpen(false)} />}
        <OutputPanel document={document} host={host} onNotice={onNotice} />
      </main>
    </>
  )
}
