from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.models.subscription import SubscriptionPlan
from app.models.user import User
from app.schemas.billing import PlanResponse

router = APIRouter()


@router.get("/plans", response_model=list[PlanResponse])
async def get_plans(db: AsyncSession = Depends(get_db)) -> list[PlanResponse]:
    """
    Returns the available subscription plans from the database.
    """
    result = await db.execute(
        select(SubscriptionPlan)
        .filter(SubscriptionPlan.is_active.is_(True))
        .order_by(SubscriptionPlan.monthly_price.asc())
    )
    return result.scalars().all()


@router.get("/plan-details", response_model=PlanResponse)
async def get_active_plan_details(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
) -> PlanResponse:
    """
    Returns the feature details for the user's current active plan.
    """
    from app.api.deps import _get_effective_subscription

    # 1. Get current plan type (STARTER default)
    plan_type = "STARTER"
    if current_user.role == "ADMIN" or current_user.is_superuser:
        plan_type = "ENTERPRISE"
    else:
        sub = await _get_effective_subscription(db, current_user)
        if sub:
            plan_type = sub.plan_type

    # 2. Fetch full plan details from DB
    result = await db.execute(
        select(SubscriptionPlan).filter(SubscriptionPlan.plan_type == plan_type)
    )
    plan = result.scalars().first()

    if not plan:
        raise HTTPException(status_code=404, detail="Plan configuration not found")

    return plan
