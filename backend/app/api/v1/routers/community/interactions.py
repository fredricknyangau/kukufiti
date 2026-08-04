from typing import List
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from app.api.deps import get_current_user, get_db
from app.models.community import (CommunityComment, CommunityLike, CommunityPost)
from app.models.user import User
from app.schemas.community import (CommentBase, CommentResponse)

router = APIRouter()

@router.post("/{post_id}/like")
async def toggle_like(
    post_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Like or unlike a post."""
    result = await db.execute(select(CommunityPost).filter(CommunityPost.id == post_id))
    post = result.scalars().first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    like_stmt = select(CommunityLike).filter(
        CommunityLike.post_id == post_id, CommunityLike.user_id == current_user.id
    )
    existing_like = (await db.execute(like_stmt)).scalar_one_or_none()

    if existing_like:
        await db.delete(existing_like)
        post.likes_count = max(0, post.likes_count - 1)
        action = "unliked"
    else:
        new_like = CommunityLike(post_id=post_id, user_id=current_user.id)
        db.add(new_like)
        post.likes_count += 1
        action = "liked"

    await db.commit()
    return {"status": "success", "action": action, "likes_count": post.likes_count}

@router.get("/{post_id}/comments", response_model=List[CommentResponse])
async def read_comments(post_id: UUID, db: AsyncSession = Depends(get_db)):
    """Fetch comments for a post."""
    result = await db.execute(
        select(CommunityComment)
        .options(selectinload(CommunityComment.author))
        .filter(CommunityComment.post_id == post_id)
        .order_by(CommunityComment.created_at.asc())
    )
    return result.scalars().all()

@router.post("/{post_id}/comments", response_model=CommentResponse)
async def create_comment(
    post_id: UUID,
    comment_in: CommentBase,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    """Discuss on a post."""
    post_check = await db.execute(select(CommunityPost).filter(CommunityPost.id == post_id))
    post = post_check.scalars().first()
    if not post:
        raise HTTPException(status_code=404, detail="Post not found")

    comment = CommunityComment(post_id=post_id, author_id=current_user.id, content=comment_in.content)
    post.comments_count += 1
    db.add(comment)
    await db.commit()

    result = await db.execute(
        select(CommunityComment)
        .options(selectinload(CommunityComment.author))
        .filter(CommunityComment.id == comment.id)
    )
    return result.scalars().first()
