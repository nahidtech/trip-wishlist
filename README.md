# CarryList: India Trip Requests

A responsive React + Supabase site for coworkers to submit items they would like a colleague to bring from India. The traveler signs in to a private dashboard to manage requests.

## Features

- Public request form: name, department, contact, item, quantity, budget in BDT, priority, and details/link.
- No account needed to submit requests.
- Supabase PostgreSQL storage with Row Level Security (RLS).
- Traveler email/password sign-in using Supabase Auth.
- Private dashboard with search, status filters, status updates, totals, and CSV export.
- Responsive mobile cards, desktop table, and a modern landing page.
- One shared trip, preconfigured for India. No server/API framework is required.

## Technology

- React 19
- Vite 7 (development and build tooling only)
- Plain CSS (no Tailwind or Bootstrap)
- Supabase JavaScript SDK and Supabase Auth/PostgreSQL

## Quick start

### 1. Create the Supabase project

Create a project at https://supabase.com/dashboard. Wait for its database to finish provisioning.

### 2. Create tables and security policies

Open **SQL Editor** in Supabase, paste `supabase/setup.sql`, and run it. This creates:

- `public.trip_requests`: stores the requested items.
- `public.trip_admins`: grants traveler access based on Supabase Auth user ID.

Visitors receive **INSERT-only, column-restricted access**; they cannot read anybody else's request. Only verified admins can read records or update their statuses.

### 3. Create the traveler account

In Supabase, visit **Authentication > Users > Add user**. Create an email/password user for the traveler and mark the email as confirmed where appropriate.

Copy that user's UUID, open SQL Editor, then run:

```sql
insert into public.trip_admins (user_id)
values ('YOUR_TRAVELER_USER_UUID')
on conflict (user_id) do nothing;
```

To grant a second trusted traveler, create another Auth user and insert that user UUID as well. Do not allow public self-registration to bypass this step. If the Auth user's ID is not present in `trip_admins`, they cannot access requests even if they are signed in.

### 4. Connect React to Supabase

Copy `.env.example` to `.env`, and change:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_PUBLISHABLE_OR_ANON_KEY
```

Find these in Supabase **Project Settings > API Keys** (the publishable key or legacy anon key) and **Connect / Project URL**. New publishable keys commonly start with `sb_publishable_`.

**Important:** Never put a Supabase `service_role`, secret API key, or database password into a `VITE_` variable. Vite exposes these values to every website visitor. The public key is safe to expose because the SQL RLS rules protect the database.

### 5. Install and run

Requires Node.js 20.19+ (or another version supported by your installed Vite release).

```bash
npm install
npm run dev
```

Open the URL printed by Vite, typically `http://localhost:5173`.

### 6. Open the traveler dashboard

Click **Traveler dashboard** in the website navigation (or open `?view=dashboard`). Sign in with the email/password created in step 3.

### 7. Build and deploy

```bash
npm run build
```

Publish the `dist/` directory to a static hosting provider such as Vercel or Netlify. Add the two `VITE_` variables to that provider's environment settings and rebuild. Since navigation uses a query string rather than client-side routes, no special URL rewrite rule is required.

## Data flow

```text
Coworker opens website
          |
          v
Completes public request form
          |
          v
Supabase RLS allows INSERT only
          |
          v
trip_requests (status = pending)
          |
          v
Traveler signs in with Supabase Auth
          |
          v
trip_admins validates auth user ID
          |
          v
Private dashboard reads requests
          |
          v
Traveler updates status or exports CSV
```

## Status meanings

| Status | Meaning |
| --- | --- |
| Pending | New request to review |
| Purchased | Item bought on the trip |
| Not available | Traveler could not find/buy the item |
| Delivered | Item handed over to the requester |

## Security and operational notes

- RLS and table/column grants enforce access in PostgreSQL, not just in React.
- Public requesters cannot view contact numbers or private notes of other people.
- The app does **not** implement CAPTCHA, rate limiting, or spam protection. For widely shared or public deployment, add Cloudflare Turnstile verification through a trusted backend/Supabase Edge Function and apply rate limiting. Never validate CAPTCHA using a secret in React.
- Review retention requirements before collecting contact numbers. Remove outdated requests using a controlled admin-side process when no longer needed.
- CSV export includes phone numbers and notes; treat the exported file as confidential.
- Budget is optional and means the requester's approximate budget in BDT, not a confirmed purchase price.
- The form can be previewed without `.env`, but submitting requires a configured Supabase project.

## Project tree

```text
india-trip-requests/
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
├── supabase/
│   └── setup.sql
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── styles.css
    ├── components/
    │   ├── Icon.jsx
    │   ├── PublicPage.jsx
    │   ├── RequestForm.jsx
    │   ├── TravelerPortal.jsx
    │   └── TravelerDashboard.jsx
    └── lib/
        ├── supabase.js
        └── utils.js
```

## Language support

Bangla is the default language on first visit. Use the EN / Bangla control in the header to switch languages. The preference is saved locally in the browser. Hind Siliguri is loaded from Google Fonts for Bangla; existing English typography is retained. The database values and CSV export format remain unchanged. User-entered content is not automatically translated.
