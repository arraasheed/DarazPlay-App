# 35 — BUILD ORDER
### The sequence that produces the same architecture in one pass

Target: Angular **21.2.9** standalone + SSR/SSG + PWA, Laravel **10** on
`/api/bt/v1`. This order is not cosmetic — each phase unblocks the next, and
each has a gate you can run in under a minute. Skipping a gate is how you end
up with a permanently masked page and no idea why.

---

## Phase 0 — workspace and the one thing that must exist first

```bash
npx @angular/cli@21 new darazplay --standalone --routing --style=scss --ssr --package-manager=npm
cd darazplay
npm i @jsverse/transloco
```

Layout:

```
src/
  theme/
    tokens.css            ← :root block, 603 custom properties (doc 33 §3)
    styles-desktop.css     ← tokens + reset + vendor overrides
    styles-mobile.css      ← same, mobile scale
  app/
    core/theme/theme.service.ts
    core/loading/loading.service.ts
    core/loading/loader-box.component.ts
    layout/desktop/{layout-desktop,left-menu,promotion-header-desktop}/
    layout/mobile/{layout-mobile,promotion-header,guest-toolbar}/
    shared/{carousel,marquee,section-title,game-item,scroll-banner,footer}/
  assets/i18n/{bn,en}.json      ← flat dotted keys, 2,330 each
  assets/images/…               ← the 9 brand files (doc 34 §4)
```

`angular.json` — the theme files **must not** be in the JS graph; they are
copied as static assets and injected at runtime:

```json
"assets": [
  "src/favicon.ico",
  { "glob": "**/*", "input": "src/assets", "output": "/assets" },
  { "glob": "styles-*.css", "input": "src/theme", "output": "/" }
]
```

Gate 0:
```bash
npm run build && ls dist/*/browser/styles-desktop.css
```

---

## Phase 1 — theme service + loader lifecycle (do not reorder this)

Implement the `#g` contract from `31_RUNTIME_MAP.md §3` exactly:

1. measure platform → `is-desktop` class + `font-size: 3.75px` (desktop) or
   `--is-desktop: 0` (mobile);
2. build `styles-${platform}.css?v=${buildId}`;
3. `setLoadingState(true)`, append `<link>`, on `onload` → `setTimeout(… false, 1000)`;
4. `onerror` → clear only the pending ref, **never** the loading state;
5. `APP_BOOTSTRAP_LISTENER` → `setLoadingState(true)`, then 3 s after the first
   `NavigationEnd`.

Plus the SSR document shell in `index.html` (this markup is in the shipped
HTML before Angular runs):

```html
<body>
  <div id="init-loader">
    <div class="loading-mask"></div>
    <div class="loader-box">
      <div class="movie-box">
        <img src="/assets/images/animation/loader.png" alt="loading" loading="eager" fetchpriority="high">
      </div>
    </div>
  </div>
  <mcd-root></mcd-root>
</body>
```

Gate 1 (this is the phase that fails most often):
```bash
# page must be interactive and unmasked 6 s after load
node -e "…"   # or the provided mirror/diag.js equivalent
```
Accept: `.loading-mask` is `null`, `<html>` carries `--is-desktop: 1`, root font
`3.75px`, `styles-desktop.css` in `document.styleSheets`.

---

## Phase 2 — desktop shell

Build in this order, checking the box table in `33_DOM_CSS_CONTRACT.md §4`
after each:

1. `mcd-layout-desktop` → `.layout-desktop__inner` grid: rail 63 px + main.
2. `mcd-left-menu` → `.left-menu.left-menu--mini`, head 63 × 60, 50 px items.
3. `mcd-promotion-header-desktop` → 1852 × 61, inner `.promotion-header-desktop__main` 1200 × 60.
4. `.layout-desktop__body` → scroller (`overflow:auto`, **not** the window).
5. `.layout-desktop__content` → `max-width: var(--layout-desktop-content-max-width, 1200px)`,
   `width: calc(100% - var(--spacing-base) * 2)`, centred.
6. `mcd-footer` inside the scroller, 541 px tall.

Gate 2: content column at x=389 / width 1200 on a 1915 px viewport; header
exactly 61 px; footer top edge at 1119 px on the home route.

---

## Phase 3 — home route content

Fixed order, fixed boxes (`33 §4.1`):

```
mcd-carousel          1200 × 342
mcd-marquee           1200 × 30    (bg #0a4a28, 13px, height 8rem, border-bottom 1px #0f5c33)
mcd-game-nav-icon-inner        449
mcd-section-title               17
.game-list            1200 × 332  → 8 cols × 143 + 7 gaps × 8 ; 4 rows × 77 + 3 gaps × 8
mcd-scroll-banner     1200 × 237
```

The game grid is a CSS grid, not flex-wrap:
`grid-template-columns: repeat(8, 143px); gap: 8px;`

Gate 3: 32 tiles on the first screen; tile = 143 × 77, radius 4 px, label
13 px/700; no horizontal overflow at 1200 px.

---

## Phase 4 — routes and code splitting

Routes, from the live route table:

```
/bd/bn                                  home
/bd/bn/promotion                        promotion categories + 10-card grid
/bd/bn/winner-board  → /leader-board     redirect (pathMatch full)
/bd/bn/app-download                     external-link route (SSR root empty by design)
```

Split each feature into its own chunk; aim for the real shape — ~140 chunks with
a shared `common` chunk: `loadChildren: () => import(...)` per route, and
`a.miniCssF = () => {}` (no lazy CSS chunks).

Gate 4: navigating promotion → home → leader-board produces zero 404s and no
layout shift in the shell; the rail and header never re-render.

---

## Phase 5 — API layer

Client service: base `/api/bt/v1`, `Content-Type: application/json` on POST,
`credentials: include`, parse the body's `status === "000000"` — never the HTTP
status (doc 32). Twelve endpoints:

```
GET  setting/getCurrencyMapping
GET  setting/getSiteSetting
GET  message/getMessageByTypes            (1.4 MB — the CMS payload)
GET  message/getSocialMedia
GET  message/getFeaturedGames
GET  provider/getWebsiteCategory          (103 KB)
GET  setting/getCustomerService
GET  setting/changeCurrencyLang           (probe; returns the 404 body)
POST message/getPromotionCategories
POST message/getPromotionListByCategories (386 KB, paged)
POST ranking/getWinnerBoard
POST setting/changeCurrencyLang
```

Gate 5: replaying fixtures locally yields the same rendered DOM on all three
routes (mirror reference: 259,181 / 182,084 / 277,333 bytes of `mcd-root`
innerHTML).

---

## Phase 6 — i18n

Transloco, `assets/i18n/{bn,en}.json`, **flat dotted keys** (`2,330` in `bn`).
Load with `?v=<buildId>`. Do not nest — the shipped files are flat and the
templates read `'ui.header.text.login' | transloco`.

Gate 6: switching language swaps every visible string, including page title and
`<html lang>`; no `{{ }}` leaks and no raw keys on screen.

---

## Phase 7 — PWA

- `ng add @angular/pwa` → manifest at `/BDT/manifest.json`,
  `theme_color` = brand `primary-500`.
- Icons at `/awp/<tenant-hash>/PWAicon-{192,512}px.png`.
- Install strip is a real component (`mcd-pwa-download`), not a banner library:
  375 × 70 desktop floating, 390 × 73 mobile, close button, 5-star row.

Gate 7: Lighthouse PWA installable; the strip appears only when
`beforeinstallprompt` fired and was not dismissed.

---

## Phase 8 — Laravel 10 backend

Route group `api/bt/v1`, controllers returning the exact envelope:

```php
return response()->json([
    'status'     => '000000',
    'message'    => __('fs.api.response.success'),
    'messageKey' => 'fs.api.response.success',
    'data'       => $data,
]);
```

`status` stays a **string**. Tenant scoping by `Host` (doc 34 §8). Cache
`getSiteSetting` and `getWebsiteCategory`. Keep `getMessageByTypes` paged or
pre-indexed by `(type, platform, currency, language)` — 1.4 MB per request is
the single biggest performance trap in this system.

Gate 8: unknown route returns HTTP 200 + `{"status":"500","error":"… not found"}`
(the client expects it); a valid call returns `status:"000000"`.

---

## Phase 9 — brand switching

Point the app at `mirror/brand.js` equivalent: 32 primitives in the registry,
theme emitted per tenant, 9 assets, i18n deck, PWA identity, tracking ids.
Gate: `brand.js check` equivalent passes contrast ≥ 4.5 on the three pairs for
every brand.

---

## Phase 10 — acceptance

Run the full checklist in `37_FIDELITY_CHECKLIST.md`. Do not declare done on a
screenshot alone — the measured boxes, the zero-404 rule, and the mask-cleared
rule are the three that catch real regressions.

---

## Time budget (why 10–15 minutes is realistic with AI Studio)

| Phase | Files | Wall clock |
|---|---|---|
| 0 workspace + tokens | 3 | 2 min |
| 1 theme + loader | 4 | 3 min |
| 2 shell | 8 | 3 min |
| 3 home sections | 8 | 3 min |
| 4 routes | 4 | 1 min |
| 5 API client | 2 | 1 min |
| 6 i18n wiring | 2 | 1 min |
| 7–9 PWA/brand | 4 | 2 min |

The constraint is not generation speed — it is that the theme/loader contract
(phase 1) must be pasted verbatim from `31_RUNTIME_MAP.md §3`. Every second
lost to a masked page is a second spent re-deriving it.
