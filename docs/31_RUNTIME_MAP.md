# 31 — RUNTIME MAP
### The real Angular 21 machinery, file by file

Everything here was read out of the shipped bundles, not inferred from
screenshots. Reproduce this structure exactly; the shapes matter more than the
hashes (hashes change on every deploy).

---

## 1. Load order (index.html, scripts at end of `<body>`, `type="module"`)

```html
<script src="/cdn/img.d4040p.com/dp/h5/runtime.aa33886d2b5ab552.js?v=1796779142484" type="module"></script>
<script src="/cdn/img.d4040p.com/dp/h5/polyfills.b00f509adbdb7cce.js?v=1796779142484" type="module"></script>
<script src="/cdn/img.d4040p.com/dp/h5/main.e26385a699808f4e.js?v=1796779142484" type="module"></script>
```

- `runtime` (6,439 B) — webpack runtime; owns the chunk hash map and public path.
- `polyfills` (35,618 B) — zone.js + Angular polyfills.
- `main` (1,790,745 B) — bootstraps the app; ships the shell components,
  services, and the root route table with `loadChildren`/`loadComponent`
  references to 139 lazy chunks.
- `common` (32,661 B) — shared chunk (id `2076`), always paired with a route chunk.

All 139 chunks are present in `site/cdn/img.d4040p.com/dp/h5/`.

## 2. Chunk map (authoritative, from runtime)

```js
a.u = e => "https://img.d4040p.com/dp/h5/" + (2076 === e ? "common" : e) + "." + {
  48:  "1889f8217dd099af",  114: "64885ce54c051ab9",  344: "c9a6bd690865e80b",
  381: "1b35aa46aeeb33d9",  691: "4e4b022782f0481f",  729: "129e255b49fd79e1",
  /* … 139 entries … */
  9919:"86537cdbcc8c1815"
}[e] + ".js"
```

`a.miniCssF = e => {}` — the build emits **no lazy CSS chunks**; all styling
lives in the two global theme stylesheets.

Largest chunks (bytes): 9480 → 469,628 · 8506 → 386,341 · 4730 → 298,307 ·
3804 → 185,923 · 4502 → 140,383 · 730 → 129,359.

## 3. Theme service (the piece that controls theming and the loader)

Decoded from `main` (class with private fields, module `#g`):

```ts
#g(theme: string, platform: string): Promise<void> {
  if (!this.isBrowser) return Promise.resolve();
  const href = `${this.isEnableThemeSwitch
      ? `styles-${platform}-${theme}.css`
      : `styles-${platform}.css`}?v=${this.#r}`;
  const current = this.#c?.getAttribute('href');
  const pending = this.#u?.getAttribute('href');
  this.#o.set({ isLoading: true });                       // LoadingService
  if (current === href || pending === href) {
    this.#o.set({ isLoading: false });
    return Promise.resolve();
  }
  return new Promise((resolve) => {
    const link = this.#e.createElement('link');
    this.#u = link;
    link.setAttribute('from', 'switch-theme');
    link.setAttribute('ssr', `${!this.isBrowser}`);
    link.setAttribute('rel', 'stylesheet');
    link.setAttribute('type', 'text/css');
    link.setAttribute('href', href);
    link.onload = () => {
      if (this.#u !== link) { this.#f(link); resolve(); return; }
      this.#c && this.#f(this.#c);
      this.#c = link; this.#u = null;
      setTimeout(() => this.#o.set({ isLoading: false }), 1000);   // 1 s grace
      resolve();
    };
    link.onerror = () => {                       // NOTE: never clears isLoading
      if (this.#u === link) this.#u = null;
      this.#f(link); resolve();
    };
    this.#l.appendChild(link);
  });
}
```

Platform detection also sets the rem base and the desktop class:

```js
if (isDesktop) {
  html.classList.add('is-desktop');
  html.style.setProperty('font-size', '3.75px');   // 1rem = 3.75 px
  body?.style.setProperty('font-size', '16px');
} else {
  html.style.setProperty('--is-desktop', '0');     // 1rem = 16 px (browser default)
}
```

`isEnableThemeSwitch` is false for the default brand, which is why the link is
`styles-desktop.css` / `styles-mobile.css` — a single theme per platform.
A white-label with multiple palettes flips this flag and the file becomes
`styles-desktop-<theme>.css`.

## 4. Boot loader lifecycle

Two independent mechanisms:

1. **SSR markup** — `#init-loader > .loading-mask + .loader-box > .movie-box > img`
   is in the document; it is removed when Angular hydrates (`mcd-root` takes
   over the body).
2. **Angular overlay** — `mcd-loader-box` host stays in the DOM and renders
   nothing when idle. Controlled by `LOADER_BOX_STATE` (module `80950`) and
   `LoadingService` (module `76293`):

```ts
class LoadingService {
  loaderBoxState = inject(LOADER_BOX_STATE);
  setLoadingState(v: boolean) { this.loaderBoxState.set({ isLoading: v }); }
  get state$() { return this.loaderBoxState.select('isLoading'); }
}
```

An `APP_BOOTSTRAP_LISTENER` in `main` does:

```ts
h.setLoadingState(true);
router.events.pipe(filter(e => e instanceof NavigationEnd), take(1),
  map(() => setTimeout(() => h.setLoadingState(false), 3000))).subscribe();
```

So the mask clears 3 s after the first `NavigationEnd` at the earliest, 1 s
after the theme stylesheet's `onload` at the latest — but never if the
stylesheet 404s (the `onerror` branch). Consequence: an incomplete CSS mirror
produces a permanently masked page. This is the single most likely failure
mode when re-mirroring the site.

## 5. i18n

- Engine: **Transloco** (151 references in `main`).
- Loader path: `assets/i18n/<lang>.json` (requested with `?v=<build>`).
- Format: **flat JSON, dotted keys**, not nested:

```json
{
  "ui.global.text.brand_name": "DarazPlay",
  "ui.global.word.home": "হোম",
  "ui.winner_board.text.winner_board": "বিজয়ীদের তালিকা",
  "ui.promotion.text.claim_now": "এখনই দাবি করুন",
  "error.validation.required.amount": "…"
}
```

- 2,330 keys in `bn.json`; `en.json` mirrors the same key set.
- Namespaces in use: `ui.global.*`, `ui.header.*`, `ui.header_inner.*`,
  `ui.footer.*`, `ui.winner_board.*`, `ui.promotion.*`, `ui.wallet.*`,
  `ui.withdrawal.*`, `ui.profile.*`, `ui.referral*.*`, `ui.vip.*`,
  `ui.pwa_*`, `ui.register.*`, `ui.login.*`, `error.*`, `withdrawal.verify.*`.

## 6. PWA

- `serviceWorker` present (8 refs), `ngsw` refs (2), manifest served from the
  site root; install banner is the real `beforeinstallprompt` flow.
- Mirror ships the PWA icon set (`/awp/8b9e6c48a2/PWAicon-192px.png` etc.).

## 7. Serving policy (the one transform)

`mirror/serve.js` serves every artifact byte-for-byte **except** JavaScript
under `/cdn/img.d4040p.com/dp/h5/`, where two literals are rewritten in memory
at response time:

```
https://img.d4040p.com   →   /cdn/img.d4040p.com
https://darazplay.life   →   (empty)
```

Only `runtime.*.js` (public path) and `main.*.js` (`environment.cdnDomain`)
actually contain those strings. The files on disk remain identical to the live
CDN — verified by `node integrity.js all`.

## 8. Rebuild implications for Gemini

To regenerate the same architecture (not the same bytes):

1. Angular 21 standalone app, SSR/SSG build, two global stylesheets
   (`styles-desktop.css`, `styles-mobile.css`) emitted outside the JS graph.
2. A `ThemeService` that measures the platform, sets the rem base
   (`3.75px` desktop), and injects the platform stylesheet with a version
   query — exactly the `#g` contract above, 1 s grace on load.
3. `LoadingService` backed by a signal store, plus the bootstrap listener that
   clears 3 s after `NavigationEnd`.
4. Transloco with flat dotted keys loaded from `assets/i18n/{bn,en}.json`.
5. Route-level code splitting into ~140 chunks, `common` chunk shared.
6. Asset URLs built from a configurable `cdnDomain`, never hard-coded.
