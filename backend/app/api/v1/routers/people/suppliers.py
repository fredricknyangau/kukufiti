from typing import Any, List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api import deps
from app.models.people import Supplier
from app.schemas import people as schemas

router = APIRouter()


@router.get("/", response_model=List[schemas.Supplier])
async def read_suppliers(
    db: AsyncSession = Depends(deps.get_db),
    current_user=Depends(deps.get_current_user),
    skip: int = 0,
    limit: int = 100,
) -> Any:
    """
    Retrieve suppliers.
    """
    result = await db.execute(
        select(Supplier)
        .filter(Supplier.user_id == current_user.id)
        .offset(skip)
        .limit(limit)
    )
    return result.scalars().all()


@router.post("/", response_model=schemas.Supplier)
async def create_supplier(
    *,
    db: AsyncSession = Depends(deps.get_db),
    supplier_in: schemas.SupplierCreate,
    current_user=Depends(deps.get_current_non_viewer),
) -> Any:
    """
    Create new supplier.
    """
    supplier = Supplier(**supplier_in.model_dump(), user_id=current_user.id)
    db.add(supplier)
    await db.commit()
    await db.refresh(supplier)
    return supplier


@router.put("/{supplier_id}", response_model=schemas.Supplier)
async def update_supplier(
    *,
    db: AsyncSession = Depends(deps.get_db),
    supplier_id: UUID,
    supplier_in: schemas.SupplierUpdate,
    current_user=Depends(deps.get_current_non_viewer),
) -> Any:
    """
    Update a supplier.
    """
    result = await db.execute(
        select(Supplier).filter(
            Supplier.id == supplier_id, Supplier.user_id == current_user.id
        )
    )
    supplier = result.scalars().first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    update_data = supplier_in.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(supplier, field, value)

    await db.commit()
    await db.refresh(supplier)
    return supplier


@router.delete("/{supplier_id}", response_model=schemas.Supplier)
async def delete_supplier(
    *,
    db: AsyncSession = Depends(deps.get_db),
    supplier_id: UUID,
    current_user=Depends(deps.get_current_non_viewer),
) -> Any:
    """
    Delete a supplier.
    """
    result = await db.execute(
        select(Supplier).filter(
            Supplier.id == supplier_id, Supplier.user_id == current_user.id
        )
    )
    supplier = result.scalars().first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier not found")

    await db.delete(supplier)
    await db.commit()
    return supplier
