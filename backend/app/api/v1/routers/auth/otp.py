from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import (get_db, set_rls_bypass)
from app.core.config import settings
from app.core.security import create_access_token
from app.schemas.user import (OTPRequest, OTPSendResponse, OTPVerify, Token)
from app.services.otp_service import OTPDeliveryError, OTPService
from app.services.user_service import UserService

router = APIRouter()


@router.post("/send-otp", response_model=OTPSendResponse)
async def send_otp(request: OTPRequest):
    """
    Send a 4-digit OTP code to the provided phone number.
    """
    service = OTPService()
    phone_number = request.phone_number.strip()

    try:
        code = await service.send_otp(phone_number)
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=str(e)
        )
    except OTPDeliveryError as e:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=str(e))

    response = OTPSendResponse(message="OTP sent successfully")
    if settings.DEBUG:
        response.debug_code = code
    return response


@router.post("/verify-otp", response_model=Token)
async def verify_otp(request: OTPVerify, db: AsyncSession = Depends(get_db)):
    """
    Verify the OTP code.
    """
    otp_service = OTPService()
    phone_number = otp_service._normalize_phone(request.phone_number)
    is_valid = await otp_service.verify_otp(phone_number, request.code)

    if not is_valid:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired OTP code",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_service = UserService(db)
    await set_rls_bypass(db)
    user, is_new = await user_service.get_or_create_user_by_phone(phone_number)

    access_token_expires = timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": str(user.id)}, expires_delta=access_token_expires
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "is_new_user": is_new or not user.full_name,
    }
