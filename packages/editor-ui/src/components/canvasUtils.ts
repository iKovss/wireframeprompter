import { touchDocument, type LayoutDocument, type Tool } from '@/core'

export function drawingTool(tool: Tool, altKey: boolean) {
  return tool === 'rectangle' && altKey ? 'square' : tool === 'pan' || tool === 'select' || tool === 'button' ? 'rectangle' : tool
}

export function updateElementLabel(document: LayoutDocument, id: string, label: string): LayoutDocument {
  return touchDocument({
    ...document,
    elements: document.elements.map((element) => element.id === id ? { ...element, label } : element),
  })
}
