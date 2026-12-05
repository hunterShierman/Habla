# Habla API

## Post-session coaching

Authenticated clients can POST to `/api/sessions/{session_id}/feedback` to generate
and save an assessment, then GET the same path to retrieve it. Both operations
check session ownership. Generation currently supports closed café sessions,
including early exits, and assesses B1 using the scenario prompt and rubric.
Feedback uses a consistent neutral style independently of profile preferences.

Saved feedback is reused. Overlapping generation requests return HTTP 409 with
`Retry-After`, while provider and validation failures return HTTP 503 and allow
retry. A database lease coordinates generation across backend workers and expires
after two minutes if a worker exits. A transcript without usable learner speech
produces an insufficient-evidence assessment without contacting Gemini.

The recap UI integration is tracked in P4-3.

The FastAPI service lives here. It currently provides validated configuration,
a health endpoint, explicit CORS configuration, Supabase token authentication,
and authenticated Gemini Live sessions backed by Supabase row-level security.

## Requirements

- Python 3.12 or newer
- pip

## Local development

From the repository root, create and activate a virtual environment:

```powershell
py -3.12 -m venv backend\.venv
backend\.venv\Scripts\Activate.ps1
Set-Location backend
python -m pip install -e ".[dev]"
Copy-Item .env.example .env
python -m uvicorn app.main:app --reload
```

The API listens on `http://127.0.0.1:8000` by default. Check
`http://127.0.0.1:8000/health` for `{"status":"ok"}`. OpenAPI documentation
is available at `/docs`.

The `.env` file is optional; defaults support local development. Settings use
the `HABLA_` prefix. `HABLA_CORS_ORIGINS` is a JSON array of explicit HTTP(S)
origins, for example `["http://localhost:5173"]`. Wildcard origins, paths,
credentials, query strings, and fragments are rejected.

## Supabase authentication

Set `HABLA_SUPABASE_URL` and `HABLA_SUPABASE_PUBLISHABLE_KEY` in `backend/.env`
to enable protected routes. The API key is the Supabase publishable (or legacy
anon) key; never use a service-role key here.

Every route registered under `/api/` requires a Supabase access token in the
`Authorization: Bearer <access-token>` header. The API validates it with
Supabase Auth's `/auth/v1/user` endpoint and returns `401` for missing or
invalid tokens. If Supabase is not configured or unavailable, protected routes
return `503`; `/health` remains available without Supabase.

`GET /api/me` is a small protected example that returns only the authenticated
user's ID and email. This verifies identity; routes that read or change user
data must still enforce ownership and authorization.

## First live café session

Apply the migrations under `supabase/migrations` to the development database,
including `20261130000000_live_cafe.sql`. Set `HABLA_GEMINI_API_KEY` in the
backend's ignored `.env` file, alongside the Supabase configuration. The
optional `HABLA_GEMINI_LIVE_MODEL` defaults to `gemini-3.8-live`.

Run FastAPI on port 8000 along with the Vite dev server. Vite proxies `/api`
requests to FastAPI locally. For separate deployments, set the frontend's
`VITE_API_URL` to the public API origin and add the frontend origin to
`HABLA_CORS_ORIGINS`. Serve the frontend over HTTPS outside localhost for
microphone access.

Sign in, open **Order lunch at a café** on the dashboard, and select **Start
conversation**. React streams audio directly to Gemini using a single-use
token from FastAPI. Supabase stores the transcript and session outcome.

## Tests

With the development dependencies installed, run:

```powershell
python -m pytest
```

The tests cover the health response, configured CORS access, configuration
validation, protected-route authentication, and safe handling of unexpected
server errors.

### Supabase integration tests

Apply all files in `supabase/migrations` in order to a dedicated test project.
Create two distinct, confirmed email/password test accounts with profiles. Set
these environment variables in the shell that runs pytest:

- `HABLA_TEST_SUPABASE_URL` and `HABLA_TEST_SUPABASE_PUBLISHABLE_KEY`
- `HABLA_TEST_SUPABASE_OWNER_EMAIL` and `HABLA_TEST_SUPABASE_OWNER_PASSWORD`
- `HABLA_TEST_SUPABASE_OTHER_EMAIL` and `HABLA_TEST_SUPABASE_OTHER_PASSWORD`

From `backend/`, run `python -m pytest -m supabase`. These tests sign in through
real Supabase Auth and verify session, transcript, and feedback persistence
and isolation through FastAPI and PostgREST. Gemini responses are simulated.
The tests delete the runs they create using the owner's session token. They
skip when none of the integration settings are present and fail when only
some are set.
