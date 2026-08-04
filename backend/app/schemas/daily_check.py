from datetime import date, time
from enum import Enum
from typing import List, Optional

from pydantic import UUID4, BaseModel, ConfigDict, Field

from app.schemas.events import (EventType, FeedConsumptionEventCreate,
                                MortalityEventCreate, VaccinationEventCreate,
                                WeightMeasurementEventCreate)


class ChickBehavior(str, Enum):
    """Observable behavior of the flock."""
    NORMAL = "normal"
    HUDDLING = "huddling"
    DISPERSED = "dispersed"
    PANTING = "panting"
    LETHARGIC = "lethargic"


class LitterCondition(str, Enum):
    """State of the bedding material."""
    DRY = "dry"
    DAMP = "damp"
    WET = "wet"
    CAKED = "caked"


class SupplyLevel(str, Enum):
    """Approximate level of feed or water."""
    FULL = "full"
    ADEQUATE = "adequate"
    LOW = "low"
    EMPTY = "empty"


class EventData(BaseModel):
    """Polymorphic container for specific event data."""
    type: EventType
    data: (
        MortalityEventCreate
        | FeedConsumptionEventCreate
        | VaccinationEventCreate
        | WeightMeasurementEventCreate
    )


class DailyCheckCreate(BaseModel):
    """Batch submission of daily check with multiple events."""
    flock_id: UUID4
    check_date: date = Field(default_factory=date.today)
    check_time: Optional[time] = None

    # Observations
    temperature_celsius: Optional[float] = Field(None, ge=-10, le=50)
    humidity_percent: Optional[float] = Field(None, ge=0, le=100)
    chick_behavior: Optional[ChickBehavior] = None
    litter_condition: Optional[LitterCondition] = None
    feed_level: Optional[SupplyLevel] = None
    water_level: Optional[SupplyLevel] = None
    general_notes: Optional[str] = None

    # Events that occurred today
    events: List[EventData] = Field(default_factory=list)

    model_config = ConfigDict(
        json_schema_extra={
            "example": {
                "flock_id": "550e8400-e29b-41d4-a716-446655440000",
                "check_date": "2025-12-06",
                "temperature_celsius": 28.5,
                "humidity_percent": 65,
                "chick_behavior": "normal",
                "litter_condition": "dry",
                "feed_level": "adequate",
                "water_level": "full",
                "general_notes": "Flock appears healthy",
                "events": [
                    {
                        "type": "feed_consumption",
                        "data": {
                            "event_id": "650e8400-e29b-41d4-a716-446655440001",
                            "feed_type": "starter",
                            "quantity_kg": 3.5,
                            "cost_ksh": 450.0,
                        },
                    }
                ],
            }
        }
    )


class DailyCheckResponse(BaseModel):
    """Response summary after processing daily check."""
    check_id: UUID4
    flock_id: UUID4
    check_date: date
    events_processed: int
    alerts_triggered: List[dict]

    model_config = ConfigDict(from_attributes=True)
