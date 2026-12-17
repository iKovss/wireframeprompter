import {
  DOCUMENT_FORMAT,
  DOCUMENT_VERSION,
  type LayoutDocument,
} from './types';

export class DocumentValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DocumentValidationError';
  }
}

export function serializeDocument(doc: LayoutDocument): string {
  return JSON.stringify(doc, null, 2);
}

export function parseDocument(source: string): LayoutDocument {
  let value: unknown;
  try {
    value = JSON.parse(source);
  } catch {
    throw new DocumentValidationError('Файл не содержит корректный JSON.');
  }
  if (!value || typeof value !== 'object') {
    throw new DocumentValidationError('Документ должен быть JSON-объектом.');
  }
  const doc = value as Partial<LayoutDocument>;
  const format: unknown = doc.format;
  if (format !== DOCUMENT_FORMAT && format !== 'karkas-layout') {
    throw new DocumentValidationError(
      'Это не проект WireFramePrompter: формат документа не совпадает.',
    );
  }
  if (doc.version !== DOCUMENT_VERSION) {
    throw new DocumentValidationError(
      `Версия ${String(doc.version)} не поддерживается.`,
    );
  }
  if (
    typeof doc.id !== 'string' ||
    typeof doc.name !== 'string' ||
    typeof doc.width !== 'number' ||
    typeof doc.height !== 'number' ||
    typeof doc.gridSize !== 'number' ||
    !Array.isArray(doc.elements) ||
    !doc.settings
  ) {
    throw new DocumentValidationError(
      'В проекте отсутствуют обязательные поля.',
    );
  }
  if (doc.width <= 0 || doc.height <= 0 || doc.gridSize <= 0) {
    throw new DocumentValidationError(
      'Размеры макета и сетки должны быть положительными.',
    );
  }
  const validTypes = new Set(['rectangle', 'square', 'line', 'text']);
  doc.elements.forEach((element, index) => {
    if (
      !element ||
      typeof element.id !== 'string' ||
      !validTypes.has(element.type) ||
      (element.comment !== undefined && typeof element.comment !== 'string') ||
      (element.role !== undefined && typeof element.role !== 'string') ||
      !['x', 'y', 'width', 'height', 'z'].every(
        (key) => typeof element[key as keyof typeof element] === 'number',
      )
    ) {
      throw new DocumentValidationError(`Элемент №${index + 1} повреждён.`);
    }
  });
  return { ...doc, format: DOCUMENT_FORMAT } as LayoutDocument;
}
