import { describe, expect, it } from 'vitest';
import {
  clamp,
  createDocument,
  createElement,
  deleteElements,
  duplicateElements,
  elementBounds,
  moveElements,
  nextColorKey,
  reorderElements,
  snap,
  touchDocument,
  type LayoutElement,
} from './index';

function rect(x: number, y: number, width: number, height: number, z = 0) {
  return {
    id: `rect-${z}`,
    type: 'rectangle' as const,
    x,
    y,
    width,
    height,
    label: '',
    z,
    locked: false,
  };
}

describe('snap и clamp', () => {
  it('привязывает к сетке и округляет без неё', () => {
    expect(snap(37, 20)).toBe(40);
    expect(snap(29, 20)).toBe(20);
    expect(snap(37.337, 20, false)).toBe(37.34);
    expect(snap(37, 0, false)).toBe(37);
  });

  it('ограничивает значение диапазоном', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
  });
});

describe('createElement', () => {
  it('нормализует прямоугольник, нарисованный справа-налево снизу-вверх', () => {
    const element = createElement(
      'rectangle',
      { x: 100, y: 80 },
      { x: 20, y: 40 },
      0,
      20,
    );
    expect(element).toMatchObject({ x: 20, y: 40, width: 80, height: 40 });
  });

  it('квадрат сохраняет знак направления и размер по большей оси', () => {
    const element = createElement(
      'square',
      { x: 100, y: 100 },
      { x: 40, y: 60 },
      0,
      20,
    );
    expect(element.width).toBe(element.height);
    expect(element.x).toBe(40);
    expect(element.width).toBe(60);
  });

  it('текст получает подпись по умолчанию, линия — пустую', () => {
    const text = createElement('text', { x: 0, y: 0 }, { x: 40, y: 20 }, 0, 20);
    expect(text.label).toBe('Новая метка');
    const line = createElement('line', { x: 0, y: 0 }, { x: 40, y: 20 }, 0, 20);
    expect(line.label).toBe('');
  });
});

describe('операции с заблокированными элементами', () => {
  it('перемещение и удаление пропускают locked', () => {
    const doc = createDocument();
    const free = rect(0, 0, 100, 100);
    const locked: LayoutElement = {
      ...rect(200, 0, 100, 100, 1),
      locked: true,
    };
    doc.elements = [free, locked];

    const moved = moveElements(doc, [free.id, locked.id], 50, 50);
    expect(moved.elements[0]).toMatchObject({ x: 50, y: 50 });
    expect(moved.elements[1]).toMatchObject({ x: 200, y: 0 });

    const removed = deleteElements(doc, [free.id, locked.id]);
    expect(removed.elements.map((element) => element.id)).toEqual([locked.id]);
  });

  it('перемещение линии сдвигает обе точки', () => {
    let doc = createDocument();
    const line = createElement(
      'line',
      { x: 0, y: 0 },
      { x: 100, y: 60 },
      0,
      20,
    );
    doc.elements = [line];
    doc = moveElements(doc, [line.id], 10, 20);
    expect(doc.elements[0]).toMatchObject({ x: 10, y: 20, x2: 110, y2: 80 });
  });

  it('дублирование сдвигает копию на шаг сетки и переносит концы линии', () => {
    const doc = createDocument('Копия', { gridSize: 20 });
    const line = createElement(
      'line',
      { x: 0, y: 0 },
      { x: 100, y: 60 },
      0,
      20,
    );
    const locked: LayoutElement = { ...rect(0, 200, 50, 50, 1), locked: true };
    doc.elements = [line, locked];

    const result = duplicateElements(doc, [line.id, locked.id]);
    expect(result.ids).toHaveLength(1);
    const copy = result.document.elements.find(
      (element) => element.id === result.ids[0],
    );
    expect(copy).toMatchObject({ x: 20, y: 20, x2: 120, y2: 80, z: 2 });
    expect(copy?.id).not.toBe(line.id);
    expect(result.document.elements).toHaveLength(3);
  });
});

describe('reorderElements', () => {
  it('front/back переставляют группу целиком и перенумеровывают z', () => {
    const doc = createDocument();
    doc.elements = [
      rect(0, 0, 10, 10, 0),
      rect(0, 20, 10, 10, 1),
      rect(0, 40, 10, 10, 2),
    ];
    const ids = [doc.elements[0].id, doc.elements[1].id];

    const front = reorderElements(doc, ids, 'front');
    expect(front.elements.map((element) => element.id)).toEqual([
      doc.elements[2].id,
      ...ids,
    ]);
    expect(front.elements.map((element) => element.z)).toEqual([0, 1, 2]);

    const back = reorderElements(doc, ids, 'back');
    expect(back.elements.map((element) => element.id)).toEqual([
      ...ids,
      doc.elements[2].id,
    ]);
  });

  it('forward/backward меняют местами только с соседями вне выделения', () => {
    const doc = createDocument();
    const a = rect(0, 0, 10, 10, 0);
    const b = rect(0, 20, 10, 10, 1);
    const c = rect(0, 40, 10, 10, 2);
    doc.elements = [a, b, c];

    const forward = reorderElements(doc, [a.id], 'forward');
    expect(forward.elements.map((element) => element.id)).toEqual([
      b.id,
      a.id,
      c.id,
    ]);
    const backward = reorderElements(doc, [c.id], 'backward');
    expect(backward.elements.map((element) => element.id)).toEqual([
      a.id,
      c.id,
      b.id,
    ]);
    const group = reorderElements(doc, [a.id, b.id], 'forward');
    expect(group.elements.map((element) => element.id)).toEqual([
      c.id,
      a.id,
      b.id,
    ]);
  });
});

describe('touchDocument и elementBounds', () => {
  it('обновляет updatedAt, сохраняя остальные поля', () => {
    const doc = createDocument();
    const touched = touchDocument(doc);
    expect(touched.updatedAt >= doc.updatedAt).toBe(true);
    expect(touched.id).toBe(doc.id);
    expect(touched.elements).toBe(doc.elements);
  });

  it('bounds линии учитывает обратное направление', () => {
    const line: LayoutElement = {
      id: 'line-1',
      type: 'line',
      x: 100,
      y: 60,
      x2: 20,
      y2: 10,
      width: 80,
      height: 50,
      label: '',
      z: 0,
      locked: false,
    };
    expect(elementBounds(line)).toEqual({
      x: 20,
      y: 10,
      width: 80,
      height: 50,
    });
    const block = rect(5, 6, 70, 30);
    expect(elementBounds(block)).toEqual({ x: 5, y: 6, width: 70, height: 30 });
  });

  it('bounds линии без x2/y2 использует width/height', () => {
    const line: LayoutElement = {
      id: 'line-2',
      type: 'line',
      x: 10,
      y: 10,
      width: 40,
      height: 20,
      label: '',
      z: 0,
      locked: false,
    };
    expect(elementBounds(line)).toEqual({
      x: 10,
      y: 10,
      width: 40,
      height: 20,
    });
  });
});

describe('nextColorKey', () => {
  it('учитывает только элементы с назначенным ключом', () => {
    const doc = createDocument();
    doc.elements = [rect(0, 0, 10, 10)];
    expect(nextColorKey(doc)).toBe(0);
    doc.elements[0].colorKey = 0;
    doc.elements.push({ ...rect(0, 20, 10, 10, 1), colorKey: 2 });
    expect(nextColorKey(doc)).toBe(2);
  });
});
