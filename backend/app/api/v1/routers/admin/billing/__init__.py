from fastapi import APIRouter
from .plans import router as plans_router
from .management import router as management_router
from .oversight import router as oversight_router

router = APIRouter()

router.include_router(plans_router, prefix="/plans", tags=["Admin Billing"])
router.include_router(management_router, prefix="/subscriptions", tags=["Admin Billing"])
router.include_router(oversight_router, tags=["Admin Billing"])
