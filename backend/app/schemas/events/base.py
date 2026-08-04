from enum import Enum
from pydantic import UUID4, BaseModel

class EventType(str, Enum):
    """Categorization of daily events."""
    MORTALITY = "mortality"
    FEED_CONSUMPTION = "feed_consumption"
    VACCINATION = "vaccination"
    WEIGHT_MEASUREMENT = "weight_measurement"

class EventBase(BaseModel):
    event_id: UUID4
