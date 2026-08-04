from fastapi import APIRouter
from .plans import router as plans_router
from .subscriptions import router as sub_router
from .mpesa import router as mpesa_router

router = APIRouter()

router.include_router(plans_router)
router.include_router(sub_router)
router.include_router(mpesa_router, prefix="/mpesa")
