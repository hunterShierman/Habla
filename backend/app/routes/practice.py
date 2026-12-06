"""Authenticated endpoints for weekly practice."""

from typing import Annotated

from fastapi import APIRouter, Depends, Response

from app.dependencies import get_practice_service
from app.schemas.practice import PracticeTimeZone, WeeklyPractice
from app.services.practice import PracticeService

router = APIRouter(prefix="/practice", tags=["practice"])
Service = Annotated[PracticeService, Depends(get_practice_service)]


@router.get("/weekly", response_model=WeeklyPractice)
async def read_weekly(response: Response, service: Service):
    response.headers["Cache-Control"] = "no-store"
    return await service.read_weekly()


@router.patch("/time-zone", response_model=PracticeTimeZone)
async def initialize_time_zone(body: PracticeTimeZone, service: Service):
    return {"time_zone": await service.initialize_time_zone(body.time_zone)}
