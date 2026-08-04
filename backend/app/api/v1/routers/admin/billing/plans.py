from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_admin_user, get_db
from app.models.subscription import SubscriptionPlan
from app.models.user import User
from app.schemas.billing import (PlanCreate, PlanResponse, PlanUpdate)
from app.services.audit_service import log_action

router = APIRouter()


@router.get("/", response_model=List[PlanResponse])
async def get_admin_plans(
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """List all subscription plan configurations."""
    result = await db.execute(
        select(SubscriptionPlan).order_by(SubscriptionPlan.monthly_price.desc())
    )
    return result.scalars().all()


@router.patch("/{plan_id}", response_model=PlanResponse)
async def update_subscription_plan(
    plan_id: UUID,
    plan_in: PlanUpdate,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """Update a specific subscription plan's pricing or features."""
    result = await db.execute(
        select(SubscriptionPlan).filter(SubscriptionPlan.id == plan_id)
    )
    plan = result.scalars().first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    update_data = plan_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(plan, field, value)

    await db.commit()
    await db.refresh(plan)

    await log_action(
        db,
        "UPDATE_PLAN",
        current_admin.id,
        "SubscriptionPlan",
        str(plan.id),
        update_data,
    )
    return plan


@router.post("/", response_model=PlanResponse, status_code=status.HTTP_201_CREATED)
async def create_subscription_plan(
    plan_in: PlanCreate,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """Create a new subscription plan."""
    existing = await db.execute(
        select(SubscriptionPlan).filter(SubscriptionPlan.plan_type == plan_in.plan_type)
    )
    if existing.scalars().first():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Plan type {plan_in.plan_type} already exists",
        )

    plan = SubscriptionPlan(**plan_in.model_dump())
    db.add(plan)
    await db.commit()
    await db.refresh(plan)

    await log_action(
        db,
        "CREATE_PLAN",
        current_admin.id,
        "SubscriptionPlan",
        str(plan.id),
        plan_in.model_dump(),
    )
    return plan


@router.delete("/{plan_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_subscription_plan(
    plan_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """Delete a subscription plan."""
    result = await db.execute(
        select(SubscriptionPlan).filter(SubscriptionPlan.id == plan_id)
    )
    plan = result.scalars().first()
    if not plan:
        raise HTTPException(status_code=404, detail="Plan not found")

    await db.delete(plan)
    await db.commit()
    await log_action(
        db,
        "DELETE_PLAN",
        current_admin.id,
        "SubscriptionPlan",
        str(plan_id),
        {"plan_type": plan.plan_type},
    )
