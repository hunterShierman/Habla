"""HTTP endpoints for authenticated live scenarios and sessions."""

from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Response

from app.dependencies import get_live_session_service
from app.schemas.live_sessions import FinishSession, StartSession, Turn
from app.services.live_sessions import LiveSessionService

router = APIRouter(prefix="/live-sessions", tags=["live sessions"])
Service = Annotated[LiveSessionService, Depends(get_live_session_service)]


@router.get("/scenarios")
async def list_scenarios(service: Service):
    return await service.list_scenarios()


@router.get("/trial-balance")
async def trial_balance(response: Response, service: Service):
    response.headers["Cache-Control"] = "no-store"
    return {"remaining": await service.trial_balance()}


@router.post("", status_code=201)
async def start_session(body: StartSession, response: Response, service: Service):
    result = await service.start_session(body.scenario_id)
    response.headers["Cache-Control"] = "no-store"
    return result


@router.post("/{session_id}/ready", status_code=204)
async def ready_session(session_id: UUID, service: Service):
    await service.ready_session(session_id)


@router.post("/{session_id}/turns", status_code=204)
async def save_turn(session_id: UUID, turn: Turn, service: Service):
    await service.save_turn(session_id, turn)


@router.patch("/{session_id}", status_code=204)
async def finish_session(session_id: UUID, body: FinishSession, service: Service):
    await service.finish_session(session_id, body)


@router.get("/{session_id}")
async def read_session(session_id: UUID, service: Service):
    return await service.read_session(session_id)
