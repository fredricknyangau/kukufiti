from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)

from app.core.config import settings

engine = create_async_engine(
    settings.ASYNC_DATABASE_URL,
    connect_args=settings.ASYNC_CONNECT_ARGS,
    pool_pre_ping=True,    # validates connection health before use
    pool_size=10,          # base persistent connections
    max_overflow=20,       # burst connections beyond pool_size
    pool_timeout=30,       # seconds to wait before raising TimeoutError
    pool_recycle=1800,     # recycle after 30min to prevent server-side drops
    echo=settings.DEBUG,   # logs all SQL in dev, silent in production
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,  # required for async — prevents implicit lazy IO post-commit
    autoflush=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    """Dependency that provides an async database session to FastAPI routes."""
    async with AsyncSessionLocal() as session:
        try:
            yield session
        except Exception:
            await session.rollback()
            raise
        