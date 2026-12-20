#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

if [[ ! -x .venv/bin/gunicorn ]]; then
    if command -v uv >/dev/null; then
        uv venv --python 3.12
        uv pip install -r backend/requirements.txt
    else
        python3 -m venv .venv
        .venv/bin/python -m pip install -r backend/requirements.txt
    fi
fi
if [[ ! -x frontend/node_modules/.bin/vite ]]; then
    (cd frontend && npm ci --no-fund --no-audit)
fi

.venv/bin/python backend/manage.py migrate --noinput
.venv/bin/gunicorn --chdir backend classroom.wsgi:application --bind 127.0.0.1:8100 \
    --workers 1 --threads 4 --timeout 180 --no-control-socket &
api_pid=$!
(cd frontend && exec node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5173 --strictPort) &
web_pid=$!
trap 'kill "$api_pid" "$web_pid" 2>/dev/null || true' EXIT
trap 'exit 0' INT TERM
wait -n "$api_pid" "$web_pid"
