from datetime import date
from typing import Optional
from pydantic import UUID4, BaseModel, ConfigDict, Field

class MortalityEventCreate(BaseModel):
    """Schema for reporting mortality."""
    event_id: UUID4 = Field(..., description="Client-generated idempotency key")
    count: int = Field(..., gt=0, description="Number of deaths")
    cause: Optional[str] = None
    symptoms: Optional[str] = None
    action_taken: Optional[str] = None
    notes: Optional[str] = None

class MortalityEventResponse(MortalityEventCreate):
    id: UUID4
    flock_id: UUID4
    event_date: date
    model_config = ConfigDict(from_attributes=True)

class MortalityEventUpdate(BaseModel):
    """Schema for updating mortality."""
    count: Optional[int] = Field(None, gt=0)
    cause: Optional[str] = None
    symptoms: Optional[str] = None
    action_taken: Optional[str] = None
    notes: Optional[str] = None
