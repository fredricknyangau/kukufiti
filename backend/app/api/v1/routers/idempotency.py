import redis.asyncio as redis
from fastapi import Header, HTTPException, status, Depends
from app.core.config import settings
from app.api.deps import get_current_user
from app.models.user import User

async def validate_idempotency_key(
    x_idempotency_key: str = Header(None, alias="X-Idempotency-Key"),
    current_user: User = Depends(get_current_user)
):
    """
    Validates X-Idempotency-Key header.
    If present, checks Redis to see if this key has already been processed for this user.
    """
    if not x_idempotency_key:
        return None

    if not settings.REDIS_URL:
        return x_idempotency_key

    # Format: user_id:key
    redis_key = f"idempotency:{current_user.id}:{x_idempotency_key}"
    
    try:
        client = redis.from_url(settings.REDIS_URL, decode_responses=True)
        # Set if not exists, with 24h TTL
        # If it already exists, setnx returns 0
        is_new = await client.setnx(redis_key, "processed")
        if not is_new:
            # Key already exists
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Request already processed (idempotency key conflict)."
            )
        
        # Set expiry for the new key
        await client.expire(redis_key, 86400) # 24 hours
        await client.aclose()
    except Exception as e:
        # If redis is down, we still want the request to proceed (degraded mode)
        # But log it.
        import structlog
        logger = structlog.get_logger()
        logger.error("idempotency_check_failed", error=str(e))
    
    return x_idempotency_key
