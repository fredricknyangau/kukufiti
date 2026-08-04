from typing import Any, List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from app.api import deps
from app.models.people import Employee
from app.models.subscription import PlanType, Subscription, SubscriptionStatus
from app.schemas import people as schemas

router = APIRouter()


@router.get("/", response_model=List[schemas.Employee])
async def read_employees(
    db: AsyncSession = Depends(deps.get_db),
    current_user=Depends(deps.get_current_user),
    skip: int = 0,
    limit: int = 100,
) -> Any:
    """
    Retrieve employees.
    """
    result = await db.execute(
        select(Employee)
        .filter(Employee.user_id == current_user.id)
        .offset(skip)
        .limit(limit)
    )
    return result.scalars().all()


@router.post(
    "/",
    response_model=schemas.Employee,
    dependencies=[Depends(deps.check_professional_subscription)],
)
async def create_employee(
    *,
    db: AsyncSession = Depends(deps.get_db),
    employee_in: schemas.EmployeeCreate,
    current_user=Depends(deps.get_current_non_viewer),
) -> Any:
    """
    Create new employee.
    """
    emp_count_res = await db.execute(
        select(func.count(Employee.id)).filter(Employee.user_id == current_user.id)
    )
    emp_count = emp_count_res.scalar() or 0

    sub_res = await db.execute(
        select(Subscription)
        .filter(
            Subscription.user_id == current_user.id,
            Subscription.status == SubscriptionStatus.ACTIVE,
        )
        .order_by(Subscription.created_at.desc())
    )
    sub = sub_res.scalars().first()
    current_plan = sub.plan_type if sub else PlanType.STARTER

    if current_plan == PlanType.PROFESSIONAL and emp_count >= 3:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Professional Plan supports up to 3 Employees. Upgrade to Enterprise for unlimited seats.",
        )
    employee = Employee(**employee_in.model_dump(), user_id=current_user.id)
    db.add(employee)
    await db.commit()
    await db.refresh(employee)
    return employee


@router.put(
    "/{employee_id}",
    response_model=schemas.Employee,
    dependencies=[Depends(deps.check_professional_subscription)],
)
async def update_employee(
    *,
    db: AsyncSession = Depends(deps.get_db),
    employee_id: UUID,
    employee_in: schemas.EmployeeUpdate,
    current_user=Depends(deps.get_current_non_viewer),
) -> Any:
    """
    Update an employee.
    """
    result = await db.execute(
        select(Employee).filter(
            Employee.id == employee_id, Employee.user_id == current_user.id
        )
    )
    employee = result.scalars().first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    update_data = employee_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(employee, field, value)

    await db.commit()
    await db.refresh(employee)
    return employee


@router.delete(
    "/{employee_id}",
    response_model=schemas.Employee,
    dependencies=[Depends(deps.check_professional_subscription)],
)
async def delete_employee(
    *,
    db: AsyncSession = Depends(deps.get_db),
    employee_id: UUID,
    current_user=Depends(deps.get_current_non_viewer),
) -> Any:
    """
    Delete an employee.
    """
    result = await db.execute(
        select(Employee).filter(
            Employee.id == employee_id, Employee.user_id == current_user.id
        )
    )
    employee = result.scalars().first()
    if not employee:
        raise HTTPException(status_code=404, detail="Employee not found")

    await db.delete(employee)
    await db.commit()
    return employee
