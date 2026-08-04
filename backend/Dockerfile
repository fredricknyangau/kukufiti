# =============================================================================
# KukuFiti Backend — Dockerfile
#
# Single image used by: api, celery_worker, celery_beat, flower
# Entry point is controlled by the `command:` key in docker-compose.yml —
# no separate images are built or maintained.
#
# Build stages:
#   builder  — compiles Python packages that need C extensions
#   runtime  — minimal, non-root production image (~150 MB target)
# =============================================================================

# -----------------------------------------------------------------------------
# Stage 1: builder
#
# Installs gcc + libpq-dev (compile-time only) and runs Poetry to produce a
# fully compiled site-packages directory.  The toolchain never reaches runtime.
# -----------------------------------------------------------------------------
FROM python:3.12-slim AS builder

WORKDIR /build

# Build-time system dependencies.
# gcc       — C compiler required by psycopg2, cryptography, and other extensions
# libpq-dev — PostgreSQL client headers required to compile psycopg2
# Cleaned in the same RUN layer so the apt cache is never committed to an image.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        gcc \
        libpq-dev \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Pin the Poetry version for fully reproducible CI and production installs.
RUN pip install --no-cache-dir poetry==1.8.2

# Copy dependency manifests before application source.
# When pyproject.toml and poetry.lock are unchanged, Docker reuses the cached
# layer from the previous build — Poetry does not reinstall anything.
COPY pyproject.toml poetry.lock ./

# Install production dependencies only.
#   --only main           excludes the dev group (pytest, ruff, black, etc.)
#   --no-root             skips installing the project package itself
#   virtualenvs.create false  writes packages directly to the system Python
#                             so the runtime stage can COPY site-packages cleanly
RUN poetry config virtualenvs.create false \
    && poetry install \
        --only main \
        --no-root \
        --no-interaction \
        --no-ansi

# -----------------------------------------------------------------------------
# Stage 2: runtime
#
# Minimal image with only what is needed to execute the application.
# No compiler, no build headers, no Poetry, no dev packages.
# -----------------------------------------------------------------------------
FROM python:3.12-slim AS runtime

WORKDIR /app

# Runtime system libraries only.
#   libpq5            — shared library loaded by psycopg2 at runtime
#   postgresql-client — pg_isready for healthchecks; psql for emergency access
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        libpq5 \
        postgresql-client \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Non-root user with a fixed UID.
# A fixed UID (1000) gives consistent file permission behaviour when bind
# mounts are used in development (docker-compose.override.yml).
RUN groupadd --system appgroup \
    && useradd --system --uid 1000 --gid appgroup --no-create-home appuser

# Pull compiled packages and console scripts from the builder stage.
# This is the only artefact that crosses the stage boundary.
COPY --from=builder /usr/local/lib/python3.12/site-packages \
                    /usr/local/lib/python3.12/site-packages
COPY --from=builder /usr/local/bin /usr/local/bin

# Copy application source.
# .dockerignore filters __pycache__, .git, .env, tests, and editor config
# before this instruction runs — keeping the layer small and clean.
COPY --chown=appuser:appgroup . .

# Make the start script executable as root before dropping privileges.
RUN chmod +x /app/start.sh

# Create the directory celery beat uses to persist its schedule database.
# Must be created and owned as root before switching to appuser — the named
# volume (celerybeat_data) is mounted here at runtime by docker-compose.
# Without this, beat crashes with [Errno 13] Permission denied on first start.
RUN mkdir -p /var/celerybeat \
    && chown appuser:appgroup /var/celerybeat

# All subsequent layers and the running process use the non-root user.
USER appuser

# Document the listening port — uvicorn --port is set inside start.sh.
EXPOSE 8080

# Docker engine + orchestrator liveness probe.
# Adjust the path if your app uses /healthz or /ping instead of /health.
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD python -c \
        "import urllib.request; urllib.request.urlopen('http://localhost:8080/health')" \
        || exit 1

# Default command — the FastAPI server.
# celery_worker, celery_beat, and flower all override this via `command:` in
# docker-compose.yml without requiring a separate image build.
CMD ["./start.sh"]