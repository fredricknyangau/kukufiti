"""
Google Gemini AI Provider

Implements the AIProvider interface for Google's Gemini models using the official GenAI SDK.
Supports structured JSON output and multimodal (audio/image) processing.
"""
import json
import logging
import base64
import asyncio
from typing import Any, Dict

from google import genai
from google.genai import types

from app.core.config import settings
from .base import AIProvider

logger = logging.getLogger(__name__)


class GeminiProvider(AIProvider):
    def __init__(self, api_key: str = None):
        self.api_key = api_key or getattr(settings, "LLM_API_KEY", "")
        # Default to gemini-1.5-flash-latest for broader free-tier availability
        self.model = getattr(settings, "GEMINI_MODEL", "gemini-2.5-flash")
        self.client = None
        if self.api_key:
            self.client = genai.Client(api_key=self.api_key)
        self.max_retries = 3
        self.retry_delay = 2  # seconds

    def _strip_additional_properties(self, schema: Dict[str, Any]) -> Dict[str, Any]:
        """Recursively remove 'additionalProperties' from JSON schema."""
        if not isinstance(schema, dict):
            return schema

        new_schema = schema.copy()
        new_schema.pop("additionalProperties", None)

        for key, value in new_schema.items():
            if isinstance(value, dict):
                new_schema[key] = self._strip_additional_properties(value)
            elif isinstance(value, list):
                new_schema[key] = [
                    self._strip_additional_properties(item)
                    if isinstance(item, dict)
                    else item
                    for item in value
                ]
        return new_schema

    async def generate_structured_response(
        self,
        system_prompt: str,
        user_prompt: str,
        json_schema: Dict[str, Any],
        image_base64: str = None,
    ) -> Dict[str, Any]:
        """
        Generate a structured JSON response using the Google GenAI SDK.
        This is more secure as it avoids passing the API key in the URL.
        """
        if not self.client:
            raise ValueError("LLM_API_KEY not configured for Gemini")

        # Gemini does not support 'additionalProperties' in its JSON schema implementation.
        # We strip it recursively to avoid "additionalProperties is not supported" errors.
        safe_schema = self._strip_additional_properties(json_schema)

        contents = [user_prompt]
        if image_base64:
            contents.append(
                types.Part.from_bytes(
                    data=base64.b64decode(image_base64), mime_type="image/jpeg"
                )
            )

        import asyncio

        for attempt in range(self.max_retries):
            try:
                # Using the async client (aio) for non-blocking execution
                response = await self.client.aio.models.generate_content(
                    model=self.model,
                    contents=contents,
                    config=types.GenerateContentConfig(
                        system_instruction=system_prompt,
                        temperature=0.2,
                        response_mime_type="application/json",
                        response_schema=safe_schema,
                    ),
                )

                # The SDK handles the response tree; response.text contains the body
                return json.loads(response.text)
            except Exception as e:
                error_str = str(e)
                # Retry on 429 (Quota) or 503 (Overloaded)
                if ("429" in error_str or "503" in error_str) and attempt < self.max_retries - 1:
                    wait_time = self.retry_delay * (2**attempt)  # Exponential backoff
                    logger.warning(f"Gemini API busy ({error_str}). Retrying in {wait_time}s...")
                    await asyncio.sleep(wait_time)
                    continue
                
                # We log only the error message, avoiding any sensitive request data
                logger.error(f"Gemini SDK Error: {error_str}")
                raise ValueError(f"Gemini API Error: {error_str}") from None

    async def transcribe_audio(
        self, audio_bytes: bytes, filename: str = "audio.wav"
    ) -> str:
        """
        Transcribe audio using Gemini multimodal capabilities via the SDK.
        """
        if not self.client:
            raise ValueError("LLM_API_KEY not configured for Gemini")

        mime_type = "audio/mpeg" if filename.endswith(".mp3") else "audio/wav"

        contents = [
            "Please transcribe this audio exactly as heard. Return only the transcript text.",
            types.Part.from_bytes(data=audio_bytes, mime_type=mime_type),
        ]

        import asyncio

        for attempt in range(self.max_retries):
            try:
                response = await self.client.aio.models.generate_content(
                    model=self.model,
                    contents=contents,
                    config=types.GenerateContentConfig(temperature=0.0),
                )
                return response.text
            except Exception as e:
                error_str = str(e)
                # Retry on 429 (Quota) or 503 (Overloaded)
                if ("429" in error_str or "503" in error_str) and attempt < self.max_retries - 1:
                    wait_time = self.retry_delay * (2**attempt)
                    logger.warning(f"Gemini Transcription busy ({error_str}). Retrying in {wait_time}s...")
                    await asyncio.sleep(wait_time)
                    continue

                logger.error(f"Gemini Transcription SDK Error: {error_str}")
                raise ValueError(f"Gemini transcription failed: {error_str}")
