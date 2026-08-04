from fastapi import Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.dependencies.auth import get_current_user
from app.db.session import get_db
from app.models.subscription import PlanType, Subscription, SubscriptionStatus
from app.models.user import User, UserRole


async def _get_effective_subscription(
    db: AsyncSession, user: User
) -> Subscription | None:
    """
    Looks up an active subscription for the user directly, or via Farm membership
    if they are a Manager/Viewer on a Farm owned by a subscriber.
    """
    from app.models.farm import Farm
    from app.models.farm_member import FarmMember

    # 1. Direct Ownership Lookup (e.g. Farmer)
    result = await db.execute(
        select(Subscription).filter(
            Subscription.user_id == user.id,
            Subscription.status == SubscriptionStatus.ACTIVE,
        )
    )
    sub = result.scalars().first()
    if sub:
        return sub

    # 2. Member Inheritance Lookup (e.g. Manager/Viewer)
    member_result = await db.execute(
        select(FarmMember).where(FarmMember.user_id == user.id)
    )
    membership = member_result.scalars().first()
    if membership:
        farm_result = await db.execute(
            select(Farm).where(Farm.id == membership.farm_id)
        )
        farm = farm_result.scalar_one_or_none()
        if farm:
            owner_sub_result = await db.execute(
                select(Subscription).filter(
                    Subscription.user_id == farm.owner_id,
                    Subscription.status == SubscriptionStatus.ACTIVE,
                )
            )
            return owner_sub_result.scalars().first()

    return None


async def check_professional_subscription(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
) -> bool:
    """
    Dependency to verify user has an active Professional or Enterprise plan.
    Throws 403 Forbidden if they are on the Starter tier.
    Supports Farm membership inheritance.
    """
    # Admins / Superusers bypass subscription locks
    if current_user.role == UserRole.ADMIN or current_user.is_superuser:
        return True

    sub = await _get_effective_subscription(db, current_user)

    if not sub or sub.plan_type == PlanType.STARTER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This feature requires a Professional Plan subscription on the Farm Account.",
        )

    return True


async def check_enterprise_subscription(
    db: AsyncSession = Depends(get_db), current_user: User = Depends(get_current_user)
) -> bool:
    """
    Dependency to verify user has an active Enterprise plan.
    Throws 403 Forbidden if they are on Starter or Professional tiers.
    Supports Farm membership inheritance.
    """
    # Admins / Superusers bypass subscription locks
    if current_user.role == UserRole.ADMIN or current_user.is_superuser:
        return True

    sub = await _get_effective_subscription(db, current_user)

    if not sub or sub.plan_type != PlanType.ENTERPRISE:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This feature requires an Enterprise Plan subscription on the Farm Account.",
        )

    return True


async def get_plan_type(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> str:
    """
    Returns the effective PlanType string for the current user.
    """
    if current_user.role == UserRole.ADMIN or current_user.is_superuser:
        return PlanType.ENTERPRISE

    sub = await _get_effective_subscription(db, current_user)
    return sub.plan_type if sub else PlanType.STARTER
