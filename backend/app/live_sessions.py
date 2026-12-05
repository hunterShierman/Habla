"""Authenticated live scenarios and user-scoped transcript persistence."""

from datetime import UTC, datetime, timedelta
from typing import Annotated, Literal
from uuid import UUID

import httpx
from fastapi import APIRouter, Depends, HTTPException, Request, Response
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import BaseModel, Field

from app.auth import AuthenticatedUser, bearer_scheme, get_current_user

from app.scenarios import SCENARIOS, Scenario

router = APIRouter(prefix="/live-sessions", tags=["live sessions"])
User = Annotated[AuthenticatedUser, Depends(get_current_user)]


class StartSession(BaseModel):
    scenario_id: UUID


class Turn(BaseModel):
    id: UUID
    sequence: int = Field(ge=0, le=999)
    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=6000)
    partial: bool = False


class FinishSession(BaseModel):
    status: Literal["completed", "abandoned"]
    duration_seconds: int = Field(ge=0)


class SessionData:
    """Forward only the current user's verified bearer credentials to PostgREST."""

    def __init__(self, request: Request, token: str):
        settings = request.app.state.settings
        self.client = request.app.state.supabase_auth_client
        self.url = f"{settings.supabase_url}/rest/v1"
        self.headers = {
            "apikey": settings.supabase_publishable_key.get_secret_value(),
            "Authorization": f"Bearer {token}",
        }

    async def call(self, method: str, table: str, *, prefer="", **kwargs):
        try:
            response = await self.client.request(
                method, f"{self.url}/{table}",
                headers={**self.headers, "Prefer": prefer}, **kwargs,
            )
            response.raise_for_status()
            return response.json() if response.content else None
        except (httpx.HTTPError, ValueError) as error:
            raise HTTPException(503, "Session storage is unavailable.") from error

    async def owned_session(self, session_id: UUID, user: AuthenticatedUser, *, select: str = "*"):
        rows = await self.call("GET", "sessions", params={
            "id": f"eq.{session_id}", "user_id": f"eq.{user.id}", "limit": "1", "select": select,
        })
        if not rows:
            raise HTTPException(404, "Session not found.")
        return rows[0]


def session_data(
    request: Request,
    _: User,
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer_scheme)],
) -> SessionData:
    return SessionData(request, credentials.credentials)


Data = Annotated[SessionData, Depends(session_data)]


def scenario_setup(scenario: Scenario, model: str) -> dict:
    try:
        prompt = scenario.prompt_path.read_text(encoding="utf-8").strip()
    except (OSError, UnicodeError) as error:
        raise HTTPException(503, "The scenario prompt is unavailable.") from error
    if not prompt:
        raise HTTPException(503, "The scenario prompt is unavailable.")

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
        raise HTTPException(503, "Voice service is unavailable. Try again.") from error


@router.get("/scenarios")
async def list_scenarios(data: Data):
    rows = await data.call("GET", "scenarios", params={"is_active": "eq.true", "select": "id"})
    active = {row["id"] for row in rows}
    return [scenario.public_metadata() for key, scenario in SCENARIOS.items() if key in active]


@router.post("", status_code=201)
async def start_session(body: StartSession, request: Request, response: Response,
                        user: User, data: Data):
    scenario = SCENARIOS.get(str(body.scenario_id))
    if scenario is None:
        raise HTTPException(404, "Live scenario not found.")
    settings = request.app.state.settings
    if not settings.gemini_api_key:
        raise HTTPException(503, "Voice service is not configured.")
    scenarios = await data.call("GET", "scenarios", params={
        "id": f"eq.{scenario.id}", "is_active": "eq.true", "select": "id",
    })
    if not scenarios:
        raise HTTPException(404, "Live scenario not found.")
    profiles = await data.call("GET", "profiles", params={
        "id": f"eq.{user.id}", "select": "id",
    })
    if not profiles:
        raise HTTPException(409, "Practice profile is unavailable.")
    setup = scenario_setup(scenario, settings.gemini_live_model)
    token = await mint_token(data.client, settings.gemini_api_key.get_secret_value(), setup, scenario.duration_seconds)
    now = datetime.now(UTC)
    await data.call("PATCH", "sessions", params={
        "user_id": f"eq.{user.id}", "scenario_id": f"eq.{scenario.id}", "status": "eq.active",
        "ended_at": "is.null", "started_at": f"lt.{(now - timedelta(seconds=scenario.duration_seconds + 60)).isoformat()}",
    }, json={"status": "abandoned", "ended_at": now.isoformat()})
    # A failed or abandoned browser startup leaves a closed record.
    rows = await data.call("POST", "sessions", prefer="return=representation",
                           json={"scenario_id": str(scenario.id), "status": "abandoned"})
    response.headers["Cache-Control"] = "no-store"
    return {"id": rows[0]["id"], "token": token, "model": setup["model"],
            "duration_seconds": scenario.duration_seconds}


@router.post("/{session_id}/ready", status_code=204)
async def ready_session(session_id: UUID, user: User, data: Data):
    session = await data.owned_session(session_id, user)
    if (
        session["ended_at"]
        or session["scenario_id"] not in SCENARIOS
        or datetime.fromisoformat(session["started_at"]) < datetime.now(UTC) - timedelta(seconds=60)
    ):
        raise HTTPException(409, "Session is closed.")
    await data.call("PATCH", "sessions", params={
        "id": f"eq.{session_id}", "ended_at": "is.null",
    }, json={"status": "active"})


@router.post("/{session_id}/turns", status_code=204)
async def save_turn(session_id: UUID, turn: Turn, user: User, data: Data):
    await data.owned_session(session_id, user)
    await data.call("POST", "session_messages", prefer="resolution=ignore-duplicates",
                    params={"on_conflict": "id"},
                    json={**turn.model_dump(mode="json"), "session_id": str(session_id)})


@router.patch("/{session_id}", status_code=204)
async def finish_session(session_id: UUID, body: FinishSession, user: User, data: Data):
    session = await data.owned_session(session_id, user)
    scenario = SCENARIOS.get(session["scenario_id"])
    if scenario and body.duration_seconds > scenario.duration_seconds:
        raise HTTPException(422, "Session duration exceeds the scenario time limit.")
    await data.call("PATCH", "sessions", params={
        "id": f"eq.{session_id}", "ended_at": "is.null",
    }, json={**body.model_dump(), "ended_at": datetime.now(UTC).isoformat()})


def session_metadata(session: dict) -> dict:
    scenario = SCENARIOS.get(session["scenario_id"])
    return {"status": session["status"], "started_at": session["started_at"],
            "scenario_id": session["scenario_id"], "scenario_title": scenario.title if scenario else None,
            "partner_name": scenario.partner_name if scenario else None}


@router.get("/{session_id}")
async def read_session(session_id: UUID, user: User, data: Data):
    session = await data.owned_session(session_id, user)
    turns = await data.call("GET", "session_messages", params={
        "session_id": f"eq.{session_id}",
        "select": "id,role,content,partial", "order": "sequence.asc.nullslast,created_at.asc,id.asc",
    })
    return {**session_metadata(session), "turns": turns}
