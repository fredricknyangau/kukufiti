from datetime import date
from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import (get_current_non_viewer, get_current_user, get_db)
from app.api.v1.routers.idempotency import validate_idempotency_key
from app.models.events import VaccinationEvent
from app.models.flock import Flock
from app.models.user import User
from app.schemas.events import (VaccinationEventCreate,
                                VaccinationEventResponse,
                                VaccinationEventUpdate)
from app.services.finance_service import FinanceService

router = APIRouter()


@router.get("/", response_model=List[VaccinationEventResponse])
async def read_vaccination_events(
    flock_id: UUID = None,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """List vaccination events."""
    stmt = (
        select(VaccinationEvent).join(Flock).filter(Flock.farmer_id == current_user.id)
    )
    if flock_id:
        stmt = stmt.filter(VaccinationEvent.flock_id == flock_id)
    result = await db.execute(stmt.offset(skip).limit(limit))
    return result.scalars().all()


@router.post(
    "/",
    response_model=VaccinationEventResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_vaccination_event(
    event_in: VaccinationEventCreate,
    flock_id: UUID,
    event_date: date = None,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
    _: str = Depends(validate_idempotency_key),
):
    """Create vaccination event."""
    stmt = select(Flock).filter(
        Flock.id == flock_id, Flock.farmer_id == current_user.id
    )
    result = await db.execute(stmt)
    flock = result.scalars().first()
    if not flock:
        raise HTTPException(status_code=404, detail="Flock not found")

    if event_date is None:
        event_date = date.today()

    event = VaccinationEvent(
        **event_in.model_dump(exclude={"event_id"}),
        id=event_in.event_id,
        event_id=event_in.event_id,
        flock_id=flock_id,
        event_date=event_date,
    )
    db.add(event)

    # Sync Expenditure
    if event.cost_ksh and event.cost_ksh > 0:
        finance_service = FinanceService(db)
        await finance_service.sync_expenditure(
            farmer_id=current_user.id,
            amount=event.cost_ksh,
            category="medicine",
            description=f"Vaccination: {event.vaccine_name} for flock {flock.name}",
            date=event.event_date,
            flock_id=flock_id,
            related_id=event.id,
            related_type="vaccination",
        )
    await db.commit()
    await db.refresh(event)
    return event


@router.put("/{event_id}", response_model=VaccinationEventResponse)
async def update_vaccination_event(
    event_id: UUID,
    event_in: VaccinationEventUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
    _: str = Depends(validate_idempotency_key),
):
    """Update vaccination event."""
    stmt = (
        select(VaccinationEvent)
        .join(Flock)
        .filter(VaccinationEvent.id == event_id, Flock.farmer_id == current_user.id)
    )
    result = await db.execute(stmt)
    event = result.scalars().first()

    if not event:
        raise HTTPException(status_code=404, detail="Vaccination event not found")

    update_data = event_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(event, field, value)

    # Sync Expenditure
    finance_service = FinanceService(db)
    if event.cost_ksh and event.cost_ksh > 0:
        await finance_service.sync_expenditure(
            farmer_id=current_user.id,
            amount=event.cost_ksh,
            category="medicine",
            description=f"Vaccination: {event.vaccine_name} for flock {event.flock.name}",
            date=event.event_date,
            flock_id=event.flock_id,
            related_id=event.id,
            related_type="vaccination",
        )
    else:
        await finance_service.delete_linked_expenditure(event.id, "vaccination")

    await db.commit()
    await db.refresh(event)
    return event


@router.delete("/{event_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_vaccination_event(
    event_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
):
    """Delete vaccination event."""
    stmt = (
        select(VaccinationEvent)
        .join(Flock)
        .filter(VaccinationEvent.id == event_id, Flock.farmer_id == current_user.id)
    )
    result = await db.execute(stmt)
    event = result.scalars().first()

    if not event:
        raise HTTPException(status_code=404, detail="Vaccination event not found")

    finance_service = FinanceService(db)
    await finance_service.delete_linked_expenditure(event.id, "vaccination")

    await db.delete(event)
    await db.commit()
    return None
