import {
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type WheelEvent,
} from 'react';
import type { ContextMenuState } from '@/components/CanvasContextMenu';
import type { CanvasAction, EditorCanvasProps } from '@/components/canvasTypes';
import { createToolElement, drawingTool } from '@/components/canvasUtils';
import { useElementInteractions } from '@/hooks/useElementInteractions';
import { useSpacePan } from '@/hooks/useSpacePan';
import {
  createElement,
  deleteElements,
  elementsInRect,
  hitTest,
  moveElements,
  nextColorKey,
  reorderElements,
  resizeDocumentElement,
  snap,
  touchDocument,
  type LayoutElement,
  type Point,
  type ResizeHandle,
  type Tool,
} from '@/core';

const drawingTools: Tool[] = ['rectangle', 'square', 'line', 'text', 'button'];

export interface CanvasGestures {
  svgRef: React.RefObject<SVGSVGElement | null>;
  pan: Point;
  marquee: { start: Point; end: Point } | null;
  contextMenu: ContextMenuState | null;
  viewBox: string;
  spacePanActive: boolean;
  handlePointerDown: (event: ReactPointerEvent<SVGSVGElement>) => void;
  handlePointerMove: (event: ReactPointerEvent<SVGSVGElement>) => void;
  handlePointerUp: (event: ReactPointerEvent<SVGSVGElement>) => void;
  handleContextMenu: (event: ReactMouseEvent<SVGSVGElement>) => void;
  handleWheel: (event: WheelEvent<SVGSVGElement>) => void;
  closeContextMenu: () => void;
  handleContextLockChange: (id: string, locked: boolean) => void;
  handleContextLayerChange: (
    id: string,
    direction: 'front' | 'back' | 'forward' | 'backward',
  ) => void;
  handleContextDelete: (id: string) => void;
  handleElementPointerDown: (
    event: ReactPointerEvent<SVGElement>,
    element: LayoutElement,
  ) => void;
  handleElementDoubleClick: (
    event: ReactMouseEvent<SVGGElement>,
    id: string,
  ) => void;
  handleResizeStart: (
    event: ReactPointerEvent<SVGRectElement>,
    id: string,
    handle: ResizeHandle,
  ) => void;
}

export function useCanvasGestures({
  document,
  selection,
  tool,
  zoom,
  prefs,
  onSelectionChange,
  onChange,
  onFinishTransient,
  onZoomChange,
  onCursorChange,
  onEditLabel,
  onToolChange,
}: EditorCanvasProps): CanvasGestures {
  const svgRef = useRef<SVGSVGElement>(null);
  const actionRef = useRef<CanvasAction | null>(null);
  const lastClickRef = useRef<{ id: string; time: number } | null>(null);
  const [pan, setPan] = useState<Point>({
    x: document.width / 2,
    y: document.height / 2,
  });
  const [marquee, setMarquee] = useState<{ start: Point; end: Point } | null>(
    null,
  );
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const spacePan = useSpacePan();
  const {
    toPoint,
    handleElementPointerDown,
    handleElementDoubleClick,
    handleResizeStart,
  } = useElementInteractions({
    tool,
    spacePan,
    selection,
    document,
    svgRef,
    actionRef,
    lastClickRef,
    onSelectionChange,
    onEditLabel,
  });

  useEffect(() => {
    const cancel = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !actionRef.current) return;
      const action = actionRef.current;
      if (action.kind !== 'pan') onChange(action.original, true);
      if (
        action.kind === 'draw' ||
        action.kind === 'move' ||
        action.kind === 'resize'
      ) {
        onFinishTransient(action.original);
      }
      setMarquee(null);
      actionRef.current = null;
    };
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [onChange, onFinishTransient]);

  const viewWidth = document.width / zoom;
  const viewHeight = document.height / zoom;
  const viewBox = `${pan.x - viewWidth / 2} ${pan.y - viewHeight / 2} ${viewWidth} ${viewHeight}`;

  const startDrawing = (point: Point, altKey: boolean) => {
    const element = createElement(
      drawingTool(tool, altKey),
      point,
      point,
      document.elements.length,
      document.gridSize,
      !altKey,
    );
    element.colorKey = nextColorKey(document);
    actionRef.current = {
      kind: 'draw',
      start: point,
      original: document,
      id: element.id,
      square: tool === 'rectangle' && altKey,
    };
    onChange({ ...document, elements: [...document.elements, element] }, true);
    onSelectionChange([element.id]);
  };

  const handlePointerDown = (event: ReactPointerEvent<SVGSVGElement>) => {
    if (contextMenu) setContextMenu(null);
    if (event.button === 2 && event.pointerType === 'mouse') {
      event.preventDefault();
      return;
    }
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    const point = toPoint(event);
    svgRef.current?.setPointerCapture(event.pointerId);
    onCursorChange(point);

    if (tool === 'pan' || spacePan || event.button === 1 || event.shiftKey) {
      if (tool === 'pan' || spacePan || event.button === 1) {
        actionRef.current = { kind: 'pan', start: point, pan };
        return;
      }
    }

    if (['rectangle', 'line'].includes(tool)) {
      startDrawing(point, event.altKey);
      return;
    }

    if (tool === 'button' || tool === 'text') {
      const { element, editLabel } = createToolElement(
        tool,
        point,
        document,
        event.altKey,
      );
      onChange({ ...document, elements: [...document.elements, element] });
      onSelectionChange([element.id]);
      if (editLabel) onEditLabel(element.id);
      return;
    }

    actionRef.current = { kind: 'marquee', start: point, original: document };
    setMarquee({ start: point, end: point });
    if (!event.shiftKey) onSelectionChange([]);
  };

  const handlePointerMove = (event: ReactPointerEvent<SVGSVGElement>) => {
    const point = toPoint(event);
    onCursorChange(point);
    const action = actionRef.current;
    if (!action) return;

    if (action.kind === 'pan') {
      setPan({
        x: action.pan.x - (point.x - action.start.x),
        y: action.pan.y - (point.y - action.start.y),
      });
      return;
    }
    if (action.kind === 'marquee') {
      setMarquee({ start: action.start, end: point });
      return;
    }
    if (action.kind === 'draw') {
      const square = action.square || (tool === 'rectangle' && event.altKey);
      if (square && !action.square) action.square = true;
      const created = createElement(
        drawingTool(tool, square),
        action.start,
        point,
        action.original.elements.length,
        document.gridSize,
        !square,
      );
      created.id = action.id;
      created.colorKey = action.original.elements.find(
        (item) => item.id === action.id,
      )?.colorKey;
      onChange(
        {
          ...action.original,
          elements: [...action.original.elements, created],
        },
        true,
      );
      return;
    }
    if (action.kind === 'move') {
      const dx = snap(
        point.x - action.start.x,
        document.gridSize,
        !event.altKey,
      );
      const dy = snap(
        point.y - action.start.y,
        document.gridSize,
        !event.altKey,
      );
      onChange(moveElements(action.original, action.ids, dx, dy), true);
      return;
    }
    onChange(
      resizeDocumentElement(
        action.original,
        action.id,
        action.handle,
        point,
        !event.altKey,
        event.shiftKey ||
          action.original.elements.find((item) => item.id === action.id)
            ?.type === 'square',
      ),
      true,
    );
  };

  const handleContextMenu = (event: ReactMouseEvent<SVGSVGElement>) => {
    event.preventDefault();
    setContextMenu(null);
    if (drawingTools.includes(tool)) {
      setContextMenu({ kind: 'tool', x: event.clientX, y: event.clientY });
      return;
    }
    const hit = hitTest(document, toPoint(event), 8 / zoom);
    if (!hit) return;
    onSelectionChange([hit.id]);
    setContextMenu({
      kind: 'object',
      x: event.clientX,
      y: event.clientY,
      element: hit,
    });
  };

  const handlePointerUp = (event: ReactPointerEvent<SVGSVGElement>) => {
    const action = actionRef.current;
    if (!action) return;
    if (action.kind === 'marquee') {
      const ids = elementsInRect(document, action.start, toPoint(event));
      onSelectionChange(
        event.shiftKey ? [...new Set([...selection, ...ids])] : ids,
      );
      setMarquee(null);
    } else if (action.kind === 'draw') {
      const element = document.elements.find((item) => item.id === action.id);
      const tooSmall =
        element &&
        element.width < document.gridSize / 2 &&
        element.height < document.gridSize / 2;
      if (tooSmall) {
        onChange(action.original, true);
        onSelectionChange([]);
      } else if (prefs.autoSelectTool) {
        onToolChange('select');
      }
      onFinishTransient(action.original);
    } else if (action.kind === 'move' || action.kind === 'resize') {
      onFinishTransient(action.original);
    }
    actionRef.current = null;
  };

  const handleWheel = (event: WheelEvent<SVGSVGElement>) => {
    if (!event.ctrlKey && !event.metaKey) return;
    event.preventDefault();
    onZoomChange(
      Math.min(3, Math.max(0.35, zoom + (event.deltaY < 0 ? 0.1 : -0.1))),
    );
  };

  const handleContextLockChange = (id: string, locked: boolean) => {
    onChange(
      touchDocument({
        ...document,
        elements: document.elements.map((element) =>
          element.id === id ? { ...element, locked } : element,
        ),
      }),
    );
    onSelectionChange([id]);
  };
  const handleContextLayerChange = (
    id: string,
    direction: 'front' | 'back' | 'forward' | 'backward',
  ) => {
    onChange(reorderElements(document, [id], direction));
    onSelectionChange([id]);
  };
  const handleContextDelete = (id: string) => {
    onChange(deleteElements(document, [id]));
    onSelectionChange([]);
  };

  return {
    svgRef,
    pan,
    marquee,
    contextMenu,
    viewBox,
    spacePanActive: spacePan,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleContextMenu,
    handleWheel,
    closeContextMenu: () => setContextMenu(null),
    handleContextLockChange,
    handleContextLayerChange,
    handleContextDelete,
    handleElementPointerDown,
    handleElementDoubleClick,
    handleResizeStart,
  };
}
