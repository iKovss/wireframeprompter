import {
  useCallback,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from 'react';
import type { CanvasAction } from '@/components/canvasTypes';
import type {
  LayoutDocument,
  LayoutElement,
  Point,
  ResizeHandle,
  Tool,
} from '@/core';

interface ElementInteractionsOptions {
  tool: Tool;
  spacePan: boolean;
  selection: string[];
  document: LayoutDocument;
  svgRef: RefObject<SVGSVGElement | null>;
  actionRef: RefObject<CanvasAction | null>;
  lastClickRef: RefObject<{ id: string; time: number } | null>;
  onSelectionChange: (ids: string[]) => void;
  onEditLabel: (id: string) => void;
}

/** Выделение элементов, двойной клик для правки подписи, старт resize за ручки. */
export function useElementInteractions({
  tool,
  spacePan,
  selection,
  document,
  svgRef,
  actionRef,
  lastClickRef,
  onSelectionChange,
  onEditLabel,
}: ElementInteractionsOptions) {
  const toPoint = useCallback(
    (event: { clientX: number; clientY: number }): Point => {
      const svg = svgRef.current;
      if (!svg) return { x: 0, y: 0 };
      const point = svg.createSVGPoint();
      point.x = event.clientX;
      point.y = event.clientY;
      const matrix = svg.getScreenCTM()?.inverse();
      if (!matrix) return { x: 0, y: 0 };
      const transformed = point.matrixTransform(matrix);
      return { x: transformed.x, y: transformed.y };
    },
    [svgRef],
  );

  const handleElementPointerDown = useCallback(
    (event: ReactPointerEvent<SVGElement>, element: LayoutElement) => {
      if (
        tool !== 'select' ||
        spacePan ||
        (event.button !== 0 && event.pointerType === 'mouse')
      )
        return;
      event.stopPropagation();
      const lastClick = lastClickRef.current;
      if (
        lastClick?.id === element.id &&
        event.timeStamp - lastClick.time < 400
      ) {
        lastClickRef.current = null;
        actionRef.current = null;
        event.preventDefault();
        onSelectionChange([element.id]);
        onEditLabel(element.id);
        return;
      }
      lastClickRef.current = { id: element.id, time: event.timeStamp };
      const point = toPoint(event);
      let ids = selection;
      if (event.shiftKey) {
        ids = selection.includes(element.id)
          ? selection.filter((id) => id !== element.id)
          : [...selection, element.id];
      } else if (!selection.includes(element.id)) {
        ids = [element.id];
      }
      onSelectionChange(ids);
      svgRef.current?.setPointerCapture(event.pointerId);
      if (!element.locked) {
        actionRef.current = {
          kind: 'move',
          start: point,
          original: document,
          ids,
        };
      }
    },
    [
      tool,
      spacePan,
      selection,
      document,
      svgRef,
      actionRef,
      lastClickRef,
      toPoint,
      onSelectionChange,
      onEditLabel,
    ],
  );

  const handleElementDoubleClick = useCallback(
    (event: ReactMouseEvent<SVGGElement>, id: string) => {
      event.preventDefault();
      event.stopPropagation();
      actionRef.current = null;
      onSelectionChange([id]);
      onEditLabel(id);
    },
    [actionRef, onSelectionChange, onEditLabel],
  );

  const handleResizeStart = useCallback(
    (
      event: ReactPointerEvent<SVGRectElement>,
      id: string,
      handle: ResizeHandle,
    ) => {
      event.stopPropagation();
      svgRef.current?.setPointerCapture(event.pointerId);
      actionRef.current = { kind: 'resize', original: document, id, handle };
    },
    [svgRef, actionRef, document],
  );

  return {
    toPoint,
    handleElementPointerDown,
    handleElementDoubleClick,
    handleResizeStart,
  };
}
