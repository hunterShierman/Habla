"""HTTP contracts for practice activity."""

from datetime import date

from pydantic import BaseModel, Field


class PracticeTimeZone(BaseModel):
    time_zone: str = Field(min_length=1, max_length=100)


class PracticeDay(BaseModel):
    date: date
    scenario_count: int
    practice_seconds: int


class WeeklyGoal(BaseModel):
    goal_minutes: int = Field(strict=True, ge=1, le=1440)


class WeeklyPractice(BaseModel):
    today: date
    time_zone: str
    goal_seconds: int
    days: list[PracticeDay] = Field(min_length=7, max_length=7)
    this_week_seconds: int
    last_week_seconds: int
    current_streak: int
    best_streak: int
