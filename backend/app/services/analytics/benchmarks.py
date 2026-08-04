from typing import Any, Dict
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.events import FeedConsumptionEvent, MortalityEvent, WeightMeasurementEvent
from app.models.finance import Sale
from app.models.flock import Flock
from app.models.user import User


class BenchmarkService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_regional_benchmarks(self, county: str) -> Dict[str, Any]:
        """
        Calculate anonymized regional averages for FCR and Mortality.
        """
        if not county:
            return {"fcr_avg": 0, "mortality_avg": 0, "sample_size": 0}

        # 1. Get all users in this county
        users_stmt = select(User.id).filter(User.county == county)
        user_ids_res = await self.db.execute(users_stmt)
        user_ids = [row[0] for row in user_ids_res.all()]

        if not user_ids:
            return {"fcr_avg": 0, "mortality_avg": 0, "sample_size": 0}

        # 2. Mortality Average
        mortality_stmt = (
            select(func.sum(MortalityEvent.count), func.sum(Flock.initial_count))
            .join(Flock, Flock.id == MortalityEvent.flock_id)
            .filter(Flock.farmer_id.in_(user_ids))
        )

        mort_res = await self.db.execute(mortality_stmt)
        row = mort_res.first()
        total_mortality = row[0] or 0 if row else 0
        total_initial = row[1] or 0 if row else 0

        mortality_avg = (
            (total_mortality / total_initial * 100) if total_initial > 0 else 0
        )

        # 3. FCR Average (Regional)
        fcr_feed_stmt = (
            select(func.sum(FeedConsumptionEvent.quantity_kg))
            .join(Flock)
            .filter(Flock.farmer_id.in_(user_ids), Flock.status == "closed")
        )
        
        fcr_weight_stmt = (
            select(func.sum(Sale.quantity * WeightMeasurementEvent.average_weight_grams))
            .join(Flock, Sale.flock_id == Flock.id)
            .join(WeightMeasurementEvent, WeightMeasurementEvent.flock_id == Flock.id)
            .filter(Flock.farmer_id.in_(user_ids), Flock.status == "closed")
        )

        total_feed = (await self.db.execute(fcr_feed_stmt)).scalar() or 0
        total_weight_g = (await self.db.execute(fcr_weight_stmt)).scalar() or 0
        
        fcr_avg = (float(total_feed) / (float(total_weight_g) / 1000.0)) if total_weight_g > 0 else 1.65

        return {
            "county": county,
            "fcr_avg": round(fcr_avg, 2),
            "mortality_avg": round(mortality_avg, 2),
            "user_count": len(user_ids),
        }

    async def get_user_benchmarks(self, user: User) -> Dict[str, Any]:
        """
        Get comparison of current user against their region.
        """
        if not user.county:
            return {"message": "Update your profile with a County to see benchmarks."}

        regional = await self.get_regional_benchmarks(user.county)
        return {"regional": regional, "user_county": user.county}
