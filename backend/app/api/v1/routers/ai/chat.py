import json
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, File, UploadFile

from app.api.deps import get_current_user
from app.schemas.ai import (ChatRequest, ChatResponse, VoiceObservationResponse)
from app.services.ai.factory import get_ai_provider

router = APIRouter()


@router.post("/chat", response_model=ChatResponse)
async def get_ai_chat(
    payload: ChatRequest, current_user: Any = Depends(get_current_user)
):
    """
    General Conversational Advice.
    """
    provider = get_ai_provider()
    system_prompt = """
You are a helpful East African poultry farming expert.
Provide safe, practical advice for raising broilers securely.
Return response STRICTLY as a JSON object matching the requested schema.
"""
    user_prompt = payload.message
    if payload.history:
        hist_str = "\n".join(
            [f"{h.role.upper()}: {h.content}" for h in payload.history]
        )
        user_prompt = f"Chat History:\n{hist_str}\n\nUser: {payload.message}"

    expected_schema = ChatResponse.model_json_schema()
    system_prompt += (
        f"\n\nEXPECTED JSON SCHEMA:\n{json.dumps(expected_schema, indent=2)}"
    )

    try:
        raw_json = await provider.generate_structured_response(
            system_prompt, user_prompt, expected_schema
        )
        return ChatResponse(**raw_json)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/voice-record", response_model=VoiceObservationResponse)
async def process_voice_record(
    file: UploadFile = File(...), current_user: Any = Depends(get_current_user)
):
    """
    Transcribes audio and extracts structured farm observations.
    """
    provider = get_ai_provider()
    audio_bytes = await file.read()

    # 1. Transcribe
    transcript = await provider.transcribe_audio(audio_bytes, file.filename)

    # 2. Extract Structure
    system_prompt = """
You are an expert East African poultry management assistant.
Extract structured observations from the following transcript.
Look for: mortality counts, bird symptoms, mentioned equipment, or feed issues.
Return response STRICTLY as a JSON object matching the requested schema.
"""
    user_prompt = f"Transcript: {transcript}"
    expected_schema = VoiceObservationResponse.model_json_schema()

    try:
        raw_json = await provider.generate_structured_response(
            system_prompt, user_prompt, expected_schema
        )
        raw_json["transcript"] = transcript
        return VoiceObservationResponse(**raw_json)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Voice Analysis Error: {str(e)}")
