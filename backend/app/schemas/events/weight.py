from datetime import date
from typing import Optional
from pydantic import UUID4, BaseModel, ConfigDict, Field

class WeightMeasurementEventCreate(BaseModel):
    """Schema for reporting weight sampling."""
    event_id: UUID4
    sample_size: int = Field(..., gt=0)
    average_weight_grams: float = Field(..., gt=0)
    min_weight_grams: Optional[float] = Field(None, gt=0)
    max_weight_grams: Optional[float] = Field(None, gt=0)
    notes: Optional[str] = None

class WeightMeasurementEventUpdate(BaseModel):
    """Schema for updating weight sampling."""
    sample_size: Optional[int] = Field(None, gt=0)
    average_weight_grams: Optional[float] = Field(None, gt=0)
    min_weight_grams: Optional[float] = Field(None, gt=0)
    max_weight_grams: Optional[float] = Field(None, gt=0)
    notes: Optional[str] = None

class WeightMeasurementEventResponse(WeightMeasurementEventCreate):
    id: UUID4
    flock_id: UUID4
    event_date: date
    model_config = ConfigDict(from_attributes=True)
