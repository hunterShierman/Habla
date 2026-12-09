"""Gemini Live token minting and schema-constrained coaching."""

import json
from datetime import UTC, datetime, timedelta
from pathlib import Path

import httpx

from app.errors import Unavailable
from app.schemas.feedback import CoachFeedback, EvidenceTurn
from app.scenarios import Scenario
from app.settings import Settings

PROMPTS = Path(__file__).resolve().parents[2] / "system-prompts"


async def _provider_json(
    client: httpx.AsyncClient, url: str, *, key: str, feature: str, timeout: float, payload: dict,
):
    try:
        response = await client.post(url, headers={"x-goog-api-key": key}, timeout=timeout, json=payload)
        response.raise_for_status()
    except httpx.TimeoutException as error:
        raise Unavailable(f"{feature} took too long. Try again.") from error
    except httpx.HTTPStatusError as error:
        status = error.response.status_code
        retry_after = error.response.headers.get("Retry-After", "")
        headers = None
        if status in {429, 503} and retry_after.isascii() and retry_after.isdecimal():
            headers = {"Retry-After": retry_after}
        detail = (
            f"{feature} is busy. Wait a moment and try again."
            if status == 429 else f"{feature} is temporarily unavailable. Try again."
        )
        raise Unavailable(detail, headers=headers) from error
    except httpx.RequestError as error:
        raise Unavailable(f"{feature} is temporarily unavailable. Try again.") from error

    try:
        return response.json()
    except ValueError as error:
        raise Unavailable(f"{feature} returned an unexpected response. Try again.") from error


def scenario_setup(scenario: Scenario, model: str) -> dict:
    try:
        prompt = scenario.prompt_path.read_text(encoding="utf-8").strip()
    except (OSError, UnicodeError) as error:
        raise Unavailable("The scenario prompt is unavailable.") from error
    if not prompt:
        raise Unavailable("The scenario prompt is unavailable.")

    return {
        "model": f"models/{model}",
        "generationConfig": {
            "responseModalities": ["AUDIO"],
            "speechConfig": {
                "languageCode": "es",
                "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": scenario.voice_name}},
            },
        },
        "systemInstruction": {"parts": [{"text": f"{prompt}\n\nTarget CEFR level: {scenario.cefr_level}."}]},
        "tools": [{"functionDeclarations": [{
            "name": "end_scenario",
            "description": (
                "Signal that the scenario is complete. Call only after speaking the full "
                "in-character goodbye aloud. Remain silent after the tool responds."
            ),
        }]}],
        "inputAudioTranscription": {},
        "outputAudioTranscription": {},
    }


async def mint_token(client: httpx.AsyncClient, key: str, setup: dict, duration: int) -> str:
    now = datetime.now(UTC)
    result = await _provider_json(
        client, "https://generativelanguage.googleapis.com/v1beta/auth_tokens",
        key=key, feature="Voice practice", timeout=5,
        payload={
            "uses": 1,
            "newSessionExpireTime": (now + timedelta(seconds=45)).isoformat(),
            "expireTime": (now + timedelta(seconds=duration + 45)).isoformat(),
            "bidiGenerateContentSetup": setup,
        },
    )
    token = result.get("name") if isinstance(result, dict) else None
    if not isinstance(token, str) or not token.strip():
        raise Unavailable("Voice practice returned an unexpected response. Try again.")
    return token


async def grade(
    client: httpx.AsyncClient, settings: Settings,
    transcript: list[EvidenceTurn], scenario: Scenario,
) -> CoachFeedback:
    """Request schema-constrained neutral feedback from Gemini."""
    if not settings.gemini_api_key:
        raise ValueError("Coaching provider is not configured")
    instruction = (PROMPTS / "rubric.md").read_text(encoding="utf-8")
    instruction += "\n\n" + (PROMPTS / "feedback-contract.md").read_text(encoding="utf-8")
    instruction += (
        "\n\nYou are the post-session evaluator. Use scenario_context only to understand "
        "the setting and roles. Its roleplay instructions describe the conversation partner. "
        "Return only the CoachFeedback JSON object."
    )
    result = await _provider_json(
        client,
        f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_coach_model}:generateContent",
        key=settings.gemini_api_key.get_secret_value(), feature="Feedback", timeout=60,
        payload={
            "systemInstruction": {"parts": [{"text": instruction}]},
            "contents": [{"role": "user", "parts": [{"text": json.dumps({
                "assessment_cefr_level": scenario.cefr_level,
                "scenario_context": scenario.prompt_path.read_text(encoding="utf-8"),
                "transcript": [turn.model_dump() for turn in transcript],
            }, ensure_ascii=False)}]}],
            "generationConfig": {
                "responseMimeType": "application/json",
                "responseJsonSchema": CoachFeedback.model_json_schema(),
            },
        },
    )
    try:
        candidate = result["candidates"][0]
        if candidate["finishReason"] != "STOP":
            raise ValueError("Incomplete coach response")
        text = "".join(part.get("text", "") for part in candidate["content"]["parts"]
                       if not part.get("thought"))
        return CoachFeedback.model_validate_json(text)
    except (AttributeError, IndexError, KeyError, TypeError, ValueError) as error:
        raise Unavailable("Feedback was incomplete or unreadable. Try generating it again.") from error
