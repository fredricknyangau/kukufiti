from fastapi import APIRouter
from .mortality import router as mortality_router
from .feed import router as feed_router
from .vaccination import router as vaccination_router
from .weight import router as weight_router

router = APIRouter()

router.include_router(mortality_router, prefix="/mortality")
router.include_router(feed_router, prefix="/feed")
router.include_router(vaccination_router, prefix="/vaccination")
router.include_router(weight_router, prefix="/weight")
