import { CanvasElement } from '@/components/CanvasElement';
import { CanvasContextMenu } from '@/components/CanvasContextMenu';
import type { EditorCanvasProps } from '@/components/canvasTypes';
import {
  isTextOverClosedShape,
  updateElementLabel,
} from '@/components/canvasUtils';
import { useCanvasGestures } from '@/hooks/useCanvasGestures';
import { t } from '@/i18n';
import { pastelFill } from '@/core';

export function EditorCanvas(props: EditorCanvasProps) {
  const {
    document,
    selection,
    tool,
    zoom,
    prefs,
    onChange,
    onEditComment,
    onToolChange,
  } = props;
  const { svgRef, ...gestures } = useCanvasGestures(props);

  const sheetClass =
    prefs.sheetBackground !== 'theme' ? ` sheet-${prefs.sheetBackground}` : '';

  return (
    <div className="canvas-shell">
      <svg
        ref={svgRef}
        className={`editor-canvas tool-${gestures.spacePanActive ? 'pan' : tool}`}
        viewBox={gestures.viewBox}
        preserveAspectRatio="xMidYMid meet"
        onPointerDown={gestures.handlePointerDown}
        onPointerMove={gestures.handlePointerMove}
        onPointerUp={gestures.handlePointerUp}
        onPointerCancel={gestures.handlePointerUp}
        onWheel={gestures.handleWheel}
        onContextMenu={gestures.handleContextMenu}
        role="application"
        aria-label={t('canvas.aria')}
      >
        <defs>
          <pattern
            id="minor-grid"
            width={document.gridSize}
            height={document.gridSize}
            patternUnits="userSpaceOnUse"
          >
            <path
              d={`M ${document.gridSize} 0 L 0 0 0 ${document.gridSize}`}
              className="grid-line"
            />
          </pattern>
          <pattern
            id="major-grid"
            width={document.gridSize * 5}
            height={document.gridSize * 5}
            patternUnits="userSpaceOnUse"
          >
            <rect
              width={document.gridSize * 5}
              height={document.gridSize * 5}
              fill="url(#minor-grid)"
            />
            <path
              d={`M ${document.gridSize * 5} 0 L 0 0 0 ${document.gridSize * 5}`}
              className="grid-line-major"
            />
          </pattern>
        </defs>
        <rect
          x={-10000}
          y={-10000}
          width={20000}
          height={20000}
          className="canvas-backdrop"
        />
        <rect
          x={0}
          y={0}
          width={document.width}
          height={document.height}
          className={`document-sheet${sheetClass}`}
        />
        {document.showGrid && (
          <rect
            x={0}
            y={0}
            width={document.width}
            height={document.height}
            fill="url(#major-grid)"
          />
        )}
        <rect
          x={0}
          y={0}
          width={document.width}
          height={document.height}
          className="document-border"
        />
        {document.elements.map((element, index) => (
          <CanvasElement
            key={element.id}
            element={element}
            selected={selection.includes(element.id)}
            singleSelected={selection.length === 1}
            zoom={zoom}
            colorFill={
              prefs.colorCoding
                ? pastelFill(element.colorKey ?? index)
                : undefined
            }
            labelOnFill={
              prefs.colorCoding &&
              isTextOverClosedShape(element, document.elements)
            }
            onPointerDown={gestures.handleElementPointerDown}
            onDoubleClick={gestures.handleElementDoubleClick}
            onLabelChange={(label) =>
              onChange(updateElementLabel(document, element.id, label))
            }
            onResizeStart={gestures.handleResizeStart}
          />
        ))}
        {gestures.marquee && (
          <rect
            className="marquee"
            x={Math.min(gestures.marquee.start.x, gestures.marquee.end.x)}
            y={Math.min(gestures.marquee.start.y, gestures.marquee.end.y)}
            width={Math.abs(gestures.marquee.end.x - gestures.marquee.start.x)}
            height={Math.abs(gestures.marquee.end.y - gestures.marquee.start.y)}
          />
        )}
      </svg>
      {gestures.contextMenu && (
        <CanvasContextMenu
          menu={gestures.contextMenu}
          tool={tool}
          onClose={gestures.closeContextMenu}
          onEditComment={onEditComment}
          onLockChange={gestures.handleContextLockChange}
          onLayerChange={gestures.handleContextLayerChange}
          onDelete={gestures.handleContextDelete}
          onToolChange={onToolChange}
        />
      )}
      {!document.elements.length && (
        <div className="canvas-empty" aria-live="polite">
          <strong>{t('canvas.emptyTitle')}</strong>
          <span>{t('canvas.emptyHint')}</span>
        </div>
      )}
    </div>
  );
}
