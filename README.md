# Habla

Habla is a Spanish practice app focused on realistic, personalized spoken
roleplay and clear language coaching. Learners choose a proficiency level,
dialect preference, and coaching style, then speak with an AI character in
context and review targeted feedback afterward.

## Product scope

The first release is focused on a complete spoken learning loop:

1. Set a CEFR level, dialect preference, and coaching mode.
2. Have a live spoken Spanish conversation in a roleplay scenario.
3. Review feedback on natural phrasing, grammar, register, and vocabulary.
4. Save useful phrases for later review.

The user-facing conversation is spoken. Text transcripts may support session
history and post-session coaching. Payments, XP and level tracking, streaks,
and other gamification are deferred until after the core spoken experience is
working well.

## Current status

The repository currently contains a React UI prototype, including a landing
page, authentication screens, dashboard, conversation screen, feedback screen,
and profile.

When Supabase isn't configured, the app uses mock profile, scenario, conversation,
and feedback data so the screens can be explored locally. The conversation and
feedback shown in this mode are demonstrations, not live AI features. The
current conversation screen does not yet capture or stream live audio.

The initial Supabase schema migration is in the repository and has been applied
to the new development project. Real-time spoken AI roleplay, generated
coaching, and persistent saved phrases are still to be built. The existing
conversation screen also contains legacy Supabase Edge Function calls that
will be replaced by the planned backend. See the project phases below.

## Planned architecture

- **Frontend (`frontend/`):** React, TypeScript, Vite, and Tailwind CSS.
- **Authentication and database:** Supabase Auth and Postgres with Row Level
  Security (RLS).
- **Custom backend (`backend/`):** FastAPI service for authenticated session APIs, AI
  orchestration, session authorization, and session persistence.
- **Supabase (`supabase/`):** Shared database migrations and security tests,
  kept at the repository root.
- **Live conversation:** The browser captures the learner's speech and plays
  the AI's spoken replies. We will evaluate speech-to-speech and speech
  recognition + language model + speech synthesis approaches before selecting
  a provider and transport.
- **Session and coaching flow:** The backend verifies the Supabase access
  token and safely authorizes the session. Provider credentials remain
  server-side; if the selected provider supports it, the browser receives a
  short-lived session credential. Session transcripts support persistence and
  a separate post-session coaching pass.

The browser authenticates with Supabase and sends the user's access token to
the API. Audio may stream directly between the browser and the AI provider or
through the backend, depending on the selected architecture. Long-lived AI
provider credentials must remain on the server and must never be exposed
through frontend environment variables.

## Development setup

Requirements: Node.js and npm.

```bash
npm --prefix frontend install
npm --prefix frontend run dev
```

Vite prints the local URL when the development server starts.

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

Use a new Supabase project for this app; the previous project is intentionally
left untouched. In the new project's SQL Editor, run
[`supabase/migrations/20261128000000_initial_schema.sql`](./supabase/migrations/20261128000000_initial_schema.sql)
to create the initial profiles, scenarios, sessions, messages, and saved
phrases schema with Row Level Security.

The migration creates a profile with CEFR level A1, balanced coaching, and no
regional dialect preference whenever a user signs up. The profile screen lets
users change their CEFR level and coaching style; dialect selection is
intentionally unavailable until the app offers reliable regional options.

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
npm --prefix frontend run dev       # Start the Vite development server
npm --prefix frontend run build     # Type-check and create a production build
npm --prefix frontend run lint      # Run ESLint
npm --prefix frontend run preview   # Preview the production build locally
```

## Project phases

1. Define the spoken MVP and retain the existing landing page.
2. Create the Supabase schema, RLS policies, profile defaults, and real auth flow.
3. Build the FastAPI service and authenticated API foundation.
4. Implement live spoken roleplay, session persistence, structured coaching,
   and saved phrases.
5. Test authorization and AI behavior, then deploy the MVP.
6. Add optional speech controls and additional retention features after the
   core learning loop.
