# 30 — ARTIFACT TRUTH
### DarazPlay — what the local demo actually is, measured

> This file supersedes every hand-written “lookalike” instruction in this packet.
> The demo is **not** a rebuild. It is the live site's own shipped artifacts,
> served locally, booting the real Angular 21 application. Numbers below were
> extracted from the files, not estimated.

---

## 1. One-paragraph definition

`mirror/` contains the exact byte-for-byte production payload of
`https://darazplay.life/bd/bn`: the SSG/SSR HTML document, the real
Angular 21.2.9 browser bundles (`runtime`, `polyfills`, `main`, `common`,
+139 lazy chunks), the real `styles-desktop.css` / `styles-mobile.css`
(496,584 B / 468,095 B), the real translation bundle (`bn.json`, 2,330 keys),
458 image/vector/video assets (7.32 MB), and 12 real API response bodies
captured from the live XHR traffic. `mirror/serve.js` serves those bytes and
maps `/api/bt/v1/*` to the captured bodies; the genuine application then
hydrates and renders itself. Nothing in the rendered UI was authored by hand.

---

## 2. Hard numbers (audit output, `_audit/`)

| Fact | Value | Source |
|---|---|---|
| Angular version | **21.2.9** | `ng-version` attribute in live DOM |
| JS bundles | **142 files / 6.06 MB** | `_audit/bundle.json` |
| Chunk map entries in `runtime` | **139** | `runtime.aa33886d2b5ab552.js` |
| Lazy chunks downloaded | **139 / 139** | `mirror/site/cdn/img.d4040p.com/dp/h5/` |
| Desktop CSS | **496,584 B** | `site/styles-desktop.css` |
| Mobile CSS | **468,095 B** | `site/styles-mobile.css` |
| CSS custom properties | **603** desktop / **601** mobile | audit regex count |
| CSS selectors | **3,988** desktop / **3,747** mobile | audit |
| Media queries | counted per file in `_audit/css.json` | audit |
| Root font-size (desktop) | **3.75 px** (= 1rem) | computed style |
| Root font-size (mobile) | **16 px** (= 1rem) | computed style |
| Body font-size | 16 px | computed style |
| Content column | **1200 px** at x=389 on 1915 px viewport | measured |
| Header height | **61 px** | measured |
| Announcement bar | **8rem = 30 px** | CSS `.announcement-row` |
| i18n engine | Transloco, flat dotted keys | bundle scan (151 hits) |
| i18n keys (bn) | **2,330** | `capture/i18n/bn.json` |
| API endpoints captured | **12** (8 GET + 4 POST) | `capture/manifest.json` |
| Largest API body | 1,407,274 B (`getMessageByTypes`) | capture |
| DOM after hydration | ~259 KB, 210 `<img>`, **0 broken** | `diag.js` |
| Component tags (`mcd-*`) | **26** distinct | `measure.js` |
| Static assets | **458 files / 7.32 MB** (png 169, svg 155, jpg 76, webp 54, webm 3) | `_audit/assets.json` |

---

## 3. Boot sequence, as measured (desktop, 1915×1080)

```
  0 ms   document (SSR HTML, 188 KB, loader markup inline)
249 ms   theme service injects <link href="styles-desktop.css?v=1796779142484">
256 ms   stylesheet load event
431 ms   APP_BOOTSTRAP_LISTENER → LoadingService.setLoadingState(true)
528 ms   router initial navigation → history.replaceState('/bd/bn')
  ~1.3 s theme service clears loading (onload + 1000 ms), DOM hydrates
  ~3.3 s bootstrap listener clears loading (NavigationEnd + 3000 ms)
  ~7–9 s all 208–210 images decoded; page is stable
```

The loader markup (`#init-loader > .loading-mask + .loader-box`) is part of the
SSR document. The `mcd-loader-box` Angular component stays in the DOM as an
empty host (`<!---->`) after boot — **it is not a stuck mask**. Any automation
that screenshots at `load` + 1 s will capture the gray boot screen; wait ≥ 6 s
or poll for `.loading-mask` to disappear.

---

## 4. What is real, what is not

Real (served from the mirror):
- SSG document, all bundles and chunks, both theme stylesheets, all images,
  fonts (11 woff2 subsets), favicon, PWA icon, `bn.json`/`en.json`.
- All API responses used by the home page, promotion list, and winner board.

Deliberately not reproduced (all failures are cosmetic and isolated):
- Authentication screens (`/login`, `/register` flows) — demo runs as guest.
- Third-party trackers and chat: GTM, Facebook, TikTok, Hotjar, CXGenie,
  `jbl.js`, `rewardPopup.js`. They 404/400 and are the only console errors.
- Server-side SEO routes that only exist as prerendered HTML for other locales.

`/bd/bn/app-download` is an external-link route. The live site's own SSR for
that URL returns a 4,338-byte document with an empty root, i.e. the live page
is also blank before client navigation; the local mirror reproduces that.

---

## 5. Honest delta from the live site

| Surface | Live | Local | Why |
|---|---|---|---|
| Locale URLs | many (`/bd/bn`, `/bd/en`, `/pk/...`) | `/bd/bn` (+ `/bd/bn/en` via i18n switch) | only bd/bn mirrored |
| Auth | full login/register/deposit | guest only | out of scope |
| Trackers | fire | blocked | not mirrored |
| API | live DB | frozen JSON snapshots | by design |
| Carousel index | advances | static at slide 1 | no timer state captured |

Everything visual — layout, palette, typography, icons, game grid, promo grid,
footer, mobile shell — comes from the production CSS/DOM, so it matches pixel
for pixel at the measured breakpoints.

---

## 6. Verify the claims (one command each)

```bash
cd mirror
node serve.js                     # http://localhost:4300/bd/bn
node diag.js /bd/bn 1915 1080     # state + failed requests
node audit.js                     # rewrites _audit/*.json
node measure.js /bd/bn 1915 1080  # geometry + mcd-* inventory
node shotwait.js /bd/bn 1915 1664 shots/home.png 8000
node mobile.js /bd/bn shots/mobile.png 9000
```

Reference screenshots already captured:
`mirror/shots/settled-home.png`, `mirror/shots/route-promotion.png`,
`mirror/shots/route-winner-board.png`, `mirror/shots/mobile-390.png`.
Ground truth: `Screenshot Desktop View/01 - Home.jpeg` (1915×1664).
