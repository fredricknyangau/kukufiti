# Backend Architecture

## Overview
The KukuFiti backend is built with FastAPI, utilizing a modular service-oriented architecture. It handles flock management, financial tracking, AI-driven advisory, and community interactions for broiler farmers.

## System Architecture
```mermaid
graph TD
    User((Farmer)) --> Mobile[Flutter App]
    Mobile --> API[FastAPI Backend]
    
    subgraph "Backend Services"
        API --> Routers[Domain Routers]
        Routers --> Services[Business Logic Layer]
        Services --> Models[SQLAlchemy Models]
    end
    
    subgraph "Data & Tasks"
        Models --> DB[(PostgreSQL)]
        Services --> Workers[Celery Workers]
        Workers --> Redis[(Redis Queue)]
    end
    
    subgraph "External Integrations"
        Services --> Mpesa[Daraja API]
        Services --> AI[Gemini/OpenAI]
        Services --> SMS[Africa's Talking]
    end
```

## Directory Structure
- `app/api/`: API route definitions and dependencies.
- `app/services/`: Core business logic and external integrations.
- `app/models/`: SQLAlchemy database models (SQLAlchemy 2.0 Async).
- `app/schemas/`: Pydantic models for request/response validation.
- `app/workers/`: Background task definitions (Celery).
- `app/core/`: Application configuration, security, and logging.
- `app/db/`: Database session management and migrations.

## Key Design Patterns
- **Dependency Injection**: Used extensively via FastAPI `Depends` for DB sessions and authentication.
- **Async/Await**: The entire I/O pipeline is asynchronous (FastAPI + Asyncpg).
- **Service Layer**: Business logic is decoupled from routes to ensure testability and reuse.
- **Idempotency**: Implemented for critical financial operations (e.g., M-Pesa callbacks).
