# 33 — DOM & CSS CONTRACT
### The exact structure, tokens, and geometry the rebuild must reproduce

Every number in this file was read off the running application
(`measure2.js`, `tree.js`) or out of the shipped stylesheets/bundles — none of
it is estimated. Regenerate the *contract*, not the bytes: hashes and vendor
names change per deploy, the shapes below do not.

---

## 1. Where styles actually live (the part most rebuilds get wrong)

The site does **not** ship one giant global stylesheet. It has two layers:

| Layer | Location | Size | Scoping |
|---|---|---|---|
| Global theme | `/styles-desktop.css`, `/styles-mobile.css` | 496,584 B / 468,095 B | none — global |
| Component styles | **inside the JS bundles**, as `styles:["…"]` string arrays | 204 arrays across 142 files | `[_ngcontent-%COMP%]` (Angular emulated encapsulation) |

Evidence: `runtime.js` declares `a.miniCssF = e => {}` — the build emits **no
lazy CSS chunks**. The two global files hold:

- the `:root` token block (603 custom properties on desktop, 601 on mobile),
- reset/base,
- third-party overrides (slick, swiper, cdk),
- utility classes used across components.

Everything structural (`mcd-layout-desktop`, `mcd-left-menu`, the header, the
game grid, the footer) is component-scoped CSS embedded in the bundle and
injected at runtime as `<style>` elements with `_ngcontent` attributes.

**Rebuild rule:** use Angular's default `ViewEncapsulation.Emulated` and write
component SCSS normally. The only things that belong in `styles-desktop.css` /
`styles-mobile.css` are the token layer, resets, and vendor overrides.

---

## 2. The rem contract (this is the whole responsive system)

```html
<!-- desktop -->
<html class="is-desktop" style="--is-desktop: 1; font-size: 3.75px;">
<body style="font-size: 16px;">

<!-- mobile -->
<html style="--is-desktop: 0;">   <!-- 1rem = 16px browser default -->
```

- Desktop: `1rem = 3.75px`. Every dimension in the design is authored as
  `px / 3.75rem` — `14px → 3.7333rem`, `61px → 16.2667rem`, `30px → 8rem`.
- Mobile: `1rem = 16px`, and font sizes switch to **viewport units**.
- The switch is driven by one variable, `--is-desktop` (62 references in each
  stylesheet).

Typography tokens encode both branches in a single expression:

```css
--font-size-xs:      calc(2.6666666667 * 1rem * var(--is-desktop) + 2.6666666667 * 1vw * (1 - var(--is-desktop)));
--font-size-sm:      calc(3.2  * 1rem * var(--is-desktop) + 3.2  * 1vw * (1 - var(--is-desktop)));
--font-size-default: calc(3.7333333333 * 1rem * var(--is-desktop) + 3.7333333333 * 1vw * (1 - var(--is-desktop)));
--font-size-md:      calc(4.2666666667 * 1rem * var(--is-desktop) + 4.2666666667 * 1vw * (1 - var(--is-desktop)));
--font-size-lg:      calc(4.8  * 1rem * var(--is-desktop) + 4.8  * 1vw * (1 - var(--is-desktop)));
--font-size-xl:      calc(5.3333333333 * 1rem * var(--is-desktop) + 5.3333333333 * 1vw * (1 - var(--is-desktop)));
--font-size-2xl:     calc(6.4  * 1rem * var(--is-desktop) + 6.4  * 1vw * (1 - var(--is-desktop)));
--font-size-3xl:     calc(8.5333333333 * 1rem * var(--is-desktop) + 8.5333333333 * 1vw * (1 - var(--is-desktop)));
--font-size-4xl:     calc(9.6  * 1rem * var(--is-desktop) + 9.6  * 1vw * (1 - var(--is-desktop)));
--font-size-5xl:     calc(10.6666666667 * 1rem * var(--is-desktop) + 10.6666666667 * 1vw * (1 - var(--is-desktop)));
```

Evaluation: `3.7333 × 3.75px = 14px` desktop; `3.7333vw = 14.56px` at 390px
mobile. Do not "fix" this into two media-query blocks — the formula is what
makes 1rem-desktop and 1vw-mobile produce one continuous scale.

The same `calc(N * 1rem * isDesktop + N * 1vw * (1 - isDesktop))` pattern is
used for radii, icon sizes, and background gradient extents (e.g.
`radial-gradient(calc(32 * 1rem * var(--is-desktop) + 32 * 1vw * …) …)`).

---

## 3. Token layer (`:root`, desktop)

### 3.1 Colour primitives

```
--primary-100  #b6d6c5   --secondary-100  #fef6b5   --background-300  #ffffff
--primary-200  #93c2a9   --secondary-200  #fef192   --background-400  #f2f2f2
--primary-300  #62a782   --secondary-300  #feeb60   --background-500  #ebebeb
--primary-400  #439569   --secondary-400  #fde741   --background-600  #e5e5e5
--primary-500  #147b44   --secondary-500  #fde111   --background-700  #dddddd
--primary-600  #12703e   --secondary-600  #e6cd0f   --background-800  #d4d4d4
--primary-700  #0e5730   --secondary-700  #b4a00c   --background-900  #cbcbcb
--primary-800  #0b4425   --secondary-800  #8b7c09   --background-1000 #c4c4c4
--primary-900  #08341d   --secondary-900  #6a5f07
--tertiary     #8a938a

--primary            var(--primary-500)
--primary-accent     var(--primary-400)
--secondary          var(--secondary-500)
--secondary-accent   var(--secondary-700)

--primary-alpha-0…90  rgba(20, 123, 68, α)   /* 10 steps, .1 increments */

--black-0     rgba(0,0,0,0)     --white-0     rgba(255,255,255,0)
--black-5     rgba(0,0,0,.05)   --white-5     rgba(255,255,255,.05)
--black-10…90 (10 % steps)      --white-10…90 (10 % steps)
--black-100   #1a1a1a           --white-100   #ffffff
```

### 3.2 Semantic surfaces

```
--surface-default                 #dfdbda     /* page background — measured body bg */
--surface-container                var(--background-300)
--surface-container-high           var(--background-400)
--surface-container-highest        var(--background-300)
--surface-container-low            var(--background-600)
--surface-container-transparent    rgba(255,255,255,0)
--surface-disabled                 rgba(0,0,0,.2)

--on-surface-primary     var(--black-90)
--on-surface-secondary   var(--black-70)
--on-surface-tertiary    var(--black-50)
--on-surface-disabled    var(--black-30)
--on-primary             var(--white-100)
--on-secondary           var(--black-100)
--on-tertiary            var(--white-100)
```

Note the naming discipline: `--surface-*` describes a background,
`--on-*` describes what may be drawn on top of it. Keep it — the brand swap in
doc 34 flips primitives and lets 600 dependants follow.

### 3.3 Spacing / radius / type

```
--spacing-none 0     --spacing-2xs 2px    --radius-none 0px    --font-family   "Helvetica Neue"
--spacing-xs   4px   --spacing-sm  8px    --radius-xs   4px    --font-serif    sans-serif
--spacing-base 12px  --spacing-md  16px   --radius-sm   4px    --font-weight-regular 400
--spacing-lg   20px  --spacing-xl  24px   --radius-md   4px    --font-weight-medium  500
--spacing-2xl  32px                       --radius-lg   4px    --font-weight-bold    700
                                          --radius-full 9999px
```

The radius scale is intentionally **flat at 4px** — the design is squared-off
cards, not pills. Do not round it.

### 3.4 Component-level token overrides

Components re-declare tokens on their own host instead of hard-coding colours:

```css
.layout-desktop__content {
  --layout-desktop-search-bg: #ffffff;
  --layout-desktop-search-btn-bg: #ffffff;
  --layout-desktop-banner-arrow: #2d985f;
  --carousel-banner-li-active: #2d985f;
}
:root mcd-carousel .carousel__wrapper--siblings {
  --carousel-pagination-inactive: rgba(20,123,68,.5);
  --carousel-pagination-active: #147b44;
}
```

Layout tokens with their fallbacks, as used in the bundle:

```
--layout-desktop-content-max-width   1200px
--layout-desktop-left-menu-max-width  (rail expanded width)
--layout-desktop-left-menu-min-width  63px  (collapsed rail)
--layout-desktop-mask-color           (menu-open scrim)
```

Follow this pattern in the rebuild: a component never writes `#147b44`, it
writes `var(--primary-500)` or a locally scoped `--component-*` token.

---

## 4. Desktop shell — measured geometry (1915×1080)

```
viewport                1915 × 1080      root font 3.75px, body bg rgb(223,219,218)
mcd-root                1915 × 1080
 └ .main-router-wrapper
    └ mcd-layout-desktop                display: contents
       └ .layout-desktop                0×0            (wraps inner)
          └ .layout-desktop__inner      1915 × 1080
             ├ .layout-desktop__main    1852 × 1080 @ x=63
             │  ├ mcd-promotion-header-desktop.layout-desktop__header-inner  1852 × 61 @ y=0
             │  │   └ .promotion-header-desktop__main  1200 × 60 @ x=389
             │  └ .layout-desktop__body 1852 × 1019 @ y=61
             │     ├ .layout-desktop__content  1200 × 1058 @ x=389
             │     │   ├ router-outlet
             │     │   └ ng-component (routed page) 1200 × 1058
             │     └ mcd-footer        1852 × 541  @ y=1119
             │        └ footer.footer > .footer__container 1200 × 533
             └ mcd-left-menu.layout-desktop__menu  63 × 1080 @ x=0
                └ .left-menu.left-menu--mini     63 × 1080
                   ├ .left-menu__head            63 × 60
                   └ .left-menu-content          63 × 1020 @ y=60
                      ├ .left-menu-content__home  63 × 51
                      ├ mcd-left-game-layout ×9   63 × 50 each, y = 111,161,…,511
                      └ cdk-accordion-item ×8     63 × 50 each
```

Derived rules:

- Rail = **63px** fixed; main = `viewport − 63`.
- Content = `min(1200px, 100% − 2 × var(--spacing-base))` (= 24px gutters),
  centred in main: `x = 63 + (1852 − 1200)/2 = 389`.
- Header = **61px**; body scroller = `100vh − 61`.
- Announcement bar = `height: 8rem` = **30px**, `line-height: 8rem`,
  `font-size: 3.4667rem` = **13px**, `background: #0a4a28`,
  `border-bottom: .2667rem solid rgb(15,92.3,51.0)` (= 1px `#0f5c33`).
- The body scrolls, not the window: `.layout-desktop__body{flex:1;overflow:auto}`,
  so `documentElement.scrollHeight` stays at viewport height while content
  scrolls inside. Any automation that measures page height must scroll the
  body element, not the window.
- Footer lives *inside* the body scroller (y=1119 = 61 + 1058).

### 4.1 Home page content stack (desktop, x=389, width 1200)

| Section | Element | Box |
|---|---|---|
| Hero carousel | `mcd-carousel > .carousel.carousel--single-full` | 342 px tall @ y=61 |
| Announcement | `.announcement-row` (inside `mcd-marquee`) | 30 px @ y=403 |
| Category nav + search | `mcd-game-nav-icon-inner` | 449 px @ y=433 |
| Section title | `mcd-section-title` | 17 px @ y=521 |
| Game grid | `.game-list` | 332 px @ y=550 |
| Promo scroll banner | `mcd-scroll-banner` | 237 px @ y=882 |
| Footer | `mcd-footer` | 541 px @ y=1119 |

**Game grid math:** 8 columns × 143 px + 7 gutters × 8 px = 1200.
4 rows × 77 px + 3 gutters × 8 px = 332. Tile = 143 × 77, radius 4px,
background `rgb(20,123,68)` (tile art is a background image), label 13 px/700.

---

## 5. Mobile shell — measured geometry (390×844, DPR 3)

```
mcd-root                    390 × 1628
mcd-layout-mobile → ng-component
 ├ mcd-promotion-header
 │   └ header.promotion-header            390 × 53
 │      ├ .promotion-header__left-btn-group  42 × 33 @ 17,10  (hamburger)
 │      ├ .promotion-header__logo            125 × 27 @ 58,13
 │      └ .promotion-header__right-btn-group 58 × 33 @ 315,10 (2 icon buttons)
 └ .layout__wrap
     └ .content.mcd-style               390 × 1576
        ├ mcd-carousel   .carousel--peek       390 × 178 @ y=52
        ├ mcd-marquee    .announcement-row     390 × 31  @ y=230
        ├ mcd-game-nav-icon-inner             390 × 847 @ y=261
        │   ├ .nav.nav-category .btn ×9        71 × 94 each (horizontally scrollable)
        │   └ .nav-wrap 390 × 753
        ├ mcd-scroll-banner .recommend         390 × 229
        └ mcd-feature-games                    390 × 239
mcd-pwa-download  .pwa-download             390 × 73   (floating install strip)
mcd-guest-toolbar .beforelogin.havelanguage 390 × 52   (sticky bottom bar)
   ├ .language-select  105 × 52
   ├ .register-button  142 × 52
   └ .login-button     142 × 52
mcd-language (overlay sheet), mcd-rotating-phone, mcd-popup-page
```

Mobile differences that matter:

- No left rail. Header is 53 px, logo 125 × 27, 33 px tap targets.
- Category strip scrolls horizontally: 9 buttons × 71 px = 639 px inside 390.
- `--is-desktop: 0`; `styles-mobile.css` is the only theme stylesheet loaded
  (plus the two Google-Fonts CSS files).
- Sticky bottom bar is `mcd-guest-toolbar` for guests — it is **not** a tab bar
  in the guest state. The logged-in variant swaps to the app tab bar.

---

## 6. Component inventory (`mcd-*` hosts, 26 distinct)

Observed on the booted home page; counts are instances in the DOM.

| Host | Count | Role | `_nghost-serverapp-` |
|---|---|---|---|
| `mcd-root` | 1 | bootstrap host (`<body>` child) | — |
| `mcd-loader-box` | 1 | loading overlay (empty when idle) | — |
| `mcd-layout-desktop` | 1 | desktop shell (`display:contents`) | `c3058442195` |
| `mcd-promotion-header-desktop` | 1 | desktop header | `c988711093` |
| `mcd-select-language-desktop` | 1 | language dropdown | — |
| `mcd-left-menu` | 1 | 63 px icon rail | `c2187106821` |
| `mcd-left-game-layout` | 9 | rail item | `c981979420` |
| `mcd-carousel` | 1 | hero banner slider | — |
| `mcd-marquee` | 1 | announcement bar | — |
| `mcd-game-nav-icon-inner` | 1 | category icons + search | — |
| `mcd-section-title` | 2 | section heading | — |
| `mcd-game-layout` | 9 | game group block | — |
| `mcd-scroll-banner` | 2 | promo strip | — |
| `mcd-feature-games` | 1 | featured row | — |
| `mcd-footer` | 1 | footer shell | `c1417811404` |
| `mcd-logo` | 3 | brand mark | `c1131711669` |
| `mcd-link` | 1 | styled anchor | `c2621412878` |
| `mcd-collapsible-content` | 1 | footer accordion body | `c1003390520` |
| `mcd-collapse` | 9 | accordion section | `c1207065950` |
| `mcd-collapse-alpha` | 2 | letter-grouped accordion | `c270563688` |
| `mcd-description-bdt-bn` | 1 | SEO copy block | — |
| `mcd-copyright` | 1 | copyright row | `c259513775` |
| `mcd-pwa-download` | 1 | install strip | — |
| `mcd-float-banner` | 1 | floating promo | — |
| `mcd-rotating-phone` | 1 | decorative phone | — |
| `mcd-popup-page` | 1 | routed modal shell | — |
| `mcd-promotion-header` / `mcd-guest-toolbar` / `mcd-language` / `mcd-layout-mobile` | mobile only | mobile shell | — |

`_nghost` ids are per-build; treat them as opaque. The stable contract is the
tag name and the `mcd-*` prefix.

### 6.1 BEM naming convention

Classes are BEM with `__element` / `--modifier`, prefixed by the component:
`layout-desktop__main`, `promotion-header-desktop__main`,
`left-menu--mini`, `game-list__item`, `footer__container`,
`popup-page-main__header`. Reproduce this — it is what makes the 500 KB of
scoped CSS readable and what Gemini will pattern-match on.

Mixins of note (state classes on the host):
`.layout-desktop--menu-open`, `.left-menu-content__home.active`,
`.game-list__item ng-star-inserted`, `.loading`, `.desktop-app-download`.

---

## 7. Typography measured on screen (desktop)

Computed size/weight/line-height of text nodes, by frequency:

| size / weight / line-height | count | Where |
|---|---|---|
| 14px / 400 / 21px | 167 | body copy, footer links, game meta |
| 13px / 400 / 13px | 165 | nav labels, announcement, tile captions |
| 14px / 400 / 19.6px | 24 | compact lists |
| 14px / 700 / 21px | 16 | emphasised rows |
| 14px / 700 / 16.8px | 13 | buttons |
| 13px / 700 / 13px | 9 | badges, tab labels |
| 14px / 400 / 16.8px | 9 | dense rows |
| 18px / 700 / 21.6px | 1 | section title |

Font stacks (declared, in order of use):

```
--font-family      "Helvetica Neue"     (system fallbacks follow in component use)
                   Helvetica Neue, Helvetica, Tahoma, PingFang SC, Hiragino Sans GB,
                   Heiti SC, Microsoft YaHei, WenQuanYi Micro Hei, sans-serif
Jost, Roboto, sans-serif                (numeric/display accents)
"Source Sans 3", sans-serif             (long SEO copy)
Impact / Impacto / Helvetica, Tahoma    (promo headings)
```

Weights present: 300, 400, 500, 600, 700, `bolder`. Loaded webfonts: Barlow
Condensed (500, 700) and Bebas Neue, from
`/cdn/fonts.googleapis.com/css2_family_*.css`, plus 11 `woff2` subsets served
locally.

---

## 8. Media queries & platform switch

Desktop stylesheet: 3 media queries — `(display-mode:standalone)`,
`(orientation:portrait)`, `(max-width:1400px)`.
Mobile stylesheet: 2 — `(display-mode:standalone)`, `(orientation:portrait)`.

There is **no** width breakpoint driving desktop vs mobile. The platform is
decided in JS (user-agent + touch) and published as `--is-desktop` plus the
`is-desktop` class. Consequences:

- Resizing a desktop window does not produce the mobile layout.
- The only width query is `max-width:1400px`, used for content-width tweaks.
- Automated visual diffing must set the UA/touch emulation, not just the
  viewport (see `mirror/mobile.js`).

---

## 9. Animation

- 81 `@keyframes` in the desktop stylesheet. Names include:
  `loading1`, `toolbar-active-animation`, `slick--times-animation`,
  `gotopShow`, `pulsate`, `desktopPopIn`, `desktopPopOut`, `popIn`, `popOut`,
  `dot-ani`, `table-arrow`, `circle-spin`, `error-ani`, `bounce-point`,
  `wiggle`, `slide`, `spinClockwise`, `button-push`, `button-pull`,
  `errorTipsShow`.
- Route transitions are Angular animations, visible as host classes:
  `ng-trigger ng-trigger-routeFullPageAni` (shell),
  `ng-trigger-routeLayoutPageAni` (page), `ng-trigger-collapse` (accordions).
- The loader uses `loading1` on `.loader-box .movie-box img`.

---

## 10. Deterministic checklist for the rebuild

1. `:root` emits all colour/spacing/type tokens; components consume tokens only.
2. Desktop: `html.is-desktop{font-size:3.75px}`; every size authored as
   `px/3.75rem`; body font-size 16px.
3. Mobile: `--is-desktop:0`, no `is-desktop` class, type tokens fall through to
   `vw`.
4. Shell = rail 63 + header 61 + body scroller + content `min(1200px, 100%−24px)`
   centred.
5. Home stack in order: carousel → marquee → category nav → section title →
   8×4 game grid (143×77, 8px gap) → promo strip → footer.
6. Mobile stack: header 53 → carousel 178 → marquee 31 → category strip 94 →
   content → feature games → PWA strip → guest toolbar 52.
7. BEM class names with the component prefix; state classes on the host.
8. Emulated encapsulation for component styles; global file for tokens only.
9. No lazy CSS chunks (`miniCssF` empty) — two theme stylesheets, that's it.
10. Loading overlay clears on `NavigationEnd + 3s` / stylesheet `onload + 1s`,
    never on stylesheet error.

**Verify:** `node mirror/measure2.js /bd/bn 1915 1080` must reproduce the box
table in §4; `node mirror/tree.js /bd/bn 1915 1080 6` must reproduce §4's tree.
