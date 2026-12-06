"""Build services with repositories scoped to the current authenticated request."""

from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials

from app.auth import bearer_scheme, get_current_user
from app.repositories.feedback import FeedbackRepository
from app.repositories.postgrest import Postgrest
from app.repositories.practice import PracticeRepository
from app.repositories.sessions import SessionRepository
from app.schemas.auth import AuthenticatedUser
from app.services.coaching import CoachingService
from app.services.live_sessions import LiveSessionService
from app.services.practice import PracticeService

User = Annotated[AuthenticatedUser, Depends(get_current_user)]


def get_postgrest(
    request: Request,
    _: User,
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer_scheme)],
) -> Postgrest:
    settings = request.app.state.settings
    return Postgrest(
        request.app.state.supabase_auth_client,
        settings.supabase_url,
        settings.supabase_publishable_key.get_secret_value(),
        credentials.credentials,
    )


SupabaseRest = Annotated[Postgrest, Depends(get_postgrest)]


def get_session_repository(rest: SupabaseRest, user: User) -> SessionRepository:
    return SessionRepository(rest, user.id)


Sessions = Annotated[SessionRepository, Depends(get_session_repository)]


def get_live_session_service(request: Request, sessions: Sessions) -> LiveSessionService:
    return LiveSessionService(
        sessions, request.app.state.settings, request.app.state.supabase_auth_client,
    )


def get_coaching_service(request: Request, sessions: Sessions, rest: SupabaseRest) -> CoachingService:
    return CoachingService(
        sessions, FeedbackRepository(rest),
        request.app.state.settings, request.app.state.supabase_auth_client,
    )


def get_practice_service(rest: SupabaseRest) -> PracticeService:
    return PracticeService(PracticeRepository(rest))
