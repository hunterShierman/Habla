"""Server-only access to demo quota bookkeeping."""

from uuid import UUID

from app.errors import RateLimited, TrialExhausted
from app.repositories.postgrest import Postgrest


class DemoUsage:
    def __init__(self, rest: Postgrest, user_id: UUID, daily_voice_cap: int):
        self.rest = rest
        self.user_id = str(user_id)
        self.daily_voice_cap = daily_voice_cap

    async def _call(self, action: str, **payload):
        return await self.rest.call("POST", f"rpc/{action}", json={"p_user_id": self.user_id, **payload})

    async def balance(self) -> int:
        return await self._call("demo_voice_balance")

    async def reserve(self, operation: str) -> str:
        result = await self._call(
            "reserve_demo_usage", p_operation=operation, p_daily_voice_cap=self.daily_voice_cap,
        )
        status = result["status"]
        if status == "allowed":
            return result["id"]
        if status == "trial_used":
            raise TrialExhausted("You’ve used your 5 free conversations.")
        messages = {
            "pending": "A conversation is still starting. Try again in a moment.",
            "slow_down": "You’ve made several requests. Wait a moment and try again.",
            "site_limit": "The public demo has reached its voice limit. Try again later.",
        }
        raise RateLimited(messages[status], headers={"Retry-After": str(result["retry_after"])})

    async def create_session(self, reservation: str, scenario_id: UUID) -> None:
        await self._call("create_demo_session", p_reservation=reservation, p_scenario_id=str(scenario_id))

    async def release(self, reservation: str) -> None:
        await self._call("release_demo_voice", p_reservation=reservation)
