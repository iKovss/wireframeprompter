import {
  DOCUMENT_FORMAT,
  DOCUMENT_VERSION,
  PASTEL_PALETTE,
  type LayoutDocument,
  type LayoutElement,
  type ElementType,
  type Point,
  type PromptLanguage,
} from './types';

let sequence = 0;

export function createId(prefix = 'item'): string {
  sequence = (sequence + 1) % 1_000_000;
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${sequence.toString(36)}-${random}`;
}

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

export function snap(value: number, gridSize: number, enabled = true): number {
  return enabled
    ? Math.round(value / gridSize) * gridSize
    : Math.round(value * 100) / 100;
}

export interface DocumentOptions {
  width?: number;
  height?: number;
  gridSize?: number;
}

export function createDocument(
  name = 'Новый макет',
  options?: DocumentOptions,
): LayoutDocument {
  const now = new Date().toISOString();
  return {
    format: DOCUMENT_FORMAT,
    version: DOCUMENT_VERSION,
    id: createId('layout'),
    name,
    width: options?.width ?? 1920,
    height: options?.height ?? 1080,
    gridSize: options?.gridSize ?? 20,
    showGrid: true,
    elements: [],
    settings: {
      style: 'unicode',
      density: 75,
      language: 'ru',
      target: 'HTML + CSS',
      responsive: true,
      includeDimensions: true,
      instructions: '',
    },
    createdAt: now,
    updatedAt: now,
  };
}

/** Следующий индекс пастельной палитры для цветовой идентификации блоков. */
export function nextColorKey(document: LayoutDocument): number {
  return (
    document.elements.filter((element) => element.colorKey !== undefined)
      .length % PASTEL_PALETTE.length
  );
}

export function createElement(
  type: ElementType,
  start: Point,
  end: Point,
  z: number,
  gridSize: number,
  snapEnabled = true,
): LayoutElement {
  let x2 = snap(end.x, gridSize, snapEnabled);
  let y2 = snap(end.y, gridSize, snapEnabled);
  const x1 = snap(start.x, gridSize, snapEnabled);
  const y1 = snap(start.y, gridSize, snapEnabled);

  if (type === 'square') {
    const size = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
    x2 = x1 + Math.sign(x2 - x1 || 1) * size;
    y2 = y1 + Math.sign(y2 - y1 || 1) * size;
  }

  if (type === 'line') {
    return {
      id: createId('line'),
      type,
      x: x1,
      y: y1,
      x2,
      y2,
      width: Math.abs(x2 - x1),
      height: Math.abs(y2 - y1),
      label: '',
      z,
      locked: false,
    };
  }

  const x = Math.min(x1, x2);
  const y = Math.min(y1, y2);
  return {
    id: createId(type),
    type,
    x,
    y,
    width: Math.abs(x2 - x1),
    height: Math.abs(y2 - y1),
    label: type === 'text' ? 'Новая метка' : '',
    z,
    locked: false,
  };
}

export function createExample(language: PromptLanguage = 'ru'): LayoutDocument {
  const ru = language === 'ru';
  const doc = createDocument(ru ? 'Новостной портал' : 'News portal');
  doc.width = 960;
  doc.height = 640;
  const blocks: Array<[ElementType, number, number, number, number, string]> =
    ru
      ? [
          ['rectangle', 0, 0, 960, 80, 'Шапка · логотип и навигация'],
          ['rectangle', 0, 80, 220, 480, 'Боковое меню'],
          [
            'rectangle',
            220,
            80,
            740,
            480,
            'Центральная область · список новостей',
          ],
          ['rectangle', 0, 560, 960, 80, 'Подвал · копирайт'],
          ['text', 260, 120, 280, 40, 'Заголовок страницы'],
          ['rectangle', 260, 180, 660, 100, 'Карточка новости'],
          ['rectangle', 260, 300, 660, 100, 'Карточка новости'],
          ['rectangle', 260, 420, 660, 100, 'Карточка новости'],
        ]
      : [
          ['rectangle', 0, 0, 960, 80, 'Header · logo and navigation'],
          ['rectangle', 0, 80, 220, 480, 'Sidebar menu'],
          ['rectangle', 220, 80, 740, 480, 'Main area · news list'],
          ['rectangle', 0, 560, 960, 80, 'Footer · copyright'],
          ['text', 260, 120, 280, 40, 'Page heading'],
          ['rectangle', 260, 180, 660, 100, 'News card'],
          ['rectangle', 260, 300, 660, 100, 'News card'],
          ['rectangle', 260, 420, 660, 100, 'News card'],
        ];
  doc.elements = blocks.map(([type, x, y, width, height, label], index) => ({
    id: `example-${index + 1}`,
    type,
    x,
    y,
    width,
    height,
    label,
    z: index,
    locked: false,
  }));
  return doc;
}

export function touchDocument(doc: LayoutDocument): LayoutDocument {
  return { ...doc, updatedAt: new Date().toISOString() };
}

export function updateElements(
  doc: LayoutDocument,
  ids: string[],
  updater: (element: LayoutElement) => LayoutElement,
): LayoutDocument {
  const selected = new Set(ids);
  return touchDocument({
    ...doc,
    elements: doc.elements.map((element) =>
      selected.has(element.id) && !element.locked ? updater(element) : element,
    ),
  });
}

export function moveElements(
  doc: LayoutDocument,
  ids: string[],
  dx: number,
  dy: number,
): LayoutDocument {
  return updateElements(doc, ids, (element) => ({
    ...element,
    x: element.x + dx,
    y: element.y + dy,
    ...(element.type === 'line'
      ? {
          x2: (element.x2 ?? element.x) + dx,
          y2: (element.y2 ?? element.y) + dy,
        }
      : {}),
  }));
}

export function deleteElements(
  doc: LayoutDocument,
  ids: string[],
): LayoutDocument {
  const selected = new Set(ids);
  return touchDocument({
    ...doc,
    elements: doc.elements.filter(
      (element) => !selected.has(element.id) || element.locked,
    ),
  });
}

export function duplicateElements(
  doc: LayoutDocument,
  ids: string[],
): {
  document: LayoutDocument;
  ids: string[];
} {
  const selected = new Set(ids);
  const copies = doc.elements
    .filter((element) => selected.has(element.id) && !element.locked)
    .map((element, index) => ({
      ...element,
      id: createId(element.type),
      x: element.x + doc.gridSize,
      y: element.y + doc.gridSize,
      ...(element.type === 'line'
        ? {
            x2: (element.x2 ?? element.x) + doc.gridSize,
            y2: (element.y2 ?? element.y) + doc.gridSize,
          }
        : {}),
      z: doc.elements.length + index,
    }));
  return {
    document: touchDocument({ ...doc, elements: [...doc.elements, ...copies] }),
    ids: copies.map((element) => element.id),
  };
}

export function reorderElements(
  doc: LayoutDocument,
  ids: string[],
  direction: 'front' | 'back' | 'forward' | 'backward',
): LayoutDocument {
  const selected = new Set(ids);
  let elements = [...doc.elements];
  const chosen = elements.filter((element) => selected.has(element.id));
  const rest = elements.filter((element) => !selected.has(element.id));
  if (direction === 'front') elements = [...rest, ...chosen];
  else if (direction === 'back') elements = [...chosen, ...rest];
  else if (direction === 'forward') {
    for (let i = elements.length - 2; i >= 0; i -= 1) {
      if (selected.has(elements[i].id) && !selected.has(elements[i + 1].id)) {
        [elements[i], elements[i + 1]] = [elements[i + 1], elements[i]];
      }
    }
  } else {
    for (let i = 1; i < elements.length; i += 1) {
      if (selected.has(elements[i].id) && !selected.has(elements[i - 1].id)) {
        [elements[i], elements[i - 1]] = [elements[i - 1], elements[i]];
      }
    }
  }
  return touchDocument({
    ...doc,
    elements: elements.map((element, z) => ({ ...element, z })),
  });
}

export function elementBounds(element: LayoutElement) {
  if (element.type === 'line') {
    const x2 = element.x2 ?? element.x + element.width;
    const y2 = element.y2 ?? element.y + element.height;
    return {
      x: Math.min(element.x, x2),
      y: Math.min(element.y, y2),
      width: Math.abs(x2 - element.x),
      height: Math.abs(y2 - element.y),
    };
  }
  return {
    x: element.x,
    y: element.y,
    width: element.width,
    height: element.height,
  };
}
