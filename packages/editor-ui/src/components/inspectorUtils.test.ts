import { describe, expect, it } from 'vitest';
import { createDocument, createElement } from '@/core';
import { inspectorScheme, selectedSchemeBounds } from './inspectorUtils';

describe('inspectorScheme', () => {
  it('убирает подписи элементов из схемы инспектора', () => {
    const doc = createDocument('Схема');
    doc.elements = [
      createElement('rectangle', { x: 0, y: 0 }, { x: 400, y: 200 }, 0, 20),
    ];
    doc.elements[0].label = 'Секретная подпись';
    const scheme = inspectorScheme(doc);
    expect(scheme).not.toContain('Секретная подпись');
    expect(scheme).toContain('─');
  });

  it('использует стиль документа (ASCII)', () => {
    const doc = createDocument('Схема');
    doc.settings.style = 'ascii';
    doc.elements = [
      createElement('rectangle', { x: 0, y: 0 }, { x: 400, y: 200 }, 0, 20),
    ];
    expect(inspectorScheme(doc)).toMatch(/[+|]/);
  });
});

describe('selectedSchemeBounds', () => {
  it('переводит границы элемента в диапазон колонок и строк сетки', () => {
    const doc = createDocument('Подсветка', {
      width: 1000,
      height: 500,
      gridSize: 20,
    });
    const element = createElement(
      'rectangle',
      { x: 0, y: 0 },
      { x: 500, y: 250 },
      0,
      20,
    );
    const bounds = selectedSchemeBounds(doc, element);
    // cols = max(12, 1000/20*2) = 100, rows = max(6, 500/20) = 25.
    expect(bounds).toEqual({ left: 0, right: 50, top: 0, bottom: 12 });
  });

  it('клампит выход за пределы листа и учитывает линии', () => {
    const doc = createDocument('Кламп', {
      width: 400,
      height: 300,
      gridSize: 20,
    });
    const line = createElement(
      'line',
      { x: -500, y: -500 },
      { x: 900, y: 900 },
      0,
      20,
    );
    const bounds = selectedSchemeBounds(doc, line);
    const cols = Math.max(12, Math.round((doc.width / doc.gridSize) * 2));
    const rows = Math.max(6, Math.round(doc.height / doc.gridSize));
    expect(bounds.left).toBe(0);
    expect(bounds.top).toBe(0);
    expect(bounds.right).toBe(cols - 1);
    expect(bounds.bottom).toBe(rows - 1);
  });
});
