# WireFramePrompter — руководство для AI-агентов

## Назначение и формы поставки

«WireFramePrompter» — визуальный конструктор wireframe-макетов с двумя связанными сценариями:

- **макет → промпт:** документ преобразуется в Unicode/ASCII-схему, JSON с точной геометрией и промпт для LLM;
- **ИИ → предложения → ревью → реализация:** MCP-агент сохраняет варианты макетов, человек сравнивает их и принимает решение, а материалы реализации становятся доступны только после явного принятия варианта.

Одна кодовая база собирается в двух формах:

1. самостоятельное браузерное React-приложение с PWA;
2. расширение VS Code, которое показывает тот же UI в Webview и регистрирует локальный stdio MCP-сервер.

Приложение само не вызывает LLM, не генерирует HTML и не имеет удалённого backend. Корневой `README.md` содержит краткое описание и команды запуска. Пользовательская документация и примеры форматов находятся в `app/README.md`; корневой `Установка и формат проекта.md` содержит ту же документацию.

Весь исходный npm-проект расположен в `app/`. В корне репозитория нет `package.json`, поэтому команды npm запускайте из `app/`.

## Технологии и требования

- React 19, TypeScript 5.9, Vite 7 и `vite-plugin-pwa`;
- SVG-холст и CSS; Tailwind CSS 3, PostCSS и Autoprefixer также подключены;
- VS Code API `^1.146.0` — используется API регистрации MCP, недоступный в более ранних версиях;
- MCP TypeScript SDK v2 (`@modelcontextprotocol/server`, в тестах также `client`) и Zod 4;
- esbuild для отдельных CommonJS-бандлов Extension Host и MCP;
- Vitest для модульных и протокольных тестов;
- Node.js 20+ для автономного MCP и Node-совместимых бандлов.

Менеджер пакетов — npm, lockfile — `app/package-lock.json` (lockfileVersion 3). Для воспроизводимой установки используйте `npm ci`.

## Ключевые конфигурационные файлы

- `app/package.json` — npm-зависимости и скрипты, а также манифест расширения: entry point, команды, Activity Bar, активация и MCP provider;
- `app/tsconfig.json` — project references на `tsconfig.app.json` и `tsconfig.node.json`; alias `@/*` ведёт в `src/*`;
- `app/tsconfig.app.json` — строгая проверка всего `src`, DOM и Node-типы, `noEmit`, JSX `react-jsx`;
- `app/tsconfig.node.json` — отдельная проверка `vite.config.ts`;
- `app/vite.config.ts` — React, PWA, относительный `base: './'`, порт dev-сервера 3000 и alias `@`;
- `app/eslint.config.js` — flat config ESLint 9 для TypeScript/TSX, рекомендации TypeScript, React Hooks и React Refresh;
- `app/tailwind.config.js` и `app/postcss.config.js` — Tailwind, `tailwindcss-animate` и Autoprefixer;
- `app/.vscodeignore` — исключения VSIX: исходники, тесты, конфигурация, `node_modules`, прежние VSIX и другое;
- `app/.gitignore` — игнорирует `node_modules`, `dist`, `dist-extension`, VSIX, логи и локальные editor-файлы.

Отдельного Prettier-, Vitest-, CI- или publish-конфига в проекте нет.

## Команды разработки и сборки

```bash
cd app
npm ci

npm run dev             # Vite dev-сервер, порт 3000
npm run preview         # предпросмотр собранного browser/PWA-пакета

npm test                # все тесты Vitest
npm run lint            # ESLint по TypeScript/TSX

npm run build:web       # tsc -b + Vite → dist/
npm run build:extension # esbuild → dist-extension/extension.cjs
npm run build:mcp       # esbuild → dist-extension/mcp-server.cjs
npm run build           # build:web, затем build:extension и build:mcp
npm run package         # полная сборка + VSIX через vsce --no-dependencies
```

`npm run build:web` выполняет и проверку TypeScript, поэтому отдельный скрипт `typecheck` не нужен. Включены `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch` и `noUncheckedSideEffectImports`.

После изменений Webview или MCP для расширения нужна полная `npm run build`: VS Code загружает UI из `dist/`, а MCP provider запускает `dist-extension/mcp-server.cjs`.

## Архитектура и организация кода

### Общее ядро: `app/src/core/`

Ядро не зависит от React, DOM, `localStorage`, Node.js или VS Code API. Сохраняйте эту границу: оно используется браузером, Extension Host и MCP-процессом.

- `types.ts` — документ, элементы, настройки вывода и результат генерации; константы формата `wireframeprompter-layout`, версия 1;
- `document.ts` — создание и идентификаторы документов/элементов, snap, перемещение, копирование, удаление, порядок слоёв, `touchDocument` и `elementBounds`;
- `geometry.ts` — hit testing, выделение рамкой и resize;
- `serialize.ts` — JSON-сериализация и проверка импортируемого документа;
- `generateScheme.ts` — Unicode/ASCII-схема с регулируемой плотностью;
- `generateJson.ts` — точная геометрия, абсолютные и процентные размеры, `diagonals: 'dashed'` для замкнутых фигур;
- `generatePrompt.ts` — русский и английский промпты; схема и JSON могут быть ручными override;
- `proposal.ts` — предложения, ревизии, статусы, решения и проверка `.wireframeprompter-proposal.json`;
- `index.ts` — barrel-экспорт ядра.

Операции над документом преимущественно возвращают новые объекты. При пользовательском изменении обновляйте `updatedAt` через `touchDocument`. Элементы сортируются по `z` при генерации вывода. Перемещение, resize, удаление и дублирование пропускают заблокированные элементы; инспектор отдельно позволяет менять блокировку и порядок слоёв.

У линии вторая точка хранится в `x2`/`y2`, а `width`/`height` равны модулю разности координат. Начало координат — левый верхний угол, единицы — document points. Типы элементов: `rectangle`, `square`, `line`, `text`.

Форматы версионируются отдельно: документ — `wireframeprompter-layout` v1, предложение — `wireframeprompter-layout-proposal` v1. Для запроса ревью используется `wireframeprompter-review-request` с версией формата предложения. Импорт нормализует прежние идентификаторы `karkas-layout` и `karkas-layout-proposal` в новые форматы.

### Браузерный UI

- `main.tsx` — React entry point, локальные шрифты Inter/Fira Code и регистрация service worker; в VS Code service worker не регистрируется;
- `App.tsx` — выбор host-адаптера, загрузка и автосохранение, инструменты, выделение, буфер обмена, горячие клавиши, темы, диалоги и переключение между редактором и ревью;
- `components/EditorCanvas.tsx` — SVG-рисование, pointer capture, перемещение, resize, pan/zoom и marquee selection;
- `components/ClosedShapeDiagonals.tsx` — общие пунктирные диагонали прямоугольников и квадратов для холста и ревью;
- `components/Inspector.tsx` — свойства документа и выбранных элементов, слои и настройки вывода;
- `components/OutputPanel.tsx` — вкладки «Схема», «JSON», «Готовый промпт», ручные правки, сброс, копирование и сохранение `.txt`/`.md`;
- `components/ProposalReview.tsx` — выбор среди 1–4 предложений, SVG/Unicode/JSON-представления и решения человека;
- `hooks/useDocumentHistory.ts` — undo/redo, максимум 80 прошлых состояний;
- `index.css` — основная система стилей, CSS-переменные OKLCH, светлая/тёмная темы и адаптивная раскладка.

Во время жеста на холсте изменения передаются как `transient`; по завершении `finishTransient` добавляет одну запись истории. Обычные действия используют `commit`. Не смешивайте эти режимы, иначе undo/redo будет фиксировать промежуточные кадры жеста.

### Абстракция платформы: `app/src/platform/host.ts`

`HostAdapter` скрывает различия браузера и VS Code: загрузку, сохранение, импорт/экспорт, буфер, вставку промпта, вывод файлов и решения по предложениям. `App.tsx` и компоненты должны использовать этот интерфейс, а не обращаться к VS Code напрямую.

Браузерный адаптер хранит один текущий документ в `localStorage` под `wireframeprompter.autosave.v1`, предложения — под `wireframeprompter.proposals.v1`, тема в `App.tsx` — под `wireframeprompter.theme`. Экспорт выполняется скачиванием файлов. Браузер принимает `.wireframeprompter.json` и `.wireframeprompter-proposal.json`, но не запускает MCP и не читает `.wireframeprompter/` в workspace.

VS Code-адаптер использует `acquireVsCodeApi`, `postMessage` и Webview state. При добавлении сообщения обновите обе стороны: `HostMessage`/адаптер и обработчик `WireFramePrompterPanel.handleMessage` в `extension.ts`.

### Расширение: `app/src/extension/extension.ts`

Entry point бандлится как `dist-extension/extension.cjs`, `vscode` остаётся external.

`WireFramePrompterPanel` — singleton Webview-панель. Она читает собранный `dist/index.html`, переписывает локальные URL через `asWebviewUri` и добавляет CSP. `localResourceRoots` ограничен `dist/`. Не заменяйте локальные ресурсы удалёнными скриптами или шрифтами: это нарушит текущую модель CSP.

Расширение реализует:

- значок `assets/activity-bar.svg` и панель Activity Bar с командами открытия и создания макета;
- команды `wireframeprompter.open`, `wireframeprompter.new`, `wireframeprompter.insertPrompt`, `wireframeprompter.copyPrompt`, `wireframeprompter.exportProject`, `wireframeprompter.reviewProposals`;
- автосохранение в `.wireframeprompter/<имя>.wireframeprompter.json` первой папки workspace;
- восстановление последнего документа через `workspaceState` и ключ `wireframeprompter.lastProject`;
- FileSystemWatcher для `**/.wireframeprompter/review-request.json` с небольшой задержкой перед открытием ревью;
- MCP provider `wireframeprompter.proposals`, запускающий собранный сервер через Electron/Node с `WIREFRAMEPROMPTER_WORKSPACE` и `ELECTRON_RUN_AS_NODE=1`.

Без открытого workspace автосохранение и работа с предложениями недоступны; экспорт через диалог остаётся возможным. Имена файлов проектов и экспорта санитизируются функцией `safeFilename`.

### MCP: `app/src/mcp/`

- `index.ts` — автономный stdio entry point. Требует `WIREFRAMEPROMPTER_WORKSPACE` и разрешает путь через `path.resolve`; ошибки и диагностика идут в stderr, stdio зарезервирован для протокола;
- `server.ts` — Zod-схемы, нормализация входных документов, восемь инструментов и ресурс `wireframeprompter://proposals`;
- `store.ts` — хранилище `.wireframeprompter/proposals/<id>.wireframeprompter-proposal.json` и `.wireframeprompter/review-request.json`.

Инструменты: `create_layout_proposal`, `update_layout_proposal`, `list_layout_proposals`, `get_layout_proposal`, `compare_layout_proposals`, `present_layout_proposals`, `get_layout_review`, `prepare_layout_implementation`. Все возвращают текстовый fallback, а успешные результаты также `structuredContent`. Ресурс возвращает компактный JSON-список предложений.

Жизненный цикл предложения: `draft` → `in_review` → `accepted` или `changes_requested`; `archived` зарезервирован форматом, отдельного инструмента архивирования нет. Любое обновление увеличивает `revision`; передача нового документа дополнительно возвращает статус в `draft` и удаляет прежний feedback. `expectedRevision` защищает от перезаписи более новой ревизии.

Запись предложений и review request атомарна через временный файл и `rename`. Идентификаторы проверяются регулярным выражением перед формированием пути.

**Не добавляйте MCP-инструмент самостоятельного принятия макета агентом.** Решение должен принимать человек в UI. Не ослабляйте проверку в `prepare_layout_implementation`: до статуса `accepted` реализация заблокирована.

## Стиль кода и соглашения

- Пакет использует ESM (`"type": "module"`); Extension Host и MCP на выходе собираются в CJS с target `node20`.
- Два пробела, одинарные кавычки, без точек с запятой. Следуйте окружающему форматированию — отдельного Prettier-конфига нет.
- Используйте TypeScript-типы и `import type`; избегайте `any` и сохраняйте проверки входных данных на внешних границах.
- В UI импорты ядра обычно идут через alias `@/`; Node entry points, Extension Host и MCP используют относительные импорты (`../core`). Alias настроен в Vite и tsconfig.
- React-компоненты — функциональные, состояние и побочные эффекты — через hooks. Соблюдайте правила `eslint-plugin-react-hooks` и `react-refresh`.
- Иконки — `lucide-react`; шрифты уже поставляются пакетами `@fontsource`, не добавляйте внешние CDN.
- Пользовательские строки, ошибки и основная документация — на русском. Генератор промпта дополнительно поддерживает английский; часть технических комментариев и названий тестов также на английском.
- Основной UI стилизован именованными классами в `index.css`, а не utility-first Tailwind-разметкой. Цвета берите из существующих CSS-переменных; тема переключается через `:root[data-theme='dark']`.
- Основные адаптивные границы — 1500, 1100, 900, 767 и 430 px. На мобильном редактор/результат разделены, Inspector становится drawer. Сохраняйте `:focus-visible`, touch-размеры и `prefers-reduced-motion`.
- Лицензии сторонних ресурсов перечислены в `app/CREDITS.md`; проект распространяется под MIT (`app/LICENSE`).

## Тестирование и ручная проверка

Сейчас есть три тестовых файла и 14 тестов:

- `src/core/core.test.ts` — операции, resize, генераторы и сериализация;
- `src/core/proposal.test.ts` — ревизии, сброс решения и round-trip предложения;
- `src/mcp/server.test.ts` — реальный MCP client/server через `InMemoryTransport`, временное файловое хранилище, сравнение вариантов, stale revision, review gate и ресурс.

Запускайте `npm test` после изменений ядра или MCP. Для MCP-тестов используйте временные каталоги, закрывайте client/server и удаляйте каталог после теста, как в `server.test.ts`. Отдельного Vitest-конфига, coverage- или watch-скриптов нет.

Автоматических React/DOM-, browser E2E- и VS Code Extension Host-тестов в проекте нет. После изменений UI вручную проверьте создание и редактирование макета, все три вывода, сохранение/восстановление, импорт/экспорт, ревью и мобильную раскладку. После изменений extension/MCP дополнительно проверьте собранный VSIX или Extension Host и реальный stdio MCP-сценарий, а не только импорт модулей.

Минимальная проверка перед передачей изменений из каталога `app/`:

```bash
npm test
npm run lint
npm run build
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

`npm run package` из `app/` создаёт `app/wireframeprompter-<version>.vsix`; runtime-зависимости MCP включаются в bundle, поэтому `node_modules` в VSIX не нужен. Установка выполняется через **Install from VSIX…** или из корня репозитория:

```bash
code --install-extension app/wireframeprompter-2.0.0.vsix
```

Браузерная production-сборка находится в `app/dist/` и использует относительный `base: './'`; её можно обслуживать как статический сайт. PWA настроена на auto-update; навигационные запросы используют стратегию NetworkOnly. Service worker не должен регистрироваться внутри VS Code Webview.

Для отдельного MCP-клиента используйте `app/dist-extension/mcp-server.cjs`, команду `node` и переменную окружения `WIREFRAMEPROMPTER_WORKSPACE` с путём к workspace. Автоматическое открытие Webview по `review-request.json` обеспечивает именно расширение VS Code.

Git-репозиторий проекта: `<private-gitlab-repo>` (`origin`), основная ветка — `main`.

Автоматических CI/CD-, publish- и hosting-конфигураций в проекте нет. `vsce package` выполняет только локальную упаковку и не публикует расширение в Marketplace.
