# 40 — How to hand everything to Gemini AI Studio

## What you have (three payloads)
1. **Docs + audit + fixtures** (small, upload first):
   `30_*.md` … `39_*.md`, `_audit/*.json`, `mirror/capture/manifest.json`
   + sample fixture bodies, `brands.json`.
2. **Backend** (this packet's `backend_viperpro/`, ~1,627 files):
   Laravel 10 backend-only extraction of recommended viperpro
   (app/config/database/routes/lang/tests + Filament/email views).
   No frontend, no vendor/node_modules — `composer install` restores deps.
   `.env` excluded; `.env.example` secrets blanked.
3. **Frontend artifact** (`../mirror/`): the real Angular 21 bundle + CSS
   + assets + rt shell. Large — zip it; if AI Studio refuses the size,
   upload in parts (docs/audit first, then `mirror/site/rt` +
   `mirror/site/cdn/.../dp/h5` chunks, then assets).

## Upload order in AI Studio
1. Paste `36_GEMINI_MASTER_PROMPT.txt` as the first message.
2. Attach payload 1 (docs 30–39 + _audit). Tell Gemini: "backend base is
   payload 2 (`backend_viperpro`); adapt it to the bt/v1 contract in
   doc 32 per doc 35 phases; frontend must regenerate the Angular 21
   architecture from the mirror, brand-swappable per doc 34."
3. Attach payload 2 zip. Gemini keeps controllers/models/Filament,
   replaces the Vue shell with the Angular frontend, and builds the
   missing pieces listed in doc 39 (bt envelope/routes, BD gateways:
   AutoPay cash-out + TunePay Login/QR/OTC, BD provider drivers,
   bonus-wallet/turnover rules).
4. Attach payload 3 zip (mirror) as the frontend ground truth.
5. Per new brand: paste only the brand packet from doc 39
   (logo files + primary color + domain + payment list). One prompt →
   tokens/assets/siteSetting swap via `mirror/brand.js`, zero UI changes.

## Target project layout Gemini must produce
```
project/
  frontend/            # Angular 21.2.9 standalone + SSR + PWA (from mirror)
    src/app/...        # 26 mcd-* components (doc 33), routes (doc 32/38)
    src/assets/brand/  # logo/favicon/pwa icons per brand
  backend/             # backend_viperpro adapted to /api/bt/v1 contract
    app/ config/ database/ routes/   # Filament admin kept
  brand.config.json    # per-brand packet (doc 39)
```

## Verification after Gemini builds
Run doc 37 gates end-to-end (integrity, diag guest + logged-in,
route tour incl. provider tabs, register flow, deposit flow), then
`brand.js check` for the new brand. Any red gate = send back with the
failing gate name — docs 30–39 are the reference, not Gemini's opinion.
