from typing import Any, Dict, List
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User
from app.services.analytics.benchmarks import BenchmarkService
from app.services.analytics.dashboard import DashboardService
from app.services.analytics.finance import FinanceAnalyticsService


class AnalyticsService:
    """
    Facade service for analytics, consolidating dashboard, benchmarks, and finance.
    Ensures the service file stays under the 200-line rule.
    """
    def __init__(self, db: AsyncSession):
        self.db = db
        self.dashboard = DashboardService(db)
        self.benchmarks = BenchmarkService(db)
        self.finance = FinanceAnalyticsService(db)

    async def get_dashboard_metrics(self, current_user: User) -> Dict[str, Any]:
        return await self.dashboard.get_dashboard_metrics(current_user)

    async def get_recent_activities(self, user_id: UUID) -> List[Dict[str, Any]]:
        return await self.dashboard.get_recent_activities(user_id)

    async def get_regional_benchmarks(self, county: str) -> Dict[str, Any]:
        return await self.benchmarks.get_regional_benchmarks(county)

    async def get_user_benchmarks(self, user: User) -> Dict[str, Any]:
        return await self.benchmarks.get_user_benchmarks(user)

    async def get_revenue_expenses_chart(
        self, user_id: UUID, days: int = 180
    ) -> List[Dict[str, Any]]:
        return await self.finance.get_revenue_expenses_chart(user_id, days)
