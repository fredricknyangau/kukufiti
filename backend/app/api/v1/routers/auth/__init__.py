from fastapi import APIRouter
from .core import router as core_router
from .otp import router as otp_router
from .sso import router as sso_router

router = APIRouter()

router.include_router(core_router)
router.include_router(otp_router)
router.include_router(sso_router)
