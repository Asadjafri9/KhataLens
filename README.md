# KhataLens

KhataLens turns handwritten shop ledgers into a private digital khata. The application uses Next.js App Router and TypeScript, Supabase Auth and Postgres, and server-side AI routes for OCR and ledger questions.

## Requirements

- Node.js 20 or newer
- A Supabase project
- An OpenRouter API key for AI chat and image extraction

## Local setup

```sh
npm install
cp .env.example .env.local
```

Fill `.env.local` with the URL and publishable key from Supabase. Keep secret provider keys server-only; never use a `NEXT_PUBLIC_` prefix for them.

```env
NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
NEXT_PUBLIC_APP_URL=http://localhost:3000
OPENROUTER_API_KEY=<openrouter-api-key>
```

Apply the database schema to the linked project:

```sh
npx supabase link --project-ref <project-ref>
npx supabase db push
```

Start the development server:

```sh
npm run dev
```

## Deploy on Vercel

Import the repository as a Next.js project with the repository root as the project root. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_APP_URL`, and `OPENROUTER_API_KEY` to the Vercel project. `NEXT_PUBLIC_APP_URL` should be the production URL. Apply migrations to the intended Supabase project before inviting users.

The ledger API uses authenticated Supabase sessions and row-level security. The service-role key is not needed by this app and must not be exposed to the browser.

## Main routes

- `/` — marketing page
- `/login` — email/password and OAuth sign-in
- `/dashboard` — protected ledger dashboard
- `/customer`, `/import-sheet`, `/analytics`, `/chat-bot` — protected ledger features
- `/api/*` — authenticated ledger operations and server-side AI endpoints

The old `api.py` and `khata_ocr.py` files are retained as historical scripts; the deployed application does not run a Python backend.
