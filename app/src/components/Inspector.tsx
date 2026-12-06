import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrowDown, ArrowUp, Check, Clipboard, Download, Lock, MessageSquareText, RotateCcw, Unlock } from 'lucide-react'
import type { HostAdapter } from '@/platform/host'
import { elementBounds, generateScheme, reorderElements, touchDocument, type LayoutDocument, type LayoutElement } from '@/core'

function selectedSchemeBounds(document: LayoutDocument, element: LayoutElement) {
  const bounds = elementBounds(element)
  const cols = Math.max(12, Math.round((document.width / document.gridSize) * 2))
  const rows = Math.max(6, Math.round(document.height / document.gridSize))
  const cell = (x: number, y: number) => ({
    col: Math.max(0, Math.min(cols - 1, Math.round((x / document.width) * (cols - 1)))),
    row: Math.max(0, Math.min(rows - 1, Math.round((y / document.height) * (rows - 1)))),
  })
  const start = cell(bounds.x, bounds.y)
  const end = cell(bounds.x + bounds.width, bounds.y + bounds.height)
  return { left: start.col, right: end.col, top: start.row, bottom: end.row }
}

interface InspectorProps {
  document: LayoutDocument
  selection: string[]
  view: 'draw' | 'prompt'
  focusLabelId: string | null
  prompt: string
  promptEdited: boolean
  host: HostAdapter
  onPromptReset: () => void
  onChange: (document: LayoutDocument) => void
  onDelete: () => void
  onNotice: (message: string, tone?: 'info' | 'error') => void
}

export function Inspector({ document, selection, view, focusLabelId, prompt, promptEdited, host, onPromptReset, onChange, onDelete, onNotice }: InspectorProps) {
  const labelRef = useRef<HTMLInputElement>(null)
  const [copied, setCopied] = useState(false)
  const selected = document.elements.filter((element) => selection.includes(element.id))
  const element = selected.length === 1 ? selected[0] : undefined
  const scheme = generateScheme({
    ...document,
    elements: document.elements.map((item) => ({ ...item, label: '' })),
  }, document.settings.style, 100)
  const schemeStyle = {
    '--scheme-characters': Math.max(1, ...scheme.split('\n').map((line) => line.length)),
  } as CSSProperties
  const highlighted = element && view === 'draw' ? selectedSchemeBounds(document, element) : undefined

  useEffect(() => {
    if (focusLabelId && element?.id === focusLabelId) {
      labelRef.current?.focus()
      labelRef.current?.select()
    }
  }, [focusLabelId, element?.id])

  const patchDocument = (patch: Partial<LayoutDocument>) => onChange(touchDocument({ ...document, ...patch }))
  const patchSettings = (patch: Partial<LayoutDocument['settings']>) =>
    onChange(touchDocument({ ...document, settings: { ...document.settings, ...patch } }))
  const patchElement = (patch: Partial<typeof element>) => {
    if (!element) return
    onChange(touchDocument({
      ...document,
      elements: document.elements.map((item) => item.id === element.id ? { ...item, ...patch } : item),
    }))
  }

  const savePrompt = (extension: 'txt' | 'md') => {
    host.saveOutput(prompt, extension, `${document.name || 'макет'}-prompt`)
    if (host.mode === 'browser') onNotice(`Файл .${extension} подготовлен`)
  }
  const copyPrompt = async () => {
    const success = await host.copy(prompt)
    if (!success) {
      onNotice('Автоматическое копирование недоступно. Выделите текст вручную.', 'error')
      return
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1600)
    onNotice('Готовый промпт скопирован')
  }

  return (
    <div className="inspector-content">
      {view === 'draw' && (
        <>
          <section className="inspector-section">
            <div className="section-heading"><h2>Макет</h2><span>{document.elements.length} элем.</span></div>
            <label className="field-label">
              <span>Название</span>
              <input value={document.name} onChange={(event) => patchDocument({ name: event.target.value })} />
            </label>
            <div className="field-grid">
              <label className="field-label"><span>Ширина</span><input type="number" min="100" max="5000" step="20" value={document.width} onChange={(event) => patchDocument({ width: Math.max(100, Number(event.target.value)) })} /></label>
              <label className="field-label"><span>Высота</span><input type="number" min="100" max="5000" step="20" value={document.height} onChange={(event) => patchDocument({ height: Math.max(100, Number(event.target.value)) })} /></label>
            </div>
            <div className="inline-fields">
              <label className="field-label compact-field">
                <span>Сетка</span>
                <select value={document.gridSize} onChange={(event) => patchDocument({ gridSize: Number(event.target.value) })}>
                  {[5, 10, 20, 40].map((size) => <option key={size} value={size}>{size} pt</option>)}
                </select>
              </label>
              <label className="check-control"><input type="checkbox" checked={document.showGrid} onChange={(event) => patchDocument({ showGrid: event.target.checked })} /><span>Показывать</span></label>
            </div>
          </section>
          <section className="inspector-section properties-section">
            <div className="section-heading"><h2>Свойства</h2>{selected.length > 0 && <span>Выбрано: {selected.length}</span>}</div>
            {!element ? (
              <p className="inspector-hint">{selected.length > 1 ? 'Перемещайте группу мышью или стрелками. Shift — ускорение.' : 'Выберите элемент на холсте или нарисуйте новый. Двойной клик открывает подпись.'}</p>
            ) : (
              <>
                <label className="field-label"><span>Подпись</span><input ref={labelRef} value={element.label} placeholder="Например, «Шапка»" onChange={(event) => patchElement({ label: event.target.value })} /></label>
                <label className="field-label"><span>Комментарий</span><textarea rows={4} value={element.comment ?? ''} placeholder="Например: условия отображения, анимация и другое поведение…" onChange={(event) => patchElement({ comment: event.target.value })} /></label>
                <label className="field-label"><span>Семантическая роль</span><input value={element.role ?? ''} placeholder="Например: header, navigation, main, dialog…" onChange={(event) => patchElement({ role: event.target.value || undefined })} /></label>
                <div className="field-grid">
                  {(['x', 'y', 'width', 'height'] as const).map((key) => (
                    <label className="field-label" key={key}>
                      <span>{{ x: 'X', y: 'Y', width: 'Ширина', height: 'Высота' }[key]}</span>
                      <input type="number" step={document.gridSize} min={key === 'width' || key === 'height' ? 0 : undefined} value={Math.round(element[key] * 100) / 100} onChange={(event) => patchElement({ [key]: Number(event.target.value) })} disabled={element.locked} />
                    </label>
                  ))}
                </div>
                {element.type === 'line' && (
                  <div className="field-grid">
                    <label className="field-label"><span>Конец X</span><input type="number" value={element.x2 ?? element.x} onChange={(event) => patchElement({ x2: Number(event.target.value) })} /></label>
                    <label className="field-label"><span>Конец Y</span><input type="number" value={element.y2 ?? element.y} onChange={(event) => patchElement({ y2: Number(event.target.value) })} /></label>
                  </div>
                )}
                <div className="property-actions">
                  <button className="button secondary" onClick={() => patchElement({ locked: !element.locked })}>{element.locked ? <Unlock size={16} /> : <Lock size={16} />}{element.locked ? 'Разблокировать' : 'Заблокировать'}</button>
                </div>
              </>
            )}
            {selected.length > 0 && (
              <>
                <div className="layer-actions" aria-label="Порядок слоёв">
                  <button className="button subtle" onClick={() => onChange(reorderElements(document, selection, 'front'))}><ArrowUp size={16} />На передний план</button>
                  <button className="button subtle" onClick={() => onChange(reorderElements(document, selection, 'back'))}><ArrowDown size={16} />На задний план</button>
                </div>
                <button className="button danger-outline full-width" onClick={onDelete}>Удалить выбранное</button>
              </>
            )}
          </section>
        </>
      )}
      <section className="inspector-section export-settings">
        <div className="section-heading"><h2>Вывод для ИИ</h2>{promptEdited && <button className="icon-button" title="Сбросить ручные правки" aria-label="Сбросить ручные правки" onClick={onPromptReset}><RotateCcw size={15} /></button>}</div>
        {view === 'draw' && (
          <>
            <div className="segmented-control" aria-label="Стиль схемы">
              <button className={document.settings.style === 'unicode' ? 'active' : ''} onClick={() => patchSettings({ style: 'unicode' })}>Unicode</button>
              <button className={document.settings.style === 'ascii' ? 'active' : ''} onClick={() => patchSettings({ style: 'ascii' })}>ASCII</button>
            </div>
            <div className="scheme-wrap"><pre className="inspector-scheme" style={schemeStyle}>{scheme.split('\n').map((line, row) => {
              const selected = highlighted && row >= highlighted.top && row <= highlighted.bottom
              return (
                <span className="scheme-line" key={row}>
                  {selected ? (
                    <>{line.slice(0, highlighted.left)}<span className="scheme-selected">{line.slice(highlighted.left, highlighted.right + 1)}</span>{line.slice(highlighted.right + 1)}</>
                  ) : line}
                </span>
              )
            })}</pre></div>
          </>
        )}
        {view === 'prompt' && (
          <>
            <label className="check-control standalone-check"><input type="checkbox" checked={document.settings.includeDimensions === false} onChange={(event) => patchSettings({ includeDimensions: !event.target.checked })} /><span>Не включать размеры в промпт</span></label>
            <div className="prompt-export-actions">
              <button className="button secondary compact" onClick={() => savePrompt('txt')}><Download size={14} />.txt</button>
              <button className="button secondary compact" onClick={() => savePrompt('md')}><Download size={14} />.md</button>
              <button className="button secondary compact" onClick={copyPrompt}>{copied ? <Check size={14} /> : <Clipboard size={14} />}{copied ? 'Скопировано' : 'Копировать'}</button>
            </div>
            {host.mode === 'vscode' && <button className="button secondary full-width chat-action" onClick={() => host.insertChat(prompt)}><MessageSquareText size={16} />Вставить в чат</button>}
          </>
        )}
        <label className="check-control standalone-check"><input type="checkbox" checked={document.settings.responsive} onChange={(event) => patchSettings({ responsive: event.target.checked })} /><span>Требовать адаптивную вёрстку</span></label>
      </section>
    </div>
  )
}
