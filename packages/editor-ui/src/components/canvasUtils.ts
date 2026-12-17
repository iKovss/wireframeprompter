import { t } from '@/i18n';
import {
  createElement,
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
