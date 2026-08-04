from typing import Any, List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api import deps
from app.models.people import Customer
from app.schemas import people as schemas

router = APIRouter()


@router.get("/", response_model=List[schemas.Customer])
async def read_customers(
    db: AsyncSession = Depends(deps.get_db),
    current_user=Depends(deps.get_current_user),
    skip: int = 0,
    limit: int = 100,
) -> Any:
    """
    Retrieve customers.
    """
    result = await db.execute(
        select(Customer)
        .filter(Customer.user_id == current_user.id)
        .offset(skip)
        .limit(limit)
    )
    return result.scalars().all()


@router.post("/", response_model=schemas.Customer)
async def create_customer(
    *,
    db: AsyncSession = Depends(deps.get_db),
    customer_in: schemas.CustomerCreate,
    current_user=Depends(deps.get_current_non_viewer),
) -> Any:
    """
    Create new customer.
    """
    customer = Customer(**customer_in.model_dump(), user_id=current_user.id)
    db.add(customer)
    await db.commit()
    await db.refresh(customer)
    return customer


@router.put("/{customer_id}", response_model=schemas.Customer)
async def update_customer(
    *,
    db: AsyncSession = Depends(deps.get_db),
    customer_id: UUID,
    customer_in: schemas.CustomerUpdate,
    current_user=Depends(deps.get_current_non_viewer),
) -> Any:
    """
    Update a customer.
    """
    result = await db.execute(
        select(Customer).filter(
            Customer.id == customer_id, Customer.user_id == current_user.id
        )
    )
    customer = result.scalars().first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    update_data = customer_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(customer, field, value)

    await db.commit()
    await db.refresh(customer)
    return customer


@router.delete("/{customer_id}", response_model=schemas.Customer)
async def delete_customer(
    *,
    db: AsyncSession = Depends(deps.get_db),
    customer_id: UUID,
    current_user=Depends(deps.get_current_non_viewer),
) -> Any:
    """
    Delete a customer.
    """
    result = await db.execute(
        select(Customer).filter(
            Customer.id == customer_id, Customer.user_id == current_user.id
        )
    )
    customer = result.scalars().first()
    if not customer:
        raise HTTPException(status_code=404, detail="Customer not found")

    await db.delete(customer)
    await db.commit()
    return customer
