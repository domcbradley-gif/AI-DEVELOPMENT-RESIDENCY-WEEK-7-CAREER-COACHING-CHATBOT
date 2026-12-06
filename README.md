# Career Coach — a Closed-RAG O*NET chatbot

A trustworthy AI career-coaching chatbot. It answers **only** from the U.S.
Department of Labor **O*NET** dataset (a "Closed RAG" system), names the
occupation behind every answer, and says "I don't have that" instead of
guessing. Built for Week 7 of the Tech Fleet AI Development Residency.

## Architecture (layered)

- **Presentation** — `app/page.tsx`, `app/components/Chat.tsx` (accessible chat UI)
- **Service layer** — `app/api/chat/route.ts` (the only place the model + data are reached; keys live here, server-side)
- **Domain** — `lib/ai/*` (grounded prompt, OpenRouter gateway), `lib/onet/retrieval.ts`
- **Data** — Supabase/Postgres (`lib/supabase.ts`, `supabase/schema.sql`)

The browser never sees the API key or the raw data: it only calls `/api/chat`.

## Setup

1. **Install**
   ```
   npm install
   ```
2. **Environment** — copy `.env.example` to `.env.local` and fill in:
   - `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` (from your Supabase project)
   - `OPENROUTER_API_KEY`, `OPENROUTER_MODEL`
3. **Database** — create a Supabase project, open the SQL editor, and run
   `supabase/schema.sql`.
4. **Data** — download the O*NET 31.0 database in **CSV** format from
   <https://www.onetcenter.org/database.html> and unzip it so the `.csv` files
   sit in `./data/db_31_0_csv/`. (BLS wages/outlook come next.)
5. **Ingest**
   ```
   npm run ingest
   ```
6. **Run**
   ```
   npm run dev
   ```
   Open <http://localhost:3000>.

The app runs before steps 2–5 are done: without data/model configured it
returns an honest "not connected yet" message instead of guessing.

## Deploy (Vercel)

Push to GitHub, import into Vercel, and set the same environment variables in
the Vercel project settings. Keys stay server-side.

## Status

Scaffold complete: layered app, accessible chat UI, service layer, grounded
prompt, placeholder retrieval, schema, and ingestion skeleton.

Next: finish the data pipeline (Job Zones, interests, BLS wages/outlook,
embeddings), add hybrid semantic retrieval, intent recognition, and the
evaluation set.
