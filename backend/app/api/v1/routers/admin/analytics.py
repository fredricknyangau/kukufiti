"""admin/analytics.py - System and financial analytics for the admin dashboard."""

from datetime import datetime, timedelta
from typing import Any, Dict, List

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_admin_user, get_db
from app.models.finance import Expenditure, Sale
from app.models.flock import Flock
from app.models.subscription import Subscription, SubscriptionPlan, SubscriptionStatus
from app.models.user import User

router = APIRouter()


class AdminStats(BaseModel):
    total_users: int
    active_users: int
    active_subscriptions: int
    total_revenue_est: float
    total_flocks: int
    active_flocks: int = 0
    users_growth_percent: float = 0.0
    revenue_growth_percent: float = 0.0
    users_by_plan: Dict[str, int] = {}
    mrr: float = 0.0


class AggregateAnalytics(BaseModel):
    date: str
    total_revenue: float = 0.0
    total_expenses: float = 0.0
    total_birds: int = 0


@router.get("/stats", response_model=AdminStats)
async def get_system_stats(
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """Get system-wide statistics including billing."""
    # 1. Base Counts
    counts = await _get_base_counts(db)

    # 2. Subscription & Revenue Data
    subs_data = await _get_subscription_data(db)

    # 3. Growth Metrics
    growth = await _get_growth_metrics(db)

    return AdminStats(
        total_users=counts["total_users"],
        active_users=counts["active_users"],
        active_subscriptions=subs_data["count"],
        total_revenue_est=subs_data["total_revenue"],
        total_flocks=counts["total_flocks"],
        active_flocks=counts["active_flocks"],
        users_growth_percent=round(growth["users"], 2),
        revenue_growth_percent=round(growth["revenue"], 2),
        users_by_plan=subs_data["plans"],
        mrr=subs_data["mrr"],
    )


async def _get_base_counts(db: AsyncSession) -> Dict[str, int]:
    total_u = (await db.execute(select(func.count(User.id)))).scalar() or 0
    active_u = (
        await db.execute(select(func.count(User.id)).filter(User.is_active.is_(True)))
    ).scalar() or 0
    total_f = (await db.execute(select(func.count(Flock.id)))).scalar() or 0
    active_f = (
        await db.execute(select(func.count(Flock.id)).filter(Flock.status == "active"))
    ).scalar() or 0
    return {
        "total_users": total_u,
        "active_users": active_u,
        "total_flocks": total_f,
        "active_flocks": active_f,
    }


async def _get_subscription_data(db: AsyncSession) -> Dict[str, Any]:
    active_subs = (
        (
            await db.execute(
                select(Subscription).filter(
                    Subscription.status == SubscriptionStatus.ACTIVE
                )
            )
        )
        .scalars()
        .all()
    )

    plans_res = await db.execute(select(SubscriptionPlan))
    price_map = {p.plan_type: float(p.monthly_price) for p in plans_res.scalars().all()}

    revenue, mrr = 0.0, 0.0
    plans_count = {}

    for sub in active_subs:
        try:
            revenue += float(sub.amount or 0)
        except (TypeError, ValueError):
            pass

        p_type = str(sub.plan_type).upper()
        plans_count[p_type] = plans_count.get(p_type, 0) + 1
        mrr += price_map.get(sub.plan_type, 0.0)

    return {
        "count": len(active_subs),
        "total_revenue": revenue,
        "plans": plans_count,
        "mrr": mrr,
    }


async def _get_growth_metrics(db: AsyncSession) -> Dict[str, float]:
    now = datetime.now()
    t30, s60 = now - timedelta(days=30), now - timedelta(days=60)

    # User growth
    u_tm = (
        await db.execute(select(func.count(User.id)).filter(User.created_at >= t30))
    ).scalar() or 0
    u_lm = (
        await db.execute(
            select(func.count(User.id)).filter(
                User.created_at >= s60, User.created_at < t30
            )
        )
    ).scalar() or 0
    u_growth = (
        ((u_tm - u_lm) / u_lm * 100.0) if u_lm > 0 else (100.0 if u_tm > 0 else 0.0)
    )

    # Revenue growth
    r_tm_res = await db.execute(
        select(Subscription).filter(
            Subscription.created_at >= t30,
            Subscription.status == SubscriptionStatus.ACTIVE,
        )
    )
    r_lm_res = await db.execute(
        select(Subscription).filter(
            Subscription.created_at >= s60,
            Subscription.created_at < t30,
            Subscription.status == SubscriptionStatus.ACTIVE,
        )
    )

    def _sum_rev(subs):
        return sum(
            float(s.amount)
            for s in subs
            if s.amount and str(s.amount).replace(".", "", 1).isdigit()
        )

    r_tm, r_lm = _sum_rev(r_tm_res.scalars().all()), _sum_rev(r_lm_res.scalars().all())
    r_growth = (
        ((r_tm - r_lm) / r_lm * 100.0) if r_lm > 0 else (100.0 if r_tm > 0 else 0.0)
    )

    return {"users": u_growth, "revenue": r_growth}


@router.get("/analytics/aggregate", response_model=List[AggregateAnalytics])
async def get_aggregate_analytics(
    db: AsyncSession = Depends(get_db),
    current_admin: User = Depends(get_current_admin_user),
):
    """Get system-wide aggregate financial and flock metrics grouped by date."""
    today = datetime.now().date()
    start_date = today - timedelta(days=180)

    # Sales
    s_res = await db.execute(
        select(Sale.date, func.coalesce(func.sum(Sale.total_amount), 0))
        .filter(Sale.date >= start_date)
        .group_by(Sale.date)
    )
    sales = {r[0]: r[1] for r in s_res.all()}

    # Expenses
    e_res = await db.execute(
        select(Expenditure.date, func.coalesce(func.sum(Expenditure.amount), 0))
        .filter(Expenditure.date >= start_date)
        .group_by(Expenditure.date)
    )
    expenses = {r[0]: r[1] for r in e_res.all()}

    # Flocks
    f_res = await db.execute(
        select(Flock.start_date, func.coalesce(func.sum(Flock.initial_count), 0))
        .filter(Flock.start_date >= start_date)
        .group_by(Flock.start_date)
    )
    flocks = {r[0]: r[1] for r in f_res.all()}

    all_dates = sorted(
        set(list(sales.keys()) + list(expenses.keys()) + list(flocks.keys()))
    )
    return [
        AggregateAnalytics(
            date=d.strftime("%Y-%m-%d"),
            total_revenue=float(sales.get(d, 0)),
            total_expenses=float(expenses.get(d, 0)),
            total_birds=int(flocks.get(d, 0)),
        )
        for d in all_dates
    ]
