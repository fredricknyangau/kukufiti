import pytest
import uuid
from datetime import date
from fastapi import HTTPException
from app.services.finance_service import FinanceService
from app.models.flock import Flock
from app.models.inventory import InventoryItem

@pytest.mark.asyncio
async def test_create_expenditure_idor_flock(db_session, test_user, test_user_2):
    """Test that a user cannot create an expenditure for a flock they don't own."""
    # 1. Create a flock for User 2
    flock_2 = Flock(
        id=uuid.uuid4(),
        farmer_id=test_user_2.id,
        name="User 2 Flock",
        start_date=date.today(),
        initial_count=100
    )
    db_session.add(flock_2)
    await db_session.flush()

    # 2. Try to create an expenditure for User 1 linking to User 2's flock
    service = FinanceService(db_session)
    data = {
        "date": date.today(),
        "category": "feed",
        "description": "Stolen feed",
        "amount": 1000.0,
        "flock_id": flock_2.id
    }

    with pytest.raises(HTTPException) as exc_info:
        await service.create_expenditure(
            farmer_id=test_user.id,
            data=data
        )
    
    assert exc_info.value.status_code == 403
    assert "Resource ownership verification failed" in str(exc_info.value.detail)

@pytest.mark.asyncio
async def test_create_expenditure_idor_inventory(db_session, test_user, test_user_2):
    """Test that a user cannot create an expenditure for an inventory item they don't own."""
    # 1. Create an inventory item for User 2
    item_2 = InventoryItem(
        id=uuid.uuid4(),
        farmer_id=test_user_2.id,
        name="User 2 Item",
        category="feed",
        quantity=10,
        unit="kg"
    )
    db_session.add(item_2)
    await db_session.flush()

    # 2. Try to create an expenditure for User 1 linking to User 2's item
    service = FinanceService(db_session)
    data = {
        "date": date.today(),
        "category": "feed",
        "description": "Stolen item",
        "amount": 1000.0,
        "inventory_item_id": item_2.id
    }

    with pytest.raises(HTTPException) as exc_info:
        await service.create_expenditure(
            farmer_id=test_user.id,
            data=data
        )
    
    assert exc_info.value.status_code == 403
    assert "Resource ownership verification failed" in str(exc_info.value.detail)

@pytest.mark.asyncio
async def test_update_expenditure_idor_flock(db_session, test_user, test_user_2):
    """Test that a user cannot update an expenditure to link it to a flock they don't own."""
    # 1. Create User 1's expenditure
    from app.models.finance import Expenditure
    exp = Expenditure(
        id=uuid.uuid4(),
        farmer_id=test_user.id,
        date=date.today(),
        category="feed",
        description="User 1 Expense",
        amount=500.0
    )
    db_session.add(exp)
    
    # 2. Create User 2's flock
    flock_2 = Flock(
        id=uuid.uuid4(),
        farmer_id=test_user_2.id,
        name="User 2 Flock",
        start_date=date.today(),
        initial_count=100
    )
    db_session.add(flock_2)
    await db_session.flush()

    # 3. Try to update User 1's exp to link to User 2's flock
    service = FinanceService(db_session)
    update_data = {"flock_id": flock_2.id}

    with pytest.raises(HTTPException) as exc_info:
        await service.update_expenditure(
            expenditure=exp,
            update_data=update_data,
            farmer_id=test_user.id
        )
    
    assert exc_info.value.status_code == 403
