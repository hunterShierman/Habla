"""Exercise Habla against real Auth and PostgREST with synthetic Gemini responses."""

import asyncio
import json
import os
from concurrent.futures import ThreadPoolExecutor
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
    "SERVICE_ROLE_KEY",
)


def expect(response: httpx.Response, status: int) -> httpx.Response:
    # Keep credentials and response bodies out of failure messages.
    assert response.status_code == status, f"{response.request.method} {response.request.url.path}: expected {status}, got {response.status_code}"
    return response


class IntegrationTransport(httpx.AsyncBaseTransport):
    def __init__(self, supabase: httpx.URL, calls: list[str], *, overlap_turns: bool = False):
        self.supabase = supabase
        self.calls = calls
        self.upstream = httpx.AsyncHTTPTransport()
        self.turn_barrier = asyncio.Barrier(2) if overlap_turns else None

    async def handle_async_request(self, request: httpx.Request) -> httpx.Response:
        if request.url.copy_with(path="", query=None) == self.supabase:
            if self.turn_barrier and request.method == "POST" and request.url.path == "/rest/v1/session_messages":
                await asyncio.wait_for(self.turn_barrier.wait(), timeout=5)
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
        supabase_demo_service_role_key=config["SERVICE_ROLE_KEY"],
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


@pytest.mark.parametrize(("scenario_id", "outcome", "final_turns", "award"), [
    (CAFE_ID, "completed", 2, 30),
    (CAFE_ID, "completed", 1, 0),
    (CANTINA_ID, "abandoned", 2, 0),
])
def test_session_persistence_and_isolation(project, scenario_id, outcome, final_turns, award):
    settings, db, ((owner_id, owner), (other_id, other)) = project
    calls = []

    def app_client():
        return TestClient(create_app(settings, auth_transport=IntegrationTransport(db.base_url, calls)))

    def rows(table, field, value, headers):
        return expect(db.get(f"/rest/v1/{table}", params={field: f"eq.{value}"}, headers=headers), 200).json()

    session_id = None
    initial_xp = rows("profiles", "id", owner_id, owner)[0]["total_xp"]
    try:
        with app_client() as api:
            expect(api.get("/api/me"), 401)
            expect(api.get("/api/me", headers={"Authorization": "Bearer invalid"}), 401)
            for user_id, headers in ((owner_id, owner), (other_id, other)):
                assert expect(api.get("/api/me", headers=headers), 200).json()["id"] == user_id
                assert rows("profiles", "id", user_id, headers)
            assert rows("profiles", "id", owner_id, other) == []

            start = expect(api.post("/api/live-sessions", headers=owner, json={
                "scenario_id": str(scenario_id), "user_id": other_id,
            }), 201)
            session_id = start.json()["id"]
            assert rows("sessions", "id", session_id, owner)[0]["user_id"] == owner_id
            live = f"/api/live-sessions/{session_id}"
            recap = f"/api/sessions/{session_id}/recap"
            feedback = f"/api/sessions/{session_id}/feedback"
            expect(api.post(f"{live}/ready", headers=owner), 204)
            turns = [
                {"id": str(uuid4()), "sequence": 0, "role": "assistant", "content": "Hola", "partial": False},
                {"id": str(uuid4()), "sequence": 1, "role": "user", "content": "Hola, buenas tardes.", "partial": True},
            ]
            for index in range(final_turns):
                turns.append({
                    "id": str(uuid4()), "sequence": index + 2, "role": "user",
                    "content": "Quisiera ver el menú.", "partial": False,
                })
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
            expect(db.post("/rest/v1/rpc/finish_live_session", headers=other, json={
                "p_session_id": session_id, "p_status": outcome, "p_duration_seconds": 20,
            }), 204)

            assert rows("sessions", "id", session_id, other) == []
            assert rows("session_messages", "session_id", session_id, other) == []
            expect(db.post("/rest/v1/session_messages", headers=other,
                           json={**foreign_turn, "session_id": session_id}), 403)
            denied_update = expect(db.patch("/rest/v1/sessions", params={"id": f"eq.{session_id}"},
                                          headers={**other, "Prefer": "return=representation"},
                                          json=finish), 200)
            assert denied_update.json() == []
            denied_delete = expect(db.delete("/rest/v1/sessions", params={"id": f"eq.{session_id}"},
                                            headers={**other, "Prefer": "return=representation"}), 200)
            assert denied_delete.json() == []
            expect(db.patch("/rest/v1/sessions", params={"id": f"eq.{session_id}"},
                            headers=owner, json={"ended_at": "2026-12-05T12:00:00Z"}), 403)
            expect(db.patch("/rest/v1/sessions", params={"id": f"eq.{session_id}"},
                            headers=owner, json={"xp_earned": 50}), 403)
            expect(db.patch("/rest/v1/profiles", params={"id": f"eq.{owner_id}"},
                            headers=owner, json={"total_xp": 50}), 403)
            assert rows("sessions", "id", session_id, owner)[0]["status"] == "active"

            expect(api.patch(live, headers=owner, json=finish), 204)
            expect(api.patch(live, headers=owner, json=finish), 204)
            pending = expect(api.get(recap, headers=owner), 200).json()
            assert pending["feedback"] is None and "turns" not in pending
            assert pending["can_generate_feedback"] == (outcome == "completed")
            assert pending["xp_earned"] == award
            assert pending["xp_score_bonus"] == (0 if award else None)
            assert pending["xp_total_after"] == (initial_xp + award if award else None)
            assert rows("profiles", "id", owner_id, owner)[0]["total_xp"] == initial_xp + award
            assert calls == []
            expect(db.post("/rest/v1/rpc/finish_session_feedback", headers=owner, json={
                "p_session_id": session_id, "p_claim_id": str(uuid4()),
                "p_result": {"overall_score": 100}, "p_user_id": owner_id,
            }), 403)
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
            persisted_recap = expect(fresh_api.get(recap, headers=owner), 200).json()
            assert persisted_recap["feedback"] == saved
            bonus = 10 if award else 0
            assert persisted_recap["xp_earned"] == award + bonus
            assert persisted_recap["xp_score_bonus"] == (bonus if award else None)
            assert persisted_recap["xp_total_after"] == (initial_xp + award + bonus if award else None)
            assert rows("session_feedback", "session_id", session_id, other) == []
            expect(fresh_api.get(feedback, headers=other), 404)
            if saved:
                assert rows("session_feedback", "session_id", session_id, owner)[0]["result"] == saved
                assert expect(fresh_api.post(feedback, headers=owner), 200).json() == saved
                assert len(calls) == 1
            else:
                assert rows("session_feedback", "session_id", session_id, owner) == []
                assert calls == []
            assert rows("profiles", "id", owner_id, owner)[0]["total_xp"] == initial_xp + award + bonus
    finally:
        if session_id:
            expect(db.delete("/rest/v1/sessions", params={"id": f"eq.{session_id}"}, headers=owner), 204)


def test_profile_updates_are_owner_scoped(project):
    settings, db, accounts = project
    path = "/rest/v1/profiles"
    with TestClient(create_app(settings, auth_transport=IntegrationTransport(db.base_url, []))) as api:
        for (owner_id, owner), (_, other) in (accounts, accounts[::-1]):
            params = {"id": f"eq.{owner_id}", "select": "weekly_goal_minutes"}
            original, = expect(db.get(path, params=params, headers=owner), 200).json()
            initial_goal = original["weekly_goal_minutes"]
            new_goal = 45 if initial_goal != 45 else 60
            try:
                response = expect(api.patch("/api/practice/weekly-goal", headers=owner,
                                            json={"goal_minutes": new_goal}), 200)
                assert response.json()["goal_minutes"] == new_goal
                denied = expect(db.patch(path, params=params, headers={**other, "Prefer": "return=representation"},
                                         json={"weekly_goal_minutes": initial_goal}), 200)
                assert denied.json() == []
                assert expect(db.get(path, params=params, headers=owner), 200).json() == [
                    {"weekly_goal_minutes": new_goal},
                ]
            finally:
                expect(api.patch("/api/practice/weekly-goal", headers=owner,
                                 json={"goal_minutes": initial_goal}), 200)


def test_concurrent_users_keep_transcripts_isolated(project):
    settings, db, accounts = project
    transport = IntegrationTransport(db.base_url, [], overlap_turns=True)
    sessions = []
    try:
        with TestClient(create_app(settings, auth_transport=transport)) as api:
            for _, headers in accounts:
                created = expect(api.post("/api/live-sessions", headers=headers,
                                          json={"scenario_id": str(CAFE_ID)}), 201)
                session_id = created.json()["id"]
                sessions.append((session_id, headers))
                expect(api.post(f"/api/live-sessions/{session_id}/ready", headers=headers), 204)

            def save_turn(session):
                session_id, headers = session
                turn = {"id": str(uuid4()), "sequence": 0, "role": "user", "content": f"Hola {session_id}"}
                expect(api.post(f"/api/live-sessions/{session_id}/turns", headers=headers, json=turn), 204)
                return turn

            with ThreadPoolExecutor(max_workers=2) as pool:
                turns = list(pool.map(save_turn, sessions))

            for index, ((session_id, owner), turn) in enumerate(zip(sessions, turns, strict=True)):
                _, other = sessions[1 - index]
                live = f"/api/live-sessions/{session_id}"
                transcript = expect(api.get(live, headers=owner), 200).json()["turns"]
                assert transcript == [{k: v for k, v in turn.items() if k != "sequence"} | {"partial": False}]
                expect(api.get(live, headers=other), 404)

                path = "/rest/v1/session_messages"
                params = {"id": f"eq.{turn['id']}", "select": "content"}
                new_content = "Buenos días"
                denied_update = expect(db.patch(path, params=params, headers={**other, "Prefer": "return=representation"},
                                                json={"content": new_content}), 200)
                denied_delete = expect(db.delete(path, params=params,
                                                 headers={**other, "Prefer": "return=representation"}), 200)
                assert denied_update.json() == denied_delete.json() == []
                assert expect(db.get(path, params=params, headers=owner), 200).json() == [{"content": turn["content"]}]

                updated = expect(db.patch(path, params=params, headers={**owner, "Prefer": "return=representation"},
                                          json={"content": new_content}), 200)
                assert updated.json() == [{"content": new_content}]
                deleted = expect(db.delete(path, params=params, headers={**owner, "Prefer": "return=representation"}), 200)
                assert deleted.json() == [{"content": new_content}]
                assert expect(api.get(live, headers=owner), 200).json()["turns"] == []
    finally:
        for session_id, headers in sessions:
            expect(db.delete("/rest/v1/sessions", params={"id": f"eq.{session_id}"}, headers=headers), 204)


def test_concurrent_session_completions_add_both_awards(project):
    _, db, ((owner_id, owner), _) = project
    profile_path = "/rest/v1/profiles"
    sessions_path = "/rest/v1/sessions"
    initial_xp = expect(db.get(profile_path, params={"id": f"eq.{owner_id}"}, headers=owner),
                        200).json()[0]["total_xp"]
    session_ids = []
    try:
        for _ in range(2):
            session, = expect(db.post(sessions_path, headers={**owner, "Prefer": "return=representation"},
                                      json={"scenario_id": str(CAFE_ID), "status": "active"}), 201).json()
            session_ids.append(session["id"])
            expect(db.post("/rest/v1/session_messages", headers=owner, json=[
                {"session_id": session["id"], "role": "user", "content": text}
                for text in ("Buenos días", "Quisiera el menú")
            ]), 201)

        def finish(session_id):
            expect(db.post("/rest/v1/rpc/finish_live_session", headers=owner, json={
                "p_session_id": session_id, "p_status": "completed", "p_duration_seconds": 20,
            }), 204)

        with ThreadPoolExecutor(max_workers=3) as pool:
            list(pool.map(finish, [*session_ids, session_ids[0]]))

        profile, = expect(db.get(profile_path, params={"id": f"eq.{owner_id}"}, headers=owner), 200).json()
        assert profile["total_xp"] == initial_xp + 60
        sessions = expect(db.get(sessions_path, params={"id": f"in.({','.join(session_ids)})"},
                                 headers=owner), 200).json()
        assert sorted(session["xp_total_after"] for session in sessions) == [initial_xp + 30, initial_xp + 60]
    finally:
        for session_id in session_ids:
            expect(db.delete(sessions_path, params={"id": f"eq.{session_id}"}, headers=owner), 204)
