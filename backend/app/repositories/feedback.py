"""Queries and lease operations for persisted session feedback."""

from uuid import UUID

from app.repositories.postgrest import Postgrest


class FeedbackRepository:
    def __init__(self, rest: Postgrest):
        self.rest = rest

    async def read_result(self, session_id: UUID) -> dict | None:
        rows = await self.rest.call("GET", "session_feedback", params={
            "session_id": f"eq.{session_id}", "select": "result",
        })
        return rows[0]["result"] if rows else None

    async def claim(self, session_id: UUID, claim_id: UUID) -> bool:
        return await self.rest.call("POST", "rpc/claim_session_feedback", json={
            "p_session_id": str(session_id), "p_claim_id": str(claim_id),
        })

    async def finish(self, session_id: UUID, claim_id: UUID, result: dict | None) -> bool:
        return await self.rest.call("POST", "rpc/finish_session_feedback", json={
            "p_session_id": str(session_id), "p_claim_id": str(claim_id), "p_result": result,
        })
