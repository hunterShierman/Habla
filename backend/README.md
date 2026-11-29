# Habla API

The FastAPI service lives here. It currently provides validated configuration,
a health endpoint, explicit CORS configuration, Supabase token authentication,
and generic handling for unexpected server errors. Database access is a
separate follow-up ticket.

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

## Tests

With the development dependencies installed, run:

```powershell
python -m pytest
```

The tests cover the health response, configured CORS access, configuration
validation, protected-route authentication, and safe handling of unexpected
server errors.
