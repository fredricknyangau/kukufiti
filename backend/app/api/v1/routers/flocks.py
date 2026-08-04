from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import (get_current_non_viewer, get_current_user, get_db)
from app.api.v1.routers.idempotency import validate_idempotency_key
from app.models.flock import Flock
from app.models.subscription import (PlanType, Subscription,
                                        SubscriptionStatus)
from app.models.user import User
from app.schemas.flock import FlockCreate, FlockResponse, FlockUpdate
from app.services.finance_service import FinanceService
from app.services.vaccination_service import VaccinationService

from app.services.flock_service import FlockService

router = APIRouter()


@router.post("/", response_model=FlockResponse, status_code=status.HTTP_201_CREATED)
async def create_flock(
    flock_in: FlockCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
    _: str = Depends(validate_idempotency_key),
):
    """Create a new flock."""
    service = FlockService(db)
    return await service.create_flock(current_user, flock_in.model_dump())


@router.get("/", response_model=List[FlockResponse])
async def read_flocks(
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Retrieve all flocks owned by the current user."""
    result = await db.execute(
        select(Flock)
        .filter(Flock.farmer_id == current_user.id)
        .offset(skip)
        .limit(limit)
    )
    return result.scalars().all()


@router.get("/{flock_id}", response_model=FlockResponse)
async def read_flock(
    flock_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get specific flock by ID."""
    result = await db.execute(
        select(Flock).filter(Flock.id == flock_id, Flock.farmer_id == current_user.id)
    )
    flock = result.scalars().first()
    if not flock:
        raise HTTPException(status_code=404, detail="Flock not found")
    return flock


@router.put("/{flock_id}", response_model=FlockResponse)
async def update_flock(
    flock_id: UUID,
    flock_in: FlockUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
    _: str = Depends(validate_idempotency_key),
):
    """Update a flock's details."""
    service = FlockService(db)
    return await service.update_flock(flock_id, current_user, flock_in.model_dump(exclude_unset=True))


@router.delete("/{flock_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_flock(
    flock_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
):
    """Delete a flock."""
    result = await db.execute(
        select(Flock).filter(Flock.id == flock_id, Flock.farmer_id == current_user.id)
    )
    flock = result.scalars().first()
    if not flock:
        raise HTTPException(status_code=404, detail="Flock not found")

    await db.delete(flock)
    await db.commit()
    return None
