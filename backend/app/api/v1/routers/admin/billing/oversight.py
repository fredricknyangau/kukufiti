from typing import Optional
from fastapi import APIRouter, Depends
from sqlalchemy import func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload
from app.api.deps import get_current_admin_user, get_db
from app.models.subscription import Subscription
from app.models.user import User
from app.schemas.billing import (AdminSubscription, AdminTransaction, PaginatedResponse)

router = APIRouter()

@router.get("/transactions", response_model=PaginatedResponse[AdminTransaction])
async def get_transactions(
    limit: int = 50, skip: int = 0, search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """List all subscriptions (transactions) securely."""
    query = select(Subscription).options(joinedload(Subscription.user))
    if search:
        query = query.join(User).filter(or_(User.email.ilike(f"%{search}%"), Subscription.plan_type.ilike(f"%{search}%")))

    total_res = await db.execute(select(func.count()).select_from(query.subquery()))
    total_count = total_res.scalar() or 0

    result = await db.execute(query.order_by(Subscription.created_at.desc()).offset(skip).limit(limit))
    subs = result.scalars().all()

    return PaginatedResponse(
        items=[
            AdminTransaction(
                id=s.id, user_email=s.user.email if s.user else "Unknown",
                plan=s.plan_type, amount=str(s.amount or "0"), status=s.status,
                date=s.created_at, mpesa_ref=s.mpesa_reference,
            ) for s in subs
        ],
        total_count=total_count,
        total_pages=(total_count + limit - 1) // limit if limit > 0 else 1,
        current_page=(skip // limit) + 1 if limit > 0 else 1,
    )

@router.get("/subscriptions/all", response_model=PaginatedResponse[AdminSubscription])
async def get_all_user_subscriptions(
    limit: int = 50, skip: int = 0, search: Optional[str] = None,
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """List all user subscriptions with details (Admin only)."""
    query = select(Subscription).options(joinedload(Subscription.user))
    if search:
        query = query.join(User).filter(or_(
            User.email.ilike(f"%{search}%"),
            Subscription.plan_type.ilike(f"%{search}%"),
            Subscription.status.ilike(f"%{search}%"),
            Subscription.mpesa_reference.ilike(f"%{search}%"),
        ))

    total_res = await db.execute(select(func.count()).select_from(query.subquery()))
    total_count = total_res.scalar() or 0

    result = await db.execute(query.order_by(Subscription.created_at.desc()).offset(skip).limit(limit))
    subs = result.scalars().all()

    return PaginatedResponse(
        items=[
            AdminSubscription(
                id=s.id, user_email=s.user.email if s.user else "Deleted User",
                plan_type=s.plan_type, status=s.status,
                start_date=s.start_date, end_date=s.end_date,
                amount=str(s.amount) if s.amount is not None else None,
                mpesa_reference=s.mpesa_reference,
            ) for s in subs
        ],
        total_count=total_count,
        total_pages=(total_count + limit - 1) // limit if limit > 0 else 1,
        current_page=(skip // limit) + 1 if limit > 0 else 1,
    )
