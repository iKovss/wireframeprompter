import { elementBounds } from './document'
import type { GeneratedLayout, LayoutDocument } from './types'

const percent = (value: number, total: number) =>
  Math.round((value / total) * 10_000) / 100

export function generateLayoutJson(doc: LayoutDocument): string {
  const result: GeneratedLayout = {
    coordinateOrigin: 'top-left',
    units: 'document-points',
    document: {
      id: doc.id,
      name: doc.name,
      width: doc.width,
      height: doc.height,
      gridSize: doc.gridSize,
    },
    elements: [...doc.elements]
      .sort((a, b) => a.z - b.z)
      .map((element) => {
        const bounds = elementBounds(element)
        return {
          id: element.id,
          type: element.type,
          label: element.label,
          x: bounds.x,
          y: bounds.y,
          width: bounds.width,
          height: bounds.height,
          xPercent: percent(bounds.x, doc.width),
          yPercent: percent(bounds.y, doc.height),
          widthPercent: percent(bounds.width, doc.width),
          heightPercent: percent(bounds.height, doc.height),
          z: element.z,
          ...(element.type === 'rectangle' || element.type === 'square'
            ? { diagonals: 'dashed' as const }
            : {}),
          ...(element.type === 'line'
            ? { end: { x: element.x2 ?? element.x, y: element.y2 ?? element.y } }
            : {}),
        }
      }),
  }
  return JSON.stringify(result, null, 2)
}
