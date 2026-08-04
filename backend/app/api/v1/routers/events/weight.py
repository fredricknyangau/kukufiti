from datetime import date
from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import (get_current_non_viewer, get_current_user, get_db)
from app.api.v1.routers.idempotency import validate_idempotency_key
from app.models.events import WeightMeasurementEvent
from app.models.flock import Flock
from app.models.user import User
from app.schemas.events import (WeightMeasurementEventCreate,
                                WeightMeasurementEventResponse,
                                WeightMeasurementEventUpdate)

router = APIRouter()


@router.get("/", response_model=List[WeightMeasurementEventResponse])
async def read_weight_events(
    flock_id: UUID = None,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List weight events."""
    stmt = (
        select(WeightMeasurementEvent)
        .join(Flock)
        .filter(Flock.farmer_id == current_user.id)
    )
    if flock_id:
        stmt = stmt.filter(WeightMeasurementEvent.flock_id == flock_id)
    result = await db.execute(stmt.offset(skip).limit(limit))
    return result.scalars().all()


@router.post(
    "/",
    response_model=WeightMeasurementEventResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_weight_event(
    event_in: WeightMeasurementEventCreate,
    flock_id: UUID,
    event_date: date = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
    _: str = Depends(validate_idempotency_key),
):
    """Create weight event."""
    stmt = select(Flock).filter(
        Flock.id == flock_id, Flock.farmer_id == current_user.id
    )
    result = await db.execute(stmt)
    flock = result.scalars().first()
    if not flock:
        raise HTTPException(status_code=404, detail="Flock not found")

    if event_date is None:
        event_date = date.today()

    event = WeightMeasurementEvent(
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


@router.put("/{event_id}", response_model=WeightMeasurementEventResponse)
async def update_weight_event(
    event_id: UUID,
    event_in: WeightMeasurementEventUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
    _: str = Depends(validate_idempotency_key),
):
    """Update weight event."""
    stmt = (
        select(WeightMeasurementEvent)
        .join(Flock)
        .filter(
            WeightMeasurementEvent.id == event_id, Flock.farmer_id == current_user.id
        )
    )
    result = await db.execute(stmt)
    event = result.scalars().first()

    if not event:
        raise HTTPException(status_code=404, detail="Weight event not found")

    update_data = event_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(event, field, value)

    await db.commit()
    await db.refresh(event)
    return event


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_weight_event(
    event_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
):
    """Delete weight event."""
    stmt = (
        select(WeightMeasurementEvent)
        .join(Flock)
        .filter(
            WeightMeasurementEvent.id == event_id, Flock.farmer_id == current_user.id
        )
    )
    result = await db.execute(stmt)
    event = result.scalars().first()

    if not event:
        raise HTTPException(status_code=404, detail="Weight event not found")

    await db.delete(event)
    await db.commit()
    return None
