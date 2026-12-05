"""Generate and retrieve owned, persisted post-session assessments."""

import json
import logging
from datetime import UTC, datetime
from pathlib import Path
from uuid import UUID, uuid4

import httpx
from fastapi import APIRouter, HTTPException, Request, Response

from app.feedback import (
    CoachFeedback, EvidenceTurn, SessionFeedback, build_session_feedback, insufficient_feedback,
)
from app.live_sessions import Data, User, session_metadata
from app.scenarios import SCENARIOS, Scenario

router = APIRouter(prefix="/sessions", tags=["feedback"])
logger = logging.getLogger(__name__)
PROMPTS = Path(__file__).resolve().parents[1] / "system-prompts"


@router.get("/{session_id}/recap")
async def read_recap(session_id: UUID, response: Response, user: User, data: Data):
    """Read the owned session and its saved assessment in one database request."""
    response.headers["Cache-Control"] = "no-store"
    session = await data.owned_session(
        session_id, user, select="status,started_at,ended_at,scenario_id,session_feedback(result)",
    )
    assessment = session["session_feedback"]
    completed = session["status"] == "completed" and bool(session["ended_at"])
    result = assessment["result"] if completed and assessment else None
    return {**session_metadata(session),
            "feedback": SessionFeedback.model_validate_json(json.dumps(result)) if result is not None else None,
            "can_generate_feedback": completed and session["scenario_id"] in SCENARIOS}


async def stored_feedback(data: Data, session_id: UUID) -> SessionFeedback | None:
    """Read a validated assessment through the current user's database permissions."""
    rows = await data.call("GET", "session_feedback", params={
        "session_id": f"eq.{session_id}", "select": "result",
    })
    if rows and rows[0]["result"] is not None:
        return SessionFeedback.model_validate_json(json.dumps(rows[0]["result"]))
    return None


@router.get("/{session_id}/feedback", response_model=SessionFeedback)
async def read_feedback(session_id: UUID, response: Response, user: User, data: Data):
    """Return a saved assessment only after verifying session ownership."""
    response.headers["Cache-Control"] = "no-store"
    session = await data.owned_session(session_id, user)
    if session["status"] != "completed" or not session["ended_at"]:
        raise HTTPException(404, "Feedback is unavailable for this session.")
    result = await stored_feedback(data, session_id)
    if result is None:
        raise HTTPException(404, "Feedback is not available yet.")
    return result


async def grade(request: Request, data: Data, transcript: list[EvidenceTurn],
                scenario: Scenario) -> CoachFeedback:
    """Request schema-constrained neutral feedback from Gemini."""
    settings = request.app.state.settings
    if not settings.gemini_api_key:
        raise ValueError("Coaching provider is not configured")
    instruction = (PROMPTS / "rubric.md").read_text(encoding="utf-8")
    instruction += "\n\n" + (PROMPTS / "feedback-contract.md").read_text(encoding="utf-8")
    instruction += (
        "\n\nYou are the post-session evaluator. Use scenario_context only to understand "
        "the setting and roles. Its roleplay instructions describe the conversation partner. "
        "Return only the CoachFeedback JSON object."
    )
    result = await data.client.post(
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


@router.post("/{session_id}/feedback", response_model=SessionFeedback)
async def generate_feedback(session_id: UUID, request: Request, response: Response,
                            user: User, data: Data):
    """Generate once per completed session using a database lease across workers."""
    response.headers["Cache-Control"] = "no-store"
    session = await data.owned_session(session_id, user)
    if session["status"] != "completed" or not session["ended_at"]:
        raise HTTPException(422, "Complete the scenario to get feedback.")
    saved = await stored_feedback(data, session_id)
    if saved is not None:
        return saved
    scenario = SCENARIOS.get(session["scenario_id"])
    if scenario is None:
        raise HTTPException(409, "Feedback is unavailable for this scenario.")
    claim = {"p_session_id": str(session_id), "p_claim_id": str(uuid4())}
    claimed = await data.call("POST", "rpc/claim_session_feedback", json=claim)
    if not claimed:
        saved = await stored_feedback(data, session_id)
        if saved is not None:
            return saved
        raise HTTPException(409, "Feedback is being generated. Try again shortly.",
                            headers={"Retry-After": "3"})
    try:
        rows = await data.call("GET", "session_messages", params={
            "session_id": f"eq.{session_id}", "select": "id,role,content",
            "order": "sequence.asc.nullslast,created_at.asc,id.asc",
        })
        transcript = [EvidenceTurn.model_validate(row) for row in rows]
        usable = any(turn.role == "user" and turn.content.strip() for turn in transcript)
        feedback = await grade(request, data, transcript, scenario) if usable else insufficient_feedback()
        result = build_session_feedback(feedback, transcript, session_id=session_id,
                                        assessment_cefr_level=scenario.cefr_level, generated_at=datetime.now(UTC))
        if not await data.call("POST", "rpc/finish_session_feedback",
                               json={**claim, "p_result": result.model_dump(mode="json")}):
            raise HTTPException(409, "Feedback generation expired. Try again.")
        return result
    except Exception as error:
        try:
            await data.call("POST", "rpc/finish_session_feedback", json={**claim, "p_result": None})
        except HTTPException:
            logger.warning("Could not release feedback generation lease")
        if isinstance(error, HTTPException):
            raise
        raise HTTPException(503, "Feedback could not be generated. Try again.") from error
