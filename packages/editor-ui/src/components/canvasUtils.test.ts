import { describe, expect, it } from 'vitest';
import { createDocument, createElement, type LayoutElement } from '@/core';
import {
  createToolElement,
  drawingTool,
  isTextOverClosedShape,
  updateElementLabel,
} from './canvasUtils';

describe('drawingTool', () => {
  it('Alt превращает прямоугольник в квадрат, остальные инструменты сохраняются', () => {
    expect(drawingTool('rectangle', true)).toBe('square');
    expect(drawingTool('rectangle', false)).toBe('rectangle');
    expect(drawingTool('line', true)).toBe('line');
    expect(drawingTool('button', true)).toBe('rectangle');
    expect(drawingTool('select', false)).toBe('rectangle');
    expect(drawingTool('pan', false)).toBe('rectangle');
  });
});

describe('updateElementLabel', () => {
  it('меняет подпись только целевого элемента и обновляет updatedAt', () => {
    const doc = createDocument('Подписи');
    const first = createElement(
      'text',
      { x: 0, y: 0 },
      { x: 100, y: 40 },
      0,
      20,
    );
    const second = createElement(
      'text',
      { x: 0, y: 60 },
      { x: 100, y: 100 },
      1,
      20,
    );
    doc.elements = [first, second];
    const updated = updateElementLabel(doc, second.id, 'Подвал');
    expect(updated.elements[1].label).toBe('Подвал');
    expect(updated.elements[0].label).toBe(first.label);
    expect(updated.updatedAt >= doc.updatedAt).toBe(true);
  });
});

function textElement(id: string, z: number, x = 0, y = 0): LayoutElement {
  return {
    id,
    type: 'text',
    x,
    y,
    width: 100,
    height: 30,
    label: 'Текст',
    z,
    locked: false,
  };
}

describe('isTextOverClosedShape', () => {
  const base = createDocument('Перекрытие');

  it('текст над более нижним прямоугольником считается перекрытым', () => {
    const rect = createElement(
      'rectangle',
      { x: 0, y: 0 },
      { x: 200, y: 200 },
      0,
      20,
    );
    const text = textElement('t', 1, 50, 50);
    expect(isTextOverClosedShape(text, [rect, text])).toBe(true);
  });

  it('не перекрыт: текст не-блока, линия снизу, выше по z или без пересечения', () => {
    const rect = createElement(
      'rectangle',
      { x: 0, y: 0 },
      { x: 200, y: 200 },
      0,
      20,
    );
    const rectHigh = { ...rect, id: 'high', z: 5 };
    const line = {
      ...createElement('line', { x: 0, y: 0 }, { x: 200, y: 0 }, 0, 20),
      id: 'line',
    };
    const text = textElement('t', 1, 50, 50);
    const far = textElement('far', 1, 500, 500);

    expect(isTextOverClosedShape(rect, [rect])).toBe(false);
    expect(isTextOverClosedShape(text, [line, text])).toBe(false);
    expect(isTextOverClosedShape(text, [rectHigh, text])).toBe(false);
    expect(isTextOverClosedShape(far, [rect, far])).toBe(false);
    expect(base.elements).toEqual([]);
  });
});

describe('createToolElement', () => {
  it('кнопка — прямоугольник с ролью button, размером 160×40 и цветовым ключом', () => {
    const doc = createDocument('Инструменты');
    const { element, editLabel } = createToolElement(
      'button',
      { x: 100, y: 200 },
      doc,
      false,
    );
    expect(editLabel).toBe(true);
    expect(element.type).toBe('rectangle');
    expect(element).toMatchObject({
      x: 100,
      y: 200,
      width: 160,
      height: 40,
      role: 'button',
      z: 0,
    });
    expect(element.label.length).toBeGreaterThan(0);
    expect(element.colorKey).toBe(0);
  });

  it('текст — блок 240×40 с подписью по умолчанию и без роли', () => {
    const doc = createDocument('Инструменты');
    const { element, editLabel } = createToolElement(
      'text',
      { x: 20, y: 40 },
      doc,
      true,
    );
    expect(editLabel).toBe(true);
    expect(element.type).toBe('text');
    expect(element).toMatchObject({ x: 20, y: 40, width: 240, height: 40 });
    expect(element.label.length).toBeGreaterThan(0);
    expect(element.role).toBeUndefined();
    expect(element.colorKey).toBeUndefined();
  });
});
