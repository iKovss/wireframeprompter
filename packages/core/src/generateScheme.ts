import { elementBounds } from './document';
import type {
  Density,
  LayoutDocument,
  LayoutElement,
  SchemeStyle,
} from './types';

const UP = 1;
const RIGHT = 2;
const DOWN = 4;
const LEFT = 8;

const unicodeByMask: Record<number, string> = {
  [UP | DOWN]: '│',
  [RIGHT | LEFT]: '─',
  [DOWN | RIGHT]: '┌',
  [DOWN | LEFT]: '┐',
  [UP | RIGHT]: '└',
  [UP | LEFT]: '┘',
  [UP | DOWN | RIGHT]: '├',
  [UP | DOWN | LEFT]: '┤',
  [DOWN | RIGHT | LEFT]: '┬',
  [UP | RIGHT | LEFT]: '┴',
  [UP | DOWN | RIGHT | LEFT]: '┼',
  [UP]: '│',
  [DOWN]: '│',
  [LEFT]: '─',
  [RIGHT]: '─',
};

type Cell = { mask: number; text?: string; diagonal?: boolean };

function putText(
  cells: Cell[][],
  text: string,
  col: number,
  row: number,
  maxLength: number,
) {
  if (row < 0 || row >= cells.length || maxLength <= 0) return;
  const chars = Array.from(text.trim());
  if (!chars.length) return;
  const clipped =
    chars.length > maxLength
      ? [...chars.slice(0, Math.max(1, maxLength - 1)), '…']
      : chars;
  clipped.slice(0, maxLength).forEach((char, index) => {
    const x = col + index;
    if (x >= 0 && x < cells[row].length) {
      const cell = cells[row][x];
      if (cell.mask === 0)
        cells[row][x] = { ...cell, text: char, diagonal: false };
    }
  });
}

function generateElement(
  element: LayoutElement,
  cells: Cell[][],
  toCell: (x: number, y: number) => { col: number; row: number },
) {
  const rows = cells.length;
  const cols = cells[0]?.length ?? 0;
  const setMask = (col: number, row: number, mask: number) => {
    if (col < 0 || row < 0 || col >= cols || row >= rows) return;
    const cell = cells[row][col];
    cells[row][col] = {
      ...cell,
      mask: cell.mask | mask,
      text: undefined,
      diagonal: false,
    };
  };
  const horizontal = (row: number, from: number, to: number) => {
    const start = Math.max(0, Math.min(from, to));
    const end = Math.min(cols - 1, Math.max(from, to));
    for (let col = start; col <= end; col += 1) {
      setMask(col, row, RIGHT | LEFT);
      if (col === start) setMask(col, row, RIGHT);
      if (col === end) setMask(col, row, LEFT);
    }
  };
  const vertical = (col: number, from: number, to: number) => {
    const start = Math.max(0, Math.min(from, to));
    const end = Math.min(rows - 1, Math.max(from, to));
    for (let row = start; row <= end; row += 1) {
      setMask(col, row, UP | DOWN);
      if (row === start) setMask(col, row, DOWN);
      if (row === end) setMask(col, row, UP);
    }
  };

  const diagonal = (
    start: { col: number; row: number },
    end: { col: number; row: number },
  ) => {
    const steps = Math.max(
      Math.abs(end.col - start.col),
      Math.abs(end.row - start.row),
      1,
    );
    for (let step = 0; step <= steps; step += 1) {
      const col = Math.round(
        start.col + ((end.col - start.col) * step) / steps,
      );
      const row = Math.round(
        start.row + ((end.row - start.row) * step) / steps,
      );
      if (
        col >= 0 &&
        row >= 0 &&
        col < cols &&
        row < rows &&
        cells[row][col].mask === 0
      ) {
        cells[row][col] = { mask: 0, diagonal: true };
      }
    }
  };

  if (element.type === 'line') {
    const start = toCell(element.x, element.y);
    const end = toCell(element.x2 ?? element.x, element.y2 ?? element.y);
    if (start.row === end.row) horizontal(start.row, start.col, end.col);
    else if (start.col === end.col) vertical(start.col, start.row, end.row);
    else diagonal(start, end);
    return;
  }

  const bounds = elementBounds(element);
  const topLeft = toCell(bounds.x, bounds.y);
  const bottomRight = toCell(bounds.x + bounds.width, bounds.y + bounds.height);

  if (element.type === 'text') {
    putText(cells, element.label, topLeft.col, topLeft.row, cols - topLeft.col);
    return;
  }

  const left = Math.max(0, Math.min(topLeft.col, bottomRight.col));
  const right = Math.min(cols - 1, Math.max(topLeft.col, bottomRight.col));
  const top = Math.max(0, Math.min(topLeft.row, bottomRight.row));
  const bottom = Math.min(rows - 1, Math.max(topLeft.row, bottomRight.row));
  horizontal(top, left, right);
  horizontal(bottom, left, right);
  vertical(left, top, bottom);
  vertical(right, top, bottom);
  diagonal({ col: left, row: top }, { col: right, row: bottom });
  diagonal({ col: right, row: top }, { col: left, row: bottom });

  if (element.label) {
    putText(
      cells,
      element.label,
      left + 2,
      top + 1,
      Math.max(0, right - left - 3),
    );
  }
}

export function generateScheme(
  doc: LayoutDocument,
  style: SchemeStyle = doc.settings.style,
  density: Density = doc.settings.density,
): string {
  if (!doc.elements.length) return 'Макет пуст. Добавьте элементы на холст.';
  const scale = density / 100;
  const baseColumns = Math.max(12, Math.round((doc.width / doc.gridSize) * 2));
  const baseRows = Math.max(6, Math.round(doc.height / doc.gridSize));
  const cols = Math.max(12, Math.round(baseColumns * scale));
  const rows = Math.max(6, Math.round(baseRows * scale));
  const cells: Cell[][] = Array.from({ length: rows }, () =>
    Array.from({ length: cols }, () => ({ mask: 0 })),
  );
  const toCell = (x: number, y: number) => ({
    col: Math.max(
      0,
      Math.min(cols - 1, Math.round((x / doc.width) * (cols - 1))),
    ),
    row: Math.max(
      0,
      Math.min(rows - 1, Math.round((y / doc.height) * (rows - 1))),
    ),
  });

  [...doc.elements]
    .sort((a, b) => a.z - b.z)
    .forEach((element) => generateElement(element, cells, toCell));

  return cells
    .map((row) =>
      row
        .map((cell) => {
          if (cell.text) return cell.text;
          if (cell.diagonal) return style === 'unicode' ? '•' : '*';
          if (style === 'ascii') {
            if (cell.mask & (UP | DOWN) && cell.mask & (RIGHT | LEFT))
              return '+';
            if (cell.mask & (UP | DOWN)) return '|';
            if (cell.mask & (RIGHT | LEFT)) return '-';
            return ' ';
          }
          return unicodeByMask[cell.mask] ?? ' ';
        })
        .join('')
        .trimEnd(),
    )
    .join('\n');
}
