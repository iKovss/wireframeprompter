import { generateLayoutJson } from './generateJson';
import type { LayoutDocument } from './types';

export function generatePrompt(
  doc: LayoutDocument,
  schemeOverride?: string,
  jsonOverride?: string,
): string {
  const includeDimensions = doc.settings.includeDimensions !== false;
  const json = jsonOverride ?? generateLayoutJson(doc, includeDimensions);
  const { language, responsive, instructions } = doc.settings;
  const extra = instructions.trim();
  const diagram =
    schemeOverride === undefined
      ? ''
      : language === 'en'
        ? `\n\n### Visual diagram (auxiliary)\n\`\`\`text\n${schemeOverride}\n\`\`\``
        : `\n\n### Визуальная схема (вспомогательная)\n\`\`\`text\n${schemeOverride}\n\`\`\``;

  if (language === 'en') {
    return `Implement the interface described by the supplied wireframe and behavioral requirements.\n\nContext:\n- Inspect the current project, its stack, styles, and conventions first.\n- Use the existing stack and make actual code changes; do not create a new project or switch technologies without necessity.\n\nSource priority:\n1. Additional requirements from the user.\n2. JSON: geometry, labels, roles, and element comments.\n3. The text diagram, when included, is only an auxiliary representation.\n\nInterpretation:\n- rectangle, square, and line are visual primitives, not HTML tags.\n- role defines semantics; if absent, choose semantic markup from context.\n- label is visible content; comment describes behavior and must not be displayed.\n- The wireframe describes structure, not a required visual theme.\n\nGeometry:\n- The viewport is the base layout size, not a fixed page size.\n- Preserve hierarchy, proportions, order, and relative placement at the base viewport.\n- Do not turn the page into absolutely positioned rectangles.\n- If dimensions are omitted, do not reconstruct them from other fields.\n\nResponsiveness:\n- ${responsive ? 'Required' : 'Not required'}. On narrow screens, reflow blocks meaningfully instead of simply shrinking them.\n- Preserve readable text, accessible controls, and no horizontal overflow.\n\nConstraints:\n- Do not add sections, panels, backend, dependencies, data, or behavior without necessity.\n- Do not move editor-only conventions into the implementation.\n\nAfter implementation, verify the base and mobile viewports, interactions, and element comments.${diagram}\n\n### Layout JSON\n\`\`\`json\n${json}\n\`\`\`\n\nProject: ${doc.name}${includeDimensions ? `\nBase viewport: ${doc.width} × ${doc.height} document points; origin: top-left.` : ''}${extra ? `\n\n### Additional requirements\n${extra}` : ''}`;
  }

  return `Реализуй интерфейс по приложенному макету и поведенческим требованиям.\n\nКонтекст:\n- Сначала изучи текущий проект, его стек, стили и соглашения.\n- Используй существующий стек и внеси реальные изменения в код; не создавай новый проект и не меняй технологию без необходимости.\n\nПриоритет источников:\n1. Дополнительные требования пользователя.\n2. JSON: геометрия, подписи, роли и комментарии к элементам.\n3. Текстовая схема, если она включена, — только вспомогательное представление.\n\nИнтерпретация макета:\n- rectangle, square и line — визуальные примитивы, а не HTML-теги.\n- role задаёт семантику; если она отсутствует, выбирай семантическую разметку по контексту.\n- label — видимое содержимое; comment описывает поведение и не должен отображаться.\n- Макет описывает структуру, а не обязательную визуальную тему.\n\nГеометрия:\n- viewport — базовый размер макета, а не фиксированный размер страницы.\n- Сохраняй иерархию, пропорции, порядок и взаимное расположение на базовом viewport.\n- Не превращай страницу в набор абсолютно позиционированных прямоугольников.\n- Если размеры исключены, не восстанавливай их из других полей.\n\nАдаптивность:\n- ${responsive ? 'Обязательна' : 'Не требуется'}. На узких экранах перестраивай блоки осмысленно, а не просто уменьшай их.\n- Сохраняй читаемость текста, доступность управления и отсутствие горизонтального переполнения.\n\nОграничения:\n- Не добавляй секции, панели, backend, зависимости, данные и поведение без необходимости.\n- Не переноси редакторские обозначения в реализацию.\n\nПосле реализации проверь базовый и мобильный viewport, интерактивность и комментарии к элементам.${diagram}\n\n### JSON макета\n\`\`\`json\n${json}\n\`\`\`\n\nПроект: ${doc.name}${includeDimensions ? `\nБазовый viewport: ${doc.width} × ${doc.height} document points; начало координат: левый верхний угол.` : ''}${extra ? `\n\n### Дополнительные требования\n${extra}` : ''}`;
}
