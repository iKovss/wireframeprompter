import {
  elementBounds,
  generateScheme,
  type LayoutDocument,
  type LayoutElement,
} from '@/core';

export interface SchemeHighlight {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export function selectedSchemeBounds(
  document: LayoutDocument,
  element: LayoutElement,
): SchemeHighlight {
  const bounds = elementBounds(element);
  const cols = Math.max(
    12,
    Math.round((document.width / document.gridSize) * 2),
  );
  const rows = Math.max(6, Math.round(document.height / document.gridSize));
  const cell = (x: number, y: number) => ({
    col: Math.max(
      0,
      Math.min(cols - 1, Math.round((x / document.width) * (cols - 1))),
    ),
    row: Math.max(
      0,
      Math.min(rows - 1, Math.round((y / document.height) * (rows - 1))),
    ),
  });
  const start = cell(bounds.x, bounds.y);
  const end = cell(bounds.x + bounds.width, bounds.y + bounds.height);
  return { left: start.col, right: end.col, top: start.row, bottom: end.row };
}

export function inspectorScheme(document: LayoutDocument): string {
  return generateScheme(
    {
      ...document,
      elements: document.elements.map((item) => ({ ...item, label: '' })),
    },
    document.settings.style,
    100,
  );
}
