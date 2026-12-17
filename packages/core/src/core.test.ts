import { describe, expect, it } from 'vitest';
import {
  createDocument,
  createElement,
  createExample,
  deleteElements,
  duplicateElements,
  generateLayoutJson,
  generatePrompt,
  generateScheme,
  moveElements,
  nextColorKey,
  parseDocument,
  pastelFill,
  PASTEL_PALETTE,
  reorderElements,
  resizeElement,
  serializeDocument,
  type Density,
} from './index';

describe('документ и операции', () => {
  it('создаёт прямоугольник, квадрат и линию с привязкой', () => {
    const rect = createElement(
      'rectangle',
      { x: 3, y: 7 },
      { x: 103, y: 87 },
      0,
      20,
    );
    expect(rect).toMatchObject({ x: 0, y: 0, width: 100, height: 80 });
    const square = createElement(
      'square',
      { x: 0, y: 0 },
      { x: 90, y: 45 },
      1,
      10,
    );
    expect(square.width).toBe(square.height);
    const line = createElement(
      'line',
      { x: 0, y: 0 },
      { x: 100, y: 60 },
      2,
      10,
    );
    expect(line).toMatchObject({ x2: 100, y2: 60, width: 100, height: 60 });
  });

  it('перемещает, дублирует, меняет порядок и удаляет', () => {
    let doc = createExample();
    const first = doc.elements[0];
    doc = moveElements(doc, [first.id], 20, 40);
    expect(doc.elements[0].x).toBe(first.x + 20);
    expect(doc.elements[0].y).toBe(first.y + 40);
    const duplicated = duplicateElements(doc, [first.id]);
    expect(duplicated.document.elements).toHaveLength(doc.elements.length + 1);
    doc = reorderElements(duplicated.document, duplicated.ids, 'back');
    expect(doc.elements[0].id).toBe(duplicated.ids[0]);
    doc = deleteElements(doc, duplicated.ids);
    expect(
      doc.elements.some((element) => element.id === duplicated.ids[0]),
    ).toBe(false);
  });

  it('сохраняет пропорции при resize', () => {
    const square = createElement(
      'square',
      { x: 0, y: 0 },
      { x: 100, y: 100 },
      0,
      10,
    );
    const resized = resizeElement(
      square,
      'se',
      { x: 180, y: 90 },
      10,
      true,
      true,
    );
    expect(resized.width).toBe(resized.height);
  });
});

describe('генераторы', () => {
  it('детерминированно создаёт Unicode и ASCII', () => {
    const doc = createExample();
    expect(generateScheme(doc, 'unicode', 75)).toBe(
      generateScheme(doc, 'unicode', 75),
    );
    expect(generateScheme(doc, 'unicode', 75)).toMatch(/[┌┐└┘│─]/);
    expect(generateScheme(doc, 'ascii', 75)).toMatch(/[+|]/);
    expect(generateScheme(doc, 'ascii', 75)).not.toMatch(/[┌┐└┘]/);
  });

  it('показывает диагонали в схеме, но не экспортирует их как требование', () => {
    const doc = createDocument('Диагонали');
    doc.elements = [
      createElement('rectangle', { x: 0, y: 0 }, { x: 480, y: 320 }, 0, 20),
    ];
    expect(generateScheme(doc, 'unicode', 75)).toContain('•');
    expect(generateScheme(doc, 'ascii', 75)).toContain('*');
    expect(
      JSON.parse(generateLayoutJson(doc)).elements[0].diagonals,
    ).toBeUndefined();
  });

  it('уменьшает схему вместе с плотностью', () => {
    const doc = createExample();
    const sizes = ([100, 75, 50, 35, 25] as Density[]).map(
      (density) =>
        generateScheme(doc, 'unicode', density).split('\n')[0].length,
    );
    expect(sizes).toEqual([...sizes].sort((a, b) => b - a));
  });

  it('создаёт JSON реализации с геометрией, ролью и комментарием', () => {
    const doc = createDocument('Тест');
    const element = createElement(
      'rectangle',
      { x: 0, y: 0 },
      { x: 480, y: 320 },
      0,
      20,
    );
    element.comment = 'Показывать после загрузки данных.';
    element.role = 'main';
    doc.elements = [element];
    const json = JSON.parse(generateLayoutJson(doc));
    expect(json.format).toBe('wfp-layout');
    expect(json.document.viewport).toEqual({ width: 1920, height: 1080 });
    expect(json.elements[0]).toMatchObject({
      bounds: { x: 0, y: 0, width: 480, height: 320 },
      role: 'main',
      zIndex: 0,
      comment: 'Показывать после загрузки данных.',
    });
    expect(json.elements[0].diagonals).toBeUndefined();
    const compact = JSON.parse(generateLayoutJson(doc, false));
    expect(compact.document.viewport).toBeUndefined();
    expect(compact.elements[0].bounds.width).toBeUndefined();
    expect(compact.elements[0].bounds.x).toBe(0);
  });

  it('собирает промпты с JSON и необязательной схемой', () => {
    const doc = createExample();
    const ru = generatePrompt(doc);
    expect(ru).toContain('Реализуй интерфейс');
    expect(ru).toContain('```json');
    expect(ru).not.toContain('Целевая технология');
    expect(ru).not.toContain('### Визуальная схема');
    expect(generatePrompt(doc, 'Схема')).toContain('Схема');
    doc.settings.includeDimensions = false;
    expect(generatePrompt(doc)).not.toContain('Базовый viewport');
    doc.settings.language = 'en';
    doc.settings.instructions = 'Use semantic tags.';
    const en = generatePrompt(doc);
    expect(en).toContain('Implement the interface');
    expect(en).toContain('Use semantic tags.');
  });
});

describe('сериализация', () => {
  it('сохраняет проект без потерь', () => {
    const doc = createExample();
    expect(parseDocument(serializeDocument(doc))).toEqual(doc);
  });

  it('отклоняет повреждённые и чужие файлы', () => {
    expect(() => parseDocument('{')).toThrow('корректный JSON');
    expect(() => parseDocument('{"format":"other"}')).toThrow('не проект');
    expect(() =>
      parseDocument('{"format":"wireframeprompter-layout","version":99}'),
    ).toThrow('не поддерживается');
  });
});

describe('настройки редактора и цветовая идентификация', () => {
  it('создаёт документ с размерами и сеткой по умолчанию', () => {
    const custom = createDocument('Тест', {
      width: 1280,
      height: 800,
      gridSize: 10,
    });
    expect(custom.width).toBe(1280);
    expect(custom.height).toBe(800);
    expect(custom.gridSize).toBe(10);
    const fallback = createDocument();
    expect(fallback.width).toBe(1920);
    expect(fallback.gridSize).toBe(20);
  });

  it('назначает цветовые ключи по очереди и держит их в палитре', () => {
    const doc = createDocument();
    expect(nextColorKey(doc)).toBe(0);
    const first = createElement(
      'rectangle',
      { x: 0, y: 0 },
      { x: 20, y: 20 },
      0,
      20,
    );
    first.colorKey = nextColorKey(doc);
    doc.elements.push(first);
    expect(nextColorKey(doc)).toBe(1);
    expect(pastelFill(0)).toBe(PASTEL_PALETTE[0]);
    expect(pastelFill(PASTEL_PALETTE.length)).toBe(PASTEL_PALETTE[0]);
    expect(pastelFill(-1)).toBe(PASTEL_PALETTE[PASTEL_PALETTE.length - 1]);
    expect(pastelFill(3)).toContain('oklch');
  });

  it('сохраняет colorKey элемента через сериализацию', () => {
    const doc = createDocument();
    const element = createElement(
      'rectangle',
      { x: 0, y: 0 },
      { x: 40, y: 40 },
      0,
      20,
    );
    element.colorKey = 5;
    doc.elements.push(element);
    const restored = parseDocument(serializeDocument(doc));
    expect(restored.elements[0].colorKey).toBe(5);
  });
});
