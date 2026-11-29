import logging

import httpx
import pytest
from pydantic import ValidationError

from app.main import create_app
from app.settings import Settings


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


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
