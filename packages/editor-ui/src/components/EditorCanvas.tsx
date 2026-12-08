import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type WheelEvent } from 'react'
import { CanvasElement } from '@/components/CanvasElement'
import type { CanvasAction, EditorCanvasProps } from '@/components/canvasTypes'
import { drawingTool, updateElementLabel } from '@/components/canvasUtils'
import { t } from '@/i18n'
import {
  createElement,
  elementsInRect,
  moveElements,
  resizeDocumentElement,
  snap,
  type LayoutElement,
  type Point,
  type ResizeHandle,
} from '@/core'

export function EditorCanvas({
  document,
  selection,
  tool,
  zoom,
  onSelectionChange,
  onChange,
  onFinishTransient,
  onZoomChange,
  onCursorChange,
  onEditLabel,
}: EditorCanvasProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const actionRef = useRef<CanvasAction | null>(null)
  const lastClickRef = useRef<{ id: string; time: number } | null>(null)
  const [pan, setPan] = useState<Point>({ x: document.width / 2, y: document.height / 2 })
  const [marquee, setMarquee] = useState<{ start: Point; end: Point } | null>(null)
  const [spacePan, setSpacePan] = useState(false)

  useEffect(() => {
    const isEditing = (target: EventTarget | null) => {
      const element = target as HTMLElement | null
      return !!element && (['INPUT', 'TEXTAREA', 'SELECT'].includes(element.tagName) || element.isContentEditable)
    }
    const press = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || isEditing(event.target)) return
      event.preventDefault()
      setSpacePan(true)
    }
    const release = (event: KeyboardEvent) => {
      if (event.code === 'Space') setSpacePan(false)
    }
    const reset = () => setSpacePan(false)
    window.addEventListener('keydown', press)
    window.addEventListener('keyup', release)
    window.addEventListener('blur', reset)
    return () => {
      window.removeEventListener('keydown', press)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', reset)
    }
  }, [])

  useEffect(() => {
    const cancel = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !actionRef.current) return
      const action = actionRef.current
      if (action.kind !== 'pan') onChange(action.original, true)
      if (action.kind === 'draw' || action.kind === 'move' || action.kind === 'resize') {
        onFinishTransient(action.original)
      }
      setMarquee(null)
      actionRef.current = null
    }
    window.addEventListener('keydown', cancel)
    return () => window.removeEventListener('keydown', cancel)
  }, [onChange, onFinishTransient])

  const viewWidth = document.width / zoom
  const viewHeight = document.height / zoom
  const viewBox = `${pan.x - viewWidth / 2} ${pan.y - viewHeight / 2} ${viewWidth} ${viewHeight}`

  const toPoint = (event: { clientX: number; clientY: number }): Point => {
    const svg = svgRef.current
    if (!svg) return { x: 0, y: 0 }
    const point = svg.createSVGPoint()
    point.x = event.clientX
    point.y = event.clientY
    const matrix = svg.getScreenCTM()?.inverse()
    if (!matrix) return { x: 0, y: 0 }
    const transformed = point.matrixTransform(matrix)
    return { x: transformed.x, y: transformed.y }
  }

  const startDrawing = (point: Point, altKey: boolean) => {
    const element = createElement(
      drawingTool(tool, altKey),
      point,
      point,
      document.elements.length,
      document.gridSize,
      !altKey,
    )
    actionRef.current = { kind: 'draw', start: point, original: document, id: element.id, square: tool === 'rectangle' && altKey }
    onChange({ ...document, elements: [...document.elements, element] }, true)
    onSelectionChange([element.id])
  }

  const handlePointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return
    const point = toPoint(event)
    svgRef.current?.setPointerCapture(event.pointerId)
    onCursorChange(point)

    if (tool === 'pan' || spacePan || event.button === 1 || event.shiftKey) {
      if (tool === 'pan' || spacePan || event.button === 1) {
        actionRef.current = { kind: 'pan', start: point, pan }
        return
      }
    }

    if (['rectangle', 'line'].includes(tool)) {
      startDrawing(point, event.altKey)
      return
    }

    if (tool === 'button') {
      const element = createElement('rectangle', point, point, document.elements.length, document.gridSize, !event.altKey)
      element.width = 160
      element.height = 40
      element.label = t('tool.button')
      element.role = 'button'
      onChange({ ...document, elements: [...document.elements, element] })
      onSelectionChange([element.id])
      onEditLabel(element.id)
      return
    }

    if (tool === 'text') {
      const element = createElement('text', point, point, document.elements.length, document.gridSize, !event.altKey)
      element.width = 240
      element.height = 40
      element.label = t('element.newLabel')
      onChange({ ...document, elements: [...document.elements, element] })
      onSelectionChange([element.id])
      onEditLabel(element.id)
      return
    }

    actionRef.current = { kind: 'marquee', start: point, original: document }
    setMarquee({ start: point, end: point })
    if (!event.shiftKey) onSelectionChange([])
  }

  const handleElementPointerDown = (
    event: ReactPointerEvent<SVGElement>,
    element: LayoutElement,
  ) => {
    if (tool !== 'select' || spacePan || (event.button !== 0 && event.pointerType === 'mouse')) return
    event.stopPropagation()
    const lastClick = lastClickRef.current
    if (lastClick?.id === element.id && event.timeStamp - lastClick.time < 400) {
      lastClickRef.current = null
      actionRef.current = null
      event.preventDefault()
      onSelectionChange([element.id])
      onEditLabel(element.id)
      return
    }
    lastClickRef.current = { id: element.id, time: event.timeStamp }
    const point = toPoint(event)
    let ids = selection
    if (event.shiftKey) {
      ids = selection.includes(element.id)
        ? selection.filter((id) => id !== element.id)
        : [...selection, element.id]
    } else if (!selection.includes(element.id)) {
      ids = [element.id]
    }
    onSelectionChange(ids)
    svgRef.current?.setPointerCapture(event.pointerId)
    if (!element.locked) {
      actionRef.current = { kind: 'move', start: point, original: document, ids }
    }
  }

  const handleElementDoubleClick = (event: ReactMouseEvent<SVGGElement>, id: string) => {
    event.preventDefault()
    event.stopPropagation()
    actionRef.current = null
    onSelectionChange([id])
    onEditLabel(id)
  }

  const handleResizeStart = (
    event: ReactPointerEvent<SVGRectElement>,
    id: string,
    handle: ResizeHandle,
  ) => {
    event.stopPropagation()
    svgRef.current?.setPointerCapture(event.pointerId)
    actionRef.current = { kind: 'resize', original: document, id, handle }
  }

  const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const point = toPoint(event)
    onCursorChange(point)
    const action = actionRef.current
    if (!action) return

    if (action.kind === 'pan') {
      setPan({
        x: action.pan.x - (point.x - action.start.x),
        y: action.pan.y - (point.y - action.start.y),
      })
      return
    }
    if (action.kind === 'marquee') {
      setMarquee({ start: action.start, end: point })
      return
    }
    if (action.kind === 'draw') {
      const square = action.square || (tool === 'rectangle' && event.altKey)
      if (square && !action.square) action.square = true
      const created = createElement(
        drawingTool(tool, square),
        action.start,
        point,
        action.original.elements.length,
        document.gridSize,
        !square,
      )
      created.id = action.id
      onChange({ ...action.original, elements: [...action.original.elements, created] }, true)
      return
    }
    if (action.kind === 'move') {
      const dx = snap(point.x - action.start.x, document.gridSize, !event.altKey)
      const dy = snap(point.y - action.start.y, document.gridSize, !event.altKey)
      onChange(moveElements(action.original, action.ids, dx, dy), true)
      return
    }
    onChange(
      resizeDocumentElement(
        action.original,
        action.id,
        action.handle,
        point,
        !event.altKey,
        event.shiftKey || action.original.elements.find((item) => item.id === action.id)?.type === 'square',
      ),
      true,
    )
  }

  const handlePointerUp = (event: ReactPointerEvent<SVGSVGElement>) => {
    const action = actionRef.current
    if (!action) return
    if (action.kind === 'marquee') {
      const ids = elementsInRect(document, action.start, toPoint(event))
      onSelectionChange(event.shiftKey ? [...new Set([...selection, ...ids])] : ids)
      setMarquee(null)
    } else if (action.kind === 'draw') {
      const element = document.elements.find((item) => item.id === action.id)
      const tooSmall = element && element.width < document.gridSize / 2 && element.height < document.gridSize / 2
      if (tooSmall) {
        onChange(action.original, true)
        onSelectionChange([])
      }
      onFinishTransient(action.original)
    } else if (action.kind === 'move' || action.kind === 'resize') {
      onFinishTransient(action.original)
    }
    actionRef.current = null
  }

  const handleWheel = (event: WheelEvent<SVGSVGElement>) => {
    if (!event.ctrlKey && !event.metaKey) return
    event.preventDefault()
    onZoomChange(Math.min(3, Math.max(0.35, zoom + (event.deltaY < 0 ? 0.1 : -0.1))))
  }

  return (
    <div className="canvas-shell">
      <svg
        ref={svgRef}
        className={`editor-canvas tool-${spacePan ? 'pan' : tool}`}
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid meet"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        role="application"
        aria-label={t('canvas.aria')}
      >
        <defs>
          <pattern id="minor-grid" width={document.gridSize} height={document.gridSize} patternUnits="userSpaceOnUse">
            <path d={`M ${document.gridSize} 0 L 0 0 0 ${document.gridSize}`} className="grid-line" />
          </pattern>
          <pattern id="major-grid" width={document.gridSize * 5} height={document.gridSize * 5} patternUnits="userSpaceOnUse">
            <rect width={document.gridSize * 5} height={document.gridSize * 5} fill="url(#minor-grid)" />
            <path d={`M ${document.gridSize * 5} 0 L 0 0 0 ${document.gridSize * 5}`} className="grid-line-major" />
          </pattern>
        </defs>
        <rect x={-10000} y={-10000} width={20000} height={20000} className="canvas-backdrop" />
        <rect x={0} y={0} width={document.width} height={document.height} className="document-sheet" />
        {document.showGrid && <rect x={0} y={0} width={document.width} height={document.height} fill="url(#major-grid)" />}
        <rect x={0} y={0} width={document.width} height={document.height} className="document-border" />
        {document.elements.map((element) => (
          <CanvasElement
            key={element.id}
            element={element}
            selected={selection.includes(element.id)}
            singleSelected={selection.length === 1}
            zoom={zoom}
            onPointerDown={handleElementPointerDown}
            onDoubleClick={handleElementDoubleClick}
            onLabelChange={(label) => onChange(updateElementLabel(document, element.id, label))}
            onResizeStart={handleResizeStart}
          />
        ))}
        {marquee && (
          <rect
            className="marquee"
            x={Math.min(marquee.start.x, marquee.end.x)}
            y={Math.min(marquee.start.y, marquee.end.y)}
            width={Math.abs(marquee.end.x - marquee.start.x)}
            height={Math.abs(marquee.end.y - marquee.start.y)}
          />
        )}
      </svg>
      {!document.elements.length && (
        <div className="canvas-empty" aria-live="polite">
          <strong>{t('canvas.emptyTitle')}</strong>
          <span>{t('canvas.emptyHint')}</span>
        </div>
      )}
    </div>
  )
}
