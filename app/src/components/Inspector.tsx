import { useEffect, useRef } from 'react'
import { ArrowDown, ArrowUp, Lock, Unlock } from 'lucide-react'
import { reorderElements, touchDocument, type Density, type LayoutDocument } from '@/core'

interface InspectorProps {
  document: LayoutDocument
  selection: string[]
  focusLabelId: string | null
  onChange: (document: LayoutDocument) => void
  onDelete: () => void
}

export function Inspector({ document, selection, focusLabelId, onChange, onDelete }: InspectorProps) {
  const labelRef = useRef<HTMLInputElement>(null)
  const selected = document.elements.filter((element) => selection.includes(element.id))
  const element = selected.length === 1 ? selected[0] : undefined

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

  return (
    <div className="inspector-content">
      <section className="inspector-section">
        <div className="section-heading">
          <h2>Макет</h2>
          <span>{document.elements.length} элем.</span>
        </div>
        <label className="field-label">
          <span>Название</span>
          <input value={document.name} onChange={(event) => patchDocument({ name: event.target.value })} />
        </label>
        <div className="field-grid">
          <label className="field-label">
            <span>Ширина</span>
            <input type="number" min="100" max="5000" step="20" value={document.width} onChange={(event) => patchDocument({ width: Math.max(100, Number(event.target.value)) })} />
          </label>
          <label className="field-label">
            <span>Высота</span>
            <input type="number" min="100" max="5000" step="20" value={document.height} onChange={(event) => patchDocument({ height: Math.max(100, Number(event.target.value)) })} />
          </label>
        </div>
        <div className="inline-fields">
          <label className="field-label compact-field">
            <span>Сетка</span>
            <select value={document.gridSize} onChange={(event) => patchDocument({ gridSize: Number(event.target.value) })}>
              {[5, 10, 20, 40].map((size) => <option key={size} value={size}>{size} pt</option>)}
            </select>
          </label>
          <label className="check-control">
            <input type="checkbox" checked={document.showGrid} onChange={(event) => patchDocument({ showGrid: event.target.checked })} />
            <span>Показывать</span>
          </label>
        </div>
      </section>

      <section className="inspector-section properties-section">
        <div className="section-heading">
          <h2>Свойства</h2>
          {selected.length > 0 && <span>Выбрано: {selected.length}</span>}
        </div>
        {!element ? (
          <p className="inspector-hint">
            {selected.length > 1
              ? 'Перемещайте группу мышью или стрелками. Shift — ускорение.'
              : 'Выберите элемент на холсте или нарисуйте новый. Двойной клик открывает подпись.'}
          </p>
        ) : (
          <>
            <label className="field-label">
              <span>Подпись</span>
              <input ref={labelRef} value={element.label} placeholder="Например, «Шапка»" onChange={(event) => patchElement({ label: event.target.value })} />
            </label>
            <div className="field-grid">
              {(['x', 'y', 'width', 'height'] as const).map((key) => (
                <label className="field-label" key={key}>
                  <span>{{ x: 'X', y: 'Y', width: 'Ширина', height: 'Высота' }[key]}</span>
                  <input
                    type="number"
                    step={document.gridSize}
                    min={key === 'width' || key === 'height' ? 0 : undefined}
                    value={Math.round(element[key] * 100) / 100}
                    onChange={(event) => patchElement({ [key]: Number(event.target.value) })}
                    disabled={element.locked}
                  />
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
              <button className="button secondary" onClick={() => patchElement({ locked: !element.locked })}>
                {element.locked ? <Unlock size={16} /> : <Lock size={16} />}
                {element.locked ? 'Разблокировать' : 'Заблокировать'}
              </button>
              <p className="inspector-hint">Удерживайте Shift при изменении размера, чтобы сохранить пропорции.</p>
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

      <section className="inspector-section export-settings">
        <div className="section-heading"><h2>Вывод для ИИ</h2></div>
        <div className="segmented-control" aria-label="Стиль схемы">
          <button className={document.settings.style === 'unicode' ? 'active' : ''} onClick={() => patchSettings({ style: 'unicode' })}>Unicode</button>
          <button className={document.settings.style === 'ascii' ? 'active' : ''} onClick={() => patchSettings({ style: 'ascii' })}>ASCII</button>
        </div>
        <div className="inline-fields">
          <label className="field-label compact-field">
            <span>Плотность</span>
            <select value={document.settings.density} onChange={(event) => patchSettings({ density: Number(event.target.value) as Density })}>
              {[100, 75, 50, 35, 25].map((density) => <option key={density} value={density}>{density}%</option>)}
            </select>
          </label>
          <label className="field-label compact-field">
            <span>Язык</span>
            <select value={document.settings.language} onChange={(event) => patchSettings({ language: event.target.value as 'ru' | 'en' })}>
              <option value="ru">Русский</option>
              <option value="en">English</option>
            </select>
          </label>
        </div>
        <label className="field-label">
          <span>Технология</span>
          <input value={document.settings.target} placeholder="HTML + CSS, React…" onChange={(event) => patchSettings({ target: event.target.value })} />
        </label>
        <label className="check-control standalone-check">
          <input type="checkbox" checked={document.settings.responsive} onChange={(event) => patchSettings({ responsive: event.target.checked })} />
          <span>Требовать адаптивную вёрстку</span>
        </label>
        <label className="field-label">
          <span>Дополнительные требования</span>
          <textarea rows={3} value={document.settings.instructions} placeholder="Например: используй семантические теги…" onChange={(event) => patchSettings({ instructions: event.target.value })} />
        </label>
      </section>
    </div>
  )
}
