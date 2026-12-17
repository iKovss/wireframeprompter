# История релизов / Release notes

## [Веб-приложение 1.1.1] — 2026-12-17

**Исправление контраста.** В тёмной теме с включённой цветовой идентификацией подписи элементов и текстовые блоки поверх пастельной заливки теперь отрисовываются тёмным цветом и остаются читаемыми.

**Обновлённый логотип.** Обновлён логотип проекта — новый знак используют веб-приложение, лендинг и расширение VS Code.

### Web app 1.1.1 — 2026-12-17

**Contrast fix.** In dark theme with component color coding enabled, element labels and text blocks over pastel fills are now rendered in a dark color and stay readable.

**Updated logo.** The project logo has been updated across the web app, the landing site, and the VS Code extension.

## [Расширение VS Code 0.2.1] — 2026-12-17

**Исправление контраста.** В тёмной теме с включённой цветовой идентификацией подписи элементов и текстовые блоки поверх пастельной заливки теперь отрисовываются тёмным цветом и остаются читаемыми.

**Обновлённый логотип.** Обновлён логотип проекта — новый знак используют шапка редактора, значок Activity Bar и иконки расширения.

### VS Code extension 0.2.1 — 2026-12-17

**Contrast fix.** In dark theme with component color coding enabled, element labels and text blocks over pastel fills are now rendered in a dark color and stay readable.

**Updated logo.** The project logo has been updated — the editor header, the Activity Bar icon, and the extension icons use the new mark.

## [Веб-приложение 1.1.0] — 2026-12-16

**Настройки редактора.** В шапке появилась иконка для вызова меню настроек. Доступные настройки:

- размер полотна по умолчанию (с пресетами 1920×1080, 1440×900, 1366×768, 960×640);
- шаг сетки по умолчанию;
- фон редактора (цвет листа: по теме, светлый, тёмный, серый);
- цветовая идентификация компонентов — каждый блок (прямоугольник, квадрат, кнопка) автоматически получает свой пастельный цвет фона;
- автоматическое переключение на курсор по завершении действия;
- повторный вызов инструмента по ПКМ.

**Обновлённый логотип.** Обновлён логотип проекта. Изменения внесены в веб-версию, лендинг и расширение VS Code.

### Web app 1.1.0 — 2026-12-16

**Editor settings.** A settings icon in the header opens the settings menu. Available settings:

- default canvas size (presets: 1920×1080, 1440×900, 1366×768, 960×640);
- default grid step;
- editor background (sheet color: match theme, light, dark, gray);
- component color coding — every block (rectangle, square, button) automatically gets its own pastel background color;
- switch to the cursor automatically when an action is completed;
- re-invoke the drawing tool with a right-click.

**Updated logo.** The project logo has been updated across the web app, the landing site, and the VS Code extension.

## [Расширение VS Code 0.2.0] — 2026-12-16

**Настройки редактора.** В шапке редактора появилась иконка для вызова меню настроек. Доступные настройки:

- размер полотна по умолчанию (с пресетами);
- шаг сетки по умолчанию;
- фон редактора (цвет листа: по теме, светлый, тёмный, серый);
- цветовая идентификация компонентов — каждый блок автоматически получает свой пастельный цвет фона;
- автоматическое переключение на курсор по завершении действия;
- повторный вызов инструмента по ПКМ.

**Панель документов.** Слева от редактора — список документов workspace из `.wireframeprompter/`: переключение между макетами одним кликом, текущий файл подсвечивается, список обновляется при сохранении.

**Обновлённый логотип.** Обновлён логотип проекта — значок Activity Bar и шапка редактора используют новый знак.

### VS Code extension 0.2.0 — 2026-12-16

**Editor settings.** A settings icon in the editor header opens the settings menu. Available settings:

- default canvas size (with presets);
- default grid step;
- editor background (sheet color: match theme, light, dark, gray);
- component color coding — every block automatically gets its own pastel background color;
- switch to the cursor automatically when an action is completed;
- re-invoke the drawing tool with a right-click.

**Documents panel.** A list of workspace documents from `.wireframeprompter/` appears to the left of the editor: switch between layouts with one click, the current file is highlighted, and the list refreshes on save.

**Updated logo.** The project logo has been updated — the Activity Bar icon and the editor header use the new mark.

## Инфраструктура / Infrastructure

- `scripts/release.mjs` + команда `pnpm release -- <web|extension> <major|minor|patch>` — семвер-версионирование продуктов и генерация секций ченжлога.
- `scripts/release.mjs` + `pnpm release -- <web|extension> <major|minor|patch>` — per-product semver versioning and changelog section generation.
