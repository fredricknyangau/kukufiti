from datetime import date
from typing import Optional
from pydantic import UUID4, BaseModel, ConfigDict, Field

class VaccinationEventCreate(BaseModel):
    """Schema for reporting vaccination."""
    event_id: UUID4
    vaccine_name: str
    disease_target: str
    administration_method: str = Field(..., pattern="^(drinking_water|eye_drop|injection|spray)$")
    dosage: Optional[str] = None
    administered_by: Optional[str] = None
    batch_number: Optional[str] = None
    next_due_date: Optional[date] = None
    cost_ksh: Optional[float] = 0.0
    notes: Optional[str] = None

class VaccinationEventUpdate(BaseModel):
    """Schema for updating vaccination."""
    vaccine_name: Optional[str] = None
    disease_target: Optional[str] = None
    administration_method: Optional[str] = Field(None, pattern="^(drinking_water|eye_drop|injection|spray)$")
    dosage: Optional[str] = None
    administered_by: Optional[str] = None
    batch_number: Optional[str] = None
    next_due_date: Optional[date] = None
    cost_ksh: Optional[float] = None
    notes: Optional[str] = None

class VaccinationEventResponse(VaccinationEventCreate):
    id: UUID4
    flock_id: UUID4
    event_date: date
    model_config = ConfigDict(from_attributes=True)
