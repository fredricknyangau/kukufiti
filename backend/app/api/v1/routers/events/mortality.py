from datetime import date
from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import (get_current_non_viewer, get_current_user, get_db)
from app.api.v1.routers.idempotency import validate_idempotency_key
from app.models.events import MortalityEvent
from app.models.flock import Flock
from app.models.user import User
from app.schemas.events import (MortalityEventCreate, MortalityEventResponse,
                                MortalityEventUpdate)

router = APIRouter()


@router.get("/", response_model=List[MortalityEventResponse])
async def read_mortality_events(
    flock_id: UUID = None,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List mortality events."""
    stmt = select(MortalityEvent).join(Flock).filter(Flock.farmer_id == current_user.id)
    if flock_id:
        stmt = stmt.filter(MortalityEvent.flock_id == flock_id)

    result = await db.execute(stmt.offset(skip).limit(limit))
    return result.scalars().all()


@router.post(
    "/",
    response_model=MortalityEventResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_mortality_event(
    event_in: MortalityEventCreate,
    flock_id: UUID,
    event_date: date = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
    _: str = Depends(validate_idempotency_key),
):
    """Create mortality event."""
    stmt = select(Flock).filter(
        Flock.id == flock_id, Flock.farmer_id == current_user.id
    )
    result = await db.execute(stmt)
    flock = result.scalars().first()
    if not flock:
        raise HTTPException(status_code=404, detail="Flock not found")

    if event_date is None:
        event_date = date.today()

    event = MortalityEvent(
        **event_in.model_dump(exclude={"event_id"}),
        id=event_in.event_id,
        event_id=event_in.event_id,
        flock_id=flock_id,
        event_date=event_date,
    )
    db.add(event)
    await db.commit()
    await db.refresh(event)
    return event


@router.put("/{event_id}", response_model=MortalityEventResponse)
async def update_mortality_event(
    event_id: UUID,
    event_in: MortalityEventUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
    _: str = Depends(validate_idempotency_key),
):
    """Update mortality event."""
    stmt = (
        select(MortalityEvent)
        .join(Flock)
        .filter(MortalityEvent.id == event_id, Flock.farmer_id == current_user.id)
    )
    result = await db.execute(stmt)
    event = result.scalars().first()

    if not event:
        raise HTTPException(status_code=404, detail="Mortality event not found")

    update_data = event_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(event, field, value)

    await db.commit()
    await db.refresh(event)
    return event


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_mortality_event(
    event_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
):
    """Delete mortality event."""
    stmt = (
        select(MortalityEvent)
        .join(Flock)
        .filter(MortalityEvent.id == event_id, Flock.farmer_id == current_user.id)
    )
    result = await db.execute(stmt)
    event = result.scalars().first()

    if not event:
        raise HTTPException(status_code=404, detail="Mortality event not found")

    await db.delete(event)
    await db.commit()
    return None
