# SaltWise — Generic Salt & Medicine Price Comparator

A fast, mobile-first online generic pharmacy prototype. Search branded Indian medicines, see their exact active salt composition, compare branded vs. generic prices, switch the whole cart to identical-salt generics in one click, upload a prescription for a pharmacist to verify, and place an order.

## Features

- **Smart search & salt matcher**: instant search by brand name, salt or generic name, with category filter pills and sorting. Punctuation-insensitive brand matching (`pand` → Pan-D). Searching a salt shared by several brands shows a "Salt match" insight with the price spread and the identical generic.
- **Side-by-side comparison cards**: branded MRP (struck through) vs. generic price, per-tablet cost, ₹ saved and % off, `Rx Required` and `Chronic` badges, and links to other brands with the same salt.
- **One-click demo preset**: *Load Sample Chronic Prescription (4 Meds)* fills the cart with Glycomet-GP 2, Telma 40, Rosuvas 10 and Pan-D (branded, 30-day supply).
- **Cart & savings engine**: per-item Branded ↔ Generic toggle, quantity stepper, a *Switch All to Generic* banner, and an itemised summary with Branded Total, Generic Discount, Net Payable, and monthly and annualised savings.
- **Accounts**: email + password sign-up and sign-in. Browsing and building a cart work signed out; uploading a prescription, checking out and order history need an account.
- **Prescription verification by a pharmacist**: patients upload a JPG/PNG/PDF (or the sample Rx). A pharmacist reviews it on the `/pharmacist` dashboard, ticks which medicines are on it, records the doctor's name, registration number and the prescription date, then approves or rejects with a reason. The patient's cart updates automatically and checkout unlocks only when every prescription-only item is covered.
- **Checkout**: an instant delivery check by PIN code (express next-day for metro hubs, standard, or extended for remote regions), plus contact validation and payment on delivery. The server re-prices the order from the catalogue and re-checks prescription coverage before saving it. The confirmation shows the Order ID, total saved, an order summary and a downloadable `.txt` receipt.
- **Persistence**: users, sessions, prescriptions (including the files) and orders are stored in SQLite (libSQL). The cart stays in `localStorage`, so it survives signing in.
- **Responsive**: sticky cart sidebar on desktop; bottom cart bar plus slide-over drawer on mobile.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

The database is created automatically at `./data/saltwise.db` on first request.

### Create a pharmacist account

Public sign-up only creates customers. To review prescriptions you need a pharmacist account:

```bash
npm run create-pharmacist -- --email pharmacist@example.com --name "Priya Nair" --reg "MSPC-123456" --password "Choose-a-strong-1"
```

Running it with the email of an existing account upgrades that account to pharmacist. Sign in with it and open `/pharmacist`.

### Environment variables (all optional)

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` (or `TURSO_DATABASE_URL`) | libSQL URL, e.g. `libsql://your-db.turso.io`. Defaults to the local SQLite file. |
| `DATABASE_AUTH_TOKEN` (or `TURSO_AUTH_TOKEN`) | Auth token for a hosted libSQL database. |
| `COOKIE_SECURE` | Set to `false` only if you serve a production build over plain HTTP on a host other than `localhost`. |
| `TRUSTED_ORIGINS` | Comma-separated public hosts of a proxy or tunnel (e.g. `abc.ngrok.app`) that doesn't forward its own host. Without it, sign-in and other forms are rejected as cross-site. GitHub Codespaces is detected automatically. |

See `.env.example`.

## Deploy to Vercel

Vercel has no persistent disk, so the app needs a hosted database. A free [Turso](https://turso.tech) database works.

1. On [vercel.com/new](https://vercel.com/new), import this GitHub repository and click **Deploy** (no settings needed).
2. In the project, open **Storage → Create Database → Turso** and connect it to the project. This sets `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`.
3. **Deployments → ⋯ → Redeploy** so the new variables take effect. Tables are created on the first request.
4. Create a pharmacist in the hosted database from your machine or Codespace, using the two values from **Settings → Environment Variables**:

   ```bash
   TURSO_DATABASE_URL="libsql://…" TURSO_AUTH_TOKEN="…" npm run create-pharmacist -- --email … --name … --reg … --password …
   ```

Other scripts:

```bash
npm run build          # production build (type-checks)
npm start              # serve the production build
npm run lint           # ESLint
npm run validate:data  # check medicines.json against the spec rules
npm run create-pharmacist -- --email … --name … --reg … --password …
```

## Demo walkthrough

1. Click **Load Sample Chronic Prescription (4 Meds)**. The cart shows *Save ₹1,352/month (₹16,224/year)*. Click **Switch All to Generic**: net payable drops from ₹1,800 to ₹448.
2. Click **Sign in to checkout**, create an account, and you're returned to your cart.
3. Click **Use Sample Rx** (or upload a photo of a prescription). It shows *Awaiting pharmacist review*.
4. In another browser (or a private window) sign in as the pharmacist, open `/pharmacist`, fill in the doctor's details and approve.
5. Back in the first window the cart switches to *Salt & Dosage Verified* within a few seconds. **Proceed to Checkout**, enter PIN `400001` (express delivery), and place the order.
6. View or download the order summary. Past orders are under **My Orders**.

## Security

- Passwords are hashed with scrypt (random salt per user) and compared in constant time. Unknown emails take the same time as wrong passwords.
- Sessions are random 256-bit tokens in `HttpOnly`, `SameSite=Lax` cookies (`Secure` in production). Only a SHA-256 hash of each token is stored, and signing out deletes it server-side.
- After 5 failed sign-ins an email is locked for 15 minutes.
- Every API route and server action checks the session itself; pharmacist actions also check the role. Patients can only read their own prescriptions and orders. Requests for anyone else's file get the same 404 as a file that doesn't exist.
- Uploads are identified by their file signature (JPEG/PNG/PDF magic bytes), not by name or browser MIME type, and are served with `nosniff`. Size and pending-upload limits apply.
- Orders are priced on the server from the catalogue; client-sent prices are ignored. Prescription coverage is re-checked against pharmacist approvals at order time. State-changing API calls reject cross-origin requests.
- An approval covers the same salt and strength (so the identical generic can be dispensed) for 6 months from the date on the prescription. Prescriptions older than that can't be approved.

### Not included yet

- **Email verification and password reset** need an email provider (for example Resend or SES).
- The doctor's registration number is recorded by the pharmacist but not checked automatically, because the National Medical Commission register has no public API.

## How savings are calculated

| Figure | Formula |
| --- | --- |
| Branded Total | Σ branded MRP × packs |
| Net Payable | Σ chosen price × packs |
| Generic Discount | Branded Total − Net Payable |
| Monthly savings (chronic) | (pack saving ÷ units per pack) × doses/day × 30 |
| Monthly savings (acute) | pack saving × packs, counted once |
| Annualised | chronic monthly × 12 + acute one-off savings |

Chronic medicines default to a 30-day supply (for example, a strip of 15 at one tablet a day gives 2 packs).

## Project structure

```
src/
  app/                 layout, page, global styles (Tailwind v4)
  components/          storefront UI (header, hero, search, cards)
    auth/              sign-in/up forms, session context
    cart/              cart panel, line items, Rx verification, mobile bar
    checkout/          checkout modal, confirmation, order history
    pharmacist/        prescription review form
    ui/                modal/drawer and toast primitives
  app/api/             prescriptions (upload, list, file) and orders routes
  app/actions/         server actions: sign in/up/out, prescription review
  app/login, signup, pharmacist/   pages
  server/              database, sessions, password hashing, repositories
  data/medicines.json  40 medicines across 6 categories
  hooks/               cart store bindings and account data (prescriptions, orders)
  lib/
    salt.ts            salt parsing, canonical salt keys, search & ranking
    pricing.ts         INR formatting, savings maths, cart totals
    rx.ts              prescription coverage rules (salt-level, 6-month validity)
    validation.ts      shared form validation
    storage.ts         SSR-safe localStorage store
    stores.ts          cart store and actions
    delivery.ts        PIN-code delivery SLA lookup
    order.ts           order IDs, order building, receipt text
  types/               shared TypeScript types
scripts/validate-data.mjs, scripts/create-pharmacist.ts
```

## Data

`src/data/medicines.json` holds 40 medicines: Diabetes (7), Cardiac & BP (12), Gastro (7), Antibiotics (6), Thyroid (4) and Allergy (4). Every generic is priced 50–80% below the branded MRP. Brands that share an identical salt (for example Telma 40 / Telmikind 40, Pan 40 / Pantocid 40, Augmentin 625 Duo / Moxikind-CV 625) map to the same generic.

> **Disclaimer:** Prices are indicative and may differ from current market prices. No online payment is taken. Generic substitution should always be done with a doctor's or pharmacist's advice.

## Tech stack

Next.js 16 (App Router, Server Actions, Cache Components, TypeScript), SQLite via libSQL, Tailwind CSS v4 and Lucide React icons.
