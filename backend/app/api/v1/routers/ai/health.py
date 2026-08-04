import json
from typing import Any

from fastapi import APIRouter, Depends, HTTPException

from app.api.deps import get_current_user
from app.schemas.ai import (DiseaseRiskRequest, DiseaseRiskResponse,
                             MortalityAnalysisRequest, MortalityAnalysisResponse)
from app.services.ai.factory import get_ai_provider

router = APIRouter()


@router.post("/mortality-analysis", response_model=MortalityAnalysisResponse)
async def get_mortality_analysis(
    payload: MortalityAnalysisRequest, current_user: Any = Depends(get_current_user)
):
    """
    Mortality analytics and spike detection.
    """
    provider = get_ai_provider()
    system_prompt = """
You are an expert East African poultry farming AI assistant specialized in mortality diagnostics for broilers.
Return your response STRICTLY as a JSON object matching the requested schema exactly.
"""
    user_prompt = f"""
Flock State:
- Breed: {payload.breed}
- Initial Birds: {payload.initial_bird_count}
- Current Birds: {payload.current_bird_count}

Recent Daily Mortality Logs:
{json.dumps([m.model_dump() for m in payload.recent_mortality], indent=2)}
"""
    expected_schema = MortalityAnalysisResponse.model_json_schema()
    system_prompt += f"\n\nEXPECTED JSON SCHEMA:\n{json.dumps(expected_schema, indent=2)}"

    try:
        raw_json = await provider.generate_structured_response(system_prompt, user_prompt, expected_schema)
        return MortalityAnalysisResponse(**raw_json)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/disease-risk", response_model=DiseaseRiskResponse)
async def detect_disease_risk(
    payload: DiseaseRiskRequest, current_user: Any = Depends(get_current_user)
):
    """
    Disease Risk Detection.
    """
    provider = get_ai_provider()
    system_prompt = """
You are an expert East African poultry vet AI assistant.
Analyze observed symptoms against common East African broiler diseases.
Return response STRICTLY as a JSON object matching the requested schema.
"""
    user_prompt = f"""
Diagnostics:
- Symptoms: {", ".join(payload.symptoms)}
- Recent Vaccinations: {", ".join(payload.recent_vaccinations)}
- Mortality Risk: {payload.mortality_alert_level}
"""
    expected_schema = DiseaseRiskResponse.model_json_schema()
    system_prompt += f"\n\nEXPECTED JSON SCHEMA:\n{json.dumps(expected_schema, indent=2)}"

    try:
        raw_json = await provider.generate_structured_response(
            system_prompt,
            user_prompt,
            expected_schema,
            image_base64=payload.image_base64,
        )
        return DiseaseRiskResponse(**raw_json)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
