# История релизов / Release notes

## [Расширение VS Code 0.3.2] — 2026-12-22

**Только описание расширения (без изменения кода и функциональности).** Релиз правит исключительно README и метаданные описания в маркетплейсах: скриншоты, перекрёстные ссылки RU/EN и ссылка на changelog переведены на абсолютные URL — теперь скриншоты и ссылки работают и в VS Code Marketplace, и в Open VSX. В README добавлен краткий блок последних релизов со ссылками на полный changelog. Поведение редактора, расширения и MCP-сервера не изменилось.

### VS Code extension 0.3.2 — 2026-12-22

**Extension description only (no code or behavior changes).** This release updates only the README and marketplace listing metadata: screenshots, RU/EN cross-links, and the changelog link now use absolute URLs, so screenshots and links render in both VS Code Marketplace and Open VSX. Added a concise release notes section in the README with links to the full changelog. Editor, extension, and MCP server behavior is unchanged.

## [Расширение VS Code 0.3.1] — 2026-12-21

**Управление запуском редактора.** По умолчанию вкладка конструктора не открывается сама при запуске VS Code. Её можно открыть командой «WFP: Открыть конструктор» в палитре команд или ссылкой «Открыть конструктор» в представлении расширения на панели Activity Bar. Команда «WFP: Переключить открытие конструктора при запуске» включает или выключает автоматическое открытие со следующего запуска. При активном расширении MCP-вызов `present_layout_proposals` создаёт запрос ревью, после чего watcher автоматически открывает вкладку ревью.

### VS Code extension 0.3.1 — 2026-12-21

**Editor startup behavior.** The designer tab stays closed at startup by default. Open it with the **WFP: Open designer** Command Palette command or the **Open the designer** link in the extension's Activity Bar view. The **WFP: Toggle opening designer on startup** command enables or disables automatic opening from the next launch. When the extension is active, an MCP call to `present_layout_proposals` writes a review request and the watcher automatically opens the review tab.

## [Веб-приложение 1.2.0] — 2026-12-21

**Контекстное меню ПКМ.** В редакторе правый клик по объекту открывает действия с комментарием, перемещение по слоям на один уровень или в самый верх/низ, блокировку/разблокировку и удаление. В активном инструменте рисования ПКМ открывает список выбора инструмента и отмену.

### Web app 1.2.0 — 2026-12-21

**Right-click context menu.** Right-clicking an object exposes comment editing, stepwise/top/bottom layer movement, lock/unlock, and delete actions. While a drawing tool is active, right-click opens the tool selector and Cancel.

## [Расширение VS Code 0.3.0] — 2026-12-21

**Контекстное меню ПКМ.** В редакторе правый клик по объекту открывает комментарий, перемещение по слоям выше/ниже и наверх/вниз, блокировку/разблокировку и удаление. В активном инструменте рисования ПКМ открывает выбор инструмента и отмену.

### VS Code extension 0.3.0 — 2026-12-21

**Right-click context menu.** Right-clicking an object exposes comment editing, layer movement, lock/unlock, and delete actions. While a drawing tool is active, right-click opens the tool selector and Cancel.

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
