"""Queries and lease operations for persisted session feedback."""

from uuid import UUID

from app.errors import Unavailable
from app.repositories.postgrest import Postgrest


class FeedbackRepository:
    def __init__(self, rest: Postgrest, user_id: UUID, writer: Postgrest | None):
        self.rest = rest
        self.user_id = user_id
        self.writer = writer

    def require_writer(self) -> Postgrest:
        if self.writer is None:
            raise Unavailable("Feedback service is not configured.")
        return self.writer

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
        return await self.require_writer().call("POST", "rpc/finish_session_feedback", json={
            "p_session_id": str(session_id), "p_claim_id": str(claim_id), "p_result": result,
            "p_user_id": str(self.user_id),
        })
