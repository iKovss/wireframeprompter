#!/bin/sh
# Деплой wireframeprompter на хосте раннера (DooD). Запускается из образа deployer:
# compose-файл уже в образе, checkout job-контейнера не монтируется.
# Ожидает mounts: $BASE_DIR:$BASE_DIR, /var/run/docker.sock и --network host.
#
# BASE_DIR смонтирован 1:1, поэтому внутри контейнера пути совпадают с хостовыми
# и compose читает shared/.env напрямую по $BASE_DIR/shared/.env (см. env_file).
set -eu

fail() {
  echo "ERROR: $*" >&2
  exit 1
}

: "${BASE_DIR:?BASE_DIR is required}"
: "${DOMAIN_NAME:?DOMAIN_NAME is required}"
: "${DOCKER_TAG:?DOCKER_TAG is required}"
: "${CI_REGISTRY:?CI_REGISTRY is required}"
: "${CI_REGISTRY_IMAGE:?CI_REGISTRY_IMAGE is required}"
: "${CI_REGISTRY_USER:?CI_REGISTRY_USER is required}"
: "${CI_REGISTRY_PASSWORD:?CI_REGISTRY_PASSWORD is required}"

case "$BASE_DIR" in
  /*) ;;
  *) fail "BASE_DIR must be an absolute path" ;;
esac
case "$BASE_DIR" in
  *..*) fail "BASE_DIR must not contain '..'" ;;
esac
while [ "$BASE_DIR" != "/" ] && [ "${BASE_DIR%/}" != "$BASE_DIR" ]; do
  BASE_DIR="${BASE_DIR%/}"
done
[ "$BASE_DIR" != "/" ] || fail "BASE_DIR must not be '/'"

# Читает последнее значение ключа из .env, снимая \r, пробелы и внешние кавычки.
read_env() {
  awk -v key="$1" '
    {
      sub(/\r$/, "")
      line = $0
      sub(/^[[:space:]]+/, "", line)
      if (index(line, key "=") == 1) {
        val = substr(line, length(key) + 2)
        gsub(/^[[:space:]]+|[[:space:]]+$/, "", val)
        if ((substr(val, 1, 1) == "\"" && substr(val, length(val), 1) == "\"") ||
            (substr(val, 1, 1) == "'"'"'" && substr(val, length(val), 1) == "'"'"'")) {
          val = substr(val, 2, length(val) - 2)
        }
        found = val
      }
    }
    END { printf "%s", found }
  ' "$ENV_FILE"
}

ENV_FILE="${BASE_DIR}/shared/.env"
COMPOSE_FILE=/opt/deploy/docker-compose.prod.yml

echo "Deploy ${DOCKER_TAG} на ${HOST:-unknown} (BASE_DIR=${BASE_DIR}, домен ${DOMAIN_NAME})"
# Явная проверка демона: в DooD деплой работает через сокет хоста.
docker info >/dev/null 2>&1 || fail "Docker daemon недоступен (нужен смонтированный /var/run/docker.sock)"
docker info --format 'Docker daemon: {{.Name}}; Docker root: {{.DockerRootDir}}' 2>/dev/null || true

mkdir -p "${BASE_DIR}/shared"
[ -f "$ENV_FILE" ] || {
  echo "Нет ${BASE_DIR}/shared/.env на хосте — положите туда настройки (см. deploy/production-env.example)"
  ls -ld "${BASE_DIR}" "${BASE_DIR}/shared" "$ENV_FILE" || true
  exit 1
}

# Единственный обязательный ключ: имя внешней docker-сети traefik.
for key in TRAEFIK_NETWORK; do
  if [ -z "$(read_env "$key")" ]; then
    fail "${BASE_DIR}/shared/.env должен содержать непустой ${key}"
  fi
done

TRAEFIK_NETWORK="$(read_env TRAEFIK_NETWORK)"
if ! docker network inspect "$TRAEFIK_NETWORK" >/dev/null 2>&1; then
  fail "Docker-сеть '${TRAEFIK_NETWORK}' из shared/.env не найдена на хосте (docker network ls)"
fi
echo "Используем docker-сеть: ${TRAEFIK_NETWORK}"

if ! docker ps --filter "network=${TRAEFIK_NETWORK}" --format '{{.Names}}' | grep -qx traefik; then
  echo "WARN: запущенный контейнер traefik не найден в сети ${TRAEFIK_NETWORK}" >&2
fi

export DOCKER_CONFIG="${DOCKER_CONFIG:-/tmp/.docker}"
mkdir -p "$DOCKER_CONFIG"
printf '%s' "$CI_REGISTRY_PASSWORD" |
  docker login --username "$CI_REGISTRY_USER" --password-stdin "$CI_REGISTRY"

# Порт на loopback хоста: из CI/CD-переменной или из shared/.env (обязателен).
WEB_PORT="${WEB_PORT:-$(read_env WEB_PORT)}"
[ -n "$WEB_PORT" ] || fail "Задайте WEB_PORT (переменная CI/CD или ключ в ${ENV_FILE})"

export BASE_DIR DOMAIN_NAME DOCKER_TAG CI_REGISTRY_IMAGE WEB_PORT TRAEFIK_NETWORK

compose() {
  docker compose \
    --project-name wireframeprompter \
    --env-file "$ENV_FILE" \
    --file "$COMPOSE_FILE" \
    "$@"
}

compose config --quiet

echo "Тяну образ ${CI_REGISTRY_IMAGE}/frontend:${DOCKER_TAG}..."
compose pull frontend

echo "Поднимаю frontend..."
compose up -d --remove-orphans

wait_healthy() {
  service="$1"
  limit="${2:-60}"
  container="$(compose ps -q "$service")"
  [ -n "$container" ] || fail "Контейнер сервиса '${service}' не создан"
  attempt=0
  while [ "$attempt" -lt "$limit" ]; do
    state="$(docker inspect -f '{{if .State.Health}}{{.State.Health.Status}}{{else}}{{.State.Status}}{{end}}' "$container" 2>/dev/null || true)"
    case "$state" in
      healthy) echo "  ${service}: healthy"; return 0 ;;
      unhealthy|exited|dead)
        compose logs --tail=100 "$service" >&2
        fail "Сервис '${service}' в состоянии '${state}'"
        ;;
    esac
    attempt=$((attempt + 1))
    sleep 3
  done
  compose logs --tail=100 "$service" >&2
  fail "Таймаут ожидания healthy для '${service}'"
}

wait_healthy frontend

# Проверка через loopback: nginx отдаёт index.html.
attempt=0
while [ "$attempt" -lt 30 ]; do
  if wget -q -O /dev/null "http://127.0.0.1:${WEB_PORT}/" 2>/dev/null; then
    break
  fi
  attempt=$((attempt + 1))
  sleep 2
done
if [ "$attempt" -ge 30 ]; then
  compose ps >&2 || true
  compose logs --tail=50 frontend >&2 || true
  fail "UI не отвечает на http://127.0.0.1:${WEB_PORT}/"
fi

docker image prune -f >/dev/null 2>&1 || true

echo "Deployment healthy: https://${DOMAIN_NAME} (host ${HOST:-unknown}, ui 127.0.0.1:${WEB_PORT})"
