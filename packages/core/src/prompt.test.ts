import { describe, expect, it } from 'vitest';
import {
  createDocument,
  createElement,
  createExample,
  generateLayoutJson,
  generatePrompt,
  generateScheme,
} from './index';

describe('generatePrompt', () => {
  it('русский промпт содержит проект, viewport и адаптивность по умолчанию', () => {
    const doc = createExample();
    const prompt = generatePrompt(doc);
    expect(prompt).toContain('Проект: Новостной портал');
    expect(prompt).toContain('Базовый viewport: 960 × 640');
    expect(prompt).toContain('Адаптивность:\n- Обязательна');
    expect(prompt).toContain('### JSON макета');
  });

  it('отключает адаптивность и размеры настройками документа', () => {
    const doc = createExample();
    doc.settings.responsive = false;
    doc.settings.includeDimensions = false;
    const prompt = generatePrompt(doc);
    expect(prompt).toContain('Адаптивность:\n- Не требуется');
    expect(prompt).not.toContain('Базовый viewport');
    expect(prompt).not.toContain('viewport: {');
  });

  it('добавляет схему только через явный override в нужной локали', () => {
    const doc = createExample();
    doc.settings.language = 'en';
    const withScheme = generatePrompt(doc, 'ASCII-SCHEME');
    expect(withScheme).toContain('### Visual diagram (auxiliary)');
    expect(withScheme).toContain('ASCII-SCHEME');
    expect(withScheme).not.toContain('Визуальная схема');
    const without = generatePrompt(doc);
    expect(without).not.toContain('Visual diagram');
  });

  it('json override заменяет встроенный JSON целиком', () => {
    const doc = createExample();
    const prompt = generatePrompt(doc, undefined, '{"custom":true}');
    expect(prompt).toContain('{"custom":true}');
    expect(prompt).not.toContain('"format"');
  });

  it('добавляет дополнительные требования в обеих локалях', () => {
    const doc = createExample();
    doc.settings.instructions = 'Используй CSS Grid.';
    expect(generatePrompt(doc)).toContain(
      '### Дополнительные требования\nИспользуй CSS Grid.',
    );
    doc.settings.language = 'en';
    expect(generatePrompt(doc)).toContain(
      '### Additional requirements\nИспользуй CSS Grid.',
    );
  });

  it('обрезает пробелы инструкций и не добавляет пустой блок', () => {
    const doc = createExample();
    doc.settings.instructions = '   ';
    expect(generatePrompt(doc)).not.toContain('### Дополнительные требования');
  });
});

describe('generateLayoutJson', () => {
  it('сортирует элементы по z и различает роль, подпись и комментарий', () => {
    const doc = createDocument('JSON');
    const top = createElement(
      'rectangle',
      { x: 0, y: 0 },
      { x: 100, y: 50 },
      0,
      20,
    );
    top.z = 1;
    top.role = 'navigation';
    top.label = 'Меню';
    const bottom = createElement(
      'text',
      { x: 0, y: 60 },
      { x: 100, y: 80 },
      1,
      20,
    );
    bottom.z = 0;
    bottom.label = 'Заголовок';
    doc.elements = [top, bottom];

    const json = JSON.parse(generateLayoutJson(doc));
    expect(
      json.elements.map((element: { zIndex: number }) => element.zIndex),
    ).toEqual([0, 1]);
    expect(json.elements[1]).toMatchObject({
      type: 'rectangle',
      role: 'navigation',
      label: 'Меню',
    });
    expect(json.elements[0].type).toBe('text');
    expect(json.elements[0].role).toBeUndefined();
  });

  it('не экспортирует редакторские поля locked, colorKey и z', () => {
    const doc = createExample();
    doc.elements[0].locked = true;
    doc.elements[0].colorKey = 2;
    const json = JSON.parse(generateLayoutJson(doc));
    const element = json.elements[0];
    expect(element.locked).toBeUndefined();
    expect(element.colorKey).toBeUndefined();
    expect(element.z).toBeUndefined();
    expect(element.zIndex).toBe(0);
  });

  it('компактный режим убирает viewport и размеры, оставляя координаты', () => {
    const doc = createExample();
    const json = JSON.parse(generateLayoutJson(doc, false));
    expect(json.document.viewport).toBeUndefined();
    expect(json.elements[0].bounds.width).toBeUndefined();
    expect(json.elements[0].bounds.height).toBeUndefined();
    expect(typeof json.elements[0].bounds.x).toBe('number');
    expect(json.baseViewport).toBeUndefined();
  });
});

describe('generateScheme', () => {
  it('подписи элементов попадают в схему', () => {
    const doc = createExample();
    expect(generateScheme(doc, 'unicode', 75)).toContain('Шапка');
  });

  it('пустой документ даёт подсказку вместо сетки', () => {
    expect(generateScheme(createDocument('Пусто'))).toContain('Макет пуст');
  });

  it('увеличение плотности увеличивает схему, минимум — 12×6 ячеек', () => {
    const doc = createExample();
    const low = generateScheme(doc, 'unicode', 25).split('\n');
    const high = generateScheme(doc, 'unicode', 100).split('\n');
    expect(low[0].length).toBeGreaterThanOrEqual(12);
    expect(low.length).toBeGreaterThanOrEqual(6);
    expect(high[0].length).toBeGreaterThan(low[0].length);
    expect(high.length).toBeGreaterThan(low.length);
  });

  it('наклонная линия рисуется диагональными точками', () => {
    const doc = createDocument('Линия');
    doc.elements = [
      createElement('line', { x: 0, y: 0 }, { x: 200, y: 100 }, 0, 20),
    ];
    const scheme = generateScheme(doc, 'unicode', 100);
    expect(scheme).toMatch(/•/);
    expect(generateScheme(doc, 'ascii', 100)).toMatch(/\*/);
  });
});
