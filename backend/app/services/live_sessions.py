"""Live scenario and session lifecycle operations."""

import logging
from datetime import UTC, datetime, timedelta
from uuid import UUID

import httpx

from app.errors import Conflict, InvalidOperation, NotFound, StorageUnavailable, Unavailable
from app.integrations.gemini import mint_token, scenario_setup
from app.repositories.demo_usage import DemoUsage
from app.repositories.sessions import SessionRepository
from app.scenarios import SCENARIOS
from app.schemas.live_sessions import FinishSession, Turn
from app.settings import Settings

logger = logging.getLogger(__name__)


def session_metadata(session: dict) -> dict:
    scenario = SCENARIOS.get(session["scenario_id"])
    return {
        "status": session["status"],
        "started_at": session["started_at"],
        "scenario_id": session["scenario_id"],
        "scenario_title": scenario.title if scenario else None,
        "partner_name": scenario.partner_name if scenario else None,
    }


class LiveSessionService:
    def __init__(
        self, sessions: SessionRepository, settings: Settings, gemini_client: httpx.AsyncClient,
        demo: DemoUsage | None = None,
    ):
        self.sessions = sessions
        self.settings = settings
        self.gemini_client = gemini_client
        self.demo = demo

    async def trial_balance(self) -> int | None:
        return await self.demo.balance() if self.demo else None

    async def list_scenarios(self) -> list[dict]:
        active = await self.sessions.active_scenario_ids()
        return [scenario.public_metadata() for key, scenario in SCENARIOS.items() if key in active]

    async def start_session(self, scenario_id: UUID) -> dict:
        scenario = SCENARIOS.get(str(scenario_id))
        if scenario is None:
            raise NotFound("Live scenario not found.")
        key = self.settings.gemini_api_key
        if not key:
            raise Unavailable("Voice service is not configured.")
        if not await self.sessions.scenario_is_active(scenario.id):
            raise NotFound("Live scenario not found.")
        if not await self.sessions.has_profile():
            raise Conflict("Practice profile is unavailable.")
        setup = scenario_setup(scenario, self.settings.gemini_live_model)
        reservation = await self.demo.reserve("voice") if self.demo else None
        try:
            token = await mint_token(
                self.gemini_client, key.get_secret_value(), setup, scenario.duration_seconds,
            )
            cutoff = datetime.now(UTC) - timedelta(seconds=scenario.duration_seconds + 60)
            await self.sessions.abandon_stale(scenario.id, cutoff)
            if self.demo and reservation:
                await self.demo.create_session(reservation, scenario.id)
                session_id = reservation
            else:
                session_id = await self.sessions.create_pending(scenario.id)
        except Exception:
            if self.demo and reservation:
                try:
                    await self.demo.release(reservation)
                except StorageUnavailable:
                    logger.warning("Could not release demo voice reservation")
            raise
        return {
            "id": session_id, "token": token, "model": setup["model"],
            "duration_seconds": scenario.duration_seconds,
        }

    async def ready_session(self, session_id: UUID) -> None:
        session = await self.sessions.get_owned(session_id)
        if (
            session["ended_at"]
            or session["scenario_id"] not in SCENARIOS
            or datetime.fromisoformat(session["started_at"]) < datetime.now(UTC) - timedelta(seconds=60)
        ):
            raise Conflict("Session is closed.")
        await self.sessions.mark_ready(session_id)

    async def save_turn(self, session_id: UUID, turn: Turn) -> None:
        await self.sessions.get_owned(session_id)
        await self.sessions.append_turn(session_id, turn.model_dump(mode="json"))

    async def finish_session(self, session_id: UUID, outcome: FinishSession) -> None:
        session = await self.sessions.get_owned(session_id)
        scenario = SCENARIOS.get(session["scenario_id"])
        if scenario and outcome.duration_seconds > scenario.duration_seconds:
            raise InvalidOperation("Session duration exceeds the scenario time limit.")
        await self.sessions.finish(session_id, outcome.model_dump())

    async def read_session(self, session_id: UUID) -> dict:
        session = await self.sessions.get_owned(session_id)
        turns = await self.sessions.read_transcript(session_id, include_partial_flag=True)
        return {**session_metadata(session), "turns": turns}
