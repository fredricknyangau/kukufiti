from typing import Any, Dict
from uuid import UUID
from datetime import date

from fastapi import HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.flock import Flock
from app.models.subscription import PlanType, Subscription, SubscriptionStatus
from app.models.user import User
from app.services.finance_service import FinanceService
from app.services.vaccination_service import VaccinationService

class FlockService:
    def __init__(self, db: AsyncSession):
        self.db = db

    async def create_flock(self, user: User, data: Dict[str, Any]) -> Flock:
        """Create a new flock with plan limit enforcement and auto-tasks."""
        # 1. Plan Limit Enforcement
        plan = await self._get_user_plan(user)
        
        if plan == PlanType.STARTER:
            await self._enforce_starter_limits(user, data["initial_count"])

        # 2. Create Flock
        flock = Flock(**data, farmer_id=user.id)
        self.db.add(flock)
        await self.db.commit()
        await self.db.refresh(flock)

        # 3. Post-creation tasks
        await self._run_post_creation_tasks(flock, user)
        
        return flock

    async def update_flock(self, flock_id: UUID, user: User, data: Dict[str, Any]) -> Flock:
        """Update flock details and sync expenditures."""
        result = await self.db.execute(
            select(Flock).filter(Flock.id == flock_id, Flock.farmer_id == user.id)
        )
        flock = result.scalars().first()
        if not flock:
            raise HTTPException(status_code=404, detail="Flock not found")

        for field, value in data.items():
            setattr(flock, field, value)

        await self.db.commit()
        await self.db.refresh(flock)

        if "cost_per_bird" in data or "initial_count" in data:
            await self._sync_placement_cost(flock, user)

        return flock

    async def _get_user_plan(self, user: User) -> str:
        if user.role == "ADMIN" or getattr(user, "is_superuser", False):
            return PlanType.ENTERPRISE

        result = await self.db.execute(
            select(Subscription)
            .filter(
                Subscription.user_id == user.id,
                Subscription.status == SubscriptionStatus.ACTIVE,
            )
            .order_by(Subscription.created_at.desc())
        )
        sub = result.scalars().first()
        return sub.plan_type if sub else PlanType.STARTER

    async def _enforce_starter_limits(self, user: User, new_birds: int):
        result = await self.db.execute(
            select(Flock).filter(
                Flock.farmer_id == user.id, Flock.status == "active"
            )
        )
        active_flocks = result.scalars().all()
        
        if len(active_flocks) >= 1:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Starter Plan is limited to a Single Active Flock.",
            )

        total_birds = sum(f.initial_count for f in active_flocks) + new_birds
        if total_birds > 100:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Starter plan is limited to 100 birds total. You have {total_birds} including new.",
            )

    async def _run_post_creation_tasks(self, flock: Flock, user: User):
        # Auto-vaccination
        vacc_service = VaccinationService(self.db)
        await vacc_service.generate_schedule(flock.id, flock.start_date)

        # Auto-expenditure
        await self._sync_placement_cost(flock, user)

    async def _sync_placement_cost(self, flock: Flock, user: User):
        if flock.cost_per_bird and flock.cost_per_bird > 0:
            total_cost = float(flock.cost_per_bird) * flock.initial_count
            finance_service = FinanceService(self.db)
            await finance_service.sync_expenditure(
                farmer_id=user.id,
                amount=total_cost,
                category="chick_acquisition",
                description=f"Chick placement cost for {flock.name}",
                date=flock.start_date,
                flock_id=flock.id,
                related_id=flock.id,
                related_type="flock_placement",
            )
            await self.db.commit()
