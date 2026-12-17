import { useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { MessageSquareText } from 'lucide-react';
import type {
  MouseEvent as ReactMouseEvent,
  PointerEvent as ReactPointerEvent,
} from 'react';
import { CanvasLabelEditor } from '@/components/CanvasLabelEditor';
import { ClosedShapeDiagonals } from '@/components/ClosedShapeDiagonals';
import { t } from '@/i18n';
import { elementBounds, type LayoutElement, type ResizeHandle } from '@/core';

const handles: Array<{ handle: ResizeHandle; x: number; y: number }> = [
  { handle: 'nw', x: 0, y: 0 },
  { handle: 'n', x: 0.5, y: 0 },
  { handle: 'ne', x: 1, y: 0 },
  { handle: 'e', x: 1, y: 0.5 },
  { handle: 'se', x: 1, y: 1 },
  { handle: 's', x: 0.5, y: 1 },
  { handle: 'sw', x: 0, y: 1 },
  { handle: 'w', x: 0, y: 0.5 },
];

interface CanvasElementProps {
  element: LayoutElement;
  selected: boolean;
  singleSelected: boolean;
  zoom: number;
  /** Пастельная заливка цветовой идентификации; undefined — заливка по теме. */
  colorFill?: string;
  /** Подпись текстового элемента поверх пастельной заливки — тёмные чернила. */
  labelOnFill?: boolean;
  onPointerDown: (
    event: ReactPointerEvent<SVGElement>,
    element: LayoutElement,
  ) => void;
  onDoubleClick: (event: ReactMouseEvent<SVGGElement>, id: string) => void;
  onLabelChange: (label: string) => void;
  onResizeStart: (
    event: ReactPointerEvent<SVGRectElement>,
    id: string,
    handle: ResizeHandle,
  ) => void;
}

export function CanvasElement({
  element,
  selected,
  singleSelected,
  zoom,
  colorFill,
  labelOnFill,
  onPointerDown,
  onDoubleClick,
  onLabelChange,
  onResizeStart,
}: CanvasElementProps) {
  const [editing, setEditing] = useState(false);
  const lastClickRef = useRef(0);
  // Пастельная заливка светлая в обеих темах: поверх неё текст и обводка
  // переключаются на тёмные, иначе в тёмной теме светлый --ink не читается.
  const onFillStyle: CSSProperties | undefined =
    colorFill || labelOnFill
      ? ({
          '--ink': 'var(--element-ink-on-fill)',
          '--element-stroke': 'var(--element-stroke-on-fill)',
        } as CSSProperties)
      : undefined;
  const common = {
    className: `canvas-element ${element.locked ? 'is-locked' : ''}`,
    onPointerDown: (event: ReactPointerEvent<SVGElement>) => {
      if (event.timeStamp - lastClickRef.current < 400) setEditing(true);
      lastClickRef.current = event.timeStamp;
      onPointerDown(event, element);
    },
  };
  return (
    <g
      data-element-id={element.id}
      onDoubleClick={(event) => {
        onDoubleClick(event, element.id);
        setEditing(true);
      }}
    >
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
        <g {...common} className="canvas-text-element" style={onFillStyle}>
          <rect
            x={element.x}
            y={element.y}
            width={Math.max(element.width, 80)}
            height={Math.max(element.height, 32)}
          />
          <text x={element.x} y={element.y + 24}>
            {element.label || t('tool.text')}
          </text>
        </g>
      ) : element.role === 'button' ? (
        <g {...common} style={onFillStyle}>
          <rect
            x={element.x}
            y={element.y}
            width={element.width}
            height={element.height}
            rx={6}
            className="canvas-block canvas-button"
            style={colorFill ? { fill: colorFill } : undefined}
          />
          <text
            className="canvas-button-label"
            x={element.x + element.width / 2}
            y={element.y + element.height / 2 + 5}
          >
            {element.label || t('tool.button')}
          </text>
        </g>
      ) : (
        <g {...common} style={onFillStyle}>
          <rect
            x={element.x}
            y={element.y}
            width={element.width}
            height={element.height}
            className="canvas-block"
            style={colorFill ? { fill: colorFill } : undefined}
          />
          <ClosedShapeDiagonals element={element} className="canvas-diagonal" />
          {element.label && (
            <text
              className="canvas-label"
              x={element.x + 12}
              y={element.y + 25}
            >
              {element.label}
            </text>
          )}
        </g>
      )}
      {element.comment && (
        <MessageSquareText
          className="canvas-comment-icon"
          x={
            element.x + 12 + (element.label ? element.label.length * 7 + 12 : 0)
          }
          y={element.y + 11}
          width={14}
          height={14}
        >
          <title>{element.comment}</title>
        </MessageSquareText>
      )}
      {editing && (
        <CanvasLabelEditor
          element={element}
          onSave={(label) => {
            onLabelChange(label);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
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
      {selected &&
        singleSelected &&
        !element.locked &&
        (element.type === 'line' ? (
          <>
            {[
              { x: element.x, y: element.y, handle: 'nw' as ResizeHandle },
              {
                x: element.x2 ?? element.x,
                y: element.y2 ?? element.y,
                handle: 'se' as ResizeHandle,
              },
            ].map((handle) => (
              <rect
                key={handle.handle}
                className="resize-handle"
                x={handle.x - 6 / zoom}
                y={handle.y - 6 / zoom}
                width={12 / zoom}
                height={12 / zoom}
                onPointerDown={(event) =>
                  onResizeStart(event, element.id, handle.handle)
                }
              />
            ))}
          </>
        ) : (
          handles.map((handle) => {
            const bounds = elementBounds(element);
            return (
              <rect
                key={handle.handle}
                className={`resize-handle handle-${handle.handle}`}
                x={bounds.x + bounds.width * handle.x - 5 / zoom}
                y={bounds.y + bounds.height * handle.y - 5 / zoom}
                width={10 / zoom}
                height={10 / zoom}
                onPointerDown={(event) =>
                  onResizeStart(event, element.id, handle.handle)
                }
              />
            );
          })
        ))}
    </g>
  );
}
