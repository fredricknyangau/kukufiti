from datetime import date
from typing import Optional
from pydantic import UUID4, BaseModel, ConfigDict, Field

class FeedConsumptionEventCreate(BaseModel):
    """Schema for reporting feed usage."""
    event_id: UUID4
    feed_type: str = Field(..., pattern="^(starter|grower|finisher)$")
    quantity_kg: float = Field(..., gt=0)
    cost_ksh: Optional[float] = Field(None, ge=0)
    supplier: Optional[str] = None
    notes: Optional[str] = None

class FeedConsumptionEventUpdate(BaseModel):
    """Schema for updating feed usage."""
    feed_type: Optional[str] = Field(None, pattern="^(starter|grower|finisher)$")
    quantity_kg: Optional[float] = Field(None, gt=0)
    cost_ksh: Optional[float] = Field(None, ge=0)
    supplier: Optional[str] = None
    notes: Optional[str] = None

class FeedConsumptionEventResponse(FeedConsumptionEventCreate):
    id: UUID4
    flock_id: UUID4
    event_date: date
    model_config = ConfigDict(from_attributes=True)
