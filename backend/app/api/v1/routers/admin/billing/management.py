from datetime import datetime, timedelta, timezone
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_current_admin_user, get_db
from app.models.subscription import (Subscription, SubscriptionStatus)
from app.models.user import User
from app.schemas.billing import (PlanUpdate, SubscriptionOverride, SubscriptionResponse)
from app.services.audit_service import log_action

router = APIRouter()

@router.put("/users/{user_id}/subscription", response_model=SubscriptionResponse)
async def update_user_subscription(
    user_id: str,
    override: SubscriptionOverride,
    current_admin: User = Depends(get_current_admin_user),
    db: AsyncSession = Depends(get_db),
):
    """Override or create a user's active subscription (Admin only)."""
    user_res = await db.execute(select(User).filter(User.id == user_id))
    user = user_res.scalars().first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    result = await db.execute(
        select(Subscription)
        .filter(Subscription.user_id == user_id, Subscription.status == SubscriptionStatus.ACTIVE)
        .order_by(Subscription.created_at.desc())
    )
    sub = result.scalars().first()
    now = datetime.now(timezone.utc)
    details = override.model_dump(exclude_unset=True)

    if sub:
        sub.plan_type = override.plan_type
        if override.end_date: sub.end_date = override.end_date
        if override.amount: sub.amount = str(override.amount)
        if override.status: sub.status = override.status
        sub.updated_at = now
    else:
        sub = Subscription(
            user_id=user_id,
            plan_type=override.plan_type,
            status=override.status or SubscriptionStatus.ACTIVE,
            start_date=now,
            end_date=override.end_date or (now + timedelta(days=365)),
            amount=str(override.amount or "0"),
            mpesa_reference=f"MANUAL-{current_admin.id}-{int(now.timestamp())}",
        )
        db.add(sub)

    await db.commit()
    await db.refresh(sub)
    await log_action(db=db, action="MANUAL_OVERRIDE", user_id=current_admin.id, resource_type="Subscription", resource_id=str(sub.id), details=details)
    return sub

@router.post("/users/{user_id}/plan")
async def assign_user_plan(
    user_id: UUID,
    payload: PlanUpdate,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """Manually assign a plan to a user. Cancels any existing active subscription."""
    result = await db.execute(select(User).filter(User.id == user_id))
    if not result.scalars().first():
        raise HTTPException(status_code=404, detail="User not found")

    existing_result = await db.execute(select(Subscription).filter(Subscription.user_id == user_id, Subscription.status == SubscriptionStatus.ACTIVE))
    for sub in existing_result.scalars().all():
        sub.status = SubscriptionStatus.CANCELLED
        sub.end_date = datetime.now(timezone.utc)

    new_sub = Subscription(
        user_id=user_id, plan_type=payload.plan_type, status=SubscriptionStatus.ACTIVE, amount="0",
        start_date=datetime.now(timezone.utc),
        mpesa_reference=f"MANUAL-{current_admin.id}-{int(datetime.now(timezone.utc).timestamp())}",
    )
    db.add(new_sub)
    await db.commit()
    return {"status": "success", "message": f"Assigned {payload.plan_type} to user"}

@router.post("/{sub_id}/cancel")
async def cancel_subscription(
    sub_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """Force cancel a subscription."""
    result = await db.execute(select(Subscription).filter(Subscription.id == sub_id))
    sub = result.scalars().first()
    if not sub: raise HTTPException(status_code=404, detail="Subscription not found")
    sub.status = SubscriptionStatus.CANCELLED
    sub.end_date = datetime.now(timezone.utc)
    await db.commit()
    return {"status": "success", "message": "Subscription cancelled"}
