import { describe, expect, it } from 'vitest';
import { createDocument, type LayoutDocument } from '@wireframeprompter/core';
import { layoutDraftSchema, normalizeDraft, proposalIdSchema } from './schemas';

describe('layoutDraftSchema', () => {
  it('принимает минимальный черновик и заполняет умолчания', () => {
    const draft = layoutDraftSchema.parse({});
    expect(draft.elements).toEqual([]);
    expect(draft.settings).toBeUndefined();
    const withSettings = layoutDraftSchema.parse({ settings: {} });
    expect(withSettings.settings).toMatchObject({
      style: 'unicode',
      density: 75,
      language: 'ru',
      target: 'HTML + CSS',
      responsive: true,
      includeDimensions: true,
      instructions: '',
    });
  });

  it('отклоняет неизвестный тип элемента и отрицательные размеры', () => {
    expect(() =>
      layoutDraftSchema.parse({
        elements: [{ type: 'circle', x: 0, y: 0, width: 10, height: 10 }],
      }),
    ).toThrow();
    expect(() =>
      layoutDraftSchema.parse({
        elements: [{ type: 'rectangle', x: 0, y: 0, width: -5, height: 10 }],
      }),
    ).toThrow();
    expect(() => layoutDraftSchema.parse({ width: 0 })).toThrow();
    expect(() => layoutDraftSchema.parse({ gridSize: 2000 })).toThrow();
    expect(() => layoutDraftSchema.parse({ elements: 'не-массив' })).toThrow();
  });

  it('принимает только фиксированные значения плотности', () => {
    for (const density of [100, 75, 50, 35, 25]) {
      expect(
        layoutDraftSchema.parse({ settings: { density } }).settings?.density,
      ).toBe(density);
    }
    expect(() =>
      layoutDraftSchema.parse({ settings: { density: 60 } }),
    ).toThrow();
  });
});

describe('normalizeDraft', () => {
  it('генерирует id элементов и порядок z, достраивает концы линии', () => {
    const document = normalizeDraft(
      layoutDraftSchema.parse({
        name: 'Черновик',
        elements: [
          { type: 'rectangle', x: 0, y: 0, width: 100, height: 50 },
          { type: 'line', x: 10, y: 10, width: 90, height: 40 },
        ],
      }),
    );
    expect(document.name).toBe('Черновик');
    expect(document.elements[0].id).toMatch(/^rectangle-/);
    expect(document.elements[0].z).toBe(0);
    expect(document.elements[1].z).toBe(1);
    expect(document.elements[1]).toMatchObject({ x2: 100, y2: 50 });
    expect(document.elements[1].locked).toBe(false);
    expect(document.elements[0].label).toBe('');
  });

  it('сохраняет переданные id и z, не трогая x2/y2 не-линий', () => {
    const document = normalizeDraft(
      layoutDraftSchema.parse({
        elements: [
          {
            type: 'square',
            id: 'hero',
            x: 0,
            y: 0,
            width: 100,
            height: 100,
            z: 5,
            role: 'main',
          },
        ],
      }),
    );
    expect(document.elements[0]).toMatchObject({
      id: 'hero',
      z: 5,
      role: 'main',
    });
    expect(document.elements[0].x2).toBeUndefined();
  });

  it('сливает черновик с базовым документом и настройками', () => {
    const base = createDocument('База', { width: 1280, height: 800 });
    const document: LayoutDocument = normalizeDraft(
      layoutDraftSchema.parse({
        elements: [{ type: 'text', x: 0, y: 0, width: 40, height: 20 }],
      }),
      base,
    );
    expect(document.name).toBe('База');
    expect(document.width).toBe(1280);
    expect(document.id).toBe(base.id);
    expect(document.settings.language).toBe('ru');
    expect(document.updatedAt >= base.updatedAt).toBe(true);

    const withSettings = normalizeDraft(
      layoutDraftSchema.parse({ settings: { style: 'ascii', language: 'en' } }),
      base,
    );
    expect(withSettings.settings).toMatchObject({
      style: 'ascii',
      language: 'en',
      density: 75,
    });
  });
});

describe('proposalIdSchema', () => {
  it('пропускает безопасные идентификаторы и режет пути', () => {
    expect(proposalIdSchema.safeParse('variant-1').success).toBe(true);
    expect(proposalIdSchema.safeParse('').success).toBe(false);
    expect(proposalIdSchema.safeParse('../etc').success).toBe(false);
    expect(proposalIdSchema.safeParse('a b').success).toBe(false);
  });
});
