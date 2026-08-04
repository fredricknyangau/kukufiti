from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.api.deps import get_current_user, get_db
from app.models.community import CommunityLike, CommunityPost
from app.models.user import User
from app.schemas.community import PostCreate, PostResponse

router = APIRouter()

@router.get("/feed", response_model=List[PostResponse])
async def read_feed(
    category_id: Optional[UUID] = None,
    q: Optional[str] = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Global community feed with search and categorization."""
    stmt = (
        select(CommunityPost)
        .options(selectinload(CommunityPost.author), selectinload(CommunityPost.category))
        .order_by(CommunityPost.is_pinned.desc(), CommunityPost.created_at.desc())
    )

    if category_id:
        stmt = stmt.filter(CommunityPost.category_id == category_id)
    if q:
        stmt = stmt.filter(CommunityPost.title.ilike(f"%{q}%"))

    result = await db.execute(stmt.offset(skip).limit(limit))
    posts = result.scalars().all()

    for post in posts:
        like_check = await db.execute(
            select(CommunityLike).filter(
                CommunityLike.post_id == post.id,
                CommunityLike.user_id == current_user.id,
            )
        )
        post.liked_by_me = like_check.scalar_one_or_none() is not None

    return posts

@router.post("/", response_model=PostResponse, status_code=status.HTTP_201_CREATED)
async def create_post(
    post_in: PostCreate,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Create a new discussion post."""
    post = CommunityPost(**post_in.model_dump(), author_id=current_user.id)
    db.add(post)
    await db.commit()

    result = await db.execute(
        select(CommunityPost)
        .options(selectinload(CommunityPost.author), selectinload(CommunityPost.category))
        .filter(CommunityPost.id == post.id)
    )
    return result.scalars().first()

@router.get("/{post_id}", response_model=PostResponse)
async def read_post(
    post_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Get detailed post content and metadata."""
    result = await db.execute(
        select(CommunityPost)
        .options(selectinload(CommunityPost.author), selectinload(CommunityPost.category))
        .filter(CommunityPost.id == post_id)
    )
    post = result.scalars().first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    like_check = await db.execute(
        select(CommunityLike).filter(
            CommunityLike.post_id == post.id, CommunityLike.user_id == current_user.id
        )
    )
    post.liked_by_me = like_check.scalar_one_or_none() is not None
    return post
