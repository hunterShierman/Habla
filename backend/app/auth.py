"""Authentication dependencies for protected API routes."""

import logging
from typing import Annotated
from uuid import UUID

import httpx
from fastapi import Depends, HTTPException, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel

from app.settings import Settings

logger = logging.getLogger(__name__)
bearer_scheme = HTTPBearer(auto_error=False)


class AuthenticatedUser(BaseModel):
    """Verified user identity returned by Supabase Auth."""

    id: UUID
    email: str | None = None


def _unauthorized() -> HTTPException:
    return HTTPException(
        status_code=401,
        detail="Missing or invalid access token.",
        headers={"WWW-Authenticate": "Bearer"},
    )


async def get_current_user(
    request: Request,
    credentials: Annotated[
        HTTPAuthorizationCredentials | None,
        Depends(bearer_scheme),
    ],
) -> AuthenticatedUser:
    """Validate a bearer token with Supabase and return its user identity."""
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise _unauthorized()

    settings: Settings = request.app.state.settings
    if not settings.supabase_url or not settings.supabase_publishable_key:
        raise HTTPException(
            status_code=503,
            detail="Authentication is not configured.",
        )

    auth_client: httpx.AsyncClient | None = getattr(
        request.app.state,
        "supabase_auth_client",
        None,
    )
    if auth_client is None:
        raise HTTPException(
            status_code=503,
            detail="Authentication service is unavailable.",
        )

    try:
        response = await auth_client.get(
            f"{settings.supabase_url.rstrip('/')}/auth/v1/user",
            headers={
                "apikey": settings.supabase_publishable_key.get_secret_value(),
                "Authorization": f"Bearer {credentials.credentials}",
            },
        )
    except httpx.RequestError as error:
        logger.warning(
            "Supabase Auth request failed (%s).",
            type(error).__name__,
        )
        raise HTTPException(
            status_code=503,
            detail="Authentication service is unavailable.",
        ) from error

    if response.status_code in {400, 401, 403}:
        raise _unauthorized()

    if response.status_code == 429 or response.status_code >= 500:
        logger.error(
            "Supabase Auth returned an unavailable status (%s).",
            response.status_code,
        )
        raise HTTPException(
            status_code=503,
            detail="Authentication service is unavailable.",
        )

    if response.status_code != 200:
        logger.error(
            "Supabase Auth returned an unexpected status (%s).",
            response.status_code,
        )
        raise HTTPException(
            status_code=503,
            detail="Authentication service is unavailable.",
        )

    try:
        return AuthenticatedUser.model_validate(response.json())
    except ValueError as error:
        logger.error("Supabase Auth returned an invalid user response.")
        raise HTTPException(
            status_code=503,
            detail="Authentication service is unavailable.",
        ) from error
