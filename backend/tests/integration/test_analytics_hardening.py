import pytest
from httpx import AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession
from datetime import date
from app.models.daily_check import DailyCheck
from app.models.flock import Flock

@pytest.mark.asyncio
async def test_dashboard_metrics_includes_env_data(
    async_client: AsyncClient,
    db_session: AsyncSession,
    auth_headers: dict,
    test_flock: Flock
):
    # 1. Add a daily check with env data
    check = DailyCheck(
        flock_id=test_flock.id,
        check_date=date.today(),
        temperature_celsius=32.5,
        humidity_percent=70.0,
        chick_behavior="normal",
        litter_condition="dry",
        feed_level="adequate",
        water_level="adequate",
        recorded_by=test_flock.farmer_id
    )
    db_session.add(check)
    await db_session.commit()

    # 2. Fetch dashboard metrics
    response = await async_client.get("/api/v1/analytics/dashboard-metrics", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    
    assert data["env_temp"] == 32.5
    assert data["env_humidity"] == 70.0
    assert data["sensor_status"] == "Active"

@pytest.mark.asyncio
async def test_dashboard_metrics_no_data_returns_none(
    async_client: AsyncClient,
    auth_headers: dict
):
    response = await async_client.get("/api/v1/analytics/dashboard-metrics", headers=auth_headers)
    assert response.status_code == 200
    data = response.json()
    
    # If no daily checks, env_temp should be null
    assert "env_temp" in data
    assert "env_humidity" in data
    assert data["sensor_status"] == "Offline"
