# SaltWise — Generic Salt & Medicine Price Comparator

A fast, mobile-first online generic pharmacy prototype. Search branded Indian medicines, see their exact active salt composition, compare branded vs. generic prices, switch the whole cart to identical-salt generics in one click, upload a prescription, and complete a simulated order.

## Features

- **Smart search & salt matcher**: instant search by brand name, salt or generic name, with category filter pills and sorting. Punctuation-insensitive brand matching (`pand` → Pan-D). Searching a salt shared by several brands shows a "Salt match" insight with the price spread and the identical generic.
- **Side-by-side comparison cards**: branded MRP (struck through) vs. generic price, per-tablet cost, ₹ saved and % off, `Rx Required` and `Chronic` badges, and links to other brands with the same salt.
- **One-click demo preset**: *Load Sample Chronic Prescription (4 Meds)* fills the cart with Glycomet-GP 2, Telma 40, Rosuvas 10 and Pan-D (branded, 30-day supply).
- **Cart & savings engine**: per-item Branded ↔ Generic toggle, quantity stepper, a *Switch All to Generic* banner, and an itemised summary with Branded Total, Generic Discount, Net Payable, and monthly and annualised savings.
- **Prescription upload**: drag & drop or file picker (`.jpg`, `.png`, `.pdf`, up to 10 MB) with preview, plus a *Use Sample Rx* button. Verification is simulated and ends in *Salt & Dosage Verified*. Checkout stays locked until a prescription is verified. Saved prescriptions can be reused.
- **Checkout**: an instant mock delivery check by PIN code (express next-day for metro hubs, standard, or extended for remote regions), plus contact validation and payment choice. The confirmation shows the Order ID, total saved, an order summary and a downloadable `.txt` receipt.
- **Persistence**: cart, saved prescriptions and order history live in `localStorage`. There is no backend or database, and changes sync across tabs.
- **Responsive**: sticky cart sidebar on desktop; bottom cart bar plus slide-over drawer on mobile.

## Getting started

```bash
npm install
npm run dev        # http://localhost:3000
```

Other scripts:

```bash
npm run build          # production build (type-checks)
npm start              # serve the production build
npm run lint           # ESLint
npm run validate:data  # check medicines.json against the spec rules
```

## Demo walkthrough

1. Click **Load Sample Chronic Prescription (4 Meds)**. The cart shows *Save ₹1,352/month (₹16,224/year)*.
2. Toggle one item to Generic, then click **Switch All to Generic**. Net payable drops from ₹1,800 to ₹448.
3. Click **Use Sample Rx** and wait for *Salt & Dosage Verified*.
4. **Proceed to Checkout**, enter PIN `400001` (express delivery), and place the order.
5. View or download the order summary. Past orders are under **My Orders**.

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
    cart/              cart panel, line items, Rx upload, mobile bar
    checkout/          checkout modal, confirmation, order history
    ui/                modal/drawer and toast primitives
  data/medicines.json  40 medicines across 6 categories
  hooks/useStores.ts   React bindings (useSyncExternalStore)
  lib/
    salt.ts            salt parsing, canonical salt keys, search & ranking
    pricing.ts         INR formatting, savings maths, cart totals
    storage.ts         SSR-safe localStorage store
    stores.ts          cart / prescription / order stores and actions
    delivery.ts        mock PIN-code SLA lookup
    order.ts           order IDs, order building, receipt export
  types/               shared TypeScript types
scripts/validate-data.mjs
```

## Data

`src/data/medicines.json` holds 40 medicines: Diabetes (7), Cardiac & BP (12), Gastro (7), Antibiotics (6), Thyroid (4) and Allergy (4). Every generic is priced 50–80% below the branded MRP. Brands that share an identical salt (for example Telma 40 / Telmikind 40, Pan 40 / Pantocid 40, Augmentin 625 Duo / Moxikind-CV 625) map to the same generic.

> **Disclaimer:** This is a prototype for demonstration only. Prices are indicative and may differ from current market prices. Orders, payments and prescription verification are simulated. Generic substitution should always be done with a doctor's or pharmacist's advice.

## Tech stack

Next.js 16 (App Router, TypeScript), Tailwind CSS v4 and Lucide React icons.
