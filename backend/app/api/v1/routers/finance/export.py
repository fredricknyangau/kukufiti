import csv
import io

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import (check_professional_subscription, get_current_user,
                          get_db)
from app.models.finance import Expenditure, Sale
from app.models.user import User

router = APIRouter()


@router.get("/", dependencies=[Depends(check_professional_subscription)])
async def export_financials(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """
    Export financial data (Sales & Expenditures) as CSV.
    Requires Professional Plan.
    """
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["Date", "Type", "Category/Item", "Amount (KES)", "Description"])

    sales_res = await db.execute(select(Sale).filter(Sale.farmer_id == current_user.id))
    for s in sales_res.scalars().all():
        writer.writerow(
            [s.date, "Income", "Chicken Sales", float(s.total_amount), s.notes or ""]
        )

    expenses_res = await db.execute(
        select(Expenditure).filter(Expenditure.farmer_id == current_user.id)
    )
    for e in expenses_res.scalars().all():
        writer.writerow([e.date, "Expense", e.category, float(e.amount), e.description])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=financial_report.csv"},
    )
