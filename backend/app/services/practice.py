"""Read weekly practice and initialize the learner's time zone."""

from app.errors import InvalidOperation
from app.repositories.practice import PracticeRepository


class PracticeService:
    def __init__(self, practice: PracticeRepository):
        self.practice = practice

    async def initialize_time_zone(self, time_zone: str) -> str:
        saved = await self.practice.initialize_time_zone(time_zone)
        if saved is None:
            raise InvalidOperation("Could not set your practice time zone.")
        return saved

    async def read_weekly(self) -> dict:
        return await self.practice.read_weekly()

    async def set_weekly_goal(self, minutes: int) -> int:
        saved = await self.practice.set_weekly_goal(minutes)
        if saved is None:
            raise InvalidOperation("Could not save your weekly goal.")
        return saved
