import pytest
import pytest_asyncio
from unittest.mock import AsyncMock, patch
from httpx import ASGITransport, AsyncClient
from app.main import app
from app.api.deps import get_db
from app.models.user import User


@pytest_asyncio.fixture
async def otp_client():
    mock_session = AsyncMock()

    async def override_get_db():
        yield mock_session

    app.dependency_overrides[get_db] = override_get_db
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as ac:
        yield ac
    app.dependency_overrides.clear()


@pytest.mark.asyncio
@patch("app.api.v1.routers.auth.otp.OTPService.send_otp", new_callable=AsyncMock)
async def test_send_otp(mock_send_otp, otp_client):
    # Setup
    mock_send_otp.return_value = "1234"

    payload = {"phone_number": "+254712345678"}
    response = await otp_client.post("/api/v1/auth/send-otp", json=payload)

    # Assertions
    assert response.status_code == 200
    assert response.json()["message"] == "OTP sent successfully"
    # debug_code is returned when settings.DEBUG is True (default in test)
    assert response.json()["debug_code"] == "1234"
    mock_send_otp.assert_called_once_with("+254712345678")


@pytest.mark.asyncio
@patch("app.api.v1.routers.auth.otp.OTPService.verify_otp", new_callable=AsyncMock)
@patch(
    "app.api.v1.routers.auth.otp.UserService.get_or_create_user_by_phone",
    new_callable=AsyncMock,
)
async def test_verify_otp_success(mock_get_or_create, mock_verify_otp, otp_client):
    # Setup
    mock_verify_otp.return_value = True

    # Create fake user
    import uuid

    mock_user = User(
        id=uuid.uuid4(),
        phone_number="+254712345678",
        is_active=True,
        role="FARMER",
    )
    mock_get_or_create.return_value = (mock_user, True)

    payload = {"phone_number": "+254712345678", "code": "1234"}
    response = await otp_client.post("/api/v1/auth/verify-otp", json=payload)

    # Assertions
    assert response.status_code == 200
    assert "access_token" in response.json()
    assert response.json()["token_type"] == "bearer"
    assert response.json()["is_new_user"] is True


@pytest.mark.asyncio
@patch("app.api.v1.routers.auth.otp.OTPService.verify_otp", new_callable=AsyncMock)
async def test_verify_otp_invalid(mock_verify_otp, otp_client):
    # Setup
    mock_verify_otp.return_value = False

    payload = {"phone_number": "+254712345678", "code": "9999"}
    response = await otp_client.post("/api/v1/auth/verify-otp", json=payload)

    # Assertions
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid or expired OTP code"
