# WireFramePrompter

Визуальный конструктор wireframe-макетов для браузера и VS Code. Преобразует макеты в Unicode/ASCII-схемы, JSON с точной геометрией и промпты для LLM. Через локальный MCP-сервер ИИ может предлагать варианты макетов, а пользователь — сравнивать и согласовывать их до начала реализации.

## Клонирование

```bash
git clone <private-gitlab-repo>
cd wireframeprompter
```

## Разработка

Исходный проект находится в каталоге `app/`. Требуются Node.js 24+ и pnpm 11; версия Node.js указана в `app/.nvmrc`, а pnpm закреплена полем `packageManager`. Если pnpm недоступен, сначала выполните `corepack enable`.

```bash
cd app
pnpm install --frozen-lockfile
pnpm run dev
```

## Сборка расширения VS Code

Из корня репозитория выполните:

```bash
cd app
pnpm install --frozen-lockfile
pnpm test
pnpm run lint
pnpm run package
```

Установка с флагом `--frozen-lockfile` использует зависимости строго по `pnpm-lock.yaml`. Команда `pnpm run package` автоматически выполняет полную сборку браузерного UI/Webview, Extension Host и MCP-сервера, после чего создаёт установочный пакет `app/wireframeprompter-2.0.0.vsix`. Отдельно устанавливать `vsce` глобально не нужно.

Если нужны только файлы сборки без VSIX, используйте `pnpm run build`. Для установки пакета из каталога `app/` выполните:

```bash
code --install-extension wireframeprompter-2.0.0.vsix
```

Также пакет можно установить через **Extensions → … → Install from VSIX…**. Подробное описание этапов сборки, установки, форматов проекта и MCP находится в [«Установка и формат проекта.md»](./Установка%20и%20формат%20проекта.md) и [app/README.md](./app/README.md).
