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
                "Signal that the scenario's ending condition has been met. "
                "Call before speaking the final farewell."
            ),
        }]}],
        "inputAudioTranscription": {},
        "outputAudioTranscription": {},
    }


async def mint_token(client: httpx.AsyncClient, key: str, setup: dict, duration: int) -> str:
    now = datetime.now(UTC)
    try:
        result = await client.post(
            "https://generativelanguage.googleapis.com/v1beta/auth_tokens",
            headers={"x-goog-api-key": key},
            json={
                "uses": 1,
                "newSessionExpireTime": (now + timedelta(seconds=45)).isoformat(),
                "expireTime": (now + timedelta(seconds=duration + 45)).isoformat(),
                "bidiGenerateContentSetup": setup,
            },
        )
        result.raise_for_status()
        return result.json()["name"]
    except (httpx.HTTPError, ValueError, KeyError) as error:
        raise Unavailable("Voice service is unavailable. Try again.") from error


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
    result = await client.post(
        f"https://generativelanguage.googleapis.com/v1beta/models/{settings.gemini_coach_model}:generateContent",
        headers={"x-goog-api-key": settings.gemini_api_key.get_secret_value()},
        timeout=60,
        json={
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
    result.raise_for_status()
    candidate = result.json()["candidates"][0]
    if candidate.get("finishReason") != "STOP":
        raise ValueError("Incomplete coach response")
    text = "".join(part.get("text", "") for part in candidate["content"]["parts"]
                   if not part.get("thought"))
    return CoachFeedback.model_validate_json(text)
