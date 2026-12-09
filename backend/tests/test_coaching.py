"""Exercise coach generation, retries, persistence, and access isolation."""

import json

import httpx
import pytest
from fastapi.testclient import TestClient

from app.feedback import insufficient_feedback
from app.scenarios import CAFE_ID, CANTINA_ID, MEDELLIN_RENTAL_ID, OAXACA_MARKET_ID, SCENARIOS
from app.main import create_app
from app.settings import Settings

SESSION = "00000000-0000-4000-8000-000000000003"
OWNER = "00000000-0000-4000-8000-000000000001"
OTHER = "00000000-0000-4000-8000-000000000002"


@pytest.mark.parametrize(("scenario_id", "failure"), [
    (CAFE_ID, None), (CAFE_ID, "timeout"), (CAFE_ID, "json"), (CAFE_ID, "quote"),
    (CAFE_ID, "rate limit"), (CAFE_ID, "outage"), (CAFE_ID, "transient outage"),
    (CAFE_ID, "long retry-after"), (CAFE_ID, "incomplete"), (CAFE_ID, "demo limit"),
    (CAFE_ID, "empty"), (CANTINA_ID, None), (OAXACA_MARKET_ID, None), (MEDELLIN_RENTAL_ID, None),
])
def test_generation_retry_and_reuse(scenario_id, failure):
    scene = SCENARIOS[str(scenario_id)]
    demo_enabled = failure in {"demo limit", "transient outage"}
    server_key = "sb_secret_test" if demo_enabled else "demo-key"
    state = {"result": None, "claim": None, "calls": 0, "failure": failure}
    quota_calls = []
    status = "completed"
    payload = insufficient_feedback().model_dump()
    for dimension in payload["dimensions"].values():
        dimension.update(rating=4, evidence_turn_ids=["one"])

    def upstream(request):
        path = request.url.path
        if path == "/auth/v1/user":
            return httpx.Response(200, json={"id": OWNER if request.headers["Authorization"] == "Bearer owner" else OTHER})
        if path.endswith(":generateContent"):
            state["calls"] += 1
            body = json.loads(request.content)
            assert "responseJsonSchema" in body["generationConfig"]
            context = json.loads(body["contents"][0]["parts"][0]["text"])
            assert context["assessment_cefr_level"] == scene.cefr_level
            assert context["scenario_context"].startswith(f"# {scene.title}\n")
            assert "profile" not in context
            if state["failure"] == "timeout":
                raise httpx.ReadTimeout("timeout", request=request)
            if state["failure"] == "rate limit":
                return httpx.Response(429, headers={"Retry-After": "20"}, text="provider diagnostic")
            if state["failure"] == "outage":
                return httpx.Response(503, text="provider diagnostic")
            if state["failure"] == "transient outage" and state["calls"] == 1:
                return httpx.Response(503, text="provider diagnostic")
            if state["failure"] == "long retry-after":
                return httpx.Response(503, headers={"Retry-After": "20"})
            if state["failure"] == "incomplete":
                return httpx.Response(200, json={"candidates": [{"finishReason": "MAX_TOKENS"}]})
            output = dict(payload)
            if state["failure"] == "quote":
                output["strength"] = dict(dimension="grammar", turn_id="one", quote="invented", explanation="Clear")
            text = "bad json" if state["failure"] == "json" else json.dumps(output)
            return httpx.Response(200, json={"candidates": [{"finishReason": "STOP", "content": {"parts": [{"text": text}]}}]})
        if path.endswith("/sessions"):
            allowed = request.headers["Authorization"] == "Bearer owner"
            assert request.url.params["user_id"] == f"eq.{OWNER if allowed else OTHER}"
            session = {"id": SESSION, "scenario_id": str(scenario_id), "status": status,
                       "started_at": "2026-12-02T23:55:00Z", "ended_at": "2026-12-03T00:00:00Z"}
            if "session_feedback(result)" in request.url.params["select"]:
                session["session_feedback"] = {"result": state["result"]} if state["result"] else None
                session["xp_earned"] = 50 if status == "completed" else 0
                session["xp_total_after"] = 150 if status == "completed" else None
                session["xp_score_bonus"] = None
            return httpx.Response(200, json=[session] if allowed else [])
        if path.endswith("/session_feedback"):
            return httpx.Response(200, json=[{"result": state["result"]}])
        if path.endswith("/session_messages"):
            if failure == "empty":
                return httpx.Response(200, json=[])
            return httpx.Response(200, json=[{"id": "one", "role": "user", "content": "Un café"}])
        body = json.loads(request.content)
        if path.endswith("/reserve_demo_usage"):
            assert request.headers["apikey"] == server_key
            assert "Authorization" not in request.headers
            assert body["p_user_id"] == OWNER and body["p_operation"] == "feedback"
            quota_calls.append(body["p_operation"])
            if state["failure"] == "demo limit":
                return httpx.Response(200, json={"status": "slow_down", "retry_after": 30})
            return httpx.Response(200, json={"status": "allowed", "id": SESSION})
        if path.endswith("/claim_session_feedback"):
            if state["claim"]:
                return httpx.Response(200, json=False)
            state["claim"] = body["p_claim_id"]
            return httpx.Response(200, json=True)
        assert path.endswith("/finish_session_feedback")
        assert request.headers["apikey"] == server_key
        assert request.headers.get("Authorization") == (None if demo_enabled else "Bearer demo-key")
        assert body["p_user_id"] == OWNER
        assert body["p_claim_id"] == state["claim"]
        state.update(result=body["p_result"], claim=None)
        return httpx.Response(200, json=True)

    app = create_app(Settings(_env_file=None, supabase_url="https://supabase.test",
                             supabase_publishable_key="key", gemini_api_key="test",
                             demo_usage_enabled=demo_enabled, supabase_demo_service_role_key=server_key),
                     auth_transport=httpx.MockTransport(upstream))
    path = f"/api/sessions/{SESSION}/feedback"
    recap_path = f"/api/sessions/{SESSION}/recap"
    headers = {"Authorization": "Bearer owner"}
    with TestClient(app) as client:
        assert client.get(recap_path).status_code == 401
        assert client.get(recap_path, headers={"Authorization": "Bearer other"}).status_code == 404
        pending = client.get(recap_path, headers=headers)
        assert pending.status_code == 200
        assert pending.headers["Cache-Control"] == "no-store"
        assert pending.json()["feedback"] is None
        assert pending.json()["can_generate_feedback"] is True
        assert pending.json()["xp_earned"] == 50
        assert pending.json()["xp_total_after"] == 150
        assert state["calls"] == 0 and state["claim"] is None
        assert client.post(path).status_code == 401
        assert client.post(path, headers={"Authorization": "Bearer other"}).status_code == 404
        assert client.get(path, headers=headers).status_code == 404
        state["claim"] = "another-worker"
        competing = client.post(path, headers=headers)
        assert competing.status_code == 409
        assert competing.headers["Retry-After"] == "3"
        assert state["calls"] == 0
        state["claim"] = None
        if failure == "demo limit":
            blocked = client.post(path, headers=headers)
            assert blocked.status_code == 429 and blocked.headers["Retry-After"] == "30"
            assert state["claim"] is None and state["calls"] == 0
            assert client.get(recap_path, headers=headers).json()["can_generate_feedback"] is True
            state["failure"] = None
        expected_errors = {
            "timeout": "Feedback took too long. Try again.",
            "json": "Feedback was incomplete or unreadable. Try generating it again.",
            "quote": "Feedback could not be generated. Try again.",
            "rate limit": "Feedback is busy. Wait a moment and try again.",
            "outage": "Feedback is temporarily unavailable. Try again.",
            "long retry-after": "Feedback is temporarily unavailable. Try again.",
            "incomplete": "Feedback was incomplete or unreadable. Try generating it again.",
        }
        if failure in expected_errors:
            failed = client.post(path, headers=headers)
            assert failed.status_code == 503
            assert failed.json() == {"detail": expected_errors[failure]}
            assert failed.headers.get("Retry-After") == ("20" if failure in {"rate limit", "long retry-after"} else None)
            assert state["result"] is None and state["claim"] is None
            assert state["calls"] == (2 if failure == "outage" else 1)
            assert client.get(recap_path, headers=headers).json()["can_generate_feedback"] is True
            state["failure"] = None
        result = client.post(path, headers=headers)
        assert result.status_code == 200
        assert result.json()["overall_score"] == (None if failure == "empty" else 100)
        if failure == "empty":
            assert state["calls"] == 0
        if failure == "transient outage":
            assert state["calls"] == 2
        calls = state["calls"]
        recap = client.get(recap_path, headers=headers).json()
        assert recap["scenario_title"] == scene.title
        assert recap["feedback"] == result.json()
        assert "turns" not in recap
        assert client.post(path, headers=headers).json() == result.json()
        assert client.get(path, headers=headers).json() == result.json()
        assert state["calls"] == calls
        assert client.get(path, headers={"Authorization": "Bearer other"}).status_code == 404
        status = "abandoned"
        recap = client.get(recap_path, headers=headers).json()
        assert recap["feedback"] is None
        assert recap["can_generate_feedback"] is False
        assert client.get(path, headers=headers).status_code == 404
        assert client.post(path, headers=headers).status_code == 422
        assert state["calls"] == calls and state["claim"] is None
        assert len(quota_calls) == {"demo limit": 2, "transient outage": 1}.get(failure, 0)
