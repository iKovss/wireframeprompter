# WireFramePrompter

Визуальный конструктор wireframe-макетов для браузера и VS Code. Преобразует макеты в Unicode/ASCII-схемы, JSON с точной геометрией и промпты для LLM. Через локальный MCP-сервер ИИ может предлагать варианты макетов, а пользователь — сравнивать и согласовывать их до начала реализации.

## Клонирование

```bash
git clone <private-gitlab-repo>
cd wireframeprompter
```

## Разработка

Исходный npm-проект находится в каталоге `app/`:

```bash
cd app
npm ci
npm run dev
```

Проверка и сборка:

```bash
npm test
npm run lint
npm run build
npm run package
```

Последняя команда создаёт установочный VSIX в `app/`. Подробное руководство по установке, форматам проекта и MCP находится в [«Установка и формат проекта.md»](./Установка%20и%20формат%20проекта.md) и [app/README.md](./app/README.md).
