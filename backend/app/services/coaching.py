"""Recap eligibility and feedback generation workflows."""

import json
import logging
from datetime import UTC, datetime
from uuid import UUID, uuid4

import httpx

from app.errors import BackendError, Conflict, InvalidOperation, NotFound, StorageUnavailable, Unavailable
from app.feedback import build_session_feedback, insufficient_feedback
from app.integrations.gemini import grade
from app.repositories.demo_usage import DemoUsage
from app.repositories.feedback import FeedbackRepository
from app.repositories.sessions import SessionRepository
from app.scenarios import SCENARIOS
from app.schemas.feedback import EvidenceTurn, SessionFeedback
from app.services.live_sessions import session_metadata
from app.settings import Settings

logger = logging.getLogger(__name__)


class CoachingService:
    def __init__(
        self, sessions: SessionRepository, feedback: FeedbackRepository,
        settings: Settings, gemini_client: httpx.AsyncClient, demo: DemoUsage | None = None,
    ):
        self.sessions = sessions
        self.feedback = feedback
        self.settings = settings
        self.gemini_client = gemini_client
        self.demo = demo

    async def read_recap(self, session_id: UUID) -> dict:
        session = await self.sessions.get_owned_recap(session_id)
        assessment = session["session_feedback"]
        completed = session["status"] == "completed" and bool(session["ended_at"])
        result = assessment["result"] if completed and assessment else None
        return {
            **session_metadata(session),
            "xp_earned": session["xp_earned"],
            "xp_total_after": session["xp_total_after"],
            "xp_score_bonus": session["xp_score_bonus"],
            "feedback": SessionFeedback.model_validate_json(json.dumps(result)) if result is not None else None,
            "can_generate_feedback": completed and session["scenario_id"] in SCENARIOS,
        }

    async def _stored_feedback(self, session_id: UUID) -> SessionFeedback | None:
        result = await self.feedback.read_result(session_id)
        if result is not None:
            return SessionFeedback.model_validate_json(json.dumps(result))
        return None

    async def read_feedback(self, session_id: UUID) -> SessionFeedback:
        session = await self.sessions.get_owned(session_id)
        if session["status"] != "completed" or not session["ended_at"]:
            raise NotFound("Feedback is unavailable for this session.")
        result = await self._stored_feedback(session_id)
        if result is None:
            raise NotFound("Feedback is not available yet.")
        return result

    async def generate_feedback(self, session_id: UUID) -> SessionFeedback:
        session = await self.sessions.get_owned(session_id)
        if session["status"] != "completed" or not session["ended_at"]:
            raise InvalidOperation("Complete the scenario to get feedback.")
        saved = await self._stored_feedback(session_id)
        if saved is not None:
            return saved
        scenario = SCENARIOS.get(session["scenario_id"])
        if scenario is None:
            raise Conflict("Feedback is unavailable for this scenario.")
        self.feedback.require_writer()

        claim_id = uuid4()
        if not await self.feedback.claim(session_id, claim_id):
            saved = await self._stored_feedback(session_id)
            if saved is not None:
                return saved
            raise Conflict("Feedback is being generated. Try again shortly.", headers={"Retry-After": "3"})
        try:
            rows = await self.sessions.read_transcript(session_id, include_partial_flag=False)
            transcript = [EvidenceTurn.model_validate(row) for row in rows]
            if any(turn.role == "user" and turn.content.strip() for turn in transcript):
                if self.demo:
                    await self.demo.reserve("feedback")
                feedback = await grade(self.gemini_client, self.settings, transcript, scenario)
            else:
                feedback = insufficient_feedback()
            result = build_session_feedback(
                feedback, transcript, session_id=session_id,
                assessment_cefr_level=scenario.cefr_level, generated_at=datetime.now(UTC),
            )
            if not await self.feedback.finish(session_id, claim_id, result.model_dump(mode="json")):
                raise Conflict("Feedback generation expired. Try again.")
            return result
        except Exception as error:
            try:
                await self.feedback.finish(session_id, claim_id, None)
            except StorageUnavailable:
                logger.warning("Could not release feedback generation lease")
            if isinstance(error, BackendError):
                raise
            raise Unavailable("Feedback could not be generated. Try again.") from error
