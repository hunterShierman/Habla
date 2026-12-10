# Habla

[Try the live Habla guest demo](https://habla-guest.vercel.app)

Habla helps learners with a foundation in Spanish practice speaking alongside
a class or independent study. Learners choose a short roleplay, speak with an
AI character, and review feedback on that conversation.

## Deploy the guest demo on Vercel

Import this repository as two Vercel projects, one with root directory
`backend/` (FastAPI) and one with root directory `frontend/` (Vite). Enable
**Include source files outside of the Root Directory** for the Vite project so
it can build with the shared coaching rubric. The guest
demo starts at the landing page. **Start speaking** opens the practice dashboard.
The current tab keeps the guest’s history, profile preferences, transcript, and
feedback. Guests get two voice starts per tab, including across refreshes.
Gemini's project quota limits total provider usage.

Set these backend environment variables, then deploy and check `/health`:

| Variable | Value |
| --- | --- |
| `HABLA_GUEST_MODE` | `true` |
| `HABLA_APP_ENV` | `production` |
| `HABLA_GUEST_SIGNING_KEY` | A random secret of at least 32 characters |
| `HABLA_GEMINI_API_KEY` | Key from the Gemini Free Tier project with billing disabled |
| `HABLA_CORS_ORIGINS` | JSON array with the frontend origin, such as `["https://habla-guest.vercel.app"]` |

Set `VITE_HABLA_GUEST_MODE=true` and `VITE_API_URL` to the backend HTTPS origin in
the frontend project. Deploy the frontend. If its actual origin differs from the
one in `HABLA_CORS_ORIGINS`, update that variable and redeploy the backend. The
Vite project includes the rewrite needed for refreshing dashboard and recap URLs.

The guest deployment uses Gemini and browser storage. Keep both guest mode flags
off to run the authenticated Supabase app. Its authentication and database setup
are described below. Before sharing the site, test microphone access, one complete
conversation, and generated feedback from a private browser window.

## Product scope

Each practice session follows three steps:

1. Choose a scenario. Its CEFR label indicates the conversation difficulty.
2. Have a live spoken Spanish conversation in a roleplay scenario.
3. Review feedback on natural phrasing, grammar, register, and vocabulary.

The user-facing conversation is spoken. Text transcripts may support session
history and post-session coaching. Payments, XP and level tracking, streaks,
and other gamification are deferred until after the core spoken experience is
working well.

## Current status

The repository currently contains a React UI prototype, including a landing
page, authentication screens, dashboard, conversation screen, feedback screen,
and profile.

When Supabase isn't configured, the app uses mock profile, scenario, conversation,
and feedback data so the screens can be explored locally.

The initial Supabase schema migration is in the repository and has been applied
to the development project. A five-minute B1 café roleplay and transcript recap
are available once the café migration and Gemini credentials are configured.
See the [backend setup](./backend/README.md#first-live-café-session).

## Planned architecture

- **Frontend (`frontend/`):** React, TypeScript, Vite, and Tailwind CSS.
- **Authentication and database:** Supabase Auth and Postgres with Row Level
  Security (RLS).
- **Custom backend (`backend/`):** FastAPI service for authenticated session APIs, AI
  orchestration, session authorization, and session persistence.
- **Supabase (`supabase/`):** Shared database migrations and security tests,
  kept at the repository root.
- **Live conversation:** The browser captures the learner's speech and plays
  Gemini's spoken replies via the Gemini Live WebSocket.
- **Session and coaching flow:** The backend verifies the Supabase access
  token and safely authorizes the session. Provider credentials remain
  server-side. The browser receives a short-lived session credential. Session
  transcripts are saved for review and a future post-session coaching pass.

### Live speech architecture decision

The five-minute B1 café roleplay uses Gemini Live for speech-to-speech. The
browser streams microphone audio and receives spoken replies over a direct
WebSocket. This keeps FastAPI out of the audio path and avoids an extra relay
hop during the conversation.

The browser sends its Supabase access token to FastAPI to start a session.
FastAPI verifies the user and mints a short-lived, single-use Gemini credential
for the browser. The long-lived Gemini API key stays on the server.

The browser sends transcript turns and session updates to the authenticated
API. Supabase Postgres stores the session status and transcript under the
learner's account, with row-level security enforcing ownership.

## Development setup

Requirements: Node.js and npm.

```bash
npm --prefix frontend install
npm --prefix frontend run dev
```

Vite prints the local URL when the development server starts.

After creating `backend/.venv` and installing the backend dependencies, run
`npm run dev:all` from the repository root to start Vite and FastAPI together.
On Windows, FastAPI opens in its own PowerShell window so backend reloads can
run in a separate console. Stop Vite with Ctrl+C in the original terminal and
close the FastAPI window when you’re done.
Press Ctrl+C to stop both.

To run the FastAPI service, follow the setup instructions in
[`backend/README.md`](./backend/README.md). It can run independently from the
frontend; its health endpoint works without Supabase, while protected API
routes require Supabase configuration. AI-provider credentials are not needed
for this scaffold.

To explore the UI without a backend, leave Supabase unconfigured. The app enters
mock mode when `VITE_SUPABASE_URL` or `VITE_SUPABASE_PUBLISHABLE_KEY` is missing or the
URL is the placeholder value.

The frontend Supabase variables, when needed, belong in
`frontend/.env.local`:

```dotenv
VITE_SUPABASE_URL=
VITE_SUPABASE_PUBLISHABLE_KEY=
```

`VITE_` variables are included in browser code. Use only the Supabase
publishable key here; never put a secret/service-role key or AI provider key in a
frontend environment variable. Database access must be protected by RLS.

## Supabase project setup

For a new Supabase project, run the SQL files in
[`supabase/migrations`](./supabase/migrations) in filename order in the SQL
Editor. For an existing project, apply only the migrations it has yet to run.

Edit playable scenario metadata in [`backend/app/scenarios.py`](./backend/app/scenarios.py)
and roleplay prompts in [`backend/system-prompts/scenarios`](./backend/system-prompts/scenarios).
The API serves catalog entries whose matching Supabase scenario rows are active.
Keep the row IDs stable so previous attempts stay linked when content changes.

Signing up creates a profile. Learners can change their weekly practice goal
in Profile. The dashboard shows their numbered practice level based on XP.

For an existing deployment, release the updated frontend before applying the
migrations that drop the retired profile preferences. Older open tabs need to reload
before saving practice preferences.

For local authentication, enable email confirmations in Supabase Auth and use
the default Confirm signup email template, which sends a confirmation link.
The app returns users to `/login` after they click it; the auth listener then
signs them in and redirects them to the dashboard. No custom SMTP or email
template is required for this flow. Configure the Password Recovery email
template to link through Supabase's `{{ .ConfirmationURL }}`. Set the Supabase
Site URL to `http://localhost:5173` and add
`http://localhost:5173/login` and `http://localhost:5173/reset-password` to the
project's allowed redirect URLs. Add the equivalent URLs for the deployed
frontend before production. Then set the project URL and publishable key in
`frontend/.env.local` as shown above. Real auth and RLS behavior must be verified
against the new project before considering Phase 1 complete.

## Available scripts

```bash
npm run dev:all                     # Start Vite and FastAPI together
npm --prefix frontend run dev       # Start the Vite development server
npm --prefix frontend run build     # Type-check and create a production build
npm --prefix frontend run lint      # Run ESLint
npm --prefix frontend run preview   # Preview the production build locally
```

## Project phases

1. Define the spoken MVP and retain the existing landing page.
2. Create the Supabase schema, RLS policies, profile defaults, and real auth flow.
3. Build the FastAPI service and authenticated API foundation.
4. Implement live spoken roleplay, session persistence, and structured coaching.
5. Test authorization and AI behavior, then deploy the MVP.
6. Add optional speech controls and additional retention features after the
   core learning loop.
