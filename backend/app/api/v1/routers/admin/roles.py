from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_admin_user, get_db
from app.models.role import Role
from app.models.user import User
from app.schemas.role import RoleCreate, RoleResponse
from app.services.audit_service import log_action

router = APIRouter()

@router.get("/", response_model=List[RoleResponse])
async def list_roles(
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """List all custom authorization roles."""
    result = await db.execute(select(Role).order_by(Role.created_at.desc()))
    return result.scalars().all()

@router.post("/", response_model=RoleResponse, status_code=status.HTTP_201_CREATED)
async def create_role(
    role_in: RoleCreate,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """Forge a new custom access tier."""
    # Check if role name already exists
    existing = await db.execute(select(Role).filter(Role.name == role_in.name))
    if existing.scalars().first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Role with name {role_in.name} already exists"
        )

    role = Role(**role_in.model_dump())
    db.add(role)
    await db.commit()
    await db.refresh(role)

    await log_action(
        db,
        "CREATE_ROLE",
        current_admin.id,
        "Role",
        str(role.id),
        role_in.model_dump()
    )
    return role

@router.delete("/{role_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_role(
    role_id: str,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """Decommission a custom access tier."""
    result = await db.execute(select(Role).filter(Role.id == role_id))
    role = result.scalars().first()
    if not role:
        raise HTTPException(status_code=404, detail="Role not found")

    await db.delete(role)
    await db.commit()

    await log_action(
        db,
        "DELETE_ROLE",
        current_admin.id,
        "Role",
        str(role_id),
        {"name": role.name}
    )
    return None
