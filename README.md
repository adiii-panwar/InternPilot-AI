# InternPilot AI

React/Vite career exploration app with a separate local demo mode and optional Supabase accounts. Demo internship listings are fictional. Recommendations remain rule-based and use the active profile’s skills.

## Run locally

```powershell
npm install
npm run dev
npm run build
```

## Configure Supabase

1. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The client also accepts `VITE_SUPABASE_ANON_KEY` as a fallback.
2. In the Supabase SQL Editor, run `supabase/schema.sql`, then `supabase/seed.sql`.
3. Configure Supabase Auth email confirmation, the project Site URL, and redirect URLs for the local/deployed app, including `/app` and `/reset-password`.
4. Restart Vite after changing environment values.

Only a publishable/anon key belongs in this browser app. Never add a service-role or other secret key to a `VITE_` variable. The database is not connected until the SQL is run in your Supabase project and sign-in/data flows are tested there.

## Connected account features

Supabase Auth handles signup, email verification, login, persistent sessions, logout, and password reset. Account data uses RLS-protected tables for profiles/privacy, internships, saved roles, applications, friendships and requests, career activities/reactions, shared internships, notifications, and roadmap progress. Demo state remains in its existing `ip-*` LocalStorage keys and is not used as a fallback when account requests fail.

## Verification

Run `npm test` for the existing matching/filter tests and `npm run build` for the production bundle. Supabase SQL execution, email delivery/verification, RLS behavior against a live project, and multi-user workflows must be tested in the configured Supabase project before production use.
