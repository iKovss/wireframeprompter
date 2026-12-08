# Deployer image: compose-файл + скрипт деплоя.
# Job-контейнер только pull/run — checkout на хост не копируется.
FROM docker:27-cli

WORKDIR /opt/deploy

COPY deploy/docker-compose.prod.yml ./docker-compose.prod.yml
COPY deploy/deploy-host.sh ./deploy-host.sh

RUN chmod +x /opt/deploy/deploy-host.sh

ENTRYPOINT ["/bin/sh", "/opt/deploy/deploy-host.sh"]
