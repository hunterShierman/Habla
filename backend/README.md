# Habla API

The FastAPI service lives here. It currently provides validated configuration,
a health endpoint, explicit CORS configuration, and generic handling for
unexpected server errors. Supabase authentication and database access are
separate follow-up tickets.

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

## Tests

With the development dependencies installed, run:

```powershell
python -m pytest
```

The tests cover the health response, configured CORS access, configuration
validation, and safe handling of unexpected server errors.
