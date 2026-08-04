from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.models.config import SystemConfig
from app.schemas.config import SystemConfigResponse

router = APIRouter()

@router.get("/config", response_model=List[SystemConfigResponse])
async def get_public_system_configs(
    db: AsyncSession = Depends(get_db),
):
    """
    Fetch global system configurations.
    Only non-encrypted values are exposed to all users (public).
    """
    result = await db.execute(
        select(SystemConfig).filter(SystemConfig.is_encrypted == False)
    )
    return result.scalars().all()
