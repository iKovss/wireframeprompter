import { describe, expect, it } from 'vitest';
import {
  createDocument,
  createElement,
  distanceToSegment,
  elementsInRect,
  hitTest,
  resizeDocumentElement,
  resizeElement,
  type LayoutElement,
} from './index';

function docWith(elements: LayoutElement[]) {
  const doc = createDocument('Геометрия');
  doc.elements = elements;
  return doc;
}

function block(
  id: string,
  x: number,
  y: number,
  width: number,
  height: number,
  extra: Partial<LayoutElement> = {},
): LayoutElement {
  return {
    id,
    type: 'rectangle',
    x,
    y,
    width,
    height,
    label: '',
    z: 0,
    locked: false,
    ...extra,
  };
}

describe('distanceToSegment', () => {
  it('считает расстояние до отрезка с проекцией на концы', () => {
    const start = { x: 0, y: 0 };
    const end = { x: 100, y: 0 };
    expect(distanceToSegment({ x: 50, y: 30 }, start, end)).toBe(30);
    expect(distanceToSegment({ x: -40, y: 30 }, start, end)).toBe(50);
    expect(distanceToSegment({ x: 140, y: 30 }, start, end)).toBe(50);
  });

  it('вырожденный отрезок ведёт себя как точка', () => {
    expect(
      distanceToSegment({ x: 3, y: 4 }, { x: 0, y: 0 }, { x: 0, y: 0 }),
    ).toBe(5);
  });
});

describe('hitTest', () => {
  it('находит блок по краю с допуском и пропускает середину без подписи', () => {
    const doc = docWith([block('a', 0, 0, 100, 100)]);
    expect(hitTest(doc, { x: 99, y: 50 }, 8)?.id).toBe('a');
    expect(hitTest(doc, { x: 50, y: 50 }, 8)).toBeUndefined();
    expect(hitTest(doc, { x: 120, y: 50 }, 8)).toBeUndefined();
  });

  it('середину с подписью и линию по сегменту считает попаданием', () => {
    const labeled = block('a', 0, 0, 100, 100, { label: 'Шапка' });
    const line = createElement('line', { x: 0, y: 0 }, { x: 200, y: 0 }, 1, 20);
    const doc = docWith([labeled, line]);
    expect(hitTest(doc, { x: 50, y: 50 }, 4)?.id).toBe('a');
    expect(hitTest(doc, { x: 100, y: 6 }, 8)?.id).toBe(line.id);
  });

  it('текст имеет минимальную зону ширины и высоты', () => {
    const text: LayoutElement = {
      id: 't',
      type: 'text',
      x: 0,
      y: 0,
      width: 10,
      height: 5,
      label: 'Метка',
      z: 0,
      locked: false,
    };
    const doc = docWith([text]);
    expect(hitTest(doc, { x: 70, y: 20 }, 4)?.id).toBe('t');
    expect(hitTest(doc, { x: 95, y: 20 }, 4)).toBeUndefined();
  });

  it('возвращает верхний по z элемент при перекрытии', () => {
    const doc = docWith([
      block('bottom', 0, 0, 100, 100, { z: 0 }),
      block('top', 20, 20, 100, 100, { z: 1 }),
    ]);
    expect(hitTest(doc, { x: 25, y: 25 }, 8)?.id).toBe('top');
    expect(hitTest(doc, { x: 5, y: 5 }, 8)?.id).toBe('bottom');
  });
});

describe('elementsInRect', () => {
  it('выбирает только полностью попавшие в рамку элементы', () => {
    const doc = docWith([
      block('inside', 10, 10, 50, 50),
      block('partial', 40, 40, 100, 100),
      block('outside', 500, 500, 50, 50),
    ]);
    expect(elementsInRect(doc, { x: 0, y: 0 }, { x: 120, y: 120 })).toEqual([
      'inside',
    ]);
    expect(elementsInRect(doc, { x: 0, y: 0 }, { x: 600, y: 600 })).toEqual([
      'inside',
      'partial',
      'outside',
    ]);
  });

  it('рамка с обратным направлением работает так же', () => {
    const doc = docWith([block('a', 10, 10, 50, 50)]);
    expect(elementsInRect(doc, { x: 200, y: 200 }, { x: 0, y: 0 })).toEqual([
      'a',
    ]);
  });

  it('рамка по границе линии учитывает обе точки', () => {
    const line = createElement(
      'line',
      { x: 100, y: 60 },
      { x: 20, y: 10 },
      0,
      20,
    );
    const doc = docWith([line]);
    expect(elementsInRect(doc, { x: 0, y: 0 }, { x: 120, y: 80 })).toEqual([
      line.id,
    ]);
    expect(elementsInRect(doc, { x: 0, y: 0 }, { x: 50, y: 80 })).toEqual([]);
  });
});

describe('resizeElement', () => {
  it('не даёт схлопнуться меньше шага сетки', () => {
    const element = block('a', 0, 0, 100, 100);
    const resized = resizeElement(
      element,
      'e',
      { x: 5, y: 50 },
      20,
      true,
      false,
    );
    expect(resized.width).toBe(20);
    const narrow = resizeElement(
      element,
      'w',
      { x: 500, y: 50 },
      20,
      true,
      false,
    );
    expect(narrow.x).toBe(80);
    expect(narrow.width).toBe(20);
    expect(narrow.x + narrow.width).toBe(100);
  });

  it('resize линии двигает ближайший конец по ручкам', () => {
    const line = createElement(
      'line',
      { x: 0, y: 0 },
      { x: 100, y: 60 },
      0,
      20,
    );
    const movedStart = resizeElement(
      line,
      'nw',
      { x: 40, y: 20 },
      20,
      true,
      false,
    );
    expect(movedStart).toMatchObject({ x: 40, y: 20, x2: 100, y2: 60 });
    const movedEnd = resizeElement(
      line,
      'se',
      { x: 140, y: 80 },
      20,
      true,
      false,
    );
    expect(movedEnd).toMatchObject({ x: 0, y: 0, x2: 140, y2: 80 });
    expect(movedEnd.width).toBe(140);
    expect(movedEnd.height).toBe(80);
  });

  it('сохраняет пропорции на угловых ручках', () => {
    const element = block('a', 0, 0, 200, 100);
    const resized = resizeElement(
      element,
      'se',
      { x: 300, y: 300 },
      20,
      false,
      true,
    );
    expect(resized.width / resized.height).toBeCloseTo(2);
    expect(resized.width).toBe(300);
    const west = resizeElement(
      element,
      'sw',
      { x: -100, y: 300 },
      20,
      false,
      true,
    );
    expect(west.width / west.height).toBeCloseTo(2);
    expect(west.x).toBe(200 - west.width);
  });

  it('resizeDocumentElement пропускает заблокированные элементы', () => {
    const locked = block('locked', 0, 0, 100, 100, { locked: true });
    const doc = docWith([locked]);
    const resized = resizeDocumentElement(
      doc,
      'locked',
      'se',
      { x: 500, y: 500 },
      true,
      false,
    );
    expect(resized.elements[0]).toMatchObject({ width: 100, height: 100 });
    const free = docWith([block('free', 0, 0, 100, 100)]);
    const changed = resizeDocumentElement(
      free,
      'free',
      'se',
      { x: 220, y: 180 },
      true,
      false,
    );
    expect(changed.elements[0]).toMatchObject({ width: 220, height: 180 });
    expect(changed.updatedAt >= free.updatedAt).toBe(true);
  });
});
