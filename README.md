# Blush Spa & Aesthetics — Website and Booking System

Handover guide for the IT team taking over the system.

The system is one web application with three parts:

| Part | Address | Who uses it |
| --- | --- | --- |
| Public website and online booking | `/` | Clients |
| My Glow (client account) | `/my-glow` | Signed-in clients |
| Admin portal | `/admin` | Owners / managers |
| Front Desk portal | `/frontdesk` | Front desk staff |

Live site: **https://glowsync-phi.vercel.app** (the project's working name was "GlowSync").

---

## 1. What it is built with

| Piece | Used for | Account |
| --- | --- | --- |
| **Next.js 16** (React 19, TypeScript, Tailwind CSS 4) | The website and portals | — |
| **Vercel** | Hosting; deploys automatically on every push to `main` | Vercel project |
| **Supabase** (PostgreSQL, Auth, Storage) | Database, sign-in, uploaded photos, scheduled jobs | Supabase project `zxcgdirwkzdiufmhstau` |
| **GitHub** | Source code | `reymundylanan/reymund` |
| Google Gemini | AI assistant, review checks, report questions | Google AI Studio key |
| Gmail (app password) | Emails to clients | The spa's Gmail |
| Facebook Messenger | Booking reminders by Messenger (optional) | Meta app + the spa's Facebook Page |
| Google Cloud OAuth / Facebook Login | Client sign-in with Google or Facebook | Google Cloud project, Meta app (set up in Supabase → Authentication → Providers) |

Node.js 20 or newer is needed (developed on Node 24).

---

## 2. Taking over the accounts

The code alone is not the system: the database, sign-ins and uploaded photos live in Supabase, and the live site lives in Vercel. Move all three:

1. **GitHub** — Repository → Settings → *Transfer ownership* to your organization (or be added as an owner).
2. **Vercel** — Project → Settings → *Transfer project* to your team. The domain and settings move with it.
3. **Supabase** — Project → Settings → *Transfer project* to your organization. This keeps every client account, booking, payment and photo.

Then replace the keys that belong to the developer's personal accounts (Gemini, Gmail, Messenger, Google OAuth) with your own, and enter them in Vercel (section 3). Change the Supabase secret key after the transfer as well.

---

## 3. Settings (environment variables)

All settings are listed, with a note for each, in **`.env.example`**. The real values are handed over separately and must never be committed to Git.

- **Live site:** Vercel → Project → Settings → *Environment Variables*. Redeploy after changing one.
- **Your own computer:** copy `.env.example` to `.env.local` and fill it in.

Required to run at all: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL`.
Everything else switches on a feature (email, AI, Messenger, push notifications, Google sign-in); the site works without them, minus that feature.

---

## 4. Running it on your own computer

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with live reload |
| `npm run build` | Production build (run before every release) |
| `npm start` | Runs the production build |
| `npm test` | Unit tests (Vitest) |
| `npm run lint` | Code checks (ESLint) |

Stop `npm run dev` before running `npm run build`; the two share the `.next` folder.

---

## 5. Releasing changes

1. Make the change and run `npm test` and `npm run build`. Both must pass.
2. Commit and push to `main` on GitHub.
3. Vercel builds and publishes it automatically within a few minutes.

To undo a bad release: Vercel → Deployments → pick the previous one → *Promote to Production*.

---

## 6. Database

- **`supabase/schema.sql`** — the whole database structure at a glance.
- **`supabase/migrations/`** — every change to the database, numbered in order (`001` … `091`). All of them are applied to the live database.
- **`supabase/tests/`** — SQL checks you can run after a migration to confirm it worked.

To change the database, add the next numbered file (e.g. `091_….sql`) and run it in Supabase → *SQL Editor*. Apply it **before** deploying code that depends on it, unless the file says otherwise.

**Security:** every table has Row Level Security. Clients only see their own records; Front Desk only sees its own branch; Admin sees everything. `SUPABASE_SECRET_KEY` bypasses these rules, so it is only ever used on the server.

**Photo storage (Supabase Storage buckets):** `avatars`, `branch-gallery`, `broadcast-images`, `gcash-qr`, `payment-receipts`, `review-photos`.

---

## 7. Scheduled jobs

These run on their own:

| Job | Where it runs | What it does |
| --- | --- | --- |
| `auto-no-show` (every minute) | Supabase `pg_cron` | Marks bookings as no-show when the client never arrives |
| `client-reminders` (every 15 min) | Supabase `pg_cron` | Queues appointment reminders |
| `notify-dispatch` (every minute) | Supabase → website | Sends queued emails and push notifications |
| `messenger-reminders` / `messenger-dispatch` | Supabase → website | Messenger reminders |
| `review-evaluations` (every 5 min) | Supabase → website | AI check of new reviews and review rewards |
| `/api/cron/payment-reminders` (daily) | Vercel Cron (`vercel.json`) | Payment reminders |

The Supabase jobs call the website at addresses stored in **Supabase Vault** (Project → *Vault*): `notify_dispatch_url`, `messenger_dispatch_url`, `review_eval_url` and their matching secrets.
**If the website moves to a new domain, update these Vault entries**, or emails, reminders and review checks stop. The secrets in Vault must equal `MESSENGER_DISPATCH_SECRET` and `REVIEW_EVAL_SECRET` in Vercel.

---

## 8. Moving to the spa's own domain

1. Vercel → Project → *Domains* → add the domain and follow the DNS steps.
2. Set `NEXT_PUBLIC_SITE_URL` to the new address in Vercel and redeploy.
3. Supabase → *Authentication* → *URL Configuration*: set the Site URL, and add `https://<new-domain>/auth/callback` under Redirect URLs.
4. Google Cloud → *Credentials* → the OAuth client: add the new address under *Authorized JavaScript origins* and the Supabase callback under *Redirect URIs*.
5. Update the Supabase Vault URLs (section 7) and, if Messenger is used, the webhook in the Meta app: `https://<new-domain>/api/messenger/webhook`.

---

## 9. Staff accounts

Admin → **Users & Roles** creates and manages staff accounts (Admin, Front Desk, Specialist), resets passwords and restricts users. Staff sign in with a **username** and password; clients sign in with Google or Facebook.
Keep at least two Admin accounts with email addresses you can open, so one Admin can always reset the other's password.

---

## 10. Where things are in the code

```
src/app/            pages and API routes (Next.js App Router)
  admin/            Admin portal
  frontdesk/        Front Desk portal
  my-glow/          client account
  api/              server endpoints (bookings, payments, notifications, Messenger, cron)
  auth/             sign-in callbacks and password reset
src/components/     screens and parts of screens, grouped by area
src/lib/            business rules, database queries, helpers (with *.test.ts tests)
src/proxy.ts        runs before each page: keeps sign-ins fresh, guards /admin and /frontdesk
public/images/      photos, logo and icons
supabase/           database structure, migrations and checks
scripts/            one-off setup scripts (e.g. Messenger page setup)
```

---

## 11. Good to know

- **Time zone:** all bookings, reports and schedules use Manila time (UTC+8).
- **A device with the wrong clock** keeps getting signed out ("Request rate limit reached" or "Refresh result discarded"): sign-in sessions are checked against the device's clock. Set the device to update its time automatically.
- **Supabase's built-in email** only sends a few auth emails (password resets) per hour. For regular use, set your own SMTP in Supabase → *Authentication* → *SMTP*.
- This version of Next.js differs from older ones; its own documentation is in `node_modules/next/dist/docs/` after `npm install`.
