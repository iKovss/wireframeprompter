# WireFramePrompter — руководство для AI-агентов

## Назначение и формы поставки

«WireFramePrompter» — визуальный конструктор wireframe-макетов с двумя связанными сценариями:

- **макет → промпт:** документ преобразуется в Unicode/ASCII-схему, JSON с точной геометрией и промпт для LLM;
- **ИИ → предложения → ревью → реализация:** MCP-агент сохраняет варианты макетов, человек сравнивает их и принимает решение, а материалы реализации становятся доступны только после явного принятия варианта.

Workspace содержит два независимо версионируемых продукта:

1. `web/` — самостоятельное браузерное React-приложение с PWA;
2. `vscode-extension/` — расширение VS Code со своей Webview и локальным stdio MCP-сервером.

Общий код размещён в `packages/core/` и `packages/editor-ui/`. Продуктовые версии не должны зависеть друг от друга. Приложение само не вызывает LLM, не генерирует HTML и не имеет удалённого backend. Корневой `README.md` — продуктовое описание на английском (основной язык) со скриншотами workflow, блоком хоткеев и разделом для разработчиков; русская версия — `README.ru.md`. Настройки редактора, документа и MCP-сервера (EN/RU) — `SETTINGS.md` и `SETTINGS.ru.md`. Сценарии и форматы описаны в `vscode-extension/README.md` и `Установка и формат проекта.md`.

Корневой `package.json` и `pnpm-workspace.yaml` управляют workspace. Общие команды запускаются из корня; продуктовые команды можно запускать отдельно через `pnpm --filter`.

## Технологии и требования

- React 19, TypeScript 5.9, Vite 7 и `vite-plugin-pwa`;
- SVG-холст и CSS; Tailwind CSS 3, PostCSS и Autoprefixer также подключены;
- VS Code API `^1.146.0` — используется API регистрации MCP, недоступный в более ранних версиях;
- MCP TypeScript SDK v2 (`@modelcontextprotocol/server`, в тестах также `client`) и Zod 4;
- esbuild для отдельных CommonJS-бандлов Extension Host и MCP;
- Vitest для модульных и протокольных тестов;
- Node.js 24+ для автономного MCP и Node-совместимых бандлов.

Менеджер пакетов — pnpm 11, lockfile — корневой `pnpm-lock.yaml`. Версия Node.js указана в `.nvmrc`, pnpm — в поле `packageManager`. Для воспроизводимой установки используйте `pnpm install --frozen-lockfile`. Разрешённые install-скрипты зависимостей заданы через `allowBuilds` в `pnpm-workspace.yaml`.

## Ключевые конфигурационные файлы

- `package.json` — общие команды workspace; `web/package.json` и `vscode-extension/package.json` — независимые версии и продуктовые команды;
- `packages/core/` — чистое доменное ядро; `packages/editor-ui/` — общий React UI и контракт host adapter;
- `web/vite.config.ts` — браузерная сборка и PWA; её выходной каталог — `web/dist/`;
- `vscode-extension/webview/vite.config.ts` — сборка только Webview без service worker в `vscode-extension/dist/`;
- `vscode-extension/scripts/build-node.mjs` — esbuild для Extension Host и MCP с target `node24`;
- `tsconfig.base.json` и конфиги продуктов/общих пакетов — строгая проверка типов с aliases workspace;
- `eslint.config.js` — flat config ESLint 9: базовые рекомендации, `eslint-config-google` (стиль Google), typescript-eslint, React Hooks, React Refresh и `eslint-config-prettier`; `require-jsdoc`/`valid-jsdoc` отключены, `spaced-comment` разрешает `///`-маркеры;
- `.prettierrc` и `.prettierignore` — форматирование Prettier (стиль Google: 80 колонок, одинарные кавычки, точки с запятой); игнорируются сборки, `landing/`, `.github/`, `deploy/`, Markdown и легаси-страницы корня;
- `web/tailwind.config.js`, `vscode-extension/webview/tailwind.config.js` и оба PostCSS-конфига — Tailwind и Autoprefixer;
- `vscode-extension/.vscodeignore` — исключения VSIX; корневой `.gitignore` игнорирует сборки и зависимости.

Отдельного Vitest-, CI- или publish-конфига в проекте нет.

## Команды разработки и сборки

```bash
pnpm install --frozen-lockfile

pnpm --filter @wireframeprompter/web dev
pnpm --filter wireframeprompter dev

pnpm test                # все тесты Vitest
pnpm lint                # ESLint по TypeScript/TSX
pnpm format              # Prettier --write по проекту
pnpm format:check        # проверка форматирования без записи

pnpm build:web           # TypeScript + Vite/PWA → web/dist/
pnpm build:extension     # Webview + Extension Host + MCP; без browser/PWA build
pnpm package:extension   # сборка расширения + VSIX
```

Web и VS Code extension версионируются и собираются независимо. `pnpm release -- <web|extension> <major|minor|patch> [--notes "..."]` — инструмент релизов (`scripts/release.mjs`): семвер-бамп версии продукта, новая секция в `CHANGELOG.md` (описания релизов — с точки зрения продуктовых изменений), подсказка git-тега (`webapp-vX.Y.Z` для web, `vsix-vX.Y.Z` для extension; при изменениях MCP дополнительно `mcp-vX.Y.Z`). `pnpm build:web` выполняет проверку TypeScript и не запускает сборку расширения; `pnpm build:extension` собирает отдельный Webview без PWA и не запускает browser build. Включены `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch` и `noUncheckedSideEffectImports`.

После изменений Webview или MCP используйте `pnpm build:extension`: VS Code загружает UI из `vscode-extension/dist/`, а MCP provider запускает `vscode-extension/dist-extension/mcp-server.cjs`.

## Архитектура и организация кода

### Общее ядро: `packages/core/src/`

Ядро не зависит от React, DOM, `localStorage`, Node.js или VS Code API. Сохраняйте эту границу: оно используется браузером, Extension Host и MCP-процессом.

- `types.ts` — документ, элементы с необязательными `comment` и `role`, настройки вывода и результат генерации; константы формата `wireframeprompter-layout`, версия 1;
- `document.ts` — создание и идентификаторы документов/элементов, snap, перемещение, копирование, удаление, порядок слоёв, `touchDocument` и `elementBounds`;
- `geometry.ts` — hit testing, выделение рамкой и resize;
- `serialize.ts` — JSON-сериализация и проверка импортируемого документа;
- `generateScheme.ts` — Unicode/ASCII-схема с регулируемой плотностью;
- `generateJson.ts` — внешний `wfp-layout` v1: базовый viewport, `bounds`, `zIndex`, `role`, `label` и `comment`; редакторские `gridSize` и диагонали не экспортируются;
- `generatePrompt.ts` — русский и английский промпты с приоритетом источников, семантикой и адаптивностью; схема включается только при явном override, JSON может быть ручным override;
- `proposal.ts` — предложения, ревизии, статусы, решения и проверка `.wireframeprompter-proposal.json`;
- `index.ts` — barrel-экспорт ядра.

Операции над документом преимущественно возвращают новые объекты. При пользовательском изменении обновляйте `updatedAt` через `touchDocument`. Элементы сортируются по `z` при генерации вывода. Перемещение, resize, удаление и дублирование пропускают заблокированные элементы; инспектор отдельно позволяет менять блокировку и порядок слоёв.

У линии вторая точка хранится в `x2`/`y2`, а `width`/`height` равны модулю разности координат. Начало координат — левый верхний угол, единицы — document points. Типы элементов: `rectangle`, `square`, `line`, `text`.

Форматы версионируются отдельно: документ — `wireframeprompter-layout` v1, предложение — `wireframeprompter-layout-proposal` v1. Для запроса ревью используется `wireframeprompter-review-request` с версией формата предложения. Импорт нормализует прежние идентификаторы `karkas-layout` и `karkas-layout-proposal` в новые форматы.

### Браузерный UI

- `main.tsx` — React entry point, локальные шрифты Inter/Fira Code и регистрация service worker; в VS Code service worker не регистрируется;
- `App.tsx` — композиция приложения, host-адаптер, загрузка, автосохранение, темы и переключение между редактором и ревью;
- `components/AppHeader.tsx`, `AppDialogs.tsx`, `EditorWorkspace.tsx` и `tools.ts` — шапка, модальные диалоги, рабочая область и описание инструментов. В шапке попап настроек редактора (шестерёнка): размер полотна и шаг сетки по умолчанию для новых документов, фон листа (по теме/светлый/тёмный/серый), цветовая идентификация блоков пастельной палитрой (`PASTEL_PALETTE`, ключ `colorKey` в `LayoutElement`), авто-переключение на курсор после рисования и повтор последнего инструмента по ПКМ. Настройки — `EditorPrefs` в core, хук `useEditorPrefs` хранит их в localStorage (`wireframeprompter.editor-settings.v2`); инструмент «Кнопка» (`B`) не вводит новый тип элемента: он создаёт `rectangle` с `role: 'button'`, который холст рисует скруглённым блоком с центрированной подписью, а JSON/промпт получают семантику через `role`;
- `components/EditorCanvas.tsx` — SVG-холст, pointer capture, жесты, pan/zoom и marquee selection; удержание `Space` временно включает панорамирование, а режим квадрата по `Alt` фиксируется на весь жест рисования (отпускание `Alt` до отпускания мыши не превращает квадрат обратно в прямоугольник); `CanvasElement.tsx` отвечает за отрисовку элемента и маркеров, `canvasTypes.ts` — за общие типы;
- `components/ClosedShapeDiagonals.tsx` — общие пунктирные диагонали прямоугольников и квадратов для холста и ревью;
- `components/Inspector.tsx` — свойства документа и выбранных элементов, включая `comment`, слои, схема без подписей, исключение размеров и действия с промптом;
- `components/OutputPanel.tsx` — textarea готового промпта в режиме `prompt`; действия и сброс ручных правок находятся в Inspector;
- `components/ProposalReview.tsx` — выбор среди 1–4 предложений, SVG/Unicode/JSON-представления и решения человека;
- `hooks/useDocumentHistory.ts` — undo/redo, максимум 80 прошлых состояний; `useAppKeyboard.ts` и `useClipboard.ts` — горячие клавиши и буфер обмена;
- `index.css` — точка входа стилей; `styles/base.css`, `editor.css`, `responsive.css` и `review.css` содержат систему стилей, адаптивность и ревью. В `base.css` у `body` сброшен `padding`: VS Code встраивает в каждый Webview `body { padding: 0 20px }`, без сброса приложение получает боковые отступы только внутри редактора.

Во время жеста на холсте изменения передаются как `transient`; по завершении `finishTransient` добавляет одну запись истории. Обычные действия используют `commit`. Не смешивайте эти режимы, иначе undo/redo будет фиксировать промежуточные кадры жеста.

### Абстракция платформы: `packages/editor-ui/src/platform/host.ts`

`HostAdapter` скрывает различия браузера и VS Code: загрузку, сохранение, импорт/экспорт, буфер, вставку промпта, вывод файлов и решения по предложениям. `App.tsx` и компоненты должны использовать этот интерфейс, а не обращаться к VS Code напрямую.

Браузерный адаптер находится в `web/src/browserHost.ts`; он хранит один текущий документ в `localStorage` под `wireframeprompter.autosave.v1`, предложения — под `wireframeprompter.proposals.v1`, тема в `App.tsx` — под `wireframeprompter.theme`. Экспорт выполняется скачиванием файлов. Браузер принимает `.wireframeprompter.json` и `.wireframeprompter-proposal.json`, но не запускает MCP и не читает `.wireframeprompter/` в workspace.

VS Code-адаптер находится в `vscode-extension/webview/src/vscodeHost.ts` и использует `acquireVsCodeApi`, `postMessage` и Webview state. При добавлении сообщения обновите обе стороны: `HostMessage`/адаптер и обработчик `WireFramePrompterPanel.handleMessage` в `vscode-extension/src/extension/WireFramePrompterPanel.ts`. Боковая панель документов (только режим `vscode`): панель шлёт `listProjects`, расширение отвечает `projectsListed` (список `.wireframeprompter/*.wireframeprompter.json` с именами и текущим файлом, обновляется после ready/сохранения/открытия) и открывает выбранный файл по `openProjectFile`; браузерный адаптер реализует оба метода как no-op, панель не показывается.

### Расширение: `vscode-extension/src/extension/`

- `extension.ts` — entry point, команды, активация, watcher и MCP provider; бандлится как `dist-extension/extension.cjs`, `vscode` остаётся external;
- `WireFramePrompterPanel.ts` — singleton Webview-панель и обработчик сообщений;
- `workspace.ts` — пути workspace, `safeFilename`, запись проектов и доступ к ProposalStore;
- `editor.ts` — отслеживание активного редактора и вставка промпта.

Панель читает собранный `dist/index.html`, переписывает локальные URL через `asWebviewUri` и добавляет CSP. `localResourceRoots` ограничен `dist/`. Не заменяйте локальные ресурсы удалёнными скриптами или шрифтами: это нарушит текущую модель CSP.

Расширение реализует значок Activity Bar, команды открытия/создания/экспорта/ревью, автосохранение в `.wireframeprompter/` первой папки workspace и восстановление через `workspaceState`. Активация при запуске (`onStartupFinished`) регистрирует MCP provider и watcher в фоне; конструктор автоматически открывается только при включённой пользовательской настройке `wireframeprompter.openOnStartup` (по умолчанию `false`). Настройку переключает команда `wfp.toggleOpenOnStartup`; она применяется со следующего запуска. Вручную конструктор открывается командой `wfp.open` (палитра команд) или ссылкой `Open the designer` в welcome-представлении Activity Bar. При появлении `review-request.json` watcher открывает вкладку ревью независимо от настройки автозапуска. Идентификаторы команд используют префикс `wfp` (`wfp.open`, `wfp.toggleOpenOnStartup`, `wfp.new`, `wfp.insertPrompt`, `wfp.insertChat`, `wfp.copyPrompt`, `wfp.exportProject`, `wfp.reviewProposals`), а отображаемые названия — `WFP: …`. Вставка в чат сначала пробует `workbench.action.openAgentsWindow` с черновиком `{ inputText, attachments: [] }` — промпт попадает в поле ввода Agents-окна (текущие агентные сессии); если команда недоступна или завершилась ошибкой, используется `workbench.action.chat.open` с `isPartialQuery: true`. Автоматической отправки нет. MCP provider `wireframeprompter.proposals` запускает собранный сервер через Electron/Node с `WIREFRAMEPROMPTER_WORKSPACE` и `ELECTRON_RUN_AS_NODE=1`.

Без открытого workspace автосохранение и работа с предложениями недоступны; экспорт через диалог остаётся возможным.

### MCP: `vscode-extension/src/mcp/`

- `index.ts` — автономный stdio entry point. Требует `WIREFRAMEPROMPTER_WORKSPACE` и разрешает путь через `path.resolve`; ошибки и диагностика идут в stderr, stdio зарезервирован для протокола;
- `server.ts` — создание сервера, подключение инструментов и ресурс `wireframeprompter://proposals`;
- `schemas.ts` — Zod-схемы и нормализация входных документов;
- `proposalTools.ts` и `reviewTools.ts` — операции с предложениями, человеческое ревью и контроль реализации;
- `presentation.ts` — текстовые и структурированные результаты;
- `store.ts` — хранилище `.wireframeprompter/proposals/<id>.wireframeprompter-proposal.json` и `.wireframeprompter/review-request.json`.

Инструменты: `create_layout_proposal`, `update_layout_proposal`, `list_layout_proposals`, `get_layout_proposal`, `compare_layout_proposals`, `present_layout_proposals`, `get_layout_review`, `prepare_layout_implementation`. Все возвращают текстовый fallback, а успешные результаты также `structuredContent`. Ресурс возвращает компактный JSON-список предложений.

Жизненный цикл предложения: `draft` → `in_review` → `accepted` или `changes_requested`; `archived` зарезервирован форматом, отдельного инструмента архивирования нет. Любое обновление увеличивает `revision`; передача нового документа дополнительно возвращает статус в `draft` и удаляет прежний feedback. `expectedRevision` защищает от перезаписи более новой ревизии.

Запись предложений и review request атомарна через временный файл и `rename`. Идентификаторы проверяются регулярным выражением перед формированием пути.

**Не добавляйте MCP-инструмент самостоятельного принятия макета агентом.** Решение должен принимать человек в UI. Не ослабляйте проверку в `prepare_layout_implementation`: до статуса `accepted` реализация заблокирована.

## Стиль кода и соглашения

- Пакет использует ESM (`"type": "module"`); Extension Host и MCP на выходе собираются в CJS с target `node24`.
- Каждый исходный и поддерживаемый вручную файл должен содержать не более 300 строк. Сгенерированные lockfile, `dist/`, `dist-extension/`, `dist-mcpb/` и VSIX в это ограничение не входят.
- Стиль кода — Google: два пробела, одинарные кавычки, обязательные точки с запятой, 80 колонок. Форматирование закреплено Prettier (`.prettierrc`) и правилами `eslint-config-google`; перед коммитом прогоняйте `pnpm format` — ручное следование не требуется.
- Используйте TypeScript-типы и `import type`; избегайте `any` и сохраняйте проверки входных данных на внешних границах.
- UI импортирует ядро через `@/core`; оба product host и Extension Host/MCP используют workspace-пакет `@wireframeprompter/core`. Aliases настроены для Vite и TypeScript.
- React-компоненты — функциональные, состояние и побочные эффекты — через hooks. Соблюдайте правила `eslint-plugin-react-hooks` и `react-refresh`.
- Иконки — `lucide-react`; шрифты уже поставляются пакетами `@fontsource`, не добавляйте внешние CDN.
- Пользовательские строки, ошибки и основная документация — на русском. Язык интерфейса и промпта выбирается по языку системы: `packages/editor-ui/src/i18n.ts` определяет `uiLanguage` из `navigator.language` (русский только для `ru*`, для всех остальных — английский) и хранит словарь `t(key)`; Extension Host использует `vscode.env.language` через `l(ru, en)` из `vscode-extension/src/extension/locale.ts`, а `package.json` локализован через `package.nls.json` (английский по умолчанию) и `package.nls.ru.json`. Новые строки UI добавляйте в словарь `i18n.ts`, а не литералами. Генератор промпта поддерживает русский и английский; часть технических комментариев и названий тестов — на английском.
- Основной UI стилизован именованными классами из `styles/`, а не utility-first Tailwind-разметкой. Цвета берите из существующих CSS-переменных; тема переключается через `:root[data-theme='dark']`.
- Основные адаптивные границы — 1500, 1100, 900, 767 и 430 px. Режимы `draw` и `prompt` переключаются в одной области, Inspector на мобильном становится drawer. Сохраняйте `:focus-visible`, touch-размеры и `prefers-reduced-motion`.
- Весь проект (веб-приложение и расширение VS Code) распространяется под MIT (`LICENSE` в корне и `vscode-extension/LICENSE`, поле `license` в `vscode-extension/package.json`); лицензии сторонних ресурсов перечислены в `CREDITS.md`, лицензии npm-зависимостей — в `NOTICE.md`. NOTICE.md копируется в дистрибутивы при сборке: `web/scripts/copy-notice.mjs` — в `web/dist`, `vscode-extension/scripts/copy-notice.mjs` — в VSIX (генерируемый `vscode-extension/NOTICE.md` в `.gitignore`), в `.mcpb` — шагом `build-mcpb.mjs`; `dist-mcpb/**` исключён из VSIX через `.vscodeignore`.

## Тестирование и ручная проверка

Сейчас есть три тестовых файла и 14 тестов:

- `packages/core/src/core.test.ts` — операции, resize, генераторы и сериализация;
- `packages/core/src/proposal.test.ts` — ревизии, сброс решения и round-trip предложения;
- `vscode-extension/src/mcp/server.test.ts` — реальный MCP client/server через `InMemoryTransport`, временное файловое хранилище, сравнение вариантов, stale revision, review gate и ресурс.

Запускайте `pnpm test` после изменений ядра или MCP. Для MCP-тестов используйте временные каталоги, закрывайте client/server и удаляйте каталог после теста, как в `server.test.ts`. Отдельного Vitest-конфига, coverage- или watch-скриптов нет.

Автоматических React/DOM-, browser E2E- и VS Code Extension Host-тестов в проекте нет. После изменений UI вручную проверьте создание и редактирование макета, все три вывода, сохранение/восстановление, импорт/экспорт, ревью и мобильную раскладку. После изменений extension/MCP дополнительно проверьте собранный VSIX или Extension Host и реальный stdio MCP-сценарий, а не только импорт модулей.

Минимальная проверка перед передачей изменений:

```bash
pnpm test
pnpm lint
pnpm build:web
pnpm build:extension
```

## Безопасность и целостность данных

- Сохраняйте локальную модель: MCP — stdio-процесс без сетевого сервера, облачных учётных данных и отправки макетов наружу.
- Не отключайте Zod- и parse-проверки на границах MCP и импорта JSON.
- Сохраняйте проверку идентификаторов перед доступом к файлам и санитизацию имён файлов в расширении.
- Сохраняйте атомарную запись предложений и review request, чтобы watcher не прочитал частичный JSON.
- Не расширяйте Webview CSP и `localResourceRoots` без необходимости; не вставляйте непроверенный HTML в Webview.
- Не позволяйте автосохранению молча выглядеть успешным при отсутствии workspace. Помните, что очистка браузерных данных удаляет browser-only документы и решения.
- Human review и `expectedRevision` — часть модели безопасности рабочего процесса, а не только UI-логика.

## Упаковка и развёртывание

`pnpm package:extension` создаёт `vscode-extension/wireframeprompter-<version>.vsix`; runtime-зависимости MCP включаются в bundle, поэтому `node_modules` в VSIX не нужен. Установка выполняется через **Install from VSIX…** или из корня репозитория:

```bash
code --install-extension vscode-extension/wireframeprompter-0.1.0.vsix
```

Браузерная production-сборка находится в `web/dist/` и использует относительный `base: './'`; её можно независимо разместить как статический сайт. PWA настроена на auto-update; навигационные запросы используют стратегию NetworkOnly. Service worker не должен регистрироваться внутри VS Code Webview.

Для отдельного MCP-клиента используйте `vscode-extension/dist-extension/mcp-server.cjs`, команду `node` и переменную окружения `WIREFRAMEPROMPTER_WORKSPACE` с путём к workspace. Автоматическое открытие Webview по `review-request.json` обеспечивает именно расширение VS Code.

Для публикации MCP-сервера в официальном MCP Registry (registry.modelcontextprotocol.io, `registryType: mcpb`) соберите MCP Bundle: `pnpm --filter wireframeprompter build:mcpb` (требует готовый `dist-extension/mcp-server.cjs`). Манифест бандла — `vscode-extension/mcpb/manifest.json` (спека MCPB 0.3, `server.type: "node"`, workspace передаётся через `user_config` → `WIREFRAMEPROMPTER_WORKSPACE`), сборка — `vscode-extension/scripts/build-mcpb.mjs` через CLI `@anthropic-ai/mcpb pack`: на выходе `vscode-extension/dist-mcpb/wireframeprompter-<version>.mcpb` и готовый `server.json` с `fileSha256`. Namespace и URL asset берутся из публичного GitHub-зеркала репозитория (основной репозиторий на GitLab приватный, поэтому .mcpb хостится на GitHub Releases): `MCPB_GITHUB_REPO=<owner>/<repo>` определяет и `identifier`, и имя `io.github.<owner>/wireframeprompter`. `scripts/release.mjs` для extension при бампе версии пересобирает бандл. Полный цикл публикации автоматизирован в GitHub Actions `.github/workflows/mcpb-release.yml`: тег `mcp-v*` доезжает до GitHub push-зеркалированием, джоб собирает бандл, создаёт релиз с asset (`scripts/publish-mcpb-github.mjs` через `GITHUB_TOKEN`) и публикует в реестр (`mcp-publisher login github-oidc` — OIDC работает только для `io.github.*`-namespace; токенов в secrets не нужно). Локально тот же путь: `GH_TOKEN=<PAT> GITHUB_REPO=<owner>/<repo> node scripts/publish-mcpb-github.mjs <тег>`, затем `mcp-publisher login github` и `mcp-publisher publish` из `dist-mcpb/`.

Основной git-репозиторий проекта приватный (GitLab, `origin`), основная ветка — `main`; публичное зеркало — GitHub-репозиторий (см. раздел CI/CD). URL приватного репозитория намеренно не указывается.

CI/CD — GitLab-пайплайн в `.ci/.gitlab-ci.yml` (в настройках проекта GitLab путь к конфигу должен быть `.ci/.gitlab-ci.yml`), по образцу соседнего проекта ghostwriter: стадии codeCheck (ESLint + tsc) → test (Vitest) → build (образы `frontend` и `deployer` в GitLab registry, VSIX-артефакт) → deploy на тот же хост через DooD-ранер (теги `docker` и `deploy`); пайплайн только на ветке main. Публикации в GitHub Actions на тегах, которые доезжают до GitHub push-зеркалированием (основной репозиторий GitLab приватный, публичное зеркало на GitHub — GitLab → Settings → Repository → Mirroring repositories): `mcpb-release.yml` на тегах `mcp-v*` собирает `.mcpb`, создаёт релиз с asset и публикует в MCP Registry через OIDC; `vsix-release.yml` на тегах `vsix-v*` собирает VSIX, создаёт релиз с asset и публикует в VS Code Marketplace и Open VSX через OIDC Trusted Publishing (долгоживущие токены не нужны; publisher расширения — `KOVSS`); `webapp-release.yml` на тегах `webapp-v*` собирает web и прикладывает zip `web/dist` к релизу GitHub. Деплой — nginx за traefik: лендинг из `landing/` на `/`, статическая web-версия на `/app/`; переменные GitLab CI/CD: `BASE_DIR`, `DOMAIN_NAME`, `HOST`, `WEB_PORT` (значения хранятся только в CI/CD-переменных и `$BASE_DIR/shared/.env`, в репозитории умолчаний и примеров реальных значений нет); на хосте нужен `$BASE_DIR/shared/.env` с `TRAEFIK_NETWORK` и `WEB_PORT` (шаблон — `deploy/production-env.example`). Файлы деплоя: `deploy/frontend.Dockerfile` (pnpm-сборка web + копирование landing → nginx), `deploy/nginx.conf`, `deploy/docker-compose.prod.yml`, `deploy/deployer.Dockerfile`, `deploy/deploy-host.sh`; контекст docker-сборки ограничен корневым `.dockerignore`. GitLab-пайплайн публикует расширение только как VSIX-артефакт; Marketplace и Open VSX обслуживают GitHub Actions.

`landing/` — статический лендинг без сборки (index.html + changelog.html + styles.css + theme.js + i18n.js + compare.js + logo.svg + logo.png + favicon.png + robots.txt + sitemap.xml + llms.txt + llms-full.txt): описание, слайдер сравнения скриншотов (два слайда — редактор и промпт; слева светлая тема, справа тёмная, сепаратор по центру перетаскивается и доступен с клавиатуры как `role=slider`), ссылки на скачивание VSIX и исходников ведут на GitHub-зеркало (releases и репозиторий), ссылка на веб-версию (`/app/`), блок лицензии MIT на главной, а юридические тексты (`#privacy`, `#terms`) — на отдельной странице `legal.html` со ссылками из подвала. Документация — `docs.html` (установка, редактор, форматы, таблица MCP-инструментов, ручное подключение MCP), ссылка в подвале; история релизов — `changelog.html` (секции продуктовых релизов из `CHANGELOG.md`, русский и английский блоки, без инфраструктурной секции), ссылка в подвале всех страниц и в `sitemap.xml`/`llms*.txt`; заголовок страницы задаётся атрибутом `data-doc-title` на `<html>`. В карточке лицензии — иконка весов. В шапке лендинга только «Скачать» и «Использовать в вебе» плюс переключатель темы. Скриншоты (`landing/screenshots/`) сняты с реального UI на английском. Локализация лендинга: русский — если геоопределение (ipwho.is) возвращает `country_code: RU`, для остальных — английский; при недоступном geo-сервисе — по `navigator.language`. Тема следует `prefers-color-scheme`, кнопка-переключатель сохраняет выбор в `localStorage` (`wfp-landing-theme`); палитра лендинга — navy #1f2740, синий #2e7ce6, бирюзовый #17be99 и коралловый #ef4e3b; фирменный знак — горизонтальный градиент от тёмного navy к голубому #38bdf8 и зелёному #22c55e. Логотип в шапке лендинга и favicon — иконка расширения (`vscode-extension/assets/icon.png`, 1024×1024; векторный вариант — `vscode-extension/assets/icon.svg`, viewBox `7.75 9.75 88.5 82.5`): проволочный контур каркаса с X, скобкой и тремя строками; в адаптивных местах начало градиента — `currentColor`. В `landing/` — копии `logo.svg` (SVG-фавикон и og-иллюстрация), `logo.png` (512×512) и `favicon.png` (128×128, иконка вписана с полями); шапка всех страниц и hero-секция index.html используют встроенный векторный SVG-знак (та же геометрия, что у `WireFrameLogo`, viewBox `7.75 9.75 88.5 82.5`) без плашки: начало градиента — `currentColor` (наследует `--ink`), далее голубой `#38bdf8` и зелёный `#22c55e`. Знак (проволочный каркас со скруглёнными углами, X в верхней ячейке и сквозной X по корпусу, скобка с тремя строками) остаётся в hero-секции index.html. `vscode-extension/assets/activity-bar.svg` — темизируемый (currentColor) монохромный силуэт того же знака для Activity Bar (градиент убран, все штрихи — `currentColor`).
