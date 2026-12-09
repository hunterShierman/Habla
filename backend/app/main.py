"""FastAPI application entry point."""

import logging
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

import httpx
from fastapi import APIRouter, Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.auth import get_current_user
from app.errors import (
    BackendError, Conflict, InvalidOperation, NotFound, RateLimited, StorageUnavailable,
    TrialExhausted, Unavailable,
)
from app.routes.coaching import router as coaching_router
from app.routes.guest import router as guest_router
from app.routes.live_sessions import router as live_sessions_router
from app.routes.practice import router as practice_router
from app.schemas.auth import AuthenticatedUser
from app.settings import Settings

logger = logging.getLogger(__name__)
ERROR_STATUS = {
    NotFound: 404,
    Conflict: 409,
    InvalidOperation: 422,
    TrialExhausted: 403,
    RateLimited: 429,
    Unavailable: 503,
    StorageUnavailable: 503,
}
api_router = APIRouter(
    prefix="/api",
    dependencies=[Depends(get_current_user)],
    tags=["api"],
)


def create_app(
    settings: Settings | None = None,
    *,
    auth_transport: httpx.AsyncBaseTransport | None = None,
) -> FastAPI:
    """Create the API application using validated runtime settings."""
    app_settings = settings or Settings()

    @asynccontextmanager
    async def lifespan(application: FastAPI) -> AsyncIterator[None]:
        logging.basicConfig(
            level=app_settings.log_level,
            format="%(asctime)s %(levelname)s %(name)s %(message)s",
        )
        async with httpx.AsyncClient(
            timeout=httpx.Timeout(5.0),
            transport=auth_transport,
        ) as auth_client:
            application.state.supabase_auth_client = auth_client
            yield

    app = FastAPI(
        title=app_settings.app_name,
        version="0.1.0",
        lifespan=lifespan,
    )
    app.state.settings = app_settings
    app.state.environment = app_settings.app_env
    app.add_middleware(
        CORSMiddleware,
        allow_origins=app_settings.cors_origins,
        allow_credentials=False,
        allow_methods=["GET", "POST", "PATCH"],
        allow_headers=["Authorization", "Content-Type"],
        expose_headers=["Retry-After"],
    )

    @app.get("/health", tags=["health"], summary="Check API availability")
    async def health() -> dict[str, str]:
        """Report that the API process is responsive."""
        return {"status": "ok"}

    @api_router.get("/me", response_model=AuthenticatedUser, tags=["auth"])
    async def current_user(
        user: AuthenticatedUser = Depends(get_current_user),
    ) -> AuthenticatedUser:
        """Return the identity associated with a verified Supabase token."""
        return user

    if app_settings.guest_mode:
        app.include_router(guest_router, prefix="/api")
    else:
        app.include_router(api_router)
        app.include_router(live_sessions_router, prefix="/api")
        app.include_router(coaching_router, prefix="/api")
        app.include_router(practice_router, prefix="/api")

    @app.exception_handler(BackendError)
    async def handle_backend_error(request: Request, error: BackendError) -> JSONResponse:
        status = ERROR_STATUS[type(error)]
        if status == 503:
            route = request.scope.get("route")
            logger.warning(
                "Habla API unavailable method=%s route=%s error_type=%s",
                request.method, getattr(route, "path", "unknown"), type(error).__name__,
            )
        return JSONResponse(
            status_code=status,
            content={"detail": str(error)},
            headers=error.headers,
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(
        request: Request,
        error: Exception,
    ) -> JSONResponse:
        """Log unexpected failures and return a non-sensitive error response."""
        logger.error(
            "Unhandled API error for %s %s",
            request.method,
            request.url.path,
            exc_info=(type(error), error, error.__traceback__),
        )
        return JSONResponse(
            status_code=500,
            content={"detail": "Internal server error"},
        )

    return app


app = create_app()
