"""
KukuFiti Backend - Main Application Entry Point

This module initializes the FastAPI application, configures middleware (CORS, GZip, Security),
sets up logging and observability (Sentry), and mounts the versioned API routers.
"""
from contextlib import asynccontextmanager
from datetime import datetime, timezone

import redis.asyncio as redis
import structlog
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from sqlalchemy import text

try:
    import sentry_sdk
    from sentry_sdk.integrations.fastapi import FastApiIntegration
    from sentry_sdk.integrations.sqlalchemy import SqlalchemyIntegration
except ImportError:  # pragma: no cover - optional dependency in local/dev environments
    sentry_sdk = None
    FastApiIntegration = None
    SqlalchemyIntegration = None

from app.api.v1.api import api_router, tags_metadata as api_router_tags
from app.core.config import settings
from app.core.logging import setup_logging
from app.db.session import engine

# Configure logging on startup
setup_logging()

# Initialize Sentry for error tracking and performance monitoring
if settings.SENTRY_ENABLED and settings.SENTRY_DSN and sentry_sdk:
    sentry_sdk.init(
        dsn=settings.SENTRY_DSN,
        integrations=[
            FastApiIntegration(),
            SqlalchemyIntegration(),
        ],
        traces_sample_rate=settings.SENTRY_TRACES_SAMPLE_RATE,
        traces_sampler=lambda ctx: (
            0.0
            if ctx["transaction"].startswith("/health")
            else settings.SENTRY_TRACES_SAMPLE_RATE
        ),
        send_default_pii=False,
        environment="production" if not settings.DEBUG else "development",
    )
    logger = structlog.get_logger()
    logger.info("sentry_initialized", dsn_prefix=str(settings.SENTRY_DSN)[:30])


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup logic
    logger = structlog.get_logger()
    logger.info("application_started", environment="production")
    yield
    # Shutdown logic (if any)


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="Modern Poultry Farm Management System API",
    openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
    docs_url=f"{settings.API_V1_PREFIX}/docs",
    redoc_url=f"{settings.API_V1_PREFIX}/redoc",
    lifespan=lifespan,
    openapi_tags=api_router_tags,
)





# Security Headers Middleware
@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Strict-Transport-Security"] = (
        "max-age=31536000; includeSubDomains"
    )
    return response


app.add_middleware(GZipMiddleware, minimum_size=1000)


# Set all CORS enabled origins - Must be added LAST to be the outermost middleware
if settings.BACKEND_CORS_ORIGINS:
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[str(origin) for origin in settings.BACKEND_CORS_ORIGINS],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

# Include central router
app.include_router(api_router, prefix=settings.API_V1_PREFIX)



@app.api_route("/", methods=["GET", "HEAD"])
async def root():
    """Root endpoint - API information and links

    Returns basic API information and links to documentation.
    """
    return {
        "message": "🐔 Broiler Farm Management API",
        "status": "running",
        "version": "1.0.0",
        "docs": f"{settings.API_V1_PREFIX}/docs",
        "redoc": f"{settings.API_V1_PREFIX}/redoc",
        "openapi": f"{settings.API_V1_PREFIX}/openapi.json",
        "health": f"{settings.API_V1_PREFIX}/health",
    }


@app.api_route("/health", tags=["Health"], methods=["GET", "HEAD"])
async def health_check():
    """Health check endpoint

    Returns the health status of the API and its dependencies.

    Returns:
        - status: Overall API status (healthy/unhealthy)
        - database: Database connection status
        - redis: Redis connection status
        - timestamp: Server timestamp
    """
    database_status = "connected"
    redis_status = "connected"

    try:
        async with engine.connect() as conn:
            await conn.execute(text("SELECT 1"))
    except Exception:
        database_status = "disconnected"

    try:
        redis_client = redis.from_url(settings.REDIS_URL, decode_responses=True)
        await redis_client.ping()
        await redis_client.aclose()
    except Exception:
        redis_status = "disconnected"

    overall_status = (
        "healthy"
        if database_status == "connected"
        and (redis_status == "connected" or not settings.REDIS_URL)
        else "degraded"
    )
    return {
        "status": overall_status,
        "database": database_status,
        "redis": redis_status,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "environment": "production" if not settings.DEBUG else "development",
    }
