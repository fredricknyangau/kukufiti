from fastapi import APIRouter
from .suppliers import router as suppliers_router
from .customers import router as customers_router
from .employees import router as employees_router

router = APIRouter()

router.include_router(suppliers_router, prefix="/suppliers", tags=["People"])
router.include_router(customers_router, prefix="/customers", tags=["People"])
router.include_router(employees_router, prefix="/employees", tags=["People"])
