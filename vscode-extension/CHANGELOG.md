# История релизов расширения / Extension release history

## [0.3.2] — 2026-12-22

### Русский

**Этот релиз меняет только описание расширения в маркетплейсах — код, функциональность редактора и MCP-сервера не изменялись.**

- В README скриншоты, перекрёстные ссылки RU/EN и ссылка на changelog переведены на абсолютные URL — исправлена битая вставка скриншотов и путь к changelog в Open VSX и VS Code Marketplace.
- Добавлен краткий блок «История релизов / Release notes» с последними версиями и ссылками на полный changelog и GitHub Releases.

### English

**This release changes only the extension description on marketplaces — extension code, editor features, and the MCP server are unchanged.**

- Extension README screenshots, RU/EN cross-links, and changelog link now use absolute URLs — fixes broken screenshots and changelog links on Open VSX and VS Code Marketplace.
- Added a concise Release notes section listing recent versions with links to the full changelog and GitHub Releases.

## [0.3.1] — 2026-12-21

### Русский

- По умолчанию вкладка конструктора не открывается при запуске VS Code. Её можно открыть командой «WFP: Открыть конструктор» или ссылкой в представлении расширения на панели Activity Bar.
- Добавлена команда «WFP: Переключить открытие конструктора при запуске» для включения и выключения автоматического открытия со следующего запуска.
- При активном расширении MCP-вызов `present_layout_proposals` по-прежнему автоматически открывает вкладку ревью.

### English

- The designer tab stays closed at startup by default. Open it with the **WFP: Open designer** command or the link in the extension's Activity Bar view.
- Added **WFP: Toggle opening designer on startup** to enable or disable automatic opening from the next launch.
- When the extension is active, an MCP call to `present_layout_proposals` still opens the review tab automatically.

## [0.3.0] — 2026-12-21

### Русский

- Добавлено контекстное меню ПКМ для выбранного объекта: комментарий, перемещение выше/ниже и наверх/вниз, блокировка/разблокировка, удаление и отмена.
- При активном инструменте рисования ПКМ открывает меню выбора инструмента и отмену.

### English

- Added a right-click context menu for the selected object: comment, move forward/backward and to front/back, lock/unlock, delete, and Cancel.
- When a drawing tool is active, right-click opens the tool selector and Cancel.

## [0.2.1] — 2026-12-17

### Русский

- Исправлена контрастность подписей и текстовых блоков в тёмной теме при включённой цветовой идентификации.
- Обновлён фирменный логотип в шапке редактора, значке Activity Bar и иконках расширения.

### English

- Fixed contrast for element labels and text blocks in dark theme when component color coding is enabled.
- Updated the project logo in the editor header, Activity Bar icon, and extension icons.

## [0.2.0] — 2026-12-16

### Русский

- Добавлены настройки редактора: размер полотна по умолчанию с пресетами, шаг сетки, фон листа, цветовая идентификация и удобство повторного выбора инструмента.
- Добавлена панель документов workspace со переключением макетов из `.wireframeprompter/`.
- Обновлён логотип в значке Activity Bar и шапке редактора.

### English

- Added editor settings for default canvas size presets, grid step, sheet background, component color coding, cursor auto-switch, and right-click tool repeat.
- Added a workspace documents panel for switching layouts from `.wireframeprompter/`.
- Updated the Activity Bar and editor-header logo.

## [0.1.0] — 2026-12-08

### Русский

- Первый релиз WireFramePrompter для VS Code.
- Добавлен SVG-редактор wireframe-макетов и генерация Unicode/ASCII-схемы, JSON геометрии и промпта.
- Добавлены команды копирования и вставки промпта, экспорт проектов и автосохранение в workspace.
- Добавлен локальный MCP-сервер предложений макетов с визуальным ревью и контролем принятия человеком.
- Добавлены светлая и тёмная темы и локализация интерфейса на русский и английский.

### English

- Initial WireFramePrompter release for VS Code.
- Added the SVG wireframe editor and Unicode/ASCII diagram, geometry JSON, and prompt generation.
- Added prompt copy and chat/editor insertion commands, project export, and workspace autosave.
- Added the local MCP layout-proposal server with visual review and human acceptance control.
- Added light and dark themes and Russian/English UI localization.
