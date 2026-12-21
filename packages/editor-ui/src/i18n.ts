export type UiLanguage = 'ru' | 'en';

export const uiLanguage: UiLanguage = navigator.language
  .toLowerCase()
  .startsWith('ru')
  ? 'ru'
  : 'en';

const strings = {
  'tool.select': ['Выделение', 'Select'],
  'tool.selectShort': ['Выбор', 'Select'],
  'tool.text': ['Текст', 'Text'],
  'tool.textBlock': ['Текстовый блок', 'Text block'],
  'tool.button': ['Кнопка', 'Button'],
  'tool.rectangle': ['Прямоугольник', 'Rectangle'],
  'tool.line': ['Линия', 'Line'],
  'tool.pan': ['Панорамирование', 'Pan'],
  'ctx.objectMenu': ['Меню объекта', 'Object menu'],
  'ctx.toolMenu': ['Меню инструментов', 'Tool menu'],
  'ctx.addComment': ['Добавить комментарий', 'Add comment'],
  'ctx.moveUp': ['Переместить выше', 'Bring forward'],
  'ctx.moveDown': ['Переместить ниже', 'Send backward'],
  'ctx.moveToFront': ['Переместить наверх', 'Bring to front'],
  'ctx.moveToBack': ['Переместить вниз', 'Send to back'],
  'ctx.lock': ['Блокировать', 'Lock'],
  'ctx.unlock': ['Разблокировать', 'Unlock'],
  'ctx.delete': ['Удалить', 'Delete'],
  'ctx.cancel': ['Отмена', 'Cancel'],
  'header.fileTools': ['Файл и инструменты', 'File and tools'],
  'header.open': ['Открыть', 'Open'],
  'header.openLayout': ['Макет', 'Layout'],
  'header.template': ['Шаблон', 'Template'],
  'header.newProject': ['Новый проект', 'New project'],
  'header.cursorMode': ['Режим курсора', 'Cursor mode'],
  'header.rectangleShortcut': ['Прямоугольник (R)', 'Rectangle (R)'],
  'header.elementType': ['Тип элемента', 'Element type'],
  'header.projectName': ['Название проекта', 'Project name'],
  'header.saving': ['Сохранение', 'Saving'],
  'header.proposals': ['Предложения', 'Proposals'],
  'header.proposalsAria': ['Предложения макетов', 'Layout proposals'],
  'header.shortcuts': ['Горячие клавиши', 'Keyboard shortcuts'],
  'header.theme': ['Переключить тему', 'Toggle theme'],
  'header.save': ['Сохранить проект', 'Save project'],
  'settings.menu': ['Настройки редактора', 'Editor settings'],
  'settings.canvasSize': ['Размер полотна по умолчанию', 'Default canvas size'],
  'settings.width': ['Ширина', 'Width'],
  'settings.height': ['Высота', 'Height'],
  'settings.gridStep': ['Шаг сетки по умолчанию', 'Default grid step'],
  'settings.sheetBackground': ['Фон редактора', 'Editor background'],
  'settings.sheetTheme': ['Как в теме', 'Match theme'],
  'settings.sheetLight': ['Светлый', 'Light'],
  'settings.sheetDark': ['Тёмный', 'Dark'],
  'settings.sheetGray': ['Серый', 'Gray'],
  'settings.colorCoding': [
    'Цветовая идентификация компонентов',
    'Color-code components',
  ],
  'settings.colorCodingHint': [
    'Каждому блоку — свой пастельный цвет фона',
    'Each block gets its own pastel background',
  ],
  'settings.autoSelect': [
    'Переключаться на курсор после действия',
    'Switch to cursor after an action',
  ],
  'settings.rmbRepeat': [
    'Повтор инструмента по ПКМ',
    'Re-invoke tool with right-click',
  ],
  'settings.rmbRepeatHint': [
    'Правая кнопка снова активирует последний инструмент рисования',
    'Right-click re-activates the last drawing tool',
  ],
  'sidebar.documents': ['Документы', 'Documents'],
  'sidebar.empty': ['Нет сохранённых документов', 'No saved documents'],
  'toolSelect.openList': ['{label}: открыть список', '{label}: open list'],
  'dialog.close': ['Закрыть', 'Close'],
  'dialog.newTitle': ['Создать новый макет?', 'Create a new layout?'],
  'dialog.newText': [
    'Текущий проект будет заменён. Предварительно экспортируйте его, если хотите сохранить отдельной копией.',
    'The current project will be replaced. Export it first if you want to keep a separate copy.',
  ],
  'dialog.cancel': ['Отмена', 'Cancel'],
  'dialog.create': ['Создать', 'Create'],
  'dialog.gotIt': ['Понятно', 'Got it'],
  'sc.keys': ['V / R / L / T / B', 'V / R / L / T / B'],
  'sc.tools': ['Инструменты', 'Tools'],
  'sc.spaceKey': ['Пробел (зажать) + перетаскивание', 'Space (hold) + drag'],
  'sc.spacePan': ['Панорамирование холста', 'Pan the canvas'],
  'sc.undoKey': ['Ctrl/Cmd + Z', 'Ctrl/Cmd + Z'],
  'sc.undo': ['Отменить', 'Undo'],
  'sc.redoKey': ['Ctrl/Cmd + Shift + Z', 'Ctrl/Cmd + Shift + Z'],
  'sc.redo': ['Повторить', 'Redo'],
  'sc.clipboardKey': ['Ctrl/Cmd + C / V / D', 'Ctrl/Cmd + C / V / D'],
  'sc.copyPasteDuplicate': [
    'Копировать / вставить / дублировать',
    'Copy / paste / duplicate',
  ],
  'sc.arrowsKey': ['Стрелки', 'Arrows'],
  'sc.arrows': ['Переместить на шаг сетки', 'Move by one grid step'],
  'sc.shiftArrowsKey': ['Shift + стрелки', 'Shift + arrows'],
  'sc.shiftArrows': ['Переместить на 5 шагов', 'Move by 5 steps'],
  'sc.altKey': ['Alt при рисовании', 'Alt while drawing'],
  'sc.altDraw': ['Квадрат без привязки', 'Square without snapping'],
  'sc.shiftResizeKey': ['Shift при resize', 'Shift while resizing'],
  'sc.shiftResize': ['Сохранить пропорции', 'Keep proportions'],
  'sc.deleteKey': ['Delete', 'Delete'],
  'sc.delete': ['Удалить выделение', 'Delete selection'],
  'sc.escKey': ['Esc', 'Esc'],
  'sc.esc': ['Снять выделение', 'Clear selection'],
  'ws.editorAria': ['Редактор макета', 'Layout editor'],
  'ws.viewMode': ['Режим просмотра', 'View mode'],
  'ws.zoomOut': ['Уменьшить масштаб', 'Zoom out'],
  'ws.zoomIn': ['Увеличить масштаб', 'Zoom in'],
  'ws.fitLayout': ['Вписать макет', 'Fit layout'],
  'ws.inspectorAria': ['Инспектор свойств', 'Properties inspector'],
  'ws.settings': ['Настройки', 'Settings'],
  'ws.closeSettings': ['Закрыть настройки', 'Close settings'],
  'canvas.aria': [
    'Холст макета. Выберите инструмент и рисуйте элементы.',
    'Layout canvas. Pick a tool and draw elements.',
  ],
  'canvas.emptyTitle': ['Начните с чистого листа', 'Start with a blank sheet'],
  'canvas.emptyHint': [
    'Выберите прямоугольник и нарисуйте первый блок',
    'Pick the rectangle tool and draw the first block',
  ],
  'canvas.labelAria': [
    'Подпись элемента на канвасе',
    'Element label on the canvas',
  ],
  'element.newLabel': ['Новая метка', 'New label'],
  'insp.elementsCount': ['{count} элем.', '{count} items'],
  'insp.layout': ['Макет', 'Layout'],
  'insp.name': ['Название', 'Name'],
  'insp.width': ['Ширина', 'Width'],
  'insp.height': ['Высота', 'Height'],
  'insp.grid': ['Сетка', 'Grid'],
  'insp.showGrid': ['Показывать', 'Show'],
  'insp.properties': ['Свойства', 'Properties'],
  'insp.selected': ['Выбрано: {count}', 'Selected: {count}'],
  'insp.hintGroup': [
    'Перемещайте группу мышью или стрелками. Shift — ускорение.',
    'Move the group with the mouse or arrow keys. Hold Shift to move faster.',
  ],
  'insp.hintEmpty': [
    'Выберите элемент на холсте или нарисуйте новый. Двойной клик открывает подпись.',
    'Select an element on the canvas or draw a new one. Double-click edits the label.',
  ],
  'insp.label': ['Подпись', 'Label'],
  'insp.labelPlaceholder': ['Например, «Шапка»', 'For example, "Header"'],
  'insp.comment': ['Комментарий', 'Comment'],
  'insp.commentPlaceholder': [
    'Например: условия отображения, анимация и другое поведение…',
    'For example: visibility rules, animation, and other behavior…',
  ],
  'insp.role': ['Семантическая роль', 'Semantic role'],
  'insp.rolePlaceholder': [
    'Например: header, navigation, main, dialog…',
    'For example: header, navigation, main, dialog…',
  ],
  'insp.endX': ['Конец X', 'End X'],
  'insp.endY': ['Конец Y', 'End Y'],
  'insp.lock': ['Заблокировать', 'Lock'],
  'insp.unlock': ['Разблокировать', 'Unlock'],
  'insp.layers': ['Порядок слоёв', 'Layer order'],
  'insp.toFront': ['На передний план', 'Bring to front'],
  'insp.toBack': ['На задний план', 'Send to back'],
  'insp.deleteSelected': ['Удалить выбранное', 'Delete selected'],
  'insp.output': ['Вывод для ИИ', 'AI output'],
  'insp.resetEdits': ['Сбросить ручные правки', 'Reset manual edits'],
  'insp.schemeStyle': ['Стиль схемы', 'Scheme style'],
  'insp.noDimensions': [
    'Не включать размеры в промпт',
    'Do not include dimensions in the prompt',
  ],
  'insp.copy': ['Копировать', 'Copy'],
  'insp.copied': ['Скопировано', 'Copied'],
  'insp.insertChat': ['Вставить в чат', 'Insert into chat'],
  'insp.responsive': [
    'Требовать адаптивную вёрстку',
    'Require responsive layout',
  ],
  'insp.fileReady': [
    'Файл .{extension} подготовлен',
    'The .{extension} file is ready',
  ],
  'insp.copyUnavailable': [
    'Автоматическое копирование недоступно. Выделите текст вручную.',
    'Automatic copy is unavailable. Select the text manually.',
  ],
  'insp.promptCopied': ['Готовый промпт скопирован', 'Prompt copied'],
  'insp.defaultName': ['макет', 'layout'],
  'output.ready': ['Готовый промпт', 'Ready prompt'],
  'output.aria': ['Готовый промпт для ИИ', 'Ready prompt for AI'],
  'review.previewAria': [
    'Визуальное превью макета {name}',
    'Visual preview of the {name} layout',
  ],
  'review.viewAria': ['Просмотр предложения', 'Proposal preview'],
  'review.revision': ['Ревизия {revision}', 'Revision {revision}'],
  'review.tabsAria': ['Представление макета', 'Layout representation'],
  'review.tabLayout': ['Макет', 'Layout'],
  'review.aiRationale': ['Обоснование ИИ', 'AI rationale'],
  'review.decisionAria': ['Решение по предложению', 'Proposal decision'],
  'review.checkpoint': ['Контрольная точка', 'Checkpoint'],
  'review.yourDecision': ['Ваше решение', 'Your decision'],
  'review.decisionCopy': [
    'ИИ получит статус и комментарий через MCP. Генерация кода разблокируется только после принятия.',
    'The AI receives the status and comment via MCP. Code generation unlocks only after acceptance.',
  ],
  'review.commentForAgent': ['Комментарий для агента', 'Comment for the agent'],
  'review.commentPlaceholder': [
    'Например: увеличить боковую панель и убрать второй ряд карточек…',
    'For example: widen the sidebar and remove the second row of cards…',
  ],
  'review.accept': ['Принять макет', 'Accept layout'],
  'review.requestChanges': ['Вернуть на доработку', 'Request changes'],
  'review.acceptedBefore': [
    'Вариант согласован. Агент может получить финальный промпт инструментом ',
    'The variant is approved. The agent can get the final prompt with the ',
  ],
  'review.acceptedAfter': ['.', ' tool.'],
  'review.copyPrompt': ['Копировать промпт', 'Copy prompt'],
  'review.openEditor': ['Открыть в редакторе', 'Open in editor'],
  'review.changesSaved': [
    'Замечания сохранены. Ожидайте новую ревизию от агента.',
    'Comments saved. Wait for a new revision from the agent.',
  ],
  'review.export': ['Экспортировать предложение', 'Export proposal'],
  'review.back': ['Конструктор', 'Designer'],
  'review.eyebrow': ['ИИ → макет → согласование', 'AI → layout → approval'],
  'review.title': ['Предложения макетов', 'Layout proposals'],
  'review.listAria': ['Варианты макета', 'Layout variants'],
  'review.listTitle': ['Варианты от ИИ', 'Variants from AI'],
  'status.draft': ['Черновик', 'Draft'],
  'status.in_review': ['На ревью', 'In review'],
  'status.accepted': ['Принят', 'Accepted'],
  'status.changes_requested': ['Нужны правки', 'Changes requested'],
  'status.archived': ['В архиве', 'Archived'],
  'app.projectOpened': ['Проект «{name}» открыт', 'Project "{name}" opened'],
  'app.savedToWorkspace': [
    'Проект сохранён в workspace',
    'Project saved to the workspace',
  ],
  'app.promptInserted': [
    'Промпт вставлен в активный редактор',
    'Prompt inserted into the active editor',
  ],
  'app.noProposals': [
    'В workspace пока нет предложений макетов',
    'There are no layout proposals in the workspace yet',
  ],
  'app.exampleLoaded': ['Пример загружен', 'Example loaded'],
  'app.accepted': [
    'Макет принят. Решение доступно ИИ-агенту.',
    'Layout accepted. The decision is available to the AI agent.',
  ],
  'app.changesSent': [
    'Замечания переданы ИИ-агенту.',
    'Comments sent to the AI agent.',
  ],
  'app.proposalPromptCopied': [
    'Промпт принятого макета скопирован',
    'Accepted layout prompt copied',
  ],
  'app.copyFailed': [
    'Не удалось скопировать промпт',
    'Failed to copy the prompt',
  ],
  'app.savedBrowser': [
    'Проект сохранён в этом браузере',
    'Project saved in this browser',
  ],
  'app.emptyReview': [
    'Предложения появятся здесь после вызова MCP-инструмента present_layout_proposals',
    'Proposals will appear here after the present_layout_proposals MCP tool is called',
  ],
  'doc.newName': ['Новый макет', 'New layout'],
  'clip.copied': ['Скопировано элементов: {count}', 'Elements copied: {count}'],
} as const;

export type StringKey = keyof typeof strings;

export function t(
  key: StringKey,
  params?: Record<string, string | number>,
): string {
  let text: string = strings[key][uiLanguage === 'ru' ? 0 : 1];
  if (params) {
    for (const [name, value] of Object.entries(params))
      text = text.replaceAll(`{${name}}`, String(value));
  }
  return text;
}

export function plural(
  count: number,
  ru: [string, string, string],
  en: [string, string],
): string {
  if (uiLanguage === 'en') return en[count === 1 ? 0 : 1];
  const mod100 = Math.abs(count) % 100;
  const mod10 = mod100 % 10;
  if (mod100 > 10 && mod100 < 20) return ru[2];
  if (mod10 > 1 && mod10 < 5) return ru[1];
  if (mod10 === 1) return ru[0];
  return ru[2];
}
