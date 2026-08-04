"""admin/config.py — System configuration and audit log endpoints."""

from typing import Generic, List, Optional, TypeVar

from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.api.deps import get_current_admin_user, get_db
from app.models.audit import AuditLog
from app.models.config import SystemConfig
from app.models.user import User
from app.schemas.audit import AuditLogResponse
from app.schemas.config import (SystemConfigCreate, SystemConfigResponse)
from app.services.audit_service import log_action

router = APIRouter()

T = TypeVar("T")


class PaginatedResponse(BaseModel, Generic[T]):
    items: List[T]
    total_count: int
    total_pages: int
    current_page: int


# ── System Config ────────────────────────────────────────────────────────────

_DEFAULT_CONFIGS = {
    "MAINTENANCE_MODE": "false",
    "REGISTRATION_OPEN": "true",
    "GLOBAL_BANNER": "",
    "BANNER_EXPIRES_AT": "",
}


@router.get("/config", response_model=List[SystemConfigResponse])
async def get_system_configs(
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """List all system configurations (Admin only)."""
    result = await db.execute(select(SystemConfig))
    configs = list(result.scalars().all())

    existing_keys = {c.key for c in configs}
    added_new = False
    for key, val in _DEFAULT_CONFIGS.items():
        if key not in existing_keys:
            new_conf = SystemConfig(
                key=key, value=val, category="system", is_encrypted=False
            )
            db.add(new_conf)
            configs.append(new_conf)
            added_new = True

    if added_new:
        await db.commit()

    return configs


@router.post("/config", response_model=SystemConfigResponse)
async def create_or_update_config(
    config_in: SystemConfigCreate,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """Create or update a configuration key."""
    result = await db.execute(
        select(SystemConfig).filter(SystemConfig.key == config_in.key)
    )
    existing = result.scalars().first()

    if existing:
        for field, value in config_in.model_dump(exclude={"key"}).items():
            setattr(existing, field, value)
        db_obj = existing
        action = "UPDATE_CONFIG"
    else:
        db_obj = SystemConfig(**config_in.model_dump())
        db.add(db_obj)
        action = "CREATE_CONFIG"

    await db.commit()
    await db.refresh(db_obj)

    await log_action(
        db,
        action,
        current_admin.id,
        "SystemConfig",
        str(db_obj.id),
        {"key": config_in.key},
    )
    return db_obj


@router.delete("/config/{config_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_config(
    config_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """Delete a configuration key (Admin only)."""
    result = await db.execute(select(SystemConfig).filter(SystemConfig.id == config_id))
    db_obj = result.scalars().first()

    if not db_obj:
        raise HTTPException(status_code=404, detail="Configuration not found")

    if db_obj.key in _DEFAULT_CONFIGS:
        raise HTTPException(
            status_code=400, detail="Cannot delete default system configurations"
        )

    await log_action(
        db,
        "DELETE_CONFIG",
        current_admin.id,
        "SystemConfig",
        str(db_obj.id),
        {"key": db_obj.key},
    )

    await db.delete(db_obj)
    await db.commit()
    return None


# ── Audit Logs ───────────────────────────────────────────────────────────────


@router.get("/audit-logs", response_model=PaginatedResponse[AuditLogResponse])
async def get_audit_logs(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """Get system audit logs (Admin only)."""
    from sqlalchemy import func

    query = select(AuditLog).options(joinedload(AuditLog.user))
    if search:
        query = query.join(User, isouter=True).filter(
            or_(
                AuditLog.action.ilike(f"%{search}%"),
                User.email.ilike(f"%{search}%"),
                AuditLog.resource_type.ilike(f"%{search}%"),
            )
        )

    total_res = await db.execute(select(func.count()).select_from(query.subquery()))
    total_count = total_res.scalar() or 0

    result = await db.execute(
        query.order_by(AuditLog.timestamp.desc()).offset(skip).limit(limit)
    )
    logs = result.scalars().all()

    for log in logs:
        if log.user:
            log.user_email = log.user.email

    return PaginatedResponse(
        items=logs,
        total_count=total_count,
        total_pages=(total_count + limit - 1) // limit if limit > 0 else 1,
        current_page=(skip // limit) + 1 if limit > 0 else 1,
    )
