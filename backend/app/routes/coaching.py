"""HTTP endpoints for session recaps and feedback."""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Response

from app.dependencies import get_coaching_service
from app.schemas.feedback import SessionFeedback
from app.services.coaching import CoachingService

router = APIRouter(prefix="/sessions", tags=["feedback"])
Service = Annotated[CoachingService, Depends(get_coaching_service)]


@router.get("/{session_id}/recap")
async def read_recap(session_id: UUID, response: Response, service: Service):
    """Read the owned session and its saved assessment in one database request."""
    response.headers["Cache-Control"] = "no-store"
    return await service.read_recap(session_id)


@router.get("/{session_id}/feedback", response_model=SessionFeedback)
async def read_feedback(session_id: UUID, response: Response, service: Service):
    """Return a saved assessment only after verifying session ownership."""
    response.headers["Cache-Control"] = "no-store"
    return await service.read_feedback(session_id)


@router.post("/{session_id}/feedback", response_model=SessionFeedback)
async def generate_feedback(session_id: UUID, response: Response, service: Service):
    """Generate once per completed session using a database lease across workers."""
    response.headers["Cache-Control"] = "no-store"
    return await service.generate_feedback(session_id)
