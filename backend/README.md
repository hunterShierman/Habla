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
Set the server-only `HABLA_SUPABASE_DEMO_SERVICE_ROLE_KEY` to your project's
Supabase secret key (`sb_secret_...`) to enable saving feedback and awarding
score bonuses, including when demo limits are disabled.

## Tests

With the development dependencies installed, run:

```powershell
python -m pytest
```

The tests cover the health response, configured CORS access, configuration
validation, protected-route authentication, and safe handling of unexpected
server errors.

### Live scenario quality tests

From `backend/` with the development dependencies installed, list all 16
normal conversation paths, run one case, or run the full suite:

```powershell
python -m evals.run_normal_paths
python -m evals.run_normal_paths --live scenario-01
python -m evals.run_normal_paths --live
```

Only `--live` uses the Gemini API. It reads `HABLA_GEMINI_API_KEY` and the
configured live model from the environment or `backend/.env`. The runner
uses the production Live setup, plays scripted learner text, and runs one
session at a time. It skips coaching feedback and writes no practice
sessions or XP.

Each run saves JSON transcripts, tool events, usage metadata, and WAV
recordings under `backend/eval-results.local/`. Open `summary.json` to find
cases flagged for review. Matching expected phrases can catch missing
details, but legitimate rewording can also trigger a flag. Listen to the
recordings to judge natural pacing, character consistency, and CEFR fit.
Browser audio playback and microphone handling are outside this test.

### Supabase integration tests

Apply all files in `supabase/migrations` in order to a dedicated test project.
Create two distinct, confirmed email/password test accounts with profiles. Set
these environment variables in the shell that runs pytest:

- `HABLA_TEST_SUPABASE_URL` and `HABLA_TEST_SUPABASE_PUBLISHABLE_KEY`
- `HABLA_TEST_SUPABASE_OWNER_EMAIL` and `HABLA_TEST_SUPABASE_OWNER_PASSWORD`
- `HABLA_TEST_SUPABASE_OTHER_EMAIL` and `HABLA_TEST_SUPABASE_OTHER_PASSWORD`
- `HABLA_TEST_SUPABASE_SERVICE_ROLE_KEY`

From `backend/`, run `python -m pytest -m supabase`. These tests sign in through
real Supabase Auth and verify session, transcript, and feedback persistence
and isolation through FastAPI and PostgREST. Gemini responses are simulated.
The tests delete the runs they create using the owner's session token. They
skip when none of the integration settings are present and fail when only
some are set.

### Public demo usage limits

Apply the demo usage migration before setting `HABLA_DEMO_USAGE_ENABLED=true`.
Enable email confirmation in the Supabase project used for the public demo.
The server-only Supabase secret key configured above also calls the quota RPCs.
Ordinary session operations, practice reads, and feedback reads use the signed-in
user's token. Existing environments can leave demo mode disabled.

Each account gets five voice starts. A credit is spent when the backend issues
a voice credential, and a failed provider request releases its reservation.
Unused reservations expire after 75 seconds. Live clients connect to Gemini
directly, so a disconnect after issuance still uses a credit. Previously
completed conversations remain eligible for feedback.

The demo allows three voice attempts and two new feedback attempts per account
in a rolling minute, plus ten new feedback attempts in a rolling day. Set
`HABLA_DEMO_DAILY_VOICE_CAP` to control site-wide voice attempts over 24 hours
(default 50). Provider attempts count toward these operational limits, including
failed calls. Cached feedback does not use quota.

### Browser signup and sign-in test

Run this test with a local Supabase stack and its Mailpit inbox. Apply Habla's
migrations to that stack. In the local Auth settings, enable email signup and
email confirmation, set the site URL to the frontend origin, and allow the
frontend's `/login` redirect. Use the default confirmation email template.

Start the frontend with `VITE_SUPABASE_URL` and
`VITE_SUPABASE_PUBLISHABLE_KEY` set to the local Supabase values. Use the
same Supabase URL in the frontend, local Auth confirmation links, and the
browser test. The auth flow uses Supabase directly.

From `backend/` with its virtual environment active, run:

```powershell
python -m pip install -e ".[dev,browser]"
python -m playwright install chromium
$env:HABLA_BROWSER_APP_URL = "http://localhost:5173"
$env:HABLA_BROWSER_SUPABASE_URL = "http://127.0.0.1:54321"
$env:HABLA_BROWSER_MAILPIT_URL = "http://127.0.0.1:54324"
python -m pytest -m browser -v
```

Use the addresses printed by your local stack if they differ. The browser
test skips unless `HABLA_BROWSER_APP_URL` is set. Each run creates a unique
account and confirmation email in the local stack.
