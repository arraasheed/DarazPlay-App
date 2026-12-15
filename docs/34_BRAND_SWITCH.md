# 34 — BRAND SWITCH
### One engine, thirteen tenants, thirty-two numbers

Verified against the captured artifacts. Every claim below is either a file in
`mirror/` or output of `node mirror/brand.js`.

---

## 1. The mechanism, as shipped

The site is a single Angular build serving many brands. There is no per-brand
bundle and no per-brand component. Isolation happens at four seams:

| Seam | Where it lives | Evidence |
|---|---|---|
| Colour tokens | `:root` block of `styles-<platform>.css` | 603 custom properties, `_audit/css.json` |
| Brand images | `/assets/images/{logo,logo-short,member-logo,mobile-light,favicon}.png` | 8,381 / 1,604 / 7,777 / 9,484 / 1,183 B in the mirror |
| CDN origin | `environment.cdnDomain` in `main.*.js` **and** `data.cdnDomain` in `getSiteSetting` | `"https://img.d4040p.com"` in both |
| Tenant config | `GET /api/bt/v1/setting/getSiteSetting` (92,164 B, 55 keys) | `capture/api/bt/v1/setting/getSiteSetting` |

Two more that are per-brand and easy to miss:

- **i18n copy** — `assets/i18n/{bn,en}.json`; the brand name appears in
  hundreds of strings, so a new brand means a translated copy deck, not just a
  logo (`ui.global.text.brand_name`).
- **PWA identity** — `data.PWASetting.{name,shortName,iconPath}` and
  `BDT/manifest.json` (`theme_color`, `background_color`, icons).

The theme service decides the stylesheet name at runtime:

```
isEnableThemeSwitch === false  →  styles-<platform>.css
isEnableThemeSwitch === true   →  styles-<platform>-<theme>.css
```

DarazPlay ships `false` — one palette per platform. A tenant family that wants
several palettes in one deployment flips the flag and the build emits
`styles-desktop-<theme>.css` per palette. Both forms are supported by the same
service (`main.*.js`, class `#g`) — see `31_RUNTIME_MAP.md §3`.

---

## 2. Thirty-two numbers, not six hundred

Only **32 of the 603** custom properties are primitives. The other 571 are
`var()` aliases, so they follow automatically:

```
primary 100…900 (9)      secondary 100…900 (9)     background 300…1000 (8)
tertiary (1)             surface-default (1)       on-primary / on-secondary (2)
on-surface-primary (1)   black-100, white-100 (2)
```

Swapping those 32 in a `:root` block re-themes the entire site — rail, header,
tiles, badges, footer, focus rings, scrollbars — because no component ever
writes a literal colour.

---

## 3. The tool (works today, no dependencies)

`mirror/brand.js` — registry-driven, offline, read-only except for its audit
file.

```
node brand.js list                  # brands + honest status
node brand.js css darazplay         # the :root override block
node brand.js css darazplay --dark  # derived dark variant, hue-preserving
node brand.js check                 # token completeness, contrast, asset presence
node brand.js harvest <id>          # prints the browser snippet to capture a tenant
node brand.js merge <id> file.json  # fold a capture into brands.json
```

Real output of `node brand.js check` on the captured tenant:

```
OK   DarazPlay     live-capture
FAIL Khelaghor88   pending-capture
      - no palette captured (status: pending-capture)
… 11 more …
1 ok / 12 with problems → Gemini_Build_Packet/_audit/brands.json
```

`check` enforces, per brand:

- all 11 required primitives present,
- every value is hex or `var(--token)` (alpha ladders exempt),
- contrast **≥ 4.5 : 1** for: `on-primary` on `primary-500`,
  `on-secondary` on `secondary-500`, `black-100` on `surface-default`,
- all 9 brand assets exist in the mirror,
- PWA icon exists.

DarazPlay passes all of them. The eleven `pending-capture` rows are honest:
the mechanism is proven, their palettes have not been read out of their own
tenants yet. Do not invent them — harvest, then merge.

### 3.1 Derived dark variant

```
$ node brand.js css darazplay --dark | grep -E 'background-300|surface-default|on-surface-primary|secondary-500'
  --secondary-500: #fde111;      /* hue kept — inverting RGB turns yellow blue */
  --background-300: #121212;
  --surface-default: #252120;
  --on-surface-primary: var(--white-90);
```

Rules the derivation obeys, learned the hard way:

- move **lightness only** (HSL), never invert RGB;
- flip only the surface ladder + `surface-default`;
- leave `--black-100` / `--white-100` alone — they are absolute inks used by
  overlays and card art in both themes; flipping them breaks the dark theme;
- clamp lightness to `[0.07, 0.93]` so nothing becomes pure black/white;
- re-pick `--on-primary` / `--on-secondary` by measured contrast, not by taste.

A real dark tenant does not "derive" — its generator emits a full token block.
The derive command exists so you can preview and contrast-test a palette in one
second.

---

## 4. Brand asset set (replace these nine, nothing else)

| Key | Path in the app root | Bytes (DarazPlay) | Used by |
|---|---|---|---|
| logo | `assets/images/logo.png` | 8,381 | header logo (**CSS background-image**, not `<img>`) |
| logoShort | `assets/images/logo-short.png` | 1,604 | collapsed 63 px rail |
| memberLogo | `assets/images/member-logo.png` | 7,777 | logged-in header |
| mobileLogo | `assets/images/mobile-light.png` | 9,484 | mobile header, 125 × 27 |
| favicon | `assets/images/favicon.png` | 1,183 | tab |
| loaderPng | `assets/images/animation/loader.png` | 90,001 | SSR boot loader |
| loaderWebm | `assets/images/animation/loader.webm` | — | animated boot loader |
| noData | `assets/images/no-data.png` | 8,853 | empty states |
| pwaIcon | `/awp/<tenant-hash>/PWAicon-{192,512}px.png` | 29,458 / 46,721 | install prompt, manifest |

The header logo is injected as an inline style:

```html
<div class="promotion-header-desktop__logo"
     style="background-image: url('/cdn/img.d4040p.com/dp/h5/assets/images/logo.png?v=1796779142484')">
</div>
```

So the asset path is a **token**, not markup. A brand swap rewrites one URL
string; no template changes.

`BDT/manifest.json` as served (verbatim):

```json
{"name":"DarazPlay Web App","short_name":"DarazPlay","theme_color":"#147B44",
 "background_color":"#147B44","display":"standalone","scope":"/","start_url":"/",
 "icons":[{"src":"https://img.d4040p.com/awp/8b9e6c48a2/PWAicon-192px.png","sizes":"192x192",…},
          {"src":"https://img.d4040p.com/awp/8b9e6c48a2/PWAicon-512px.png","sizes":"512x512",…}]}
```

`theme_color` and `background_color` are the brand's `primary-500` — keep them
in sync with the token block or the installed app opens with a white flash.

---

## 5. Tenant matrix (`mirror/brands.json`)

| id | Brand | Domains | Status |
|---|---|---|---|
| `darazplay` | DarazPlay | darazplay.life, darazplay.me | **live-capture** (32 primitives, 9 assets, contrast-pass) |
| `khelaghor88` | Khelaghor88 | khelaghor88.com | pending-capture |
| `betvisa` | BetVisa | betvisa.com | pending-capture |
| `jeetwin` | JeetWin | jeetwin.com | pending-capture |
| `crickex` | Crickex | crickex.com | pending-capture |
| `mostplay` | MostPlay | mostplay.com | pending-capture |
| `jeetbangla` | JeetBangla | jeetbangla.com | pending-capture |
| `heybaji` | HeyBaji | heybaji.com | pending-capture |
| `sbj66` | SBJ66 | sbj66.com | pending-capture |
| `superbaji` | Superbaji | superbaji.com | pending-capture |
| `kv8` | KV8 | kv8.com | pending-capture |
| `bdvegas` | BDVegas | bdvegas.com | pending-capture |
| `cpc88` | CPC88 | cpc88.com | pending-capture |

Per-tenant values the capture already proves exist and must be filled from the
live tenant (fields named after the real API response):

```
cdnDomain, PWASetting{name,shortName,iconPath}, pageSeoData[32 pages]
trackingEventSetting[]   (Facebook pixel, GA4, GTM×2, TikTok)
liveChatSetting{}        (CXGenie)
spinAndWinSetting{pid,provider}
maxVipLevel (8), vendorList (66 providers), allGameType[]
feature flags: isBonusWallet, isEnableLeaderboard, isEnableVoucher, isVerifyBank, …
```

The SEO canonicals use **darazplay.me**, not `.life` — the public brand domain
and the API origin are already decoupled. Keep that split in the rebuild: one
config value for "where the API lives", one for "what the canonical host is".

---

## 6. Harvesting a tenant (four steps, no guessing)

1. Open the tenant in the browser, same language/currency as the demo
   (`/bd/bn`).
2. Print the snippet:
   ```
   node mirror/brand.js harvest betvisa
   ```
3. Paste its IIFE into the devtools console on that tab. It reads
   `getComputedStyle(document.documentElement)` for the 32 primitives and
   `getSiteSetting` for `cdnDomain` + `PWASetting`, then downloads
   `brand-<id>.json`.
4. Fold it in and validate:
   ```
   node mirror/brand.js merge betvisa capture/brand-betvisa.json
   node mirror/brand.js check
   ```

If `check` reports a contrast failure, the tenant itself fails WCAG on that
pair — record it, do not "fix" it silently. Fidelity means reproducing the
brand, including its bad choices.

---

## 7. What changes / what must not

| Changes per brand | Must stay identical across brands |
|---|---|
| `:root` primitives (32 values) | every `mcd-*` component and its BEM classes |
| 9 image files + PWA icon | `styles-*.css` structure, selectors, keyframes |
| `cdnDomain` | layout geometry: rail 63, header 61, content 1200, grid 143×77 |
| i18n copy deck | the Angular route table and chunk split |
| `PWASetting`, `BDT/manifest.json` | loader lifecycle timings (1 s / 3 s) |
| `trackingEventSetting` ids | API envelope `{status,message,messageKey,data}` |
| feature flags, vendor list | the token *names* themselves |

That last row is the one that keeps the family honest: a brand may not invent
`--brand-betvisa-yellow`. It sets `--secondary-500`.

---

## 8. Backend (Laravel 10) shape

```
tenants            id, slug, domains(json), cdn_domain, status
tenant_tokens      tenant_id, platform, theme, css(text)        ← emitted styles-*.css
tenant_assets      tenant_id, key(logo|favicon|pwa_icon|…), path, bytes, hash
tenant_settings    tenant_id, key, value(json)                  ← getSiteSetting source
tenant_i18n        tenant_id, locale, file, bytes, hash
tenant_tracking    tenant_id, type, account_id, enable_events(json)
```

Request flow: `Host` → `tenants.slug` → middleware binds the tenant → every
controller scopes by `tenant_id` → `getSiteSetting` returns the tenant's 55-key
document → theme endpoint returns the tenant's CSS (or the shared file when
`isEnableThemeSwitch` is false).

Cache `getSiteSetting` (92 KB) and `getWebsiteCategory` (103 KB) per tenant;
they change rarely and dominate the payload.

---

## 9. Failure modes and their symptoms

| Mistake | What you see |
|---|---|
| Theme CSS 404s | **permanent** loader mask — `onerror` never clears `isLoading` (`31_RUNTIME_MAP.md §4`) |
| Logo path not swapped | empty 40rem-wide header block, no broken-image icon (it is a background-image) |
| Only `primary-500` changed | everything looks themed except hover/active states, which read `primary-600/700` |
| `--on-secondary` left as white | white text on `#fde111` — 1.2 : 1, unreadable |
| `cdnDomain` changed in one place only | bundle loads assets from the old host while API says otherwise |
| `theme_color` not updated | installed PWA opens with the previous brand's splash |
| i18n deck reused | brand name wrong in ~200 strings, page title, SEO |
