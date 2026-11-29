# AGENTS.md — KukuFiti Verified Local Boot & Dev Guide

KukuFiti is a monorepo for Kenyan broiler poultry farm management:
- `backend/` — FastAPI + PostgreSQL 16 (async SQLAlchemy + `asyncpg`, Alembic) + Redis 7 + Celery, managed with Poetry.
- `mobile/` — Flutter + Dart (Riverpod, GoRouter, Dio, Hive).
- `frontend/` — React + Vite + TypeScript web dashboard.

> **Hardware guardrails (i5 2C/4T, 12GB RAM):**
> - Start **only `postgres` and `redis`** in Docker (`docker compose -p kukufiti up -d postgres redis`), not all 7 services (`pgadmin`, `flower`, `celery_worker --concurrency=4`, `celery_beat`).
> - Prefer a physical Android device over USB (`adb reverse`) rather than an Android emulator.
> - Keep Gradle heap capped in `mobile/android/gradle.properties` (`-Xmx3G -XX:MaxMetaspaceSize=1G`, `org.gradle.workers.max=2`) to avoid OOM kills.

---

## 1. Backend Boot Procedure (Verified)

### 1.1 Python environment (pyenv + Poetry)
`backend/.python-version` is pinned to `3.12.9`.
```bash
cd backend
poetry env use "$(pyenv which python)"   # must resolve to Python 3.12.9 (not system 3.14)
poetry install --no-interaction
```

### 1.2 Environment file (`backend/.env`)
Never commit `.env` or print secret values.
```bash
cd backend
cp .env.example .env
poetry run python scripts/generate_secret.py
```
Edit `backend/.env` for local development:
- `DEBUG=True`
- `SECRET_KEY=<generated 32+ char key>` (enforced by `app/core/config.py`)
- `DATABASE_URL=postgresql+asyncpg://broiler_user:broiler_pass@localhost:5434/broiler_farm_db`
- `REDIS_URL=redis://localhost:6380/0`

### 1.3 Start Postgres 16.2 + Redis 7 (Docker)
Host ports are offset (`5434` for Postgres, `6380` for Redis) to avoid conflicts with local system services.
```bash
docker compose --project-directory backend -p kukufiti up -d --wait postgres redis
```
Do **not** run `docker compose down -v` unless you intend to wipe the local Postgres volume.

### 1.4 Run Alembic migrations & dev seeds (localhost-only guard)
Always verify `DATABASE_URL` points to `localhost` before migrating or seeding:
```bash
cd backend
poetry run python -c "from urllib.parse import urlparse; from app.core.config import settings; h = urlparse(settings.ASYNC_DATABASE_URL).hostname; assert h in ('localhost', '127.0.0.1'), f'Refusing non-local DB host: {h}'; print('DB_HOST_GUARD_OK:', h)"
poetry run alembic upgrade head
poetry run python scripts/seed_roles.py
poetry run python scripts/seed_plans.py
poetry run python scripts/create_test_user.py
```
Seeded dev accounts (password: `password123`): `farmer@example.com`, `admin@example.com`, `manager@example.com`.

### 1.5 Start FastAPI dev server & check `/health`
```bash
poetry --directory backend run uvicorn app.main:app --reload --host 0.0.0.0 --port 8080
```
Verify:
```bash
curl -sS http://localhost:8080/health
# Expect HTTP 200: {"status":"healthy","database":"connected","redis":"connected",...}
```
OpenAPI docs: `http://localhost:8080/api/v1/docs`.

### 1.6 Smoke test (auth + FCR/dashboard metrics)
```bash
TOKEN=$(curl -s -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"farmer@example.com","password":"password123"}' | jq -r .access_token)
curl -s http://localhost:8080/api/v1/auth/me -H "Authorization: Bearer $TOKEN" | jq
curl -s http://localhost:8080/api/v1/analytics/dashboard-metrics -H "Authorization: Bearer $TOKEN" | jq
```

### 1.7 Backend tests & Docker image build
```bash
poetry --directory backend run pytest tests/ -v --tb=short
docker build -t kukufiti-api backend   # Dockerfile pins poetry==2.3.2 to match lock-version 2.1
```

---

## 2. Mobile Boot Procedure (Flutter + Android — Verified)

### 2.1 Toolchain requirements
- **Flutter:** `3.47.6` (Dart `3.13.5`)
- **JDK:** OpenJDK `17` (`flutter config --jdk-dir=/usr/lib/jvm/java-17-openjdk-amd64`) — required because Gradle `8.14` does not support JDK 25+.
- **Android NDK:** `28.2.13676358` (`r28c`). If Gradle's auto-install fails, install via:
  ```bash
  /home/frixel/Android/Sdk/cmdline-tools/latest/bin/android sdk install "ndk;28.2.13676358"
  ```
- **ADB:** Prefer `/home/frixel/Android/Sdk/platform-tools/adb` if a duplicate system `adb` exists.

### 2.2 Fetch dependencies & forward port 8080
```bash
cd mobile
flutter pub get
/home/frixel/Android/Sdk/platform-tools/adb devices -l
/home/frixel/Android/Sdk/platform-tools/adb -s <DEVICE_ID> reverse tcp:8080 tcp:8080
```

### 2.3 Run on device against local backend
```bash
cd mobile
flutter run -d <DEVICE_ID> --dart-define=API_URL=http://localhost:8080/api/v1
```
*(In `DEBUG=True`, SMS delivery for OTP is skipped and the OTP code is printed in the `uvicorn` log.)*

---

## 3. Safety & Workflow Rules
- Never commit `.env` files, `mobile/android/app/google-services.json`, or release keystores.
- Never run migrations, seeds, or destructive SQL against a non-local database without explicit approval.
- Keep `backend/Dockerfile` Poetry version aligned with `backend/poetry.lock` (`2.3.2`).
