from datetime import datetime, timedelta, timezone
from decimal import Decimal

import structlog
from fastapi import (APIRouter, BackgroundTasks, Depends, HTTPException,
                     status)
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_admin_user, get_current_user, get_db
from app.core.config import settings
from app.models.subscription import (PlanType, Subscription,
                                        SubscriptionPlan, SubscriptionStatus)
from app.models.user import User, UserRole
from app.schemas.billing import SubscriptionCreate, SubscriptionResponse
from app.services.mpesa_service import mpesa_service

logger = structlog.get_logger(__name__)

router = APIRouter()


@router.post("/subscribe", response_model=SubscriptionResponse)
async def subscribe(
    payload: SubscriptionCreate,
    background_tasks: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Initiates a subscription using M-Pesa STK Push.
    """
    if current_user.role not in [UserRole.FARMER, UserRole.ADMIN]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only Farm Owners can manage subscriptions.",
        )

    # 1. Fetch Plan Details from DB for Pricing
    result = await db.execute(
        select(SubscriptionPlan).filter(SubscriptionPlan.plan_type == payload.plan_type)
    )
    plan = result.scalars().first()

    if not plan:
        raise HTTPException(
            status_code=404, detail="Subscription plan configuration not found."
        )

    try:
        if payload.billing_period == "monthly":
            amount = int(plan.monthly_price)
        else:
            amount = int(plan.yearly_price)
    except (ValueError, TypeError):
        raise HTTPException(
            status_code=500,
            detail="Plan price configuration is invalid (numeric expected).",
        )

    # Normalize Phone Number
    phone = payload.phone_number.strip()
    if phone.startswith("+"):
        phone = phone[1:]
    if phone.startswith("0"):
        phone = "254" + phone[1:]

    # 2. Create Pending Subscription Record
    subscription = Subscription(
        user_id=current_user.id,
        plan_type=payload.plan_type,
        billing_period=payload.billing_period,
        status=SubscriptionStatus.PENDING,
        amount=Decimal(amount),
        phone_number=phone,
        mpesa_reference=f"SUB-{current_user.id}-{int(datetime.now(timezone.utc).timestamp())}",
    )
    db.add(subscription)
    await db.commit()
    await db.refresh(subscription)

    # 3. Trigger M-Pesa STK Push
    try:
        response = await mpesa_service.initiate_stk_push(
            phone=phone, amount=amount, reference=subscription.mpesa_reference
        )
        checkout_request_id = response.get("CheckoutRequestID")
        if checkout_request_id:
            subscription.checkout_request_id = checkout_request_id
            await db.commit()

    except Exception as e:
        await db.delete(subscription)
        await db.commit()
        error_msg = str(e)
        if "M-Pesa API Error" in error_msg:
            raise HTTPException(status_code=502, detail=error_msg)

        logger.error("Subscription Error", error=str(e))
        raise HTTPException(
            status_code=500,
            detail="Internal Server Error during subscription processing.",
        )

    return subscription


@router.get("/my-subscription", response_model=SubscriptionResponse)
async def get_my_subscription(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
):
    """
    Get the current active subscription for the user.
    """
    from app.api.deps import _get_effective_subscription

    if current_user.role == UserRole.ADMIN or current_user.is_superuser:
        return SubscriptionResponse(
            id=current_user.id,
            user_id=current_user.id,
            plan_type=PlanType.ENTERPRISE,
            status=SubscriptionStatus.ACTIVE,
            start_date=None,
            end_date=None,
            mpesa_reference=None,
            billing_period=None,
        )

    sub = await _get_effective_subscription(db, current_user)

    if not sub:
        return SubscriptionResponse(
            id=current_user.id,
            user_id=current_user.id,
            plan_type=PlanType.STARTER,
            status=SubscriptionStatus.ACTIVE,
            start_date=None,
            end_date=None,
            mpesa_reference=None,
            billing_period=None,
        )
    return sub


@router.post("/simulate-callback", include_in_schema=False)
async def simulate_callback(
    mpesa_reference: str,
    db: AsyncSession = Depends(get_db),
    current_admin: dict = Depends(get_current_admin_user),
):
    """
    DEV ONLY: Simulate a successful M-Pesa callback.
    """
    if not settings.DEBUG:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Not found.",
        )

    result = await db.execute(
        select(Subscription).filter(Subscription.mpesa_reference == mpesa_reference)
    )
    sub = result.scalars().first()

    if not sub:
        raise HTTPException(status_code=404, detail="Subscription not found")

    sub.status = SubscriptionStatus.ACTIVE
    sub.start_date = datetime.now(timezone.utc)

    if sub.billing_period == "yearly":
        sub.end_date = datetime.now(timezone.utc) + timedelta(days=365)
    else:
        sub.end_date = datetime.now(timezone.utc) + timedelta(days=30)

    await db.commit()
    return {"status": "success", "message": "Subscription activated (DEV simulation)"}
