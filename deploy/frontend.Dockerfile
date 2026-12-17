# Web-сборка wireframeprompter: pnpm workspace → статический PWA-бандл → nginx.
# Контекст сборки — корень репозитория (нужны packages/* и корневой lockfile).

FROM node:24-alpine AS build
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml tsconfig.base.json NOTICE.md ./
COPY packages/ ./packages/
COPY web/ ./web/
# Манифест расширения нужен pnpm для разрешения workspace, его зависимости не ставятся.
COPY vscode-extension/package.json ./vscode-extension/package.json
RUN pnpm install --frozen-lockfile --filter @wireframeprompter/web...
RUN pnpm build:web

FROM nginx:1.27-alpine AS run
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
# Лендинг — корень сайта, веб-версия приложения — /app/.
COPY landing/ /usr/share/nginx/html/
COPY --from=build /app/web/dist /usr/share/nginx/html/app
EXPOSE 80
