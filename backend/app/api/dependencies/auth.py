from uuid import UUID

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from sqlalchemy import select, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import ALGORITHM, SECRET_KEY
from app.db.session import get_db
from app.models.user import User, UserRole

security = HTTPBearer()


async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: AsyncSession = Depends(get_db),
) -> User:
    """
    Extract and validate JWT token, return current user.
    Usage: current_user: User = Depends(get_current_user)
    """
    token = credentials.credentials

    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except JWTError:
        raise credentials_exception

    # Set RLS context using parameterized query - never interpolate user-controlled
    # values directly into SQL strings (SQL injection via SET LOCAL).
    await db.execute(
        text("SELECT set_config('app.current_user_id', :uid, true)"),
        {"uid": str(user_id)},
    )

    # Async query
    result = await db.execute(select(User).filter(User.id == UUID(user_id)))
    user = result.scalars().first()

    if user is None:
        raise credentials_exception

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN, detail="Inactive user"
        )

    # Also set admin flag if applicable for global bypass policies
    if user.role == UserRole.ADMIN or user.is_superuser:
        await db.execute(text("SELECT set_config('app.is_admin', 'true', true)"))

    return user


async def set_tenant_context(db: AsyncSession, user: User):
    """
    Set PostgreSQL session variables for RLS.
    Call this after getting current_user in protected routes or
    during initial authentication lookups.
    """
    await db.execute(
        text("SELECT set_config('app.current_user_id', :uid, true)"),
        {"uid": str(user.id)},
    )
    if user.role == UserRole.ADMIN or user.is_superuser:
        await db.execute(text("SELECT set_config('app.is_admin', 'true', true)"))


async def set_rls_bypass(db: AsyncSession):
    """
    Enable RLS bypass for the current transaction.
    Used for critical auth lookups (registration, login by email/phone).
    """
    await db.execute(text("SELECT set_config('app.bypass_rls', 'on', true)"))


def get_current_active_superuser(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Legacy dependency for superusers.
    """
    if not current_user.is_superuser and current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="The user doesn't have enough privileges",
        )
    return current_user


def get_current_admin_user(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Dependency to check if current user is an admin.
    """
    if current_user.role != UserRole.ADMIN and not current_user.is_superuser:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="The user doesn't have enough privileges",
        )
    return current_user


def get_current_manager_user(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Dependency to check if current user is a manager or admin.
    """
    if (
        current_user.role not in [UserRole.ADMIN, UserRole.MANAGER]
        and not current_user.is_superuser
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="The user doesn't have enough privileges",
        )
    return current_user


def get_current_non_viewer(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Dependency to check if current user is NOT a viewer (i.e., can edit/create data).
    """
    if current_user.role == UserRole.VIEWER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Viewers cannot create or modify records",
        )
    return current_user
