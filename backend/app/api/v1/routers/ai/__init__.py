from fastapi import APIRouter
from .chat import router as chat_router
from .production import router as production_router
from .health import router as health_router

router = APIRouter()

router.include_router(chat_router)
router.include_router(production_router)
router.include_router(health_router)
