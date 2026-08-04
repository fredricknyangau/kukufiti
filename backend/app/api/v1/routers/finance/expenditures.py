from datetime import date, timedelta
from typing import List
from uuid import UUID

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import (get_current_non_viewer, get_current_user, get_db,
                          get_plan_type)
from app.api.v1.routers.idempotency import validate_idempotency_key
from app.models.finance import Expenditure
from app.models.inventory import InventoryItem
from app.models.subscription import PlanType
from app.models.user import User
from app.schemas.finance import (ExpenditureCreate, ExpenditureResponse,
                                 ExpenditureUpdate)
from app.services.alert_service import AlertService
from app.services.finance_service import (STARTER_EXPENSE_CATEGORIES,
                                          FinanceService)

router = APIRouter()


@router.post(
    "/",
    response_model=ExpenditureResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_expenditure(
    item_in: ExpenditureCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
    current_plan: str = Depends(get_plan_type),
    _: str = Depends(validate_idempotency_key),
):
    """Record a new expense."""
    if (
        current_plan == PlanType.STARTER
        and item_in.category.lower() not in STARTER_EXPENSE_CATEGORIES
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Custom expense categories require a Professional Plan. Allowed: {', '.join(STARTER_EXPENSE_CATEGORIES)}.",
        )

    service = FinanceService(db)
    item = await service.create_expenditure(
        farmer_id=current_user.id,
        data=item_in.model_dump(),
        create_inventory_item=item_in.create_inventory_item or False,
        new_inventory_name=item_in.new_inventory_name,
        new_inventory_unit=item_in.new_inventory_unit,
    )

    if item.inventory_item_id:
        result = await db.execute(
            select(InventoryItem).filter(InventoryItem.id == item.inventory_item_id)
        )
        inv_item = result.scalars().first()
        if inv_item:
            alert_service = AlertService(db)
            await alert_service.check_low_stock(
                item_name=inv_item.name,
                current_qty=float(inv_item.quantity),
                min_qty=float(inv_item.minimum_stock),
                background_tasks=background_tasks,
                flock_id=item.flock_id,
            )

    return item


@router.get("/", response_model=List[ExpenditureResponse])
async def read_expenditures(
    flock_id: UUID = None,
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
    current_plan: str = Depends(get_plan_type),
):
    """List expenditures, optionally filtered by flock_id."""
    stmt = select(Expenditure).filter(Expenditure.farmer_id == current_user.id)
    if flock_id:
        stmt = stmt.filter(Expenditure.flock_id == flock_id)

    if current_plan == PlanType.STARTER:
        stmt = stmt.filter(Expenditure.date >= date.today() - timedelta(days=90))

    result = await db.execute(stmt.offset(skip).limit(limit))
    return result.scalars().all()


@router.put("/{item_id}", response_model=ExpenditureResponse)
async def update_expenditure(
    item_id: UUID,
    item_in: ExpenditureUpdate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
    current_plan: str = Depends(get_plan_type),
):
    """Update an expense."""
    result = await db.execute(
        select(Expenditure).filter(
            Expenditure.id == item_id, Expenditure.farmer_id == current_user.id
        )
    )
    item = result.scalars().first()
    if not item:
        raise HTTPException(status_code=404, detail="Expenditure not found")

    if (
        item_in.category
        and current_plan == PlanType.STARTER
        and item_in.category.lower() not in STARTER_EXPENSE_CATEGORIES
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"Custom expense categories require a Professional Plan. Allowed: {', '.join(STARTER_EXPENSE_CATEGORIES)}.",
        )

    service = FinanceService(db)
    return await service.update_expenditure(
        expenditure=item,
        update_data=item_in.model_dump(exclude_unset=True),
        create_inventory_item=item_in.create_inventory_item or False,
        new_inventory_name=item_in.new_inventory_name,
        new_inventory_unit=item_in.new_inventory_unit,
        farmer_id=current_user.id,
    )


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_expenditure(
    item_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_non_viewer),
):
    """Delete an expenditure."""
    result = await db.execute(
        select(Expenditure).filter(
            Expenditure.id == item_id, Expenditure.farmer_id == current_user.id
        )
    )
    item = result.scalars().first()
    if not item:
        raise HTTPException(status_code=404, detail="Expenditure not found")
    await db.delete(item)
    await db.commit()
