"""
Dashboard Analytics Service

Provides high-level KPI aggregation for the farmer's dashboard, including financial stats,
flock performance (FCR, mortality), and environmental sensor monitoring.
"""
from datetime import date, timedelta
from typing import Any, Dict, List
from uuid import UUID

from sqlalchemy import and_, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.daily_check import DailyCheck
from app.models.events import (FeedConsumptionEvent, MortalityEvent,
                                  WeightMeasurementEvent)
from app.models.finance import Expenditure, Sale
from app.models.flock import Flock
from app.models.user import User


class DashboardService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_dashboard_metrics(self, current_user: User) -> Dict[str, Any]:
        """Calculates all dashboard metrics using modular helper methods."""
        active_flocks = await self._get_active_flocks(current_user.id)
        if not active_flocks:
            return await self._get_empty_dashboard_fallback(current_user)

        flock_ids = [f.id for f in active_flocks]
        
        # Gather data in parallel (conceptually, though sequential here for simplicity)
        flock_aggregates = await self._get_flock_aggregates(flock_ids)
        weight_data = await self._get_latest_weights(flock_ids)
        
        # Process flock metrics
        total_birds, total_feed, total_weight_kg = self._calculate_flock_metrics(
            active_flocks, flock_aggregates, weight_data
        )
        
        fcr_rate = total_feed / total_weight_kg if total_weight_kg > 0 else 0
        global_stats = await self._get_global_stats(current_user.id)
        env_metrics = await self._get_environmental_metrics(flock_ids)
        
        return {
            "active_flocks": len(active_flocks),
            "current_birds": max(0, total_birds),
            "total_revenue": global_stats["revenue"],
            "total_expenses": global_stats["expenses"],
            "net_profit": global_stats["revenue"] - global_stats["expenses"],
            "mortality_rate": round(global_stats["mortality_rate"], 2),
            "fcr_rate": round(fcr_rate, 2),
            **env_metrics,
            "market_price": await self._get_latest_market_price(current_user.county),
            "recent_activities": await self.get_recent_activities(current_user.id),
        }

    async def _get_active_flocks(self, user_id: UUID) -> List[Flock]:
        stmt = select(Flock).filter(Flock.farmer_id == user_id, Flock.status == "active")
        res = await self.db.execute(stmt)
        return list(res.scalars().all())

    async def _get_flock_aggregates(self, flock_ids: List[UUID]) -> Dict[str, Any]:
        mort_stmt = (
            select(MortalityEvent.flock_id, func.sum(MortalityEvent.count).label("total"))
            .filter(MortalityEvent.flock_id.in_(flock_ids)).group_by(MortalityEvent.flock_id)
        )
        sale_stmt = (
            select(Sale.flock_id, func.sum(Sale.quantity).label("total"))
            .filter(Sale.flock_id.in_(flock_ids)).group_by(Sale.flock_id)
        )
        feed_stmt = (
            select(FeedConsumptionEvent.flock_id, func.sum(FeedConsumptionEvent.quantity_kg).label("total"))
            .filter(FeedConsumptionEvent.flock_id.in_(flock_ids)).group_by(FeedConsumptionEvent.flock_id)
        )

        return {
            "mortality": {r[0]: r[1] for r in (await self.db.execute(mort_stmt)).all()},
            "sales": {r[0]: r[1] for r in (await self.db.execute(sale_stmt)).all()},
            "feed": {r[0]: r[1] for r in (await self.db.execute(feed_stmt)).all()},
        }

    async def _get_latest_weights(self, flock_ids: List[UUID]) -> Dict[UUID, float]:
        sub = (
            select(WeightMeasurementEvent.flock_id, func.max(WeightMeasurementEvent.event_date).label("max_date"))
            .filter(WeightMeasurementEvent.flock_id.in_(flock_ids))
            .group_by(WeightMeasurementEvent.flock_id).subquery()
        )
        stmt = select(WeightMeasurementEvent.flock_id, WeightMeasurementEvent.average_weight_grams).join(
            sub, and_(WeightMeasurementEvent.flock_id == sub.c.flock_id, WeightMeasurementEvent.event_date == sub.c.max_date)
        )
        return {r[0]: r[1] for r in (await self.db.execute(stmt)).all()}

    def _calculate_flock_metrics(self, flocks, aggregates, weights) -> tuple:
        total_birds = 0
        total_feed = 0
        total_live_weight_kg = 0

        for f in flocks:
            morts = aggregates["mortality"].get(f.id, 0)
            sales = aggregates["sales"].get(f.id, 0)
            feed = aggregates["feed"].get(f.id, 0)
            weight_g = weights.get(f.id, 0)

            current = f.initial_count - morts - sales
            total_birds += current
            total_feed += float(feed)
            total_live_weight_kg += current * (float(weight_g) / 1000.0 if weight_g else 0)

        return total_birds, total_feed, total_live_weight_kg

    async def _get_global_stats(self, user_id: UUID) -> Dict[str, float]:
        rev = (await self.db.execute(select(func.sum(Sale.total_amount)).filter(Sale.farmer_id == user_id))).scalar() or 0
        exp = (await self.db.execute(select(func.sum(Expenditure.amount)).filter(Expenditure.farmer_id == user_id))).scalar() or 0
        
        initial = (await self.db.execute(select(func.sum(Flock.initial_count)).filter(Flock.farmer_id == user_id))).scalar() or 0
        mort = (await self.db.execute(select(func.sum(MortalityEvent.count)).join(Flock).filter(Flock.farmer_id == user_id))).scalar() or 0
        
        return {
            "revenue": float(rev),
            "expenses": float(exp),
            "mortality_rate": (mort / initial * 100) if initial > 0 else 0
        }

    async def _get_environmental_metrics(self, flock_ids: List[UUID]) -> Dict[str, Any]:
        stmt = (
            select(DailyCheck).filter(DailyCheck.flock_id.in_(flock_ids))
            .order_by(desc(DailyCheck.check_date), desc(DailyCheck.check_time)).limit(1)
        )
        check = (await self.db.execute(stmt)).scalar_one_or_none()
        
        status = "Offline"
        if check and check.check_date >= (date.today() - timedelta(days=1)):
            status = "Active"

        return {
            "env_temp": float(check.temperature_celsius) if check and check.temperature_celsius else None,
            "env_humidity": float(check.humidity_percent) if check and check.humidity_percent else None,
            "sensor_status": status
        }

    async def _get_empty_dashboard_fallback(self, current_user: User) -> Dict[str, Any]:
        stats = await self._get_global_stats(current_user.id)
        return {
            "active_flocks": 0,
            "current_birds": 0,
            "total_revenue": stats["revenue"],
            "total_expenses": stats["expenses"],
            "net_profit": stats["revenue"] - stats["expenses"],
            "mortality_rate": 0,
            "fcr_rate": 0,
            "env_temp": None,
            "env_humidity": None,
            "sensor_status": "Offline",
            "market_price": None,
            "recent_activities": await self.get_recent_activities(current_user.id),
        }

    async def get_recent_activities(self, user_id: UUID) -> List[Dict[str, Any]]:
        """Consolidates latest events across all domains into a feed."""
        activities = []
        # Fetch data and build items
        await self._add_sale_activities(user_id, activities)
        await self._add_expense_activities(user_id, activities)
        await self._add_mortality_activities(user_id, activities)

        activities.sort(key=lambda x: x["date"], reverse=True)
        return activities[:5]

    async def _add_sale_activities(self, user_id, activities):
        res = await self.db.execute(select(Sale).filter(Sale.farmer_id == user_id).order_by(desc(Sale.date)).limit(2))
        for s in res.scalars().all():
            activities.append({"title": "Sale Recorded", "desc": f"Sold {s.quantity} birds", "date": s.date.isoformat(), "type": "sale"})

    async def _add_expense_activities(self, user_id, activities):
        res = await self.db.execute(select(Expenditure).filter(Expenditure.farmer_id == user_id).order_by(desc(Expenditure.date)).limit(2))
        for e in res.scalars().all():
            activities.append({"title": "Expense Recorded", "desc": f"{e.category}: KES {e.amount}", "date": e.date.isoformat(), "type": "expense"})

    async def _add_mortality_activities(self, user_id, activities):
        res = await self.db.execute(select(MortalityEvent).join(Flock).filter(Flock.farmer_id == user_id).order_by(desc(MortalityEvent.event_date)).limit(2))
        for m in res.scalars().all():
            activities.append({"title": "Mortality Recorded", "desc": f"{m.count} birds lost", "date": m.event_date.isoformat(), "type": "mortality"})

    async def _get_latest_market_price(self, county: str) -> Any:
        if not county: return None
        from app.models.market import MarketPrice
        stmt = select(MarketPrice.price_per_kg).filter(MarketPrice.county == county).order_by(desc(MarketPrice.price_date)).limit(1)
        res = await self.db.execute(stmt)
        price = res.scalar()
        return float(price) if price else None
