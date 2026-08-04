# KukuFiti - Modern Broiler Farm Management System

Welcome to the **KukuFiti** repository! KukuFiti is an end-to-end management platform designed for broiler poultry farmers, enabling batch tracking, feed and mortality logging, financial monitoring, automated alerts, and AI-powered insights.

---

## 🏗️ Repository Layout

This monorepo brings together all components of the KukuFiti ecosystem:

```
kukufiti/
├── backend/    # FastAPI Python REST API & Async Worker Services
├── frontend/   # React + Vite + TypeScript Web Dashboard
└── mobile/     # Flutter + Dart Multiplatform Mobile Application
```

---

## 🚀 Tech Stack Overview

### 🐍 Backend (`/backend`)
- **Language**: Python 3.12
- **Framework**: FastAPI, Uvicorn, Gunicorn
- **Database**: PostgreSQL (SQLAlchemy async ORM, Alembic migrations)
- **Caching & Background Tasks**: Redis, Celery, Flower
- **Integrations**: M-Pesa, Africa's Talking (SMS), Google Gemini AI
- **Dependency Management**: Poetry

### ⚛️ Frontend (`/frontend`)
- **Language**: TypeScript
- **Framework**: React 18, Vite
- **UI Components**: TailwindCSS, Shadcn UI, Radix UI, Lucide Icons
- **State & Data Fetching**: TanStack React Query, React Hook Form, Zod
- **Charts & Visualizations**: Recharts

### 📱 Mobile (`/mobile`)
- **Language**: Dart
- **Framework**: Flutter (Android & iOS)
- **State Management**: Flutter Riverpod
- **Routing & Networking**: GoRouter, Dio
- **Local Storage**: Hive, Flutter Secure Storage, Shared Preferences

---

## 🛠️ Quick Start & Local Setup

### 1. Prerequisites
- **Git**
- **Python 3.12+** and **Poetry**
- **Node.js 18+** and **npm** / **pnpm**
- **Flutter SDK 3.11+** (for mobile development)
- **Docker & Docker Compose** (for local PostgreSQL & Redis databases)

---

### 2. Backend Setup
```bash
cd backend

# Install dependencies using Poetry
poetry install

# Copy environment template and configure secrets
cp .env.example .env

# Start local PostgreSQL & Redis via Docker
docker-compose up -d

# Run database migrations
poetry run alembic upgrade head

# Start the FastAPI development server
poetry run uvicorn app.main:app --reload --port 8080
```
API Documentation will be available at `http://localhost:8080/docs`.

---

### 3. Frontend Setup
```bash
cd frontend

# Install Node dependencies
npm install

# Copy environment template
cp .env.example .env

# Start Vite dev server
npm run dev
```
Web Application will be accessible at `http://localhost:5173`.

---

### 4. Mobile Setup
```bash
cd mobile

# Fetch Flutter dependencies
flutter pub get

# Generate freezed and json_serializable code assets (if applicable)
dart run build_runner build --delete-conflicting-outputs

# Run on connected device or emulator
flutter run
```

---

## 🔒 Security & Best Practices

- **Never commit `.env` files**: Copy `.env.example` to `.env` in each service directory and fill in your local secrets.
- **Strict Linting & Formatting**:
  - Backend: `pytest`, `black`, `mypy`, `pylint`
  - Frontend: `eslint`, `typescript`
  - Mobile: `flutter analyze`

---

## 📄 License

This repository is maintained for the KukuFiti Broiler Farm Management platform. All rights reserved.
