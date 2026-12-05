import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type WheelEvent } from 'react'
import { ClosedShapeDiagonals } from '@/components/ClosedShapeDiagonals'
import {
  createElement,
  elementBounds,
  elementsInRect,
  moveElements,
  resizeDocumentElement,
  snap,
  type LayoutDocument,
  type LayoutElement,
  type Point,
  type ResizeHandle,
  type Tool,
} from '@/core'

interface EditorCanvasProps {
  document: LayoutDocument
  selection: string[]
  tool: Tool
  zoom: number
  onSelectionChange: (ids: string[]) => void
  onChange: (document: LayoutDocument, transient?: boolean) => void
  onFinishTransient: (original: LayoutDocument) => void
  onZoomChange: (zoom: number) => void
  onEditLabel: (id: string) => void
}

type Action =
  | { kind: 'draw'; start: Point; original: LayoutDocument; id: string }
  | { kind: 'move'; start: Point; original: LayoutDocument; ids: string[] }
  | { kind: 'resize'; original: LayoutDocument; id: string; handle: ResizeHandle }
  | { kind: 'marquee'; start: Point; original: LayoutDocument }
  | { kind: 'pan'; start: Point; pan: Point }

const handles: Array<{ handle: ResizeHandle; x: number; y: number }> = [
  { handle: 'nw', x: 0, y: 0 },
  { handle: 'n', x: 0.5, y: 0 },
  { handle: 'ne', x: 1, y: 0 },
  { handle: 'e', x: 1, y: 0.5 },
  { handle: 'se', x: 1, y: 1 },
  { handle: 's', x: 0.5, y: 1 },
  { handle: 'sw', x: 0, y: 1 },
  { handle: 'w', x: 0, y: 0.5 },
]

export function EditorCanvas({
  document,
  selection,
  tool,
  zoom,
  onSelectionChange,
  onChange,
  onFinishTransient,
  onZoomChange,
  onEditLabel,
}: EditorCanvasProps) {
  const svgRef = useRef<SVGSVGElement>(null)
  const actionRef = useRef<Action | null>(null)
  const [pan, setPan] = useState<Point>({ x: document.width / 2, y: document.height / 2 })
  const [cursor, setCursor] = useState<Point>({ x: 0, y: 0 })
  const [marquee, setMarquee] = useState<{ start: Point; end: Point } | null>(null)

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
      tool === 'pan' || tool === 'select' ? 'rectangle' : tool,
      point,
      point,
      document.elements.length,
      document.gridSize,
      !altKey,
    )
    actionRef.current = { kind: 'draw', start: point, original: document, id: element.id }
    onChange({ ...document, elements: [...document.elements, element] }, true)
    onSelectionChange([element.id])
  }

  const handlePointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return
    const point = toPoint(event)
    svgRef.current?.setPointerCapture(event.pointerId)
    setCursor(point)

    if (tool === 'pan' || event.button === 1 || event.shiftKey) {
      if (tool === 'pan' || event.button === 1) {
        actionRef.current = { kind: 'pan', start: point, pan }
        return
      }
    }

    if (['rectangle', 'square', 'line'].includes(tool)) {
      startDrawing(point, event.altKey)
      return
    }

    if (tool === 'text') {
      const element = createElement('text', point, point, document.elements.length, document.gridSize, !event.altKey)
      element.width = 240
      element.height = 40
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
    if (tool !== 'select' || (event.button !== 0 && event.pointerType === 'mouse')) return
    event.stopPropagation()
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
    setCursor(point)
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
      const created = createElement(
        tool === 'pan' || tool === 'select' ? 'rectangle' : tool,
        action.start,
        point,
        action.original.elements.length,
        document.gridSize,
        !event.altKey,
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

  const renderElement = (element: LayoutElement) => {
    const selected = selection.includes(element.id)
    const common = {
      className: `canvas-element ${element.locked ? 'is-locked' : ''}`,
      onPointerDown: (event: ReactPointerEvent<SVGElement>) => handleElementPointerDown(event, element),
      onDoubleClick: () => onEditLabel(element.id),
    }
    return (
      <g key={element.id} data-element-id={element.id}>
        {element.type === 'line' ? (
          <line
            {...common}
            x1={element.x}
            y1={element.y}
            x2={element.x2 ?? element.x}
            y2={element.y2 ?? element.y}
            className="canvas-line"
          />
        ) : element.type === 'text' ? (
          <g {...common} className="canvas-text-element">
            <rect x={element.x} y={element.y} width={Math.max(element.width, 80)} height={Math.max(element.height, 32)} />
            <text x={element.x} y={element.y + 24}>{element.label || 'Текст'}</text>
          </g>
        ) : (
          <g {...common}>
            <rect
              x={element.x}
              y={element.y}
              width={element.width}
              height={element.height}
              className="canvas-block"
            />
            <ClosedShapeDiagonals element={element} className="canvas-diagonal" />
            {element.label && (
              <text className="canvas-label" x={element.x + 12} y={element.y + 25}>
                {element.label}
              </text>
            )}
          </g>
        )}
        {selected && (
          <rect
            className="selection-outline"
            x={elementBounds(element).x - 4}
            y={elementBounds(element).y - 4}
            width={elementBounds(element).width + 8}
            height={elementBounds(element).height + 8}
          />
        )}
        {selected && selection.length === 1 && !element.locked && (
          element.type === 'line' ? (
            <>
              {[{ x: element.x, y: element.y, handle: 'nw' as ResizeHandle }, { x: element.x2 ?? element.x, y: element.y2 ?? element.y, handle: 'se' as ResizeHandle }].map((handle) => (
                <rect
                  key={handle.handle}
                  className="resize-handle"
                  x={handle.x - 6 / zoom}
                  y={handle.y - 6 / zoom}
                  width={12 / zoom}
                  height={12 / zoom}
                  onPointerDown={(event) => handleResizeStart(event, element.id, handle.handle)}
                />
              ))}
            </>
          ) : handles.map((handle) => {
            const bounds = elementBounds(element)
            return (
              <rect
                key={handle.handle}
                className={`resize-handle handle-${handle.handle}`}
                x={bounds.x + bounds.width * handle.x - 5 / zoom}
                y={bounds.y + bounds.height * handle.y - 5 / zoom}
                width={10 / zoom}
                height={10 / zoom}
                onPointerDown={(event) => handleResizeStart(event, element.id, handle.handle)}
              />
            )
          })
        )}
      </g>
    )
  }

  return (
    <div className="canvas-shell">
      <svg
        ref={svgRef}
        className={`editor-canvas tool-${tool}`}
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid meet"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        role="application"
        aria-label="Холст макета. Выберите инструмент и рисуйте элементы."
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
        {document.elements.map(renderElement)}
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
          <strong>Начните с чистого листа</strong>
          <span>Выберите прямоугольник и нарисуйте первый блок</span>
        </div>
      )}
      <div className="canvas-status" aria-hidden="true">
        <span>X {Math.round(cursor.x)}</span>
        <span>Y {Math.round(cursor.y)}</span>
        <span>{Math.round(zoom * 100)}%</span>
      </div>
    </div>
  )
}
