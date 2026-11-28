#!/bin/bash
# =============================================================================
# KukuFiti Backend - start.sh
#
# Environment variables read:
#   DATABASE_URL   full connection URL - host/port are parsed from this
#   PORT           listening port                        (default: 8080)
#   LOG_LEVEL      uvicorn/gunicorn log level            (default: info)
#   WORKERS        override computed worker count        (default: auto)
#   MAX_WORKERS    ceiling on the auto worker count      (default: 4)
#   DEBUG          "true"/"True" → dev mode with reload  (default: false)
#   RELOAD         "true"        → force reload          (default: false)
#                  (RELOAD is set by docker-compose.override.yml)
# =============================================================================
set -euo pipefail

# -----------------------------------------------------------------------------
# Resolve configuration
# -----------------------------------------------------------------------------
PORT="${PORT:-8080}"
LOG_LEVEL="${LOG_LEVEL:-info}"

# MAX_WORKERS is an env var, not a hardcoded constant.
# Default of 4 is a safe ceiling for typical container resource limits
# (512 MB – 1 GB RAM). Raise via MAX_WORKERS=8 in .env on larger instances.
MAX_WORKERS="${MAX_WORKERS:-4}"

CALCULATED_WORKERS=$(( 2 * $(nproc) + 1 ))
if [ "$CALCULATED_WORKERS" -gt "$MAX_WORKERS" ]; then
    DEFAULT_WORKERS="$MAX_WORKERS"
else
    DEFAULT_WORKERS="$CALCULATED_WORKERS"
fi
WORKERS="${WORKERS:-$DEFAULT_WORKERS}"

# -----------------------------------------------------------------------------
# Mode detection
# -----------------------------------------------------------------------------
USE_RELOAD="false"
if [ "${DEBUG:-false}" = "true" ] || [ "${DEBUG:-false}" = "True" ] || [ "${RELOAD:-false}" = "true" ]; then
    USE_RELOAD="true"
fi

# -----------------------------------------------------------------------------
# Startup banner
# Printed before anything else so the resolved config is always in the logs.
# -----------------------------------------------------------------------------
echo "----------------------------------------------------------------------"
echo "  KukuFiti API - startup"
echo "  Port      : ${PORT}"
echo "  Workers   : ${WORKERS} (max: ${MAX_WORKERS})"
echo "  Log level : ${LOG_LEVEL}"
echo "  Dev mode  : ${USE_RELOAD}"
echo "----------------------------------------------------------------------"

# -----------------------------------------------------------------------------
# PostgreSQL readiness check
#
# Parses host and port from DATABASE_URL - not hardcoded to "postgres".
# This makes the script portable across Docker Compose, Railway, Render,
# local development, and CI - wherever DATABASE_URL is set correctly.
#
# DATABASE_URL format:
#   postgresql+<driver>://user:pass@host:port/dbname
#
# Why not rely on docker-compose depends_on alone?
# depends_on: service_healthy guarantees Postgres accepts connections before
# Docker starts this container. Under high host load there is still a small
# window where the socket is not yet ready when this script runs. This loop
# closes that gap - cost is zero when Postgres is already up (first call
# to pg_isready succeeds immediately).
# -----------------------------------------------------------------------------

# Extract host - text between @ and the next : or /
DB_HOST=$(echo "${DATABASE_URL}" | sed -E 's|.*@([^:/]+).*|\1|')

# Extract port - number after the host colon; fall back to 5432 if absent
DB_PORT=$(echo "${DATABASE_URL}" | sed -E 's|.*@[^:]+:([0-9]+)/.*|\1|')
if ! [[ "$DB_PORT" =~ ^[0-9]+$ ]]; then
    DB_PORT="5432"
fi

echo "[wait] Waiting for PostgreSQL at ${DB_HOST}:${DB_PORT}..."
until pg_isready -h "${DB_HOST}" -p "${DB_PORT}" > /dev/null 2>&1; do
    echo "[wait] PostgreSQL not ready, retrying in 2s..."
    sleep 2
done
echo "[wait] PostgreSQL is ready."

# -----------------------------------------------------------------------------
# Database migrations
#
# Alembic is idempotent - already-applied migrations are skipped.
# Safe to run on every boot for single-instance deployments.
#
# For multi-replica deployments: move this to a one-off pre-deploy command
# (Railway deploy command / Kubernetes init container) to avoid concurrent
# migration races across replicas starting simultaneously.
# -----------------------------------------------------------------------------
echo "[migration] Running: alembic upgrade head"
alembic upgrade head
echo "[migration] Done."

# -----------------------------------------------------------------------------
# Start server
#
# NOTE ON SIGNAL HANDLING:
# `exec` replaces this bash process with gunicorn or uvicorn directly.
# Signals (SIGTERM, SIGINT) go straight to the server - bash is gone.
# Both gunicorn and uvicorn handle SIGTERM graceful shutdown natively.
# A trap registered on bash here would be dead code - it never executes.
# -----------------------------------------------------------------------------
if [ "$USE_RELOAD" = "true" ]; then
    echo "[server] Starting in DEVELOPMENT mode (uvicorn --reload)..."
    exec uvicorn app.main:app \
        --host 0.0.0.0 \
        --port "${PORT}" \
        --reload \
        --reload-dir app \
        --log-level "${LOG_LEVEL}" \
        --no-server-header
else
    echo "[server] Starting in PRODUCTION mode (gunicorn + UvicornWorker)..."
    exec gunicorn app.main:app \
        -w "${WORKERS}" \
        -k uvicorn.workers.UvicornWorker \
        --bind "0.0.0.0:${PORT}" \
        --timeout 120 \
        --keep-alive 5 \
        --worker-tmp-dir /dev/shm \
        --forwarded-allow-ips "*" \
        --access-logfile - \
        --error-logfile - \
        --log-level "${LOG_LEVEL}" \
        --preload
fi