from datetime import date, timedelta
from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import (get_current_non_viewer, get_current_user, get_db,
                          get_plan_type)
from app.api.v1.routers.idempotency import validate_idempotency_key
from app.models.finance import Sale
from app.models.subscription import PlanType
from app.models.user import User
from app.schemas.finance import (SaleCreate, SaleResponse, SaleUpdate)
from app.services.mpesa_service import mpesa_service

router = APIRouter()


@router.post("/", response_model=SaleResponse, status_code=status.HTTP_201_CREATED)
async def create_sale(
    item_in: SaleCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
    _: str = Depends(validate_idempotency_key),
):
    """Record a new sale, optionally triggering an M-Pesa STK push to the buyer."""
    item = Sale(**item_in.model_dump(), farmer_id=current_user.id)
    db.add(item)
    await db.flush()

    if item_in.buyer_phone:
        try:
            response = await mpesa_service.initiate_stk_push(
                phone=item_in.buyer_phone,
                amount=int(float(item_in.total_amount)),
                reference=f"SALE-{item.id}",
            )
            item.checkout_request_id = response.get("CheckoutRequestID")
        except Exception as e:
            await db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Failed to initiate M-Pesa push: {e}",
            )

    await db.commit()
    await db.refresh(item)
    return item


@router.get("/", response_model=List[SaleResponse])
async def read_sales(
    flock_id: UUID = None,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    current_plan: str = Depends(get_plan_type),
):
    """List sales, optionally filtered by flock_id."""
    stmt = select(Sale).filter(Sale.farmer_id == current_user.id)
    if flock_id:
        stmt = stmt.filter(Sale.flock_id == flock_id)

    if current_plan == PlanType.STARTER:
        stmt = stmt.filter(Sale.date >= date.today() - timedelta(days=90))

    result = await db.execute(stmt.offset(skip).limit(limit))
    return result.scalars().all()


@router.put("/{item_id}", response_model=SaleResponse)
async def update_sale(
    item_id: UUID,
    item_in: SaleUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
):
    """Update a sale record."""
    result = await db.execute(
        select(Sale).filter(Sale.id == item_id, Sale.farmer_id == current_user.id)
    )
    item = result.scalars().first()
    if not item:
        raise HTTPException(status_code=404, detail="Sale record not found")

    for field, value in item_in.model_dump(exclude_unset=True).items():
        setattr(item, field, value)

    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_sale(
    item_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
):
    """Delete a sale record."""
    result = await db.execute(
        select(Sale).filter(Sale.id == item_id, Sale.farmer_id == current_user.id)
    )
    item = result.scalars().first()
    if not item:
        raise HTTPException(status_code=404, detail="Sale record not found")
    await db.delete(item)
    await db.commit()
