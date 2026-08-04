from fastapi import APIRouter
from .expenditures import router as expenditures_router
from .sales import router as sales_router
from .export import router as export_router

router = APIRouter()

router.include_router(expenditures_router, prefix="/expenditures", tags=["Finance"])
router.include_router(sales_router, prefix="/sales", tags=["Finance"])
router.include_router(export_router, prefix="/export", tags=["Finance"])
