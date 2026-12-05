import { generateLayoutJson } from './generateJson'
import { generateScheme } from './generateScheme'
import type { LayoutDocument } from './types'

export function generatePrompt(
  doc: LayoutDocument,
  schemeOverride?: string,
  jsonOverride?: string,
): string {
  const scheme = schemeOverride ?? generateScheme(doc)
  const json = jsonOverride ?? generateLayoutJson(doc)
  const { language, target, responsive, instructions } = doc.settings
  const extra = instructions.trim()

  if (language === 'en') {
    return `Build the interface from the supplied layout as precisely as possible. Preserve the visual hierarchy, relative placement, dimensions, and proportions of all blocks. Use JSON as the authoritative source of geometry and the text diagram as a visual reference.\n\nTarget technology: ${target || 'HTML + CSS'}.\nResponsive layout: ${responsive ? 'required' : 'not required'}.\nDo not invent additional panels or change the structure without explaining why.\n\nProject: ${doc.name}\nCanvas: ${doc.width} × ${doc.height} document points. Origin: top-left.\n\n### Visual diagram\n\`\`\`text\n${scheme}\n\`\`\`\n\n### Exact geometry\n\`\`\`json\n${json}\n\`\`\`${extra ? `\n\n### Additional requirements\n${extra}` : ''}`
  }

  return `Сверстай интерфейс по приложенному макету максимально точно. Сохрани иерархию, взаимное расположение, размеры и пропорции блоков. Используй JSON как основной источник точной геометрии, а текстовую схему — как наглядное представление.\n\nЦелевая технология: ${target || 'HTML + CSS'}.\nАдаптивная вёрстка: ${responsive ? 'обязательна' : 'не требуется'}.\nНе добавляй новые панели и не меняй структуру без объяснения причины.\n\nПроект: ${doc.name}\nОбласть макета: ${doc.width} × ${doc.height} условных единиц. Начало координат: левый верхний угол.\n\n### Визуальная схема\n\`\`\`text\n${scheme}\n\`\`\`\n\n### Точная геометрия\n\`\`\`json\n${json}\n\`\`\`${extra ? `\n\n### Дополнительные требования\n${extra}` : ''}`
}
