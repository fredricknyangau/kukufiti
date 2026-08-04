"""
Community Router Package

Modularizes community features into categories, posts, and user interactions.
"""
from fastapi import APIRouter
from .categories import router as categories_router
from .posts import router as posts_router
from .interactions import router as interactions_router

router = APIRouter()

router.include_router(categories_router, prefix="/categories", tags=["Community"])
router.include_router(posts_router, prefix="/posts", tags=["Community"])
router.include_router(interactions_router, prefix="/posts", tags=["Community"])
# interactions uses /posts prefix as well for /{post_id}/like etc.
