"""Environment-backed settings for the Habla API."""

from typing import Literal
from urllib.parse import urlsplit

from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Validated runtime configuration, loaded from environment or `.env`."""

    model_config = SettingsConfigDict(
        env_prefix="HABLA_",
        env_file=".env",
        env_file_encoding="utf-8",
        env_ignore_empty=True,
        extra="ignore",
    )

    app_name: str = "Habla API"
    app_env: Literal["development", "test", "production"] = "development"
    log_level: Literal["DEBUG", "INFO", "WARNING", "ERROR"] = "INFO"
    cors_origins: list[str] = ["http://localhost:5173"]
    supabase_url: str | None = None
    supabase_publishable_key: SecretStr | None = None
    gemini_api_key: SecretStr | None = None
    gemini_live_model: str = "gemini-3.8-live"
    gemini_coach_model: str = "gemini-3.8-flash"
    guest_mode: bool = False
    guest_signing_key: SecretStr | None = None
    demo_usage_enabled: bool = False
    demo_daily_voice_cap: int = Field(default=50, ge=1)
    supabase_demo_service_role_key: SecretStr | None = None

    @model_validator(mode="after")
    def validate_supabase_configuration(self) -> "Settings":
        """Require Supabase URL and publishable key together when configured."""
        if self.guest_mode and (
            not self.guest_signing_key or len(self.guest_signing_key.get_secret_value()) < 32
        ):
            raise ValueError("Guest mode requires HABLA_GUEST_SIGNING_KEY of at least 32 characters.")
        if bool(self.supabase_url) != (self.supabase_publishable_key is not None):
            raise ValueError(
                "HABLA_SUPABASE_URL and HABLA_SUPABASE_PUBLISHABLE_KEY "
                "must be configured together."
            )
        if self.demo_usage_enabled and not (self.supabase_url and self.supabase_demo_service_role_key):
            raise ValueError("Demo usage requires Supabase and HABLA_SUPABASE_DEMO_SERVICE_ROLE_KEY.")

        if self.supabase_url:
            parsed = urlsplit(self.supabase_url)
            if (
                parsed.scheme not in {"http", "https"}
                or not parsed.hostname
                or parsed.path != ""
                or parsed.query
                or parsed.fragment
                or parsed.username
                or parsed.password
            ):
                raise ValueError(
                    "HABLA_SUPABASE_URL must be an HTTP(S) project origin."
                )
            try:
                parsed.port
            except ValueError as error:
                raise ValueError(
                    "HABLA_SUPABASE_URL must contain a valid port."
                ) from error
        return self

    @field_validator("cors_origins")
    @classmethod
    def validate_cors_origins(cls, origins: list[str]) -> list[str]:
        """Require explicit HTTP(S) origins without paths or credentials."""
        for origin in origins:
            parsed = urlsplit(origin)
            if (
                parsed.scheme not in {"http", "https"}
                or not parsed.hostname
                or parsed.path != ""
                or parsed.query
                or parsed.fragment
                or parsed.username
                or parsed.password
            ):
                raise ValueError(
                    "CORS origins must be explicit HTTP(S) origins "
                    "without paths, credentials, query strings, or fragments."
                )
            try:
                parsed.port
            except ValueError as error:
                raise ValueError("CORS origins must contain a valid port.") from error
        return origins
