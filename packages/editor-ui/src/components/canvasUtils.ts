import { t } from '@/i18n';
import {
  createElement,
  elementBounds,
  nextColorKey,
  touchDocument,
  type LayoutDocument,
  type LayoutElement,
  type Point,
  type Tool,
} from '@/core';

export function drawingTool(tool: Tool, altKey: boolean) {
  return tool === 'rectangle' && altKey
    ? 'square'
    : tool === 'pan' || tool === 'select' || tool === 'button'
      ? 'rectangle'
      : tool;
}

export function updateElementLabel(
  document: LayoutDocument,
  id: string,
  label: string,
): LayoutDocument {
  return touchDocument({
    ...document,
    elements: document.elements.map((element) =>
      element.id === id ? { ...element, label } : element,
    ),
  });
}

/**
 * Текстовый элемент пересекается по границам с закрытой фигурой (прямоугольник
 * или квадрат — у них пастельная заливка цветовой идентификации), лежащей под
 * ним по z. Подпись такого элемента рисуется тёмными чернилами поверх заливки.
 */
export function isTextOverClosedShape(
  element: LayoutElement,
  elements: LayoutElement[],
): boolean {
  if (element.type !== 'text') return false;
  const bounds = elementBounds(element);
  return elements.some((other) => {
    if (other.id === element.id || other.z >= element.z) return false;
    if (other.type !== 'rectangle' && other.type !== 'square') return false;
    const otherBounds = elementBounds(other);
    return (
      bounds.x < otherBounds.x + otherBounds.width &&
      bounds.x + bounds.width > otherBounds.x &&
      bounds.y < otherBounds.y + otherBounds.height &&
      bounds.y + bounds.height > otherBounds.y
    );
  });
}

export interface ToolElement {
  element: LayoutElement;
  /** Нужно ли сразу открыть редактор подписи. */
  editLabel: boolean;
}

/**
 * Создаёт элемент для мгновенных инструментов (кнопка, текст) с настройками
 * по умолчанию и назначает пастельный цветовой ключ цветовой идентификации.
 */
export function createToolElement(
  tool: Tool,
  point: Point,
  document: LayoutDocument,
  altKey: boolean,
): ToolElement {
  if (tool === 'button') {
    const element = createElement(
      'rectangle',
      point,
      point,
      document.elements.length,
      document.gridSize,
      !altKey,
    );
    element.width = 160;
    element.height = 40;
    element.label = t('tool.button');
    element.role = 'button';
    element.colorKey = nextColorKey(document);
    return { element, editLabel: true };
  }
  const element = createElement(
    'text',
    point,
    point,
    document.elements.length,
    document.gridSize,
    !altKey,
  );
  element.width = 240;
  element.height = 40;
  element.label = t('element.newLabel');
  return { element, editLabel: true };
}
