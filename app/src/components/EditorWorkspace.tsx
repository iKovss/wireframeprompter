import { useMemo, useState } from 'react'
import { Minus, Plus, X } from 'lucide-react'
import { EditorCanvas } from '@/components/EditorCanvas'
import { Inspector } from '@/components/Inspector'
import { OutputPanel } from '@/components/OutputPanel'
import { generateLayoutJson, generatePrompt, type LayoutDocument, type Point, type Tool } from '@/core'
import type { HostAdapter } from '@/platform/host'

interface EditorWorkspaceProps {
  document: LayoutDocument
  host: HostAdapter
  selection: string[]
  tool: Tool
  zoom: number
  canvasKey: number
  view: 'draw' | 'prompt'
  inspectorOpen: boolean
  focusLabelId: string | null
  onViewChange: (view: 'draw' | 'prompt') => void
  onInspectorOpen: (open: boolean) => void
  onSelectionChange: (ids: string[]) => void
  onChange: (document: LayoutDocument, transient?: boolean) => void
  onCommit: (document: LayoutDocument) => void
  onFinishTransient: (original: LayoutDocument) => void
  onZoomChange: (zoom: number) => void
  onResetZoom: () => void
  onEditLabel: (id: string) => void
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
  view,
  inspectorOpen,
  focusLabelId,
  onViewChange,
  onInspectorOpen,
  onSelectionChange,
  onChange,
  onCommit,
  onFinishTransient,
  onZoomChange,
  onResetZoom,
  onEditLabel,
  onDelete,
  onNotice,
}: EditorWorkspaceProps) {
  const [cursor, setCursor] = useState<Point>({ x: 0, y: 0 })
  const [promptDraft, setPromptDraft] = useState<string | null>(null)
  const json = useMemo(() => generateLayoutJson(document, document.settings.includeDimensions !== false), [document])
  const generatedPrompt = useMemo(() => generatePrompt(document, undefined, json), [document, json])
  const prompt = promptDraft ?? generatedPrompt
  return (
    <main className="workbench">
      <section className="editor-area" aria-label="Редактор макета">
        <div className="canvas-view" hidden={view !== 'draw'}>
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
            onCursorChange={setCursor}
            onEditLabel={onEditLabel}
          />
        </div>
        <div className="prompt-view" hidden={view !== 'prompt'}>
          <OutputPanel value={prompt} onChange={setPromptDraft} />
        </div>
        <div className="canvas-overlays">
          <div className="canvas-view-switch" role="tablist" aria-label="Режим просмотра">
            <button role="tab" aria-selected={view === 'draw'} className={view === 'draw' ? 'active' : ''} onClick={() => onViewChange('draw')}>draw</button>
            <button role="tab" aria-selected={view === 'prompt'} className={view === 'prompt' ? 'active' : ''} onClick={() => onViewChange('prompt')}>prompt</button>
          </div>
          {view === 'draw' && (
            <>
              <div className="editor-toolbar">
                <div className="zoom-controls">
                  <button className="icon-button" aria-label="Уменьшить масштаб" onClick={() => onZoomChange(Math.max(0.35, zoom - 0.1))}><Minus size={13} /></button>
                  <button className="zoom-value" onClick={onResetZoom} title="Вписать макет">{Math.round(zoom * 100)}%</button>
                  <button className="icon-button" aria-label="Увеличить масштаб" onClick={() => onZoomChange(Math.min(3, zoom + 0.1))}><Plus size={13} /></button>
                </div>
              </div>
              <div className="canvas-status" aria-hidden="true">
                <span>X {Math.round(cursor.x)}</span>
                <span>Y {Math.round(cursor.y)}</span>
              </div>
            </>
          )}
        </div>
      </section>
      <aside className={`inspector ${inspectorOpen ? 'is-open' : ''}`} aria-label="Инспектор свойств">
        <div className="drawer-header">
          <strong>Настройки</strong>
          <button className="icon-button" aria-label="Закрыть настройки" onClick={() => onInspectorOpen(false)}><X size={18} /></button>
        </div>
        <Inspector
          document={document}
          selection={selection}
          view={view}
          focusLabelId={focusLabelId}
          prompt={prompt}
          promptEdited={promptDraft !== null}
          host={host}
          onPromptReset={() => setPromptDraft(null)}
          onChange={onCommit}
          onDelete={onDelete}
          onNotice={onNotice}
        />
      </aside>
      {inspectorOpen && <button className="drawer-backdrop" aria-label="Закрыть настройки" onClick={() => onInspectorOpen(false)} />}
    </main>
  )
}
