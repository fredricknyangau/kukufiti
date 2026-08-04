"""
KukuFiti API v1 Router Hub

This module consolidates all domain-specific routers into a single versioned API router.
It also defines the OpenAPI tags metadata for documentation.
"""
from fastapi import APIRouter

from app.api.v1.routers import (admin, ai, alerts, analytics, api_keys, audit, auth,
                        billing, biosecurity, community, daily_checks, data,
                        events, farms, finance, flocks, health, inventory,
                        market, people, resources, system, tasks)
from app.api.v1.routers import settings as settings_router

tags_metadata = [
    {
        "name": "Authentication",
        "description": "Auth endpoints (login, register, SSO)",
    },
    {"name": "Flocks", "description": "Flock/batch management"},
    {"name": "Farms", "description": "Farm management"},
    {"name": "Daily Checks", "description": "Daily observations and checks"},
    {"name": "Finance", "description": "Financial tracking (expenses, sales)"},
    {"name": "Inventory", "description": "Stock and inventory management"},
    {"name": "Biosecurity", "description": "Biosecurity protocols and logs"},
    {"name": "Alerts", "description": "Alert rules and notifications"},
    {
        "name": "Events",
        "description": "Event logging (mortality, feed, vaccination, weight)",
    },
    {"name": "People", "description": "Staff and team management"},
    {"name": "Analytics", "description": "Analytics and reporting"},
    {"name": "Billing", "description": "Billing, subscriptions, and payments"},
    {"name": "AI Advisory", "description": "AI-powered advisory services"},
    {"name": "Community", "description": "Community features (posts, comments)"},
    {"name": "Admin", "description": "Admin operations"},
    {"name": "Health", "description": "Health check endpoints"},
]

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["Authentication"])
api_router.include_router(flocks.router, prefix="/flocks", tags=["Flocks"])
api_router.include_router(farms.router, prefix="/farms", tags=["Farms"])
api_router.include_router(daily_checks.router, tags=["Daily Checks"])
api_router.include_router(finance.router, prefix="/finance", tags=["Finance"])
api_router.include_router(inventory.router, prefix="/inventory", tags=["Inventory"])
api_router.include_router(biosecurity.router, prefix="/biosecurity", tags=["Biosecurity"])
api_router.include_router(alerts.router, prefix="/alerts", tags=["Alerts"])
api_router.include_router(api_keys.router, prefix="/api-keys", tags=["API Keys"])
api_router.include_router(events.router, prefix="/events", tags=["Events"])
api_router.include_router(health.router, prefix="/health", tags=["Health"])
api_router.include_router(market.router, prefix="/market", tags=["Market"])
api_router.include_router(admin.router, prefix="/admin", tags=["Admin"])
api_router.include_router(data.router, prefix="/data", tags=["Data Sync"])
api_router.include_router(people.router, prefix="/people", tags=["People"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["Analytics"])
api_router.include_router(billing.router, prefix="/billing", tags=["Billing"])
api_router.include_router(audit.router, prefix="/audit", tags=["Audit"])
api_router.include_router(resources.router, prefix="/resources", tags=["Resources"])
api_router.include_router(settings_router.router, prefix="/settings", tags=["Settings"])
api_router.include_router(tasks.router, prefix="/tasks", tags=["Tasks"])
api_router.include_router(system.router, prefix="/system", tags=["System"])
api_router.include_router(ai.router, prefix="/ai", tags=["AI Advisory"])
api_router.include_router(community.router, prefix="/community", tags=["Community"])
