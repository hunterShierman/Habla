"""Queries for live sessions and their transcripts."""

from datetime import datetime
from uuid import UUID

from app.errors import NotFound
from app.repositories.postgrest import Postgrest


class SessionRepository:
    def __init__(self, rest: Postgrest, user_id: UUID):
        self.rest = rest
        self.user_id = user_id

    async def active_scenario_ids(self) -> set[str]:
        rows = await self.rest.call("GET", "scenarios", params={
            "is_active": "eq.true", "select": "id",
        })
        return {row["id"] for row in rows}

    async def scenario_is_active(self, scenario_id: UUID) -> bool:
        return bool(await self.rest.call("GET", "scenarios", params={
            "id": f"eq.{scenario_id}", "is_active": "eq.true", "select": "id",
        }))

    async def has_profile(self) -> bool:
        return bool(await self.rest.call("GET", "profiles", params={
            "id": f"eq.{self.user_id}", "select": "id",
        }))

    async def abandon_stale(self, scenario_id: UUID, cutoff: datetime) -> None:
        await self.rest.call("POST", "rpc/abandon_stale_live_sessions", json={
            "p_scenario_id": str(scenario_id), "p_cutoff": cutoff.isoformat(),
        })

    async def create_pending(self, scenario_id: UUID) -> str:
        # A failed browser startup leaves a closed record.
        rows = await self.rest.call(
            "POST", "sessions", prefer="return=representation",
            json={"scenario_id": str(scenario_id), "status": "abandoned"},
        )
        return rows[0]["id"]

    async def get_owned(self, session_id: UUID) -> dict:
        return await self._get_owned(session_id, "*")

    async def get_owned_recap(self, session_id: UUID) -> dict:
        return await self._get_owned(
            session_id,
            "status,started_at,ended_at,scenario_id,xp_earned,xp_total_after,xp_score_bonus,session_feedback(result)",
        )

    async def _get_owned(self, session_id: UUID, select: str) -> dict:
        rows = await self.rest.call("GET", "sessions", params={
            "id": f"eq.{session_id}", "user_id": f"eq.{self.user_id}", "limit": "1", "select": select,
        })
        if not rows:
            raise NotFound("Session not found.")
        return rows[0]

    async def mark_ready(self, session_id: UUID) -> None:
        await self.rest.call("PATCH", "sessions", params={
            "id": f"eq.{session_id}", "ended_at": "is.null",
        }, json={"status": "active"})

    async def finish(self, session_id: UUID, outcome: dict) -> None:
        await self.rest.call("POST", "rpc/finish_live_session", json={
            "p_session_id": str(session_id),
            "p_status": outcome["status"],
            "p_duration_seconds": outcome["duration_seconds"],
        })

    async def append_turn(self, session_id: UUID, turn: dict) -> None:
        await self.rest.call(
            "POST", "session_messages", prefer="resolution=ignore-duplicates",
            params={"on_conflict": "id"}, json={**turn, "session_id": str(session_id)},
        )

    async def read_transcript(self, session_id: UUID, *, include_partial_flag: bool) -> list[dict]:
        return await self.rest.call("GET", "session_messages", params={
            "session_id": f"eq.{session_id}",
            "select": "id,role,content,partial" if include_partial_flag else "id,role,content",
            "order": "sequence.asc.nullslast,created_at.asc,id.asc",
        })
