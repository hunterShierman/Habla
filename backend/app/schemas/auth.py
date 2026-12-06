"""Authenticated identity returned by the API."""

from uuid import UUID

from pydantic import BaseModel


class AuthenticatedUser(BaseModel):
    """Verified user identity returned by Supabase Auth."""

    id: UUID
    email: str | None = None
