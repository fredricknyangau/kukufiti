import json
from typing import Any

from fastapi import APIRouter, Depends, HTTPException

from app.api.deps import get_current_user
from app.schemas.ai import (FcrInsightsRequest, FcrInsightsResponse,
                             FeedRecommendationRequest, FeedRecommendationResponse,
                             HarvestOptimizationRequest, HarvestOptimizationResponse,
                             HarvestPredictionRequest, HarvestPredictionResponse)
from app.services.ai.factory import get_ai_provider

router = APIRouter()


@router.post("/feed-recommendation", response_model=FeedRecommendationResponse)
async def get_feed_recommendation(
    payload: FeedRecommendationRequest, current_user: Any = Depends(get_current_user)
):
    """
    Feed recommendations based on flock age and weight.
    """
    provider = get_ai_provider()
    system_prompt = """
You are an expert East African poultry farming AI assistant specialized in broiler management.
Return your response STRICTLY as a JSON object matching the requested schema exactly.
"""
    user_prompt = f"""
Flock Parameters:
- Age: {payload.flock_age_days} days
- Current Avg Weight: {payload.current_avg_weight_kg} kg
- Breed: {payload.breed}
- Total Birds: {payload.bird_count}
"""
    expected_schema = FeedRecommendationResponse.model_json_schema()
    system_prompt += f"\n\nEXPECTED JSON SCHEMA:\n{json.dumps(expected_schema, indent=2)}"

    try:
        raw_json = await provider.generate_structured_response(system_prompt, user_prompt, expected_schema)
        return FeedRecommendationResponse(**raw_json)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/harvest-prediction", response_model=HarvestPredictionResponse)
async def get_harvest_prediction(
    payload: HarvestPredictionRequest, current_user: Any = Depends(get_current_user)
):
    """
    Harvest Readiness Prediction.
    """
    provider = get_ai_provider()
    system_prompt = """
You are an expert East African poultry farming AI assistant.
Return response STRICTLY as a JSON object matching the requested schema.
"""
    user_prompt = f"""
Flock State:
- Breed: {payload.breed}
- Age: {payload.flock_age_days} days
- Current Weight: {payload.current_avg_weight_kg} kg
- Target Weight: {payload.target_weight_kg} kg
"""
    expected_schema = HarvestPredictionResponse.model_json_schema()
    system_prompt += f"\n\nEXPECTED JSON SCHEMA:\n{json.dumps(expected_schema, indent=2)}"

    try:
        raw_json = await provider.generate_structured_response(system_prompt, user_prompt, expected_schema)
        return HarvestPredictionResponse(**raw_json)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/fcr-insights", response_model=FcrInsightsResponse)
async def get_fcr_insights(
    payload: FcrInsightsRequest, current_user: Any = Depends(get_current_user)
):
    """
    Feed Conversion Ratio Insights.
    """
    provider = get_ai_provider()
    system_prompt = """
You are an expert East African poultry economics AI assistant.
Calculate the FCR = (Total Feed Consumed / Total Weight of current flock).
Return response STRICTLY as a JSON object matching the requested schema.
"""
    total_estimated_mass = payload.current_avg_weight_kg * payload.current_bird_count
    user_prompt = f"""
Stats:
- Total Feed Consumed: {payload.total_feed_consumed_kg} kg
- Total Flock Mass (est): {total_estimated_mass} kg
"""
    expected_schema = FcrInsightsResponse.model_json_schema()
    system_prompt += f"\n\nEXPECTED JSON SCHEMA:\n{json.dumps(expected_schema, indent=2)}"

    try:
        raw_json = await provider.generate_structured_response(system_prompt, user_prompt, expected_schema)
        return FcrInsightsResponse(**raw_json)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/harvest-optimization", response_model=HarvestOptimizationResponse)
async def get_harvest_optimization(
    payload: HarvestOptimizationRequest, current_user: Any = Depends(get_current_user)
):
    """
    Predictive Harvest Profit-Maximizer.
    """
    provider = get_ai_provider()
    system_prompt = """
You are an expert East African poultry economist.
Predict the optimal harvest date where profit is maximized.
Return response STRICTLY as a JSON object matching the requested schema.
"""
    user_prompt = f"""
Flock Data:
- Age: {payload.current_age_days} days
- Weight: {payload.current_avg_weight_kg} kg
- Breed: {payload.breed}
- Feed Cost: {payload.feed_cost_per_kg} KES/kg
- Expected Bird Price: {payload.expected_sale_price_per_kg} KES/kg
"""
    expected_schema = HarvestOptimizationResponse.model_json_schema()
    try:
        raw_json = await provider.generate_structured_response(system_prompt, user_prompt, expected_schema)
        return HarvestOptimizationResponse(**raw_json)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
