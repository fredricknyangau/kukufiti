import base64
import json
from datetime import timedelta

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import (get_db, set_rls_bypass)
from app.core.config import settings
from app.core.security import create_access_token
from app.schemas.user import Token
from app.services.user_service import UserService

router = APIRouter()


class GoogleAuthRequest(BaseModel):
    id_token: str


@router.post("/google", response_model=Token)
async def google_sso(
    payload: GoogleAuthRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Verify a Google ID token and return a KukuFiti JWT.
    """
    if not settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google SSO is not configured on this server.",
        )

    async with httpx.AsyncClient() as client:
        resp = await client.get(
            "https://oauth2.googleapis.com/tokeninfo",
            params={"id_token": payload.id_token},
        )

    if resp.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Google ID token.",
        )

    claims = resp.json()

    if claims.get("aud") != settings.GOOGLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Google ID token audience mismatch.",
        )

    email: str | None = claims.get("email")
    full_name: str | None = claims.get("name")

    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Google account has no email address.",
        )

    service = UserService(db)
    await set_rls_bypass(db)
    user, is_new = await service.get_or_create_user_by_email(
        email=email,
        full_name=full_name,
        sso_provider="google",
    )

    access_token = create_access_token(
        data={"sub": str(user.id)},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "is_new_user": is_new,
    }


class AppleAuthRequest(BaseModel):
    identity_token: str
    full_name: str | None = None


@router.post("/apple", response_model=Token)
async def apple_sso(
    payload: AppleAuthRequest,
    db: AsyncSession = Depends(get_db),
):
    """
    Verify an Apple identity token and return a KukuFiti JWT.
    """
    if not settings.APPLE_CLIENT_ID:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Apple SSO is not configured on this server.",
        )

    async with httpx.AsyncClient() as client:
        jwks_resp = await client.get("https://appleid.apple.com/auth/keys")

    if jwks_resp.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Could not fetch Apple public keys.",
        )

    try:
        header_segment = payload.identity_token.split(".")[0]
        padded = header_segment + "=" * (4 - len(header_segment) % 4)
        header = json.loads(base64.urlsafe_b64decode(padded))
        kid = header.get("kid")
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Malformed Apple identity token.",
        )

    jwks = jwks_resp.json().get("keys", [])
    matching_key = next((k for k in jwks if k.get("kid") == kid), None)

    if not matching_key:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Apple public key not found for this token.",
        )

    try:
        from cryptography.hazmat.backends import default_backend
        from cryptography.hazmat.primitives.asymmetric.rsa import RSAPublicNumbers
        from jose import JWTError
        from jose import jwt as jose_jwt

        def _base64url_to_int(val: str) -> int:
            padded = val + "=" * (4 - len(val) % 4)
            data = base64.urlsafe_b64decode(padded)
            return int.from_bytes(data, "big")

        public_numbers = RSAPublicNumbers(
            e=_base64url_to_int(matching_key["e"]),
            n=_base64url_to_int(matching_key["n"]),
        )
        public_key = public_numbers.public_key(default_backend())

        claims = jose_jwt.decode(
            payload.identity_token,
            public_key,
            algorithms=["RS256"],
            audience=settings.APPLE_CLIENT_ID,
            issuer="https://appleid.apple.com",
        )
    except JWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Apple identity token verification failed: {exc}",
        )

    email: str | None = claims.get("email")
    if not email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Apple account has no email address.",
        )

    service = UserService(db)
    await set_rls_bypass(db)
    user, is_new = await service.get_or_create_user_by_email(
        email=email,
        full_name=payload.full_name,
        sso_provider="apple",
    )

    access_token = create_access_token(
        data={"sub": str(user.id)},
        expires_delta=timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )

    return {
        "access_token": access_token,
        "token_type": "bearer",
        "is_new_user": is_new,
    }
