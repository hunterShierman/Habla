"""Check the live session API contract without provider credentials."""

import json
from datetime import UTC, datetime
from uuid import UUID

import httpx
import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.scenarios import CAFE_ID, CANTINA_ID, MEDELLIN_RENTAL_ID, OAXACA_MARKET_ID, SCENARIOS
from app.settings import Settings

OWNER = "00000000-0000-4000-8000-000000000001"
OTHER = "00000000-0000-4000-8000-000000000002"
SESSION = "00000000-0000-4000-8000-000000000003"
TURN = "00000000-0000-4000-8000-000000000004"


def test_storage_failure_keeps_bearer_token_private(caplog):
    token = "private-test-bearer-token"
    calls = []

    def upstream(request: httpx.Request):
        path = request.url.path
        calls.append(path)
        assert request.headers["Authorization"] == f"Bearer {token}"
        assert request.headers["apikey"] == "publishable"
        if path == "/auth/v1/user":
            return httpx.Response(200, json={"id": OWNER})
        assert path == "/rest/v1/scenarios"
        return httpx.Response(503, text=f"Upstream diagnostic containing {token}")

    settings = Settings(
        _env_file=None, supabase_url="https://supabase.test", supabase_publishable_key="publishable",
    )
    app = create_app(settings, auth_transport=httpx.MockTransport(upstream))
    with caplog.at_level("DEBUG"), TestClient(app) as client:
        response = client.get("/api/live-sessions/scenarios", headers={"Authorization": f"Bearer {token}"})

    assert calls == ["/auth/v1/user", "/rest/v1/scenarios"]
    assert response.status_code == 503
    assert response.json() == {"detail": "Session storage is unavailable."}
    assert token not in str(response.headers)
    assert token not in caplog.text
    assert "error_type=StorageUnavailable" in caplog.text


@pytest.mark.parametrize(("failure", "detail", "retry_after"), [
    ("rate limit", "Voice practice is busy. Wait a moment and try again.", "15"),
    ("outage", "Voice practice is temporarily unavailable. Try again.", None),
    ("timeout", "Voice practice took too long. Try again.", None),
    ("malformed", "Voice practice returned an unexpected response. Try again.", None),
])
def test_provider_failure_does_not_create_voice_session(failure, detail, retry_after, caplog):
    def upstream(request: httpx.Request):
        path = request.url.path
        if path == "/auth/v1/user":
            return httpx.Response(200, json={"id": OWNER})
        if path == "/rest/v1/scenarios":
            return httpx.Response(200, json=[{"id": str(CAFE_ID)}])
        if path == "/rest/v1/profiles":
            return httpx.Response(200, json=[{"id": OWNER}])
        assert path == "/v1beta/auth_tokens"
        if failure == "timeout":
            raise httpx.ReadTimeout("provider diagnostic", request=request)
        if failure == "malformed":
            return httpx.Response(200, json={"name": None, "internal": "provider diagnostic"})
        if failure == "rate limit":
            return httpx.Response(429, headers={"Retry-After": "15"}, text="provider diagnostic")
        return httpx.Response(503, headers={"Retry-After": "provider diagnostic"})

    settings = Settings(
        _env_file=None, supabase_url="https://supabase.test",
        supabase_publishable_key="publishable", gemini_api_key="test-key",
    )
    app = create_app(settings, auth_transport=httpx.MockTransport(upstream))
    with TestClient(app) as client:
        response = client.post(
            "/api/live-sessions", headers={"Authorization": "Bearer owner"},
            json={"scenario_id": str(CAFE_ID)},
        )
    assert response.status_code == 503
    assert response.json() == {"detail": detail}
    assert response.headers.get("Retry-After") == retry_after
    expected_log = {
        "rate limit": "upstream_status=429",
        "outage": "upstream_status=503",
        "timeout": "error_type=ReadTimeout",
        "malformed": "Gemini response missing live token",
    }
    assert expected_log[failure] in caplog.text
    assert "provider diagnostic" not in caplog.text
    assert "test-key" not in caplog.text


@pytest.mark.parametrize(("scenario_id", "voice", "spanish_variety"), [
    (CAFE_ID, "Kore", "Use everyday Spanish from Spain"),
    (CANTINA_ID, "Charon", "Use everyday Mexican Spanish"),
    (OAXACA_MARKET_ID, "Aoede", "Use everyday Mexican Spanish"),
    (MEDELLIN_RENTAL_ID, "Achird", "Use everyday Colombian Spanish"),
    (UUID("4587a72c-5858-4941-8648-7726fae1997b"), "Kore", "Use everyday Spanish from Spain"),
    (UUID("b8f727ea-f9eb-4995-9acd-8e0233c87179"), "Charon", "Use everyday Spanish from Spain"),
    (UUID("f700664e-f480-4dc7-97b0-d367664a19a4"), "Aoede", "Use everyday Spanish from Spain"),
    (UUID("e4a36353-b967-4072-83e1-ea2965412234"), "Achird", "Use everyday Mexican Spanish"),
    (UUID("2ff13b40-b26c-4682-b3bf-13c7976e8fd8"), "Charon", "Use everyday Mexican Spanish"),
    (UUID("a9689b6c-5e85-4622-8099-1fe6f21d3a25"), "Achird", "Use everyday Mexican Spanish"),
    (UUID("3c3e98e8-74a6-4ba1-a977-000ab837eb64"), "Kore", "Use everyday Rioplatense Spanish"),
    (UUID("cccc02aa-d048-4550-91c9-c84bfbac8208"), "Charon", "Use everyday Rioplatense Spanish"),
    (UUID("9a14c8ba-1ebe-4ef6-b690-628a24e4a956"), "Aoede", "Use everyday Colombian Spanish"),
    (UUID("04ec162f-654f-4f66-9fb3-d588e221ddd6"), "Achird", "Use everyday Colombian Spanish"),
    (UUID("8723cc31-29ea-42a5-8f55-fc93dcdd6db1"), "Aoede", "Use everyday Spanish from Spain"),
    (UUID("5147fd2e-e4af-4a3c-8b43-a2be7c60e48f"), "Kore", "Use everyday Colombian Spanish"),
])
def test_live_session_start_finish_and_owner_scope(scenario_id, voice, spanish_variety):
    session = {}
    turns = {}
    scene = SCENARIOS[str(scenario_id)]
    scenario_active = True

    def upstream(request: httpx.Request):
        path = request.url.path
        auth = request.headers.get("Authorization")
        if path == "/auth/v1/user":
            return httpx.Response(200, json={"id": OWNER if auth == "Bearer owner" else OTHER})
        if path == "/v1beta/auth_tokens":
            assert auth is None
            assert request.headers["x-goog-api-key"] == "test-key"
            body = json.loads(request.content)
            assert body["uses"] == 1
            setup = body["bidiGenerateContentSetup"]
            speech = setup["generationConfig"]["speechConfig"]
            assert speech["languageCode"] == "es"
            assert speech["voiceConfig"]["prebuiltVoiceConfig"]["voiceName"] == voice
            prompt = setup["systemInstruction"]["parts"][0]["text"]
            assert prompt.startswith(f"# {scene.title}\n")
            assert scene.city in prompt
            assert f"Target CEFR level: {scene.cefr_level}." in prompt
            assert "## Ending the roleplay" in prompt
            assert setup["tools"][0]["functionDeclarations"][0]["name"] == "end_scenario"
            assert spanish_variety in prompt
            assert setup["inputAudioTranscription"] == setup["outputAudioTranscription"] == {}
            return httpx.Response(200, json={"name": "auth_tokens/test"})
        assert request.headers["apikey"] == "publishable"
        if path == "/rest/v1/scenarios":
            assert request.url.params["is_active"] == "eq.true"
            assert request.url.params.get("id") in (None, f"eq.{scenario_id}")
            return httpx.Response(200, json=[{"id": str(scenario_id)}] if scenario_active else [])
        if path == "/rest/v1/profiles":
            assert request.url.params["select"] == "id"
            return httpx.Response(200, json=[{"id": OWNER}])
        if path == "/rest/v1/rpc/abandon_stale_live_sessions":
            assert auth == "Bearer owner" and request.method == "POST"
            assert json.loads(request.content)["p_scenario_id"] == str(scenario_id)
            return httpx.Response(204)
        if path == "/rest/v1/rpc/finish_live_session":
            assert auth == "Bearer owner" and request.method == "POST"
            body = json.loads(request.content)
            assert body["p_session_id"] == SESSION
            assert body["p_duration_seconds"] == 20
            if session["ended_at"] is None:
                session.update(status=body["p_status"], ended_at=datetime.now(UTC).isoformat())
            return httpx.Response(204)
        if path == "/rest/v1/sessions":
            if request.method == "GET":
                assert request.url.params["user_id"] == f"eq.{OWNER if auth == 'Bearer owner' else OTHER}"
                return httpx.Response(200, json=[session] if auth == "Bearer owner" else [])
            assert auth == "Bearer owner"
            body = json.loads(request.content)
            if request.method == "POST":
                assert "user_id" not in body
                session.update(body, id=SESSION, ended_at=None, started_at=datetime.now(UTC).isoformat())
                return httpx.Response(201, json=[session])
            assert body == {"status": "active"}
            if session["ended_at"] is None:
                session.update(body)
            return httpx.Response(204)
        assert path == "/rest/v1/session_messages"
        assert auth == "Bearer owner"
        if request.method == "POST":
            assert request.headers["Prefer"] == "resolution=ignore-duplicates"
            body = json.loads(request.content)
            turns.setdefault(body["id"], body)
            return httpx.Response(201)
        return httpx.Response(200, json=list(turns.values()))

    settings = Settings(
        _env_file=None, supabase_url="https://supabase.test",
        supabase_publishable_key="publishable", gemini_api_key="test-key",
    )
    app = create_app(settings, auth_transport=httpx.MockTransport(upstream))
    owner = {"Authorization": "Bearer owner"}
    other = {"Authorization": "Bearer other"}
    path = "/api/live-sessions"
    with TestClient(app) as client:
        catalog = client.get(f"{path}/scenarios", headers=owner)
        assert catalog.status_code == 200
        entry, = catalog.json()
        assert entry["id"] == str(scenario_id)
        assert entry["cefr_level"] == scene.cefr_level
        assert entry["duration_seconds"] == scene.duration_seconds
        assert entry["background"] == scene.background
        assert entry["card_image"] == scene.card_image
        assert "prompt_filename" not in entry
        scenario_active = False
        assert client.get(f"{path}/scenarios", headers=owner).json() == []
        scenario_active = True
        result = client.post(path, headers=owner, json={"scenario_id": str(scenario_id)})
        assert result.status_code == 201
        assert result.headers["Cache-Control"] == "no-store"
        assert result.json()["duration_seconds"] == scene.duration_seconds
        assert session["status"] == "abandoned"
        path += f"/{SESSION}"
        assert client.post(f"{path}/ready", headers=owner).status_code == 204
        assert session["status"] == "active"
        turn = {"id": TURN, "role": "assistant", "content": "Hola", "partial": True, "sequence": 0}
        assert client.post(f"{path}/turns", headers=owner, json=turn).status_code == 204
        assert client.post(f"{path}/turns", headers=owner, json=turn).status_code == 204
        completion = {"status": "completed", "duration_seconds": 20}
        assert client.patch(path, headers=owner, json=completion).status_code == 204
        assert client.patch(path, headers=owner, json={**completion, "status": "abandoned"}).status_code == 204
        recap = client.get(path, headers=owner)
        assert recap.json()["status"] == "completed"
        assert recap.json()["scenario_id"] == str(scenario_id)
        assert recap.json()["scenario_title"] == scene.title
        assert len(recap.json()["turns"]) == 1
        assert recap.json()["turns"][0]["partial"] is True
        assert client.get(path, headers=other).status_code == 404
        assert client.post(f"{path}/turns", headers=other, json=turn).status_code == 404
        assert client.patch(path, headers=other, json=completion).status_code == 404
