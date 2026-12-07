# WireFramePrompter Web

Самостоятельное браузерное приложение/PWA. Версия продукта задаётся в этом каталоге в `package.json`; сборка и выпуск не требуют сборки VS Code extension.

Из корня workspace:

```bash
pnpm install --frozen-lockfile
pnpm --filter @wireframeprompter/web dev
pnpm build:web
```

Production-файлы находятся в `web/dist/` и могут быть размещены на static hosting. Провайдер и шаг деплоя намеренно не закреплены за проектом: выберите hosting независимо от Marketplace-публикации расширения.
