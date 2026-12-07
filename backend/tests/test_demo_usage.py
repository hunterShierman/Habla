"""Verify the demo gate runs before Gemini and releases failed reservations."""

import json

import httpx
import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.scenarios import CAFE_ID
from app.settings import Settings

ACCOUNT = "cf917d56-e48b-4bf9-bfb1-baa0ff1e238c"
RESERVATION = "c9dd987d-0350-4670-822f-7656eb1b8989"


@pytest.mark.parametrize(("decision", "gemini_status", "status"), [
    ("trial_used", None, 403),
    ("site_limit", None, 429),
    ("allowed", 503, 503),
    ("allowed", 200, 201),
])
def test_demo_voice_enforces_verified_accounts_and_releases_failed_mints(decision, gemini_status, status):
    quota_calls = []
    gemini_calls = []

    def upstream(request: httpx.Request):
        path = request.url.path
        if path == "/auth/v1/user":
            return httpx.Response(200, json={"id": ACCOUNT})
        if path == "/v1beta/auth_tokens":
            gemini_calls.append(path)
            assert request.headers.get("Authorization") is None
            return httpx.Response(gemini_status, json={"name": "auth_tokens/test"})
        rpc = path.rsplit("/", 1)[-1]
        if rpc in {"demo_voice_balance", "reserve_demo_usage", "create_demo_session", "release_demo_voice"}:
            assert request.headers["Authorization"] == "Bearer demo-key"
            body = json.loads(request.content)
            assert body["p_user_id"] == ACCOUNT
            quota_calls.append(rpc)
            if rpc == "demo_voice_balance":
                return httpx.Response(200, json=1)
            if rpc == "reserve_demo_usage":
                assert body["p_operation"] == "voice" and body["p_daily_voice_cap"] == 50
                return httpx.Response(200, json={"status": decision, "id": RESERVATION, "retry_after": 90})
            assert body["p_reservation"] == RESERVATION
            return httpx.Response(204)
        assert request.headers["Authorization"] == "Bearer learner"
        if path == "/rest/v1/scenarios":
            return httpx.Response(200, json=[{"id": str(CAFE_ID)}])
        if path == "/rest/v1/profiles":
            return httpx.Response(200, json=[{"id": ACCOUNT}])
        assert rpc == "abandon_stale_live_sessions"
        return httpx.Response(204)

    settings = Settings(
        _env_file=None, supabase_url="https://supabase.test", supabase_publishable_key="publishable",
        gemini_api_key="gemini-key", demo_usage_enabled=True, supabase_demo_service_role_key="demo-key",
    )
    app = create_app(settings, auth_transport=httpx.MockTransport(upstream))
    with TestClient(app) as client:
        headers = {"Authorization": "Bearer learner"}
        balance = client.get("/api/live-sessions/trial-balance", headers=headers)
        assert balance.status_code == 200 and balance.json() == {"remaining": 1}
        assert balance.headers["Cache-Control"] == "no-store"
        started = client.post("/api/live-sessions", headers=headers, json={"scenario_id": str(CAFE_ID)})
    assert started.status_code == status
    assert quota_calls[:2] == ["demo_voice_balance", "reserve_demo_usage"]
    assert gemini_calls == (["/v1beta/auth_tokens"] if decision == "allowed" else [])
    if status == 201:
        assert started.json()["id"] == RESERVATION
        assert quota_calls[2:] == ["create_demo_session"]
    elif status == 503:
        assert quota_calls[2:] == ["release_demo_voice"]
    else:
        assert quota_calls[2:] == []
        assert started.headers.get("Retry-After") == ("90" if status == 429 else None)
