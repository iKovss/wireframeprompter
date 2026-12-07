# WireFramePrompter

Визуальный конструктор wireframe-макетов для браузера и VS Code. Преобразует макеты в Unicode/ASCII-схемы, JSON с точной геометрией и промпты для LLM. Локальный MCP-сервер позволяет ИИ предлагать варианты, которые пользователь сравнивает и согласовывает.

## Структура

- [`web/`](./web/) — браузерное приложение/PWA, отдельная версия и самостоятельная production-сборка.
- [`vscode-extension/`](./vscode-extension/) — VS Code extension, отдельная версия, Webview и MCP-сервер.
- [`packages/core/`](./packages/core/) и [`packages/editor-ui/`](./packages/editor-ui/) — общий код workspace; продуктовые версии от него не зависят.

## Разработка

Нужны Node.js 24+ и pnpm 11. Установите зависимости из корня репозитория:

```bash
pnpm install --frozen-lockfile
```

Для разработки и сборки продуктов используйте независимые команды:

```bash
pnpm --filter @wireframeprompter/web dev
pnpm build:web

pnpm --filter wireframeprompter dev
pnpm build:extension
pnpm package:extension
```

Web build создаёт статические файлы в `web/dist/`; их можно публиковать на любом static hosting независимо от расширения. Сборка VS Code находится в `vscode-extension/dist/` и `vscode-extension/dist-extension/`; `pnpm package:extension` создаёт VSIX. Версия веб-приложения задаётся в `web/package.json`, версия расширения — в `vscode-extension/package.json`.

Общие проверки:

```bash
pnpm test
pnpm lint
```

Подробности по сценариям и MCP: [`vscode-extension/README.md`](./vscode-extension/README.md). Исторический архитектурный анализ до разделения сохранён в [architecture artifacts](./.github/modernize/rearchitecture/artifacts/architecture_index.md).
