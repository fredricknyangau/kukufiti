from datetime import date, timedelta
from typing import Any, Dict, List
from uuid import UUID

from sqlalchemy import func, literal_column, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.finance import Expenditure, Sale


class FinanceAnalyticsService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_revenue_expenses_chart(
        self, user_id: UUID, days: int = 180
    ) -> List[Dict[str, Any]]:
        """
        Fetches monthly aggregated revenue vs expenses using SQL date_trunc grouping.
        """
        start_date = date.today() - timedelta(days=days)

        # 1. Initialize map with last 6 months (zero-filled)
        today = date.today()
        monthly_data = {}
        for i in range(6):
            # Move back by months approximately
            d = (today.replace(day=1) - timedelta(days=i * 30)).replace(day=1)
            key = d.strftime("%Y-%m")
            monthly_data[key] = {"name": d.strftime("%b"), "revenue": 0, "expenses": 0}

        # 2. Revenue Grouped Query
        rev_stmt = (
            select(
                func.date_trunc("month", Sale.date).label("month"),
                func.sum(Sale.total_amount).label("total"),
            )
            .filter(Sale.farmer_id == user_id, Sale.date >= start_date)
            .group_by(literal_column("month"))
        )

        rev_res = await self.db.execute(rev_stmt)
        for row in rev_res.all():
            if row[0]:
                key = row[0].strftime("%Y-%m")
                if key in monthly_data:
                    monthly_data[key]["revenue"] = float(row[1])

        # 3. Expenses Grouped Query
        exp_stmt = (
            select(
                func.date_trunc("month", Expenditure.date).label("month"),
                func.sum(Expenditure.amount).label("total"),
            )
            .filter(Expenditure.farmer_id == user_id, Expenditure.date >= start_date)
            .group_by(literal_column("month"))
        )

        exp_res = await self.db.execute(exp_stmt)
        for row in exp_res.all():
            if row[0]:
                key = row[0].strftime("%Y-%m")
                if key in monthly_data:
                    monthly_data[key]["expenses"] = float(row[1])

        # 4. Return sorted by date
        return [monthly_data[k] for k in sorted(monthly_data.keys())]
