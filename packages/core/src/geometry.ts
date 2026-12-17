import { clamp, elementBounds, snap, touchDocument } from './document';
import type {
  LayoutDocument,
  LayoutElement,
  Point,
  ResizeHandle,
} from './types';

export function distanceToSegment(
  point: Point,
  start: Point,
  end: Point,
): number {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (dx === 0 && dy === 0)
    return Math.hypot(point.x - start.x, point.y - start.y);
  const t = clamp(
    ((point.x - start.x) * dx + (point.y - start.y) * dy) / (dx * dx + dy * dy),
    0,
    1,
  );
  return Math.hypot(point.x - (start.x + t * dx), point.y - (start.y + t * dy));
}

export function hitTest(
  doc: LayoutDocument,
  point: Point,
  tolerance = 8,
): LayoutElement | undefined {
  return [...doc.elements].reverse().find((element) => {
    if (element.type === 'line') {
      return (
        distanceToSegment(
          point,
          { x: element.x, y: element.y },
          { x: element.x2 ?? element.x, y: element.y2 ?? element.y },
        ) <= tolerance
      );
    }
    if (element.type === 'text') {
      const bounds = elementBounds(element);
      return (
        point.x >= bounds.x - tolerance &&
        point.x <= bounds.x + Math.max(bounds.width, 80) + tolerance &&
        point.y >= bounds.y - tolerance &&
        point.y <= bounds.y + Math.max(bounds.height, 32) + tolerance
      );
    }
    const bounds = elementBounds(element);
    const inside =
      point.x >= bounds.x &&
      point.x <= bounds.x + bounds.width &&
      point.y >= bounds.y &&
      point.y <= bounds.y + bounds.height;
    if (!inside) return false;
    const edgeDistance = Math.min(
      Math.abs(point.x - bounds.x),
      Math.abs(point.x - bounds.x - bounds.width),
      Math.abs(point.y - bounds.y),
      Math.abs(point.y - bounds.y - bounds.height),
    );
    return edgeDistance <= tolerance || element.label.length > 0;
  });
}

export function elementsInRect(
  doc: LayoutDocument,
  start: Point,
  end: Point,
): string[] {
  const left = Math.min(start.x, end.x);
  const right = Math.max(start.x, end.x);
  const top = Math.min(start.y, end.y);
  const bottom = Math.max(start.y, end.y);
  return doc.elements
    .filter((element) => {
      const bounds = elementBounds(element);
      return (
        bounds.x >= left &&
        bounds.y >= top &&
        bounds.x + bounds.width <= right &&
        bounds.y + bounds.height <= bottom
      );
    })
    .map((element) => element.id);
}

export function resizeElement(
  element: LayoutElement,
  handle: ResizeHandle,
  point: Point,
  gridSize: number,
  snapEnabled: boolean,
  preserveAspect: boolean,
): LayoutElement {
  if (element.type === 'line') {
    const atStart = handle.includes('w') || handle === 'nw' || handle === 'sw';
    const x = snap(point.x, gridSize, snapEnabled);
    const y = snap(point.y, gridSize, snapEnabled);
    const next = atStart ? { ...element, x, y } : { ...element, x2: x, y2: y };
    return {
      ...next,
      width: Math.abs((next.x2 ?? next.x) - next.x),
      height: Math.abs((next.y2 ?? next.y) - next.y),
    };
  }

  const originalRight = element.x + element.width;
  const originalBottom = element.y + element.height;
  let left = element.x;
  let top = element.y;
  let right = originalRight;
  let bottom = originalBottom;
  const px = snap(point.x, gridSize, snapEnabled);
  const py = snap(point.y, gridSize, snapEnabled);

  if (handle.includes('w')) left = Math.min(px, right - gridSize);
  if (handle.includes('e')) right = Math.max(px, left + gridSize);
  if (handle.includes('n')) top = Math.min(py, bottom - gridSize);
  if (handle.includes('s')) bottom = Math.max(py, top + gridSize);

  let width = Math.max(gridSize, right - left);
  let height = Math.max(gridSize, bottom - top);
  if (
    preserveAspect &&
    element.height > 0 &&
    ['nw', 'ne', 'se', 'sw'].includes(handle)
  ) {
    const ratio = element.width / element.height;
    if (width / height > ratio) width = height * ratio;
    else height = width / ratio;
    if (handle.includes('w')) left = originalRight - width;
    if (handle.includes('e')) right = left + width;
    if (handle.includes('n')) top = originalBottom - height;
    if (handle.includes('s')) bottom = top + height;
  }

  return {
    ...element,
    x: left,
    y: top,
    width,
    height,
  };
}

export function resizeDocumentElement(
  doc: LayoutDocument,
  id: string,
  handle: ResizeHandle,
  point: Point,
  snapEnabled: boolean,
  preserveAspect: boolean,
): LayoutDocument {
  return touchDocument({
    ...doc,
    elements: doc.elements.map((element) =>
      element.id === id && !element.locked
        ? resizeElement(
            element,
            handle,
            point,
            doc.gridSize,
            snapEnabled,
            preserveAspect,
          )
        : element,
    ),
  });
}
