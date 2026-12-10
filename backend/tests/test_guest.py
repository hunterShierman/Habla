import json
from uuid import uuid4

import httpx
from fastapi.testclient import TestClient

from app.feedback import insufficient_feedback
from app.main import create_app
from app.settings import Settings


def test_guest_routes_are_disabled_by_default():
    with TestClient(create_app(Settings(_env_file=None))) as client:
        assert client.get("/api/guest/scenarios").status_code == 404


def test_guest_session_receipt_and_provider_quota_without_supabase():
    quota_exhausted = False
    invalid_evidence = False

    def provider(request: httpx.Request) -> httpx.Response:
        assert request.headers["x-goog-api-key"] == "demo-key"
        if quota_exhausted:
            return httpx.Response(429, headers={"Retry-After": "60"})
        if request.url.path.endswith(":generateContent"):
            report = insufficient_feedback().model_dump()
            if invalid_evidence:
                report["strength"] = {
                    "dimension": "grammar", "turn_id": "unknown", "quote": "invented", "explanation": "Clear",
                }
            return httpx.Response(200, json={"candidates": [{
                "finishReason": "STOP",
                "content": {"parts": [{"text": json.dumps(report)}]},
            }]})
        assert request.url.path == "/v1beta/auth_tokens"
        return httpx.Response(200, json={"name": "auth_tokens/ephemeral"})

    settings = Settings(
        _env_file=None, guest_mode=True,
        guest_signing_key="t" * 32, gemini_api_key="demo-key",
    )
    with TestClient(create_app(settings, auth_transport=httpx.MockTransport(provider))) as client:
        assert client.get("/api/me").status_code == 404
        scene = client.get("/api/guest/scenarios").json()[0]
        response = client.post("/api/guest/sessions", json={"scenario_id": scene["id"]})
        assert response.status_code == 200
        session = response.json()
        assert session["token"] == "auth_tokens/ephemeral"

        body = {"receipt": session["receipt"], "turns": []}
        feedback = client.post(f"/api/guest/sessions/{session['id']}/feedback", json=body)
        assert feedback.status_code == 200
        assert feedback.json()["status"] == "insufficient_evidence"
        assert client.post(f"/api/guest/sessions/{uuid4()}/feedback", json=body).status_code == 404
        body["turns"] = [{"id": str(uuid4()), "role": "user", "sequence": 0, "content": "Hola."}]
        assert client.post(f"/api/guest/sessions/{session['id']}/feedback", json=body).status_code == 200
        invalid_evidence = True
        rejected = client.post(f"/api/guest/sessions/{session['id']}/feedback", json=body)
        assert rejected.status_code == 503
        assert rejected.json()["detail"] == "Feedback could not be generated. Try again."

        quota_exhausted = True
        limited = client.post("/api/guest/sessions", json={"scenario_id": scene["id"]})
        assert limited.status_code == 429
        assert limited.headers["Retry-After"] == "60"
        assert "at capacity" in limited.json()["detail"]
        assert client.post(f"/api/guest/sessions/{session['id']}/feedback", json=body).status_code == 429
