import { elementBounds } from './document';
import type { GeneratedLayout, LayoutDocument } from './types';

export function generateLayoutJson(
  doc: LayoutDocument,
  includeDimensions = true,
): string {
  const result: GeneratedLayout = {
    format: 'wfp-layout',
    version: 1,
    document: {
      name: doc.name,
      ...(includeDimensions
        ? { viewport: { width: doc.width, height: doc.height } }
        : {}),
      coordinateOrigin: 'top-left',
      units: 'document-points',
      responsive: doc.settings.responsive,
    },
    elements: [...doc.elements]
      .sort((a, b) => a.z - b.z)
      .map((element) => {
        const bounds = elementBounds(element);
        return {
          id: element.id,
          type: element.type,
          ...(element.role ? { role: element.role } : {}),
          label: element.label,
          ...(element.comment ? { comment: element.comment } : {}),
          bounds: {
            x: bounds.x,
            y: bounds.y,
            ...(includeDimensions
              ? { width: bounds.width, height: bounds.height }
              : {}),
          },
          zIndex: element.z,
          ...(element.type === 'line'
            ? {
                end: { x: element.x2 ?? element.x, y: element.y2 ?? element.y },
              }
            : {}),
        };
      }),
  };
  return JSON.stringify(result, null, 2);
}
