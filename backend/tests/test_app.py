import json
import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import date, timedelta
from uuid import uuid4

import httpx
import pytest
from fastapi import FastAPI
from pydantic import ValidationError

from app.main import create_app
from app.settings import Settings


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@asynccontextmanager
async def api_client(app: FastAPI) -> AsyncIterator[httpx.AsyncClient]:
    async with app.router.lifespan_context(app):
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app),
            base_url="http://test",
        ) as client:
            yield client


def configured_settings() -> Settings:
    return Settings(
        _env_file=None,
        supabase_url="https://project.supabase.co",
        supabase_publishable_key="test-publishable-key",
    )


@pytest.mark.anyio
async def test_weekly_practice_uses_the_signed_in_users_database_session() -> None:
    monday = date(2026, 11, 30)
    summary = {
        "today": "2026-12-05", "time_zone": "America/Toronto", "goal_seconds": 1800,
        "days": [{"date": (monday + timedelta(days=i)).isoformat(),
                  "scenario_count": 0, "practice_seconds": 0} for i in range(7)],
        "this_week_seconds": 0, "last_week_seconds": 0, "current_streak": 0, "best_streak": 0,
    }
    upstream_calls = []

    def upstream(request: httpx.Request) -> httpx.Response:
        assert request.headers["Authorization"] == "Bearer learner"
        path = request.url.path
        upstream_calls.append((request.method, path))
        if path == "/auth/v1/user":
            return httpx.Response(200, json={"id": str(uuid4())})
        if path.endswith("/initialize_practice_time_zone"):
            zone = json.loads(request.content)["p_time_zone"]
            return httpx.Response(200, json=None if zone == "Invalid/Zone" else summary["time_zone"])
        if path == "/rest/v1/rpc/set_weekly_practice_goal":
            assert request.method == "POST"
            assert json.loads(request.content) == {"p_minutes": 45}
            summary["goal_seconds"] = 2700
            return httpx.Response(200, json=45)
        assert path == "/rest/v1/rpc/read_weekly_practice"
        return httpx.Response(200, json=summary)

    app = create_app(configured_settings(), auth_transport=httpx.MockTransport(upstream))
    headers = {"Authorization": "Bearer learner"}
    async with api_client(app) as client:
        assert (await client.get("/api/practice/weekly")).status_code == 401
        goal_path = "/api/practice/weekly-goal"
        assert (await client.patch(goal_path, json={"goal_minutes": 45})).status_code == 401
        assert not upstream_calls
        for invalid_goal in (0, 1441, 1.5, True, "45"):
            response = await client.patch(goal_path, headers=headers, json={"goal_minutes": invalid_goal})
            assert response.status_code == 422
        assert all(path == "/auth/v1/user" for _, path in upstream_calls)
        for zone, status in (("Invalid/Zone", 422), ("America/Toronto", 200)):
            result = await client.patch("/api/practice/time-zone", headers=headers, json={"time_zone": zone})
            assert result.status_code == status
        response = await client.get("/api/practice/weekly", headers=headers)
        assert response.status_code == 200
        assert response.headers["cache-control"] == "no-store"
        assert response.json() == summary
        assert response.json()["goal_seconds"] == 1800

        response = await client.patch(goal_path, headers=headers, json={"goal_minutes": 45})
        assert response.status_code == 200
        assert response.json() == {"goal_minutes": 45}
        response = await client.get("/api/practice/weekly", headers=headers)
        assert response.status_code == 200
        assert response.json()["goal_seconds"] == 2700

    assert upstream_calls[-2:] == [("GET", "/auth/v1/user"), ("GET", "/rest/v1/rpc/read_weekly_practice")]


@pytest.mark.anyio
async def test_health_reports_api_availability() -> None:
    app = create_app(Settings(_env_file=None))
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://test",
    ) as client:
        response = await client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


@pytest.mark.anyio
async def test_unexpected_error_is_logged_and_does_not_leak_details(
    caplog: pytest.LogCaptureFixture,
) -> None:
    app = create_app(Settings(_env_file=None))

    @app.get("/test-error")
    async def raise_test_error() -> None:
        raise RuntimeError("sensitive internal detail")

    with caplog.at_level(logging.ERROR):
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app, raise_app_exceptions=False),
            base_url="http://test",
        ) as client:
            response = await client.get("/test-error")

    assert response.status_code == 500
    assert response.json() == {"detail": "Internal server error"}
    assert "sensitive internal detail" not in response.text
    assert "Unhandled API error" in caplog.text


@pytest.mark.anyio
async def test_cors_allows_configured_frontend_origin() -> None:
    settings = Settings(
        _env_file=None,
        cors_origins=["http://localhost:5173"],
    )
    app = create_app(settings)
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app),
        base_url="http://test",
    ) as client:
        response = await client.options(
            "/health",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "GET",
            },
        )

    assert response.status_code == 200
    assert response.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_settings_read_environment_variables(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("HABLA_APP_NAME", "Habla Test API")
    monkeypatch.setenv("HABLA_CORS_ORIGINS", '["https://app.example.com"]')

    settings = Settings(_env_file=None)

    assert settings.app_name == "Habla Test API"
    assert settings.cors_origins == ["https://app.example.com"]


@pytest.mark.anyio
@pytest.mark.parametrize(
    "authorization",
    [None, "Basic dXNlcjpwYXNz", "Bearer"],
)
async def test_current_user_rejects_missing_or_non_bearer_tokens(
    authorization: str | None,
) -> None:
    app = create_app(configured_settings())
    headers = {"Authorization": authorization} if authorization else {}

    async with api_client(app) as client:
        response = await client.get("/api/me", headers=headers)

    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"


@pytest.mark.anyio
async def test_current_user_uses_supabase_to_validate_token_and_returns_identity() -> None:
    user_id = uuid4()
    observed_headers: dict[str, str] = {}
    request_count = 0

    def auth_response(request: httpx.Request) -> httpx.Response:
        nonlocal request_count
        request_count += 1
        observed_headers["url"] = str(request.url)
        observed_headers["apikey"] = request.headers["apikey"]
        observed_headers["authorization"] = request.headers["authorization"]
        return httpx.Response(
            200,
            json={"id": str(user_id), "email": "learner@example.com"},
        )

    app = create_app(
        configured_settings(),
        auth_transport=httpx.MockTransport(auth_response),
    )

    async with api_client(app) as client:
        response = await client.get(
            "/api/me",
            headers={"Authorization": "Bearer valid-user-access-token"},
        )

    assert response.status_code == 200
    assert response.json() == {
        "id": str(user_id),
        "email": "learner@example.com",
    }
    assert observed_headers == {
        "url": "https://project.supabase.co/auth/v1/user",
        "apikey": "test-publishable-key",
        "authorization": "Bearer valid-user-access-token",
    }
    assert request_count == 1


@pytest.mark.anyio
@pytest.mark.parametrize("reason", ["invalid token", "JWT expired"])
async def test_current_user_rejects_token_supabase_does_not_accept(reason: str) -> None:
    app = create_app(
        configured_settings(),
        auth_transport=httpx.MockTransport(
            lambda _: httpx.Response(401, json={"message": reason})
        ),
    )

    async with api_client(app) as client:
        response = await client.get(
            "/api/me",
            headers={"Authorization": "Bearer invalid-user-access-token"},
        )

    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"


@pytest.mark.anyio
async def test_current_user_reports_auth_provider_outage_as_unavailable() -> None:
    app = create_app(
        configured_settings(),
        auth_transport=httpx.MockTransport(
            lambda _: httpx.Response(503, json={"message": "provider unavailable"})
        ),
    )

    async with api_client(app) as client:
        response = await client.get(
            "/api/me",
            headers={"Authorization": "Bearer user-access-token"},
        )

    assert response.status_code == 503
    assert response.json() == {"detail": "Authentication service is unavailable."}


@pytest.mark.anyio
async def test_current_user_reports_auth_network_failure_as_unavailable() -> None:
    def fail_request(_: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("private connection detail")

    app = create_app(
        configured_settings(),
        auth_transport=httpx.MockTransport(fail_request),
    )

    async with api_client(app) as client:
        response = await client.get(
            "/api/me",
            headers={"Authorization": "Bearer user-access-token"},
        )

    assert response.status_code == 503
    assert response.json() == {"detail": "Authentication service is unavailable."}
    assert "private connection detail" not in response.text


@pytest.mark.anyio
async def test_current_user_returns_unavailable_when_supabase_is_not_configured() -> None:
    app = create_app(Settings(_env_file=None))

    async with api_client(app) as client:
        response = await client.get(
            "/api/me",
            headers={"Authorization": "Bearer user-access-token"},
        )

    assert response.status_code == 503
    assert response.json() == {"detail": "Authentication is not configured."}


def test_supabase_url_and_publishable_key_must_be_configured_together() -> None:
    with pytest.raises(ValidationError):
        Settings(
            _env_file=None,
            supabase_url="https://project.supabase.co",
        )


@pytest.mark.parametrize(
    "origin",
    [
        "*",
        "http://localhost:5173/path",
        "http://localhost:5173/",
        "https://user:password@example.com",
        "https://example.com:bad-port",
        "not-an-origin",
    ],
)
def test_cors_rejects_non_origin_values(origin: str) -> None:
    with pytest.raises(ValidationError):
        Settings(_env_file=None, cors_origins=[origin])
