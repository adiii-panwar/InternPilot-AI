# InternPilot AI

React/Vite career exploration app with Supabase authentication and database integration. Dashboard routes and the AI assistant require an active Supabase session. Fictional internship samples are labeled; real listings should be verified with the employer.

## Run locally

```powershell
npm.cmd install
npm.cmd run dev:vercel
```

Use `npm.cmd run dev` only for frontend-only work; it does not serve the Vercel API function.
The SPA fallback applies only to browser document requests, so Vite's JavaScript module requests and `/api/chat` are not rewritten to `index.html`.

## Configure Supabase

1. Copy `.env.example` to `.env.local` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. The client also accepts `VITE_SUPABASE_ANON_KEY` as a fallback.
2. Set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` to the same values for the serverless API. The `dev:vercel` script loads `.env.local` into the Vercel function process. Never use a Supabase service-role key.
3. Only when provisioning a new Supabase project, run `supabase/schema.sql`, then `supabase/seed.sql`. Do not rerun provisioning scripts against an already configured production project unless intended.
4. Configure Supabase Auth email confirmation, the project Site URL, and redirect URLs for the local/deployed app, including `/app` and `/reset-password`.
5. Restart the development server after changing environment values.

Only a publishable/anon key belongs in this browser app. Never add a service-role or other secret key to a `VITE_` variable. User-specific reads and writes rely on Supabase RLS.

## Configure Gemini

1. Add a valid `GEMINI_API_KEY` to `.env.local` for local work and to the Vercel project's server environment variables for deployment. Do not prefix it with `VITE_`; the key is read only by `api/chat.js`.
2. The assistant uses Google's official `@google/genai` SDK and the stable `gemini-3.5-flash-lite` model by default. `GEMINI_MODEL` may override the model on the server.
3. Run `npm.cmd run dev:vercel`, sign in with a Supabase account, open `/app/assistant`, and send a prompt. Vercel CLI serves both the Vite app and `/api/chat` locally. Link the project with `npx vercel link` if prompted.
4. The API verifies the Supabase access token, then reads the user's profile and internship records under that user's token/RLS. It never trusts a profile or internship list supplied by the browser.

The free-tier model is subject to Google's quotas and terms; profile skills, interests, field of study, academic year, and prompts are sent to Gemini to generate responses, so do not include sensitive personal information. The API applies a per-user, per-function-instance rate limit; serverless instances do not share in-memory counters.

## Connected account features

Supabase Auth handles signup, email verification, login, persistent sessions, logout, and password reset. Account data uses RLS-protected tables for profiles/privacy, internships, saved roles, applications, friendships and requests, career activities/reactions, shared internships, notifications, and roadmap progress. Account requests are not replaced with local data when they fail.

## Verification

Run `npm.cmd test` for the existing data and API validation/rate-limit tests and `npm.cmd run build` for the production bundle. To test the live assistant locally, run `npm.cmd run dev:vercel`, sign in, and send a prompt from `/app/assistant`. Supabase email delivery/verification, RLS behavior against a live project, and multi-user workflows must be tested in the configured Supabase project before production use.
