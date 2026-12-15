# 39 — Backend Analysis: 7 local projects vs our Angular 21 frontend

Read-only inventory (2026-12-13). No source folder was modified.
Frontend target = the mirrored DarazPlay app: Angular 21.2.9 + SSR + PWA,
API contract `/api/bt/v1` + `/api/bt/v2_1` (doc 32), JWT Bearer auth,
modules: auth (login/register/OTP/Turnstile), wallet (3rd-party deposit,
local-bank, crypto, withdrawal, referral transfer), transactions +
betting records, inbox, promotions + bonus wallet, missions, daily streak,
real-time bonus, free spin/tickets, vouchers, VIP levels/points/history/
exchange, referral/affiliate, turnover tracking, provider games
(vendors/categories/search/favorites/jackpot/launch), winner board,
multi-currency + bn/en, site settings.

## Inventory (measured)

| # | Project | Stack | Frontend | API surface | Migrations / Models | BD payments | Game providers |
|---|---------|-------|----------|-------------|--------------------|-------------|----------------|
| R | **viperpro (recommended, Laragon backup)** | Laravel ^10.10, PHP ^8.1, Filament admin, nwidart modules, Sanctum + **tymon/jwt-auth** | Vue 3 + Vite (admin/landing only) | Grouped routes: auth, profile (wallet/vip/affiliates/likes/favorites/recents), wallet deposit/withdraw, missions, categories, **games**, search, settings (banners/bonus/currency), spin, provider callbacks (vibra/venix/salsa/kagaming), gateways (stripe/sharkpay/digitopay) | 68 migrations, 42 models (Mission/MissionUser, Spin, Vip, Affiliate/SubAffiliate, SystemWallet, Transaction, Deposit, Order, Provider/Game/Category, Banner, Currency) | none (BR gateways: SuitPay/DigitoPay/SharkPay) | Vibra/Slotegrator/Salsa/KA Gaming (aggregator pattern + `generate_game_url.php`) |
| 4/5 | ViperPro_1.0casinos + ViperPro_Casino (`codigo fonte`) | Same base as R (stock copy) | Same Vue 3 | Same grouped API | 51 migrations, 39 models | none | same |
| 2 | goldsvet-script-11.5 | Laravel 8, PHP ^7.2, JWT, Blade monolith | Blade (web routes 314) | api.php only 84 routes | — (dump-based) | none found | Pragmatic-heavy templates, CQ9 mentions |
| 6 | Архив/golden-x-main | Laravel ^7.29, PHP 7.2/8.0, Laravel Mix | Blade + Vue 2 snippets | web 179 / api 1 | 1 migration (SQL dump driven) | none | minimal |
| 1 | ALMAZ | Vue 2.6 frontend fragment only (11 code files) | Vue 2 | none | — | — | — |
| 3 | hoe | Raw PHP (`html/` + `hoe.sql`) | legacy PHP pages | none | — | — | — |

## Module match vs our bt/v1 surface (project R)
Present and reusable: JWT auth + verification controller, wallet
deposit/withdraw controllers, profile + VIP + favorites/likes/recents,
affiliate (history/withdraw/sub-affiliate), missions (+user progress),
settings + currency + banners + bonus, categories/games/search,
spin (free-spin analog), system wallet + transactions + reports,
provider callback drivers, Filament admin (spatie roles/permissions).

Missing everywhere (must be built new, regardless of base):
1. **API contract layer** — bt/v1 envelope (`status "000000"` + messageKey),
   status codes (MUST_BE_LOGIN, TOKEN_INACTIVE…), `isLogin` query variants,
   `getIntercomInfo` injection, PWA cache keys. Controllers exist; routes
   and response shapes must be re-cut to doc 32.
2. **BD payment gateways** — AutoPay cash-out (bKash/Nagad/Rocket/UPay
   agent-mask flow), TunePay Login/QR/OTC. Captured live behavior is in
   the demo (serve.js `deposit3rdParty` synth + mirrored gateway) — build
   real drivers: order create → gateway redirect → callback verify →
   wallet credit; agent-number masking; 20-min expiry/cancel.
3. **BD game providers** — JILI/PG/FC/PP/JDB/MG/SPRIBE/CQ9… drivers behind
   the existing Provider pattern (Vibra/Salsa/Slotegrator show the shape);
   launch must return `data.gameUrl` (+ trial variant).
4. Bonus-wallet / turnover / daily-streak / real-time-bonus / voucher /
   ticket mechanics per doc 32 (models partially present: Mission, Spin,
   SystemWallet — rules engine to finish).
5. Winner board + jackpot aggregation endpoints.

## Verdict
**Base = recommended viperpro (Laragon backup).** It is the only candidate
on a supported stack (Laravel 10/PHP 8.1) with JWT auth, grouped API
controllers covering most of our module surface, provider/gateway driver
patterns, Filament admin, and the owner's own BD-oriented updates
(+17 migrations, +custom models vs stock). Stock ViperPro folders (4/5)
are the same lineage minus those updates — use R, keep 4/5 as pristine
reference. goldsvet (Laravel 8/PHP 7.2, Blade-entangled frontend) and
golden-x (Laravel 7) would cost a framework upgrade before any feature
work; ALMAZ/hoe are fragments/legacy. The Angular frontend replaces R's
Vue admin-shell pages; keep Filament for back-office.

## White-label brand generation (Gemini prompt addendum)
Screenshots prove one engine, many skins (DarazPlay, SuperBaji, JeetWin,
JeetWay, KV8, JeetBangla, Khelaghor — identical DOM, different tokens).
Give Gemini (docs 30–38 attached) ONE brand packet per new brand:

```jsonc
{
  "brand": "NewBrand",
  "domain": "newbrand.example",
  "siteName": { "bn": "নিউব্র্যান্ড", "en": "NewBrand" },
  "logoLight": "assets/brand/logo-light.svg",
  "logoDark": "assets/brand/logo-dark.svg",
  "favicon": "assets/brand/favicon.ico",
  "pwaIcons": { "192": "awp/<id>/PWAicon-192px.png", "512": "awp/<id>/PWAicon-512px.png" },
  "primaryColor": "#147b44",          // sampled from logo/brand brief
  "cdnPrefix": "https://img.<brand-cdn>",
  "currencyTypeId": 8, "languageTypeId": 8,
  "enabledPayments": ["bkash", "nagad", "rocket", "upay", "tunepay"],
  "csLinks": { "telegram": "...", "whatsapp": "...", "facebook": "..." }
}
```

Instruction to Gemini: derive the 32 CSS primitives from `primaryColor`
(dark theme via HSL-lightness-only derivation — never RGB-invert, never
flip `--black-100`/`--white-100`), emit `brands.json` entry +
`brand.js css` output, copy logo/banner assets, set siteSetting payload
(domain/currency/lang/social), rebuild PWA icons — zero component or
route changes. Verify with `brand.js check` (doc 37 gates).
