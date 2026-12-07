"""Storage for account-local practice summaries."""

from app.repositories.postgrest import Postgrest


class PracticeRepository:
    def __init__(self, rest: Postgrest):
        self.rest = rest

    async def initialize_time_zone(self, time_zone: str) -> str | None:
        return await self.rest.call("POST", "rpc/initialize_practice_time_zone", json={"p_time_zone": time_zone})

    async def read_weekly(self) -> dict:
        return await self.rest.call("GET", "rpc/read_weekly_practice")

    async def set_weekly_goal(self, minutes: int) -> int | None:
        return await self.rest.call("POST", "rpc/set_weekly_practice_goal", json={"p_minutes": minutes})
