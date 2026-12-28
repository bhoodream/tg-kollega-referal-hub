#!/bin/sh
# ci-docker-setup.sh — общая котельная docker-джоб CI (checks.yml docker-push,
# docker-build.yml, infra.yml): docker CLI + buildx, логин в реестр, билдер,
# генерация bake-манифеста. Один источник версий и повторов.
#
# Запуск без аргументов = install → login → builder. Отдельные шаги:
#   ci-docker-setup.sh install | login | builder | bake-manifest
#
# env: DOCKER_VERSION, BUILDX_VERSION (defaults ниже), REGISTRY_HOST/USER/PASSWORD,
# BUILDER_NAME, OPTIONAL_LOGIN=true (нефатальный логин + logged_in в GITHUB_OUTPUT).
# bake-manifest: stdin — строки «имя|dockerfile|контекст», env BAKE_SHORT; stdout — bake JSON.
set -eu
DOCKER_VERSION="${DOCKER_VERSION:-28.5.1}"
BUILDX_VERSION="${BUILDX_VERSION:-v0.39.1}"

install_docker() {
  host_arch=$(uname -m)
  case "$host_arch" in
    x86_64 | amd64)
      docker_arch=x86_64
      buildx_arch=linux-amd64
      ;;
    aarch64 | arm64)
      docker_arch=aarch64
      buildx_arch=linux-arm64
      ;;
    *)
      echo "unsupported arch: $host_arch" >&2
      exit 1
      ;;
  esac
  if command -v docker >/dev/null 2>&1 && docker version >/dev/null 2>&1; then
    echo "docker CLI already present"
  else
    curl -fsSL "https://download.docker.com/linux/static/stable/${docker_arch}/docker-$DOCKER_VERSION.tgz" \
      | tar xz -C /usr/local/bin --strip-components=1 docker/docker
  fi
  if [ ! -x /usr/local/lib/docker/cli-plugins/docker-buildx ]; then
    mkdir -p /usr/local/lib/docker/cli-plugins
    curl -fsSL "https://github.com/docker/buildx/releases/download/$BUILDX_VERSION/buildx-$BUILDX_VERSION.${buildx_arch}" \
      -o /usr/local/lib/docker/cli-plugins/docker-buildx
    chmod +x /usr/local/lib/docker/cli-plugins/docker-buildx
  fi
  docker version
  docker buildx version
}

login_registry() {
  if [ "${OPTIONAL_LOGIN:-false}" = 'true' ]; then
    # Нефатальный логин: любой его провал (пустой REGISTRY_USER, неверный пароль,
    # недоступный реестр) даёт logged_in=false и сборку без registry-кэша,
    # а не падение джобы.
    if [ -n "${REGISTRY_HOST:-}" ] && [ -n "${REGISTRY_USER:-}" ] && [ -n "${REGISTRY_PASSWORD:-}" ] &&
      echo "$REGISTRY_PASSWORD" | docker login "$REGISTRY_HOST" -u "$REGISTRY_USER" --password-stdin; then
      echo "logged_in=true" >> "${GITHUB_OUTPUT:-/dev/null}"
    else
      echo "No registry creds or login failed; building without the registry layer cache"
      echo "logged_in=false" >> "${GITHUB_OUTPUT:-/dev/null}"
    fi
    return 0
  fi
  if [ -z "${REGISTRY_HOST:-}" ] || [ -z "${REGISTRY_PASSWORD:-}" ]; then
    echo "REGISTRY_HOST or REGISTRY_PASSWORD is not set; refusing to deploy stale images"
    exit 1
  fi
  echo "$REGISTRY_PASSWORD" | docker login "$REGISTRY_HOST" -u "$REGISTRY_USER" --password-stdin
}

create_builder() {
  # Один билдер на джобу: docker-container драйвер умеет --cache-to
  # type=registry (у встроенного docker — только inline). Имя из run_id:
  # create всегда успешен (имя уникально), реюз не нужен, но оставлен
  # на случай гонки двух шагов одного рана (урок рана 1246: общий постоянный
  # ci-builder умирал вместе с первым завершившимся раном).
  docker buildx create --driver docker-container --name "$BUILDER_NAME" --use || docker buildx use "$BUILDER_NAME"
}

bake_manifest() {
  # stdin: строки «имя|dockerfile|контекст»; stdout: bake JSON. На каждый образ —
  # свои cache-from/to на фиксированном теге :buildcache. mode=max — кэширует и
  # промежуточные стадии (npm ci, build), которые иначе пересобираются на холодном
  # билдере: ci-gc держит локальный том расходником (prune 24h), реестр — основной
  # межпрогонный кэш. Снятие 28.11 было про GC Timeweb (сироты не вычищались —
  # 403 no_free_space_left_in_registry), не про mode=max; на своём Gitea-реестре
  # с retention-тегами и registry-cleanup кроном Hermes'а он вернулся.
  # ignore-error: провал экспорта кэша не роняет прогон, образы уже запушены.
  node -e '
    const img = (name) => `${process.env.REGISTRY_HOST}/${name}`
    // Bake требует имена таргетов [a-zA-Z0-9_-]+ — слэши/точки имени образа
    // (core/vadimfedorov.ru, infra/vps-metrics-prometheus) в имени таргета
    // запрещены (упавший infra-прогон 1277: "Invalid name"). Образ остаётся
    // полным в тегах и cache-ref, меняется только ключ таргета.
    const safeTarget = (name) => name.replace(/[^a-zA-Z0-9_-]/g, "-")
    const names = []
    const target = {}
    for (const line of require("node:fs").readFileSync(0, "utf8").split("\n")) {
      if (!line) continue
      const [name, dockerfile, context] = line.split("|")
      const safe = safeTarget(name)
      names.push(safe)
      target[safe] = {
        context,
        dockerfile,
        tags: [`${img(name)}:${process.env.BAKE_SHORT}`, `${img(name)}:main`],
        "cache-from": [{ type: "registry", ref: `${img(name)}:buildcache` }],
        "cache-to": [{ type: "registry", ref: `${img(name)}:buildcache`, mode: "max", "ignore-error": true }],
      }
    }
    console.log(JSON.stringify({ group: { default: { targets: names } }, target }))
  '
}

case "${1:-all}" in
  install) install_docker ;;
  login) login_registry ;;
  builder) create_builder ;;
  bake-manifest) bake_manifest ;;
  all) install_docker; login_registry; create_builder ;;
  *) echo "usage: ci-docker-setup.sh [install|login|builder|bake-manifest|all]" >&2; exit 2 ;;
esac
