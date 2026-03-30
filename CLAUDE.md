# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # start dev server (Vite HMR)
npm run build     # tsc type-check + Vite production build
npm run lint      # ESLint
npm run preview   # serve the dist/ build locally
```

No test suite is set up yet.

## Mock Mode

When `VITE_SUPABASE_URL` is missing or set to the placeholder value, `MOCK_MODE` in `src/lib/supabase.ts` is `true`. In this state the app skips all Supabase and Edge Function calls and injects static data from `src/lib/mockData.ts`. Every page is fully navigable without a backend. Mock mode turns off automatically once real credentials are in `.env.local`.

## Architecture

**Frontend only** — React 19 + TypeScript + Tailwind v4 + shadcn/ui (built on `@base-ui/react`, NOT Radix). Hosted on Vercel. No SSR.

**Backend** — Supabase (Auth, PostgreSQL, Edge Functions). Edge Functions handle anything that must stay server-side: generating ephemeral AI tokens, triggering feedback analysis, Stripe checkout/webhooks.

**Key data flow for a conversation session:**
1. Browser calls `create-conversation-session` Edge Function → receives an ephemeral AI token
2. Browser opens a WebSocket directly to the AI API (Gemini Live or OpenAI Realtime) using that token — audio never routes through the server
3. On session end, browser sends the transcript to `generate-feedback` Edge Function → Edge Function calls a text AI API → writes `feedback` row → browser polls until the row appears

### State management

Two Zustand stores:
- `src/store/authStore.ts` — user, session, profile; populated by `src/hooks/useAuth.ts` which also sets up the Supabase `onAuthStateChange` listener
- `src/store/conversationStore.ts` — active session state (status, transcript, timer, mic)

### Routing

React Router v7, configured in `src/App.tsx`. All routes under `AppLayout` are wrapped in `ProtectedRoute`, which reads from `authStore` and redirects to `/login` when unauthenticated.

### Button-as-link pattern

shadcn's `Button` uses `@base-ui/react` and does **not** support the `asChild` prop. Use `src/components/ui/button-link.tsx` (a `Link` component styled with `buttonVariants`) wherever a button needs to navigate.

### Shared types and constants

All TypeScript types are in `src/types/index.ts`. Three constants live there that affect business logic: `FREE_TRIAL_LIMIT` (10), `XP_PER_LEVEL` (200), `SESSION_DURATION_SECONDS` (300).

### Tailwind v4

No `tailwind.config.js` — configuration is done entirely in CSS via `src/index.css`. The `@tailwindcss/vite` plugin is registered in `vite.config.ts`. shadcn design tokens are CSS custom properties under `@theme inline`.
