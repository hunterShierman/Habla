"""PostgREST transport for user-scoped and server-only requests."""

import httpx

from app.errors import StorageUnavailable


class Postgrest:
    def __init__(self, client: httpx.AsyncClient, supabase_url: str, key: str, token: str | None):
        self.client = client
        self.url = f"{supabase_url}/rest/v1"
        self.headers = {"apikey": key}
        if token is not None:
            self.headers["Authorization"] = f"Bearer {token}"

    async def call(self, method: str, resource: str, *, prefer: str = "", **kwargs):
        try:
            response = await self.client.request(
                method, f"{self.url}/{resource}",
                headers={**self.headers, "Prefer": prefer}, **kwargs,
            )
            response.raise_for_status()
            return response.json() if response.content else None
        except (httpx.HTTPError, ValueError) as error:
            raise StorageUnavailable("Session storage is unavailable.") from error
