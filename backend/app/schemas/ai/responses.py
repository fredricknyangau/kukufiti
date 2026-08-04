from typing import Dict, List, Literal
from pydantic import BaseModel, Field

class FeedRecommendationResponse(BaseModel):
    recommended_daily_kg: float = Field(..., description="Optimal daily feed quantity in kg for the entire flock")
    status_flag: Literal["NORMAL", "LOW", "HIGH"] = Field(..., description="Under/Over feeding flag relative to expected breed weight curves")
    reasoning_explanation: str = Field(..., description="Plain language explanation and actionable advice for the farmer")
    confidence_level: Literal["HIGH", "MODERATE", "LOW"] = Field(..., description="Confidence of the prediction based on the input data")

class MortalityAnalysisResponse(BaseModel):
    alert_level: Literal["NORMAL", "WARNING", "CRITICAL"] = Field(..., description="Risk level assessing anomalies")
    threshold_exceeded: bool = Field(..., description="True if standard mortality buffers broke benchmark curves")
    cumulative_mortality_rate: float = Field(..., description="Aggregated mortality rate in percentage")
    potential_causes: List[str] = Field(..., description="AI derived potential causes")
    recommendations: List[str] = Field(..., description="Actionable alerts or vaccine checks")
    confidence_score: float = Field(..., description="Value bounded 0.0 - 1.0 reflecting analysis high fidelity")

class HarvestPredictionResponse(BaseModel):
    estimated_days_to_target: int = Field(..., description="Estimated days remaining to reach target weight")
    daily_gain_estimate_g: float = Field(..., description="Predicted daily weight gain in grams per bird")
    status_flag: Literal["ON_TRACK", "DELAYED", "AHEAD"] = Field(..., description="Growth curve alignment status")
    recommendations: List[str] = Field(..., description="Actionable advice for optimal finishing")

class DiseaseRiskResponse(BaseModel):
    suspected_conditions: List[str] = Field(..., description="Potential diseases suspected by AI patterns")
    risk_level: Literal["LOW", "MEDIUM", "HIGH"] = Field(..., description="Threat matrix escalation status")
    missed_critical_vaccines: List[str] = Field(..., description="Critical schedule buffers missed")
    recommendations: List[str] = Field(..., description="Actionable isolation or Vet callback triggers")

class FcrInsightsResponse(BaseModel):
    estimated_fcr: float = Field(..., description="Calculated Feed Conversion Ratio standard")
    benchmark_status: Literal["EXCELLENT", "GOOD", "POOR"] = Field(..., description="Status vs standard 1.6 - 1.9 index")
    cost_impact_explanation: str = Field(..., description="Economic summary relating FCR to feed waste")
    recommendations: List[str] = Field(..., description="Formulation or isolation tactics")

class ChatResponse(BaseModel):
    response: str = Field(..., description="Structured safe answer content")
    actionable_highlights: List[str] = Field(..., description="Bullet point buffers highlighting action steps")

class VoiceObservationResponse(BaseModel):
    transcript: str = Field(..., description="The raw transcription of the audio")
    mortality_count: int | None = Field(None, description="Extracted mortality count if mentioned")
    observations: List[str] = Field(..., description="Extracted symptoms or observations")
    detected_entities: List[str] = Field(..., description="Mentioned flocks, medications, or equipment")
    suggested_action: str = Field(..., description="AI suggested next step based on observation")

class HarvestOptimizationResponse(BaseModel):
    optimal_harvest_age_days: int = Field(..., description="The predicted age for maximum profit")
    projected_profit_at_optimal: float = Field(..., description="Estimated profit if harvested at optimal age")
    daily_profit_trend: List[Dict[str, float]] = Field(..., description="Projected profit per day for the next 7 days")
    reasoning: str = Field(..., description="Explanation of why this date is optimal (feed costs vs weight gain)")
    risk_factors: List[str] = Field(..., description="Potential risks of waiting (e.g. mortality spike at late age)")
