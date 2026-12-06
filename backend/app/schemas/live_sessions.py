"""Validated live-session inputs shared by routes and services."""

from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field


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
