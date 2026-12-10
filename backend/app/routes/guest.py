"""Ephemeral guest voice and coaching endpoints."""

import hashlib
import hmac
from datetime import UTC, datetime
from time import time
from uuid import UUID, uuid4

from fastapi import APIRouter, Request
from pydantic import BaseModel, Field

from app.errors import InvalidOperation, NotFound, Unavailable
from app.feedback import build_session_feedback, insufficient_feedback
from app.integrations.gemini import grade, mint_token, scenario_setup
from app.scenarios import SCENARIOS
from app.schemas.feedback import EvidenceTurn, SessionFeedback
from app.schemas.live_sessions import StartSession, Turn

router = APIRouter(prefix="/guest", tags=["guest"])


def sign(request: Request, claims: str) -> str:
    key = request.app.state.settings.guest_signing_key.get_secret_value().encode()
    return hmac.new(key, claims.encode(), hashlib.sha256).hexdigest()


class GuestFeedback(BaseModel):
    receipt: str = Field(max_length=200)
    turns: list[Turn] = Field(max_length=150)


@router.get("/scenarios")
async def scenarios() -> list[dict]:
    return [scenario.public_metadata() for scenario in SCENARIOS.values()]


@router.post("/sessions")
async def start_session(body: StartSession, request: Request) -> dict:
    scenario = SCENARIOS.get(str(body.scenario_id))
    if scenario is None:
        raise NotFound("Live scenario not found.")
    settings = request.app.state.settings
    if not settings.gemini_api_key:
        raise Unavailable("Voice practice is unavailable. Try again later.")
    setup = scenario_setup(scenario, settings.gemini_live_model)
    token = await mint_token(
        request.app.state.supabase_auth_client,
        settings.gemini_api_key.get_secret_value(), setup, scenario.duration_seconds, guest=True,
    )
    session_id = uuid4()
    claims = f"{session_id}.{scenario.id}.{int(time()) + 86400}"
    return {
        "id": session_id,
        "token": token,
        "model": setup["model"],
        "duration_seconds": scenario.duration_seconds,
        "receipt": f"{claims}.{sign(request, claims)}",
    }


@router.post("/sessions/{session_id}/feedback", response_model=SessionFeedback)
async def feedback(session_id: UUID, body: GuestFeedback, request: Request) -> SessionFeedback:
    claims, _, signature = body.receipt.rpartition(".")
    if not signature.isascii() or not hmac.compare_digest(signature, sign(request, claims)):
        raise NotFound("This guest conversation is unavailable.")
    owner, scenario_id, expires = claims.split(".")
    scenario = SCENARIOS.get(scenario_id)
    if owner != str(session_id) or int(expires) <= time() or scenario is None:
        raise NotFound("This guest conversation is unavailable.")

    turns = [turn for turn in sorted(body.turns, key=lambda turn: turn.sequence) if not turn.partial]
    if sum(len(turn.content) for turn in turns) > 30_000 or len({turn.id for turn in turns}) != len(turns):
        raise InvalidOperation("This transcript cannot be used for feedback.")
    transcript = [EvidenceTurn(id=str(turn.id), role=turn.role, content=turn.content) for turn in turns]
    settings = request.app.state.settings
    if any(turn.role == "user" and turn.content.strip() for turn in transcript):
        if not settings.gemini_api_key:
            raise Unavailable("Feedback is unavailable. Try again later.")
        result = await grade(request.app.state.supabase_auth_client, settings, transcript, scenario)
    else:
        result = insufficient_feedback()
    try:
        return build_session_feedback(
            result, transcript, session_id=session_id,
            assessment_cefr_level=scenario.cefr_level, generated_at=datetime.now(UTC),
        )
    except ValueError as error:
        raise Unavailable("Feedback could not be generated. Try again.") from error
