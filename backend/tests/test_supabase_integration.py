"""Exercise Habla against real Auth and PostgREST with synthetic Gemini responses."""

import json
import os
from uuid import uuid4

import httpx
import pytest
from fastapi.testclient import TestClient

from app.feedback import insufficient_feedback
from app.main import create_app
from app.scenarios import CAFE_ID, CANTINA_ID
from app.settings import Settings

pytestmark = pytest.mark.supabase

CONFIG = (
    "URL", "PUBLISHABLE_KEY", "OWNER_EMAIL", "OWNER_PASSWORD", "OTHER_EMAIL", "OTHER_PASSWORD",
)


def expect(response: httpx.Response, status: int) -> httpx.Response:
    # Keep credentials and response bodies out of failure messages.
    assert response.status_code == status, f"{response.request.method} {response.request.url.path}: expected {status}, got {response.status_code}"
    return response


class IntegrationTransport(httpx.AsyncBaseTransport):
    def __init__(self, supabase: httpx.URL, calls: list[str]):
        self.supabase = supabase
        self.calls = calls
        self.upstream = httpx.AsyncHTTPTransport()

    async def handle_async_request(self, request: httpx.Request) -> httpx.Response:
        if request.url.copy_with(path="", query=None) == self.supabase:
            return await self.upstream.handle_async_request(request)
        assert request.url.host == "generativelanguage.googleapis.com"
        if request.url.path == "/v1beta/auth_tokens":
            return httpx.Response(200, json={"name": "auth_tokens/integration-test"})
        assert request.url.path.endswith(":generateContent")
        self.calls.append(request.url.path)
        body = json.loads(request.content)
        context = json.loads(body["contents"][0]["parts"][0]["text"])
        learner = next(turn for turn in context["transcript"] if turn["role"] == "user")
        feedback = insufficient_feedback().model_dump()
        for rating in feedback["dimensions"].values():
            rating.update(rating=3, reason="Clear response in context.", evidence_turn_ids=[learner["id"]])
        return httpx.Response(200, json={"candidates": [{
            "finishReason": "STOP", "content": {"parts": [{"text": json.dumps(feedback)}]},
        }]})

    async def aclose(self) -> None:
        await self.upstream.aclose()


@pytest.fixture
def project():
    config = {name: os.getenv(f"HABLA_TEST_SUPABASE_{name}") for name in CONFIG}
    if not any(config.values()):
        pytest.skip("Set HABLA_TEST_SUPABASE_* to run against a dedicated project.")
    missing = [name for name, value in config.items() if not value]
    if missing:
        pytest.fail("Missing test settings: " + ", ".join(f"HABLA_TEST_SUPABASE_{name}" for name in missing))
    settings = Settings(
        _env_file=None, app_env="test", supabase_url=config["URL"].rstrip("/"),
        supabase_publishable_key=config["PUBLISHABLE_KEY"], gemini_api_key="synthetic-key",
    )
    with httpx.Client(base_url=settings.supabase_url, headers={"apikey": config["PUBLISHABLE_KEY"]}) as db:
        accounts = []
        for role in ("OWNER", "OTHER"):
            login = expect(db.post("/auth/v1/token", params={"grant_type": "password"}, json={
                "email": config[f"{role}_EMAIL"], "password": config[f"{role}_PASSWORD"],
            }), 200).json()
            accounts.append((login["user"]["id"], {"Authorization": f"Bearer {login['access_token']}"}))
        assert accounts[0][0] != accounts[1][0], "Configure two distinct test accounts."
        yield settings, db, accounts


@pytest.mark.parametrize(("scenario_id", "outcome"), [(CAFE_ID, "completed"), (CANTINA_ID, "abandoned")])
def test_session_persistence_and_isolation(project, scenario_id, outcome):
    settings, db, ((owner_id, owner), (other_id, other)) = project
    calls = []

    def app_client():
        return TestClient(create_app(settings, auth_transport=IntegrationTransport(db.base_url, calls)))

    def rows(table, field, value, headers):
        return expect(db.get(f"/rest/v1/{table}", params={field: f"eq.{value}"}, headers=headers), 200).json()

    session_id = None
    try:
        with app_client() as api:
            expect(api.get("/api/me"), 401)
            expect(api.get("/api/me", headers={"Authorization": "Bearer invalid"}), 401)
            for user_id, headers in ((owner_id, owner), (other_id, other)):
                assert expect(api.get("/api/me", headers=headers), 200).json()["id"] == user_id
                assert rows("profiles", "id", user_id, headers)
            assert rows("profiles", "id", owner_id, other) == []

            start = expect(api.post("/api/live-sessions", headers=owner, json={"scenario_id": str(scenario_id)}), 201)
            session_id = start.json()["id"]
            live = f"/api/live-sessions/{session_id}"
            recap = f"/api/sessions/{session_id}/recap"
            feedback = f"/api/sessions/{session_id}/feedback"
            expect(api.post(f"{live}/ready", headers=owner), 204)
            turns = [
                {"id": str(uuid4()), "sequence": 0, "role": "assistant", "content": "Hola", "partial": False},
                {"id": str(uuid4()), "sequence": 1, "role": "user", "content": "Hola, buenas tardes.", "partial": True},
            ]
            for turn in reversed(turns):
                expect(api.post(f"{live}/turns", headers=owner, json=turn), 204)
            expect(api.post(f"{live}/turns", headers=owner, json=turns[1]), 204)

            foreign_turn = {**turns[1], "id": str(uuid4()), "sequence": 2}
            finish = {"status": outcome, "duration_seconds": 20}
            expect(api.get(live, headers=other), 404)
            expect(api.get(recap, headers=other), 404)
            expect(api.post(f"{live}/turns", headers=other, json=foreign_turn), 404)
            expect(api.patch(live, headers=other, json=finish), 404)
            expect(api.post(feedback, headers=other), 404)

            assert rows("sessions", "id", session_id, other) == []
            assert rows("session_messages", "session_id", session_id, other) == []
            expect(db.post("/rest/v1/session_messages", headers=other,
                           json={**foreign_turn, "session_id": session_id}), 403)
            denied_update = expect(db.patch("/rest/v1/sessions", params={"id": f"eq.{session_id}"},
                                          headers={**other, "Prefer": "return=representation"},
                                          json=finish), 200)
            assert denied_update.json() == []
            assert rows("sessions", "id", session_id, owner)[0]["status"] == "active"

            expect(api.patch(live, headers=owner, json=finish), 204)
            pending = expect(api.get(recap, headers=owner), 200).json()
            assert pending["feedback"] is None and "turns" not in pending
            assert pending["can_generate_feedback"] == (outcome == "completed")
            assert calls == []
            saved = None
            if outcome == "completed":
                saved = expect(api.post(feedback, headers=owner), 200).json()
                assert saved["overall_score"] == 75
            else:
                expect(api.post(feedback, headers=owner), 422)

        with app_client() as fresh_api:
            session = expect(fresh_api.get(live, headers=owner), 200).json()
            assert session["scenario_id"] == str(scenario_id) and session["status"] == outcome
            assert session["turns"] == [{key: value for key, value in turn.items() if key != "sequence"} for turn in turns]
            assert rows("sessions", "id", session_id, owner)[0]["duration_seconds"] == 20
            assert expect(fresh_api.get(recap, headers=owner), 200).json()["feedback"] == saved
            assert rows("session_feedback", "session_id", session_id, other) == []
            expect(fresh_api.get(feedback, headers=other), 404)
            if saved:
                assert rows("session_feedback", "session_id", session_id, owner)[0]["result"] == saved
                assert expect(fresh_api.post(feedback, headers=owner), 200).json() == saved
                assert len(calls) == 1
            else:
                assert rows("session_feedback", "session_id", session_id, owner) == []
                assert calls == []
    finally:
        if session_id:
            expect(db.delete("/rest/v1/sessions", params={"id": f"eq.{session_id}"}, headers=owner), 204)
