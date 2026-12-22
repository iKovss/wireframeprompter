import { describe, expect, it } from 'vitest';
import {
  createDocument,
  createElement,
  DocumentValidationError,
  parseDocument,
  serializeDocument,
} from './index';

function baseDoc() {
  const doc = createDocument('Сериализация');
  doc.elements = [
    createElement('rectangle', { x: 0, y: 0 }, { x: 200, y: 100 }, 0, 20),
  ];
  return doc;
}

describe('parseDocument', () => {
  it('принимает легаси-идентификатор karkas-layout и нормализует формат', () => {
    const legacy = JSON.parse(serializeDocument(baseDoc()));
    legacy.format = 'karkas-layout';
    const parsed = parseDocument(JSON.stringify(legacy));
    expect(parsed.format).toBe('wireframeprompter-layout');
    expect(parsed.elements).toHaveLength(1);
  });

  it('отклоняет не-объект, чужой формат и неподдерживаемую версию', () => {
    expect(() => parseDocument('"строка"')).toThrow(DocumentValidationError);
    expect(() => parseDocument('null')).toThrow(DocumentValidationError);
    expect(() => parseDocument('{"format":"karkas-layout-proposal"}')).toThrow(
      'не проект',
    );
    expect(() =>
      parseDocument('{"format":"wireframeprompter-layout","version":0}'),
    ).toThrow('не поддерживается');
  });

  it('отклоняет документ без обязательных полей и неположительные размеры', () => {
    const doc = JSON.parse(serializeDocument(baseDoc()));
    delete doc.elements;
    expect(() => parseDocument(JSON.stringify(doc))).toThrow(
      'обязательные поля',
    );
    const flat = JSON.parse(serializeDocument(baseDoc()));
    flat.width = 0;
    expect(() => parseDocument(JSON.stringify(flat))).toThrow('положительными');
    const negative = JSON.parse(serializeDocument(baseDoc()));
    negative.gridSize = -10;
    expect(() => parseDocument(JSON.stringify(negative))).toThrow(
      'положительными',
    );
  });

  it('отклоняет повреждённые элементы с указанием номера', () => {
    const doc = JSON.parse(serializeDocument(baseDoc()));
    doc.elements.push({ id: 'broken', type: 'circle', x: 0, y: 0 });
    expect(() => parseDocument(JSON.stringify(doc))).toThrow(
      'Элемент №2 повреждён',
    );
    const badComment = JSON.parse(serializeDocument(baseDoc()));
    badComment.elements[0].comment = 42;
    expect(() => parseDocument(JSON.stringify(badComment))).toThrow(
      'повреждён',
    );
    const badRole = JSON.parse(serializeDocument(baseDoc()));
    badRole.elements[0].role = null;
    expect(() => parseDocument(JSON.stringify(badRole))).toThrow('повреждён');
  });

  it('сохраняет необязательные comment, role, colorKey и x2/y2 линии', () => {
    const doc = baseDoc();
    const line = createElement(
      'line',
      { x: 0, y: 0 },
      { x: 100, y: 60 },
      1,
      20,
    );
    line.comment = 'Пунктир при наведении';
    line.role = 'divider';
    line.colorKey = 3;
    doc.elements.push(line);
    const restored = parseDocument(serializeDocument(doc));
    expect(restored.elements[1]).toMatchObject({
      type: 'line',
      x2: 100,
      y2: 60,
      comment: 'Пунктир при наведении',
      role: 'divider',
      colorKey: 3,
    });
  });
});

describe('serializeDocument', () => {
  it('сериализует в читаемый JSON с двумя пробелами отступа', () => {
    const source = serializeDocument(baseDoc());
    expect(source).toContain('\n  "format"');
    const parsed = JSON.parse(source);
    expect(parsed.format).toBe('wireframeprompter-layout');
    expect(parsed.version).toBe(1);
  });
});
