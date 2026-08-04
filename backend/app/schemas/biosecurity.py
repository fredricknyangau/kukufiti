from datetime import date
from typing import Any, Dict, List, Optional

from pydantic import UUID4, BaseModel, ConfigDict, Field


class BiosecurityItem(BaseModel):
    """Schema for a single biosecurity task."""
    task: str = Field(..., max_length=100)
    completed: bool = False
    notes: Optional[str] = Field(None, max_length=255)

class BiosecurityCheckBase(BaseModel):
    """Base fields for Biosecurity Check."""

    date: date
    items: List[BiosecurityItem]
    notes: Optional[str] = Field(None, max_length=500)
    completed_by: Optional[str] = Field(None, max_length=100)


class BiosecurityCheckCreate(BiosecurityCheckBase):
    """Schema for submitting a biosecurity record."""

    pass


class BiosecurityCheckUpdate(BaseModel):
    """Schema for updating a biosecurity record."""

    date: Optional[date] = None
    items: Optional[List[BiosecurityItem]] = None
    notes: Optional[str] = Field(None, max_length=500)
    completed_by: Optional[str] = Field(None, max_length=100)


class BiosecurityCheckResponse(BiosecurityCheckBase):
    """Schema for biosecurity response."""

    id: UUID4
    farmer_id: UUID4

    model_config = ConfigDict(from_attributes=True)
