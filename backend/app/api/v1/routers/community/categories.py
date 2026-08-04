from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.api.deps import get_db
from app.models.community import CommunityCategory
from app.schemas.community import CategoryResponse

router = APIRouter()

@router.get("/", response_model=List[CategoryResponse])
async def read_categories(db: AsyncSession = Depends(get_db)):
    """Fetch available discussion categories."""
    result = await db.execute(select(CommunityCategory).order_by(CommunityCategory.name))
    categories = result.scalars().all()

    if not categories:
        seeds = [
            {"name": "General Discussion", "slug": "general", "description": "Anything about poultry farming", "color": "#4CAF50", "icon": "message-circle"},
            {"name": "Health & Diseases", "slug": "health", "description": "Ask about symptoms and vaccines", "color": "#F44336", "icon": "shield-plus"},
            {"name": "Marketplace", "slug": "market", "description": "Buy/Sell birds and equipment", "color": "#FF9800", "icon": "shopping-bag"},
            {"name": "Success Stories", "slug": "success", "description": "Share your wins with the community", "color": "#9C27B0", "icon": "trophy"},
        ]
        for s in seeds:
            cat = CommunityCategory(**s)
            db.add(cat)
        await db.commit()
        result = await db.execute(select(CommunityCategory).order_by(CommunityCategory.name))
        categories = result.scalars().all()
    return categories
