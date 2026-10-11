#!/bin/sh
set -eu
export STANDALONE=true
export NUM_WORKERS=1
export INSTANCE_LETTER=a
export GAME_ENV=prod
export DOMAIN="${RENDER_EXTERNAL_HOSTNAME:-${DOMAIN:-localhost}}"
export GAME_HOST="${RENDER_EXTERNAL_HOSTNAME:-${GAME_HOST:-}}"
export GIT_COMMIT="${RENDER_GIT_COMMIT:-${GIT_COMMIT:-a15138358930c10241e9ceb4be1ce3389477e970}}"
export TURNSTILE_SITE_KEY=standalone
: "${SESSION_SECRET:?SESSION_SECRET is required}"
case "${PORT:-10000}" in *[!0-9]* | '')
    echo "Invalid PORT" >&2
    exit 1
    ;;
esac
sed "s/listen 10000/listen ${PORT:-10000}/" /usr/src/app/deploy/nginx-render.conf > /etc/nginx/conf.d/default.conf
exec /usr/bin/supervisord -c /etc/supervisor/conf.d/supervisord.conf
