from typing import List, Optional
from pydantic import UUID4, BaseModel, Field

class FeedRecommendationRequest(BaseModel):
    flock_age_days: int = Field(..., description="Age of the flock in days")
    current_avg_weight_kg: float = Field(..., description="Current average bird weight in kilograms")
    breed: str = Field(..., description="Breed of the broiler, e.g., Cobb 500, Ross 308")
    bird_count: int = Field(..., description="Total number of active birds in the flock")

class MortalityLogEntry(BaseModel):
    date: str = Field(..., description="Date of the log entry (YYYY-MM-DD)")
    count: int = Field(..., description="Number of birds that died on this date")
    cause: Optional[str] = Field(None, description="Reported cause of death, e.g., 'crushed', 'disease'")

class MortalityAnalysisRequest(BaseModel):
    flock_id: Optional[str] = Field(None, description="Internal Flock ID")
    breed: str = Field(..., description="Breed of the broiler")
    initial_bird_count: int = Field(..., description="Initial number of birds placed")
    current_bird_count: int = Field(..., description="Current number of active birds")
    recent_mortality: List[MortalityLogEntry] = Field(..., description="List of daily mortality records for analysis")

class HarvestPredictionRequest(BaseModel):
    flock_age_days: int = Field(..., description="Age of the flock in days")
    current_avg_weight_kg: float = Field(..., description="Current average bird weight in kilograms")
    target_weight_kg: float = Field(..., description="Target weight before harvest (e.g., 2.2 kg)")
    breed: str = Field(..., description="Breed of the broiler")

class DiseaseRiskRequest(BaseModel):
    symptoms: List[str] = Field(..., description="List of observed symptoms (e.g., coughing, lethargy)")
    recent_vaccinations: List[str] = Field(..., description="List of recorded vaccinations")
    mortality_alert_level: str = Field("NORMAL", description="Existing Mortality threat level context")
    image_base64: Optional[str] = Field(None, description="Base64 encoded image of droppings or eyes")

class FcrInsightsRequest(BaseModel):
    total_feed_consumed_kg: float = Field(..., description="Total aggregate feed consumed by flock so far")
    current_avg_weight_kg: float = Field(..., description="Current average weight of birds")
    initial_bird_count: int = Field(..., description="Initial bird placement count")
    current_bird_count: int = Field(..., description="Active bird count")

class ChatMessage(BaseModel):
    role: str = Field(..., pattern="^(user|assistant)$", description="Actor role for conversation indexing")
    content: str = Field(..., description="Text prompt content")

class ChatRequest(BaseModel):
    message: str = Field(..., description="Latest user question")
    history: Optional[List[ChatMessage]] = Field(None, description="Recent conversation backlogs for memory buffers")

class HarvestOptimizationRequest(BaseModel):
    flock_id: UUID4
    current_avg_weight_kg: float
    feed_cost_per_kg: float
    expected_sale_price_per_kg: float
    current_age_days: int
    breed: str
