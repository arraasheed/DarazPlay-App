# 37 — Fidelity Checklist (acceptance gates)

Run from `mirror/`. Every gate must pass; a red gate = not done.

## Artifact integrity (mirror itself)
- [ ] `node integrity.js all` → `identical 142 rewritten 0 fetch-fail 0 of 142`
      (2 bundles embedding the CDN origin are rewritten in memory by serve.js;
      files on disk stay byte-identical to the CDN).
- [ ] `node audit.js` regenerates `_audit/*.json` without drift
      (bundle chunks, 603 CSS custom properties, 2330 bn i18n keys).

## Runtime boot (guest)
- [ ] `node serve.js` → `http://localhost:4300/bd/bn?guest=1` HTTP 200.
- [ ] `node diag.js /bd/bn 1915 1080` → `appHtmlLen ≈ 259181`, `brokenImgs: 0`,
      `ngVersion 21.2.9`, `--is-desktop: 1`, root font-size `3.75px`.
- [ ] Wait ≥ 6 s before judging (loader mask clears 1 s after stylesheet
      load / 3 s after NavigationEnd; `mcd-loader-box` is an empty host after boot).

## Runtime boot (logged-in demo session — see 38)
- [ ] Plain `/bd/bn` (no query): first visit plants demo tokens
      (`localStorage.accessToken` present), app boots logged-in:
      `node diag.js /bd/bn 1915 1080` → `appHtmlLen ≈ 265358`, `brokenImgs: 0`.
- [ ] Header shows wallet balance + ডিপোজিট button; no লগ ইন button.
- [ ] Login endpoint: `POST /api/bt/v2_1/user/login` (any credentials) →
      envelope `status "000000"`, `data.accessToken` + `data.refreshToken` set,
      `data.userName` = captured account name.
- [ ] Logout from member menu → token cleared (""), reload stays guest
      (seed must NOT resurrect: key exists-but-empty ≠ absent).
- [ ] Re-login after logout returns to logged-in home without reload errors.

## Route smoke tour (logged-in, in-app navigation)
Each must render real content (not 404 title, not blank):
- [ ] `/bd/bn` home — categories + game tiles (JILI/PG/… vendor rails)
- [ ] `/bd/bn/promotion` — promotion cards (Live Casino category body)
- [ ] `/bd/bn/winner-board` → `/leader-board` content
- [ ] `/bd/bn/member/wallet/deposit` — bKash/নগদ methods + instructions dialog
- [ ] `/bd/bn/member/wallet/withdrawal`
- [ ] `/bd/bn/member/transaction-records`
- [ ] `/bd/bn/member/betting-records` → settled; `/unsettled` tab
- [ ] `/bd/bn/member/inbox/notification`
- [ ] `/bd/bn/member/my-bonuses/running` + `/complete`
- [ ] `/bd/bn/member/my-rewards`
- [ ] `/bd/bn/member/daily-streak-challenge`
- [ ] `/bd/bn/member/real-time-bonus/rebate`
- [ ] `/bd/bn/member/turnover/uncomplete` + `/complete`
- [ ] `/bd/bn/member/referral/invite`, `/invite-details`, `/rewards`
- [ ] `/bd/bn/member/vip-history`, `/vip-points-records/received` + `/used`, `/vip-points-exchange`
- [ ] `/bd/bn/member/new-profile-info`
- [ ] `/bd/bn/member/change-password`
- [ ] `/bd/bn/slot` vendor tabs: PG → PG games only (Wild Bounty Showdown,
      Treasures of Aztec…); JILI → JILI games only; PG+JILI multi-select →
      interleaved combo (checkboxGameCategory "id1,id2"); toggle off → back
      to single-vendor list. Same for `/bd/bn/casino` (Evolution/Sexy…).
      Per-category fixtures: 85 harvested (44 GT1 + 41 GT2/4/8192); combo
      bodies are merged server-side in serve.js.
- [ ] `/bd/bn/mission-bonus/daily` + `/weekly` (when site flags enable)
- [ ] Live parity: `/member/vip-info`, `/member/profile/info`,
      `/member/wallet/transfer`, `/member/inbox/activity` direct-URL 404s
      match the live site (popup-only routes) — same behavior both sides.

## API contract
- [ ] `mirror/capture/manifest.json`: 68 endpoints (12 guest + 56 auth).
- [ ] After the full tour above, `mirror/api-miss.log` has no NEW lines
      (the one historical pre-auth login line is known/old).
- [ ] Auth variant selection: requests with `Authorization` header or
      `isLogin=true` get `.auth` fixtures; guest requests get guest fixtures
      (scored lookup in serve.js; POSTs keyed by body sha1, GETs by qsha).
- [ ] Unknown endpoint → HTTP 200 success envelope `data:null` + miss logged
      (never hangs the app).

## Mobile
- [ ] `node mobile.js` (390px emulation): `--is-desktop: 0`,
      `styles-mobile.css` loaded, sticky bottom guest toolbar present,
      0 broken images.
- [ ] Screenshot comparable to `shots/mobile-390.png`.

## Visual ground truth
- [ ] Home vs `Screenshot Desktop View/01 - Home.jpeg` (1915×1664):
      rail 63px, content 1200px, header 61px, announcement 30px,
      `--primary-500 #147b44`, dark theme default.
- [ ] `shots/settled-home.png`, `route-promotion.png`, `route-winner-board.png`
      still match after any change.

## Brand switch
- [ ] `node brand.js check` — DarazPlay (live-capture) passes token/contrast/
      asset checks; other 12 brands report `pending-capture` until harvested.
- [ ] `node brand.js css <brand>` emits only the 32 primitive overrides;
      derived dark themes move HSL lightness only (never RGB-invert,
      never flip `--black-100`/`--white-100`).

## Known acceptable deviations
- Third-party trackers/chat (gtm, fbq, tiktok, hotjar, cxgenie, jbl):
  not mirrored; network failures are cosmetic console noise only.
- Game launch (`getGameUrl`/`getTrailGameUrl`) targets external provider
  iframes — not reproducible offline; card rendering is exact. Demo state:
  bonus pre-check (`getMatchProviderPromotionWallet`) is synthesized
  (empty list → OPEN_GAME), `getGameUrl` synth returns a captured provider
  URL, but the final launch step still needs a live logged-in harvest to
  match the app's turnover-check chain exactly.
- Pagination: only page 1 (24 games) harvested per category/vendor;
  deep-scroll re-serves page 1 (component dedupes by appending).
- Images: 1532 fixture images mirrored locally + host rewrite at serve
  time (demo is self-contained). 52 sports images (SBOv2/NineWicket) are
  404 on the CDN itself at both fixture path and /BDT/-stripped variant.
- Synthetic-click audit (same results on live and demo, so presumed
  parity): language switch confirm, left-rail head expand, search typing,
  sort dropdown, promotion-card detail, float buttons. Real-mouse
  behavior uses the identical bundle + data on both sides.
- Register Turnstile loads the real Cloudflare api.js — needs internet;
  offline, the test-key widget cannot issue a token.
- `getRecommendGameList`, `getSupportGameList`,
  `getPersonalizedWebsiteCategory` return server errors even with the real
  token/params — demo serves success-null fallback; pages degrade to empty
  states exactly as the app tolerates on live.
- Demo login accepts any credentials (see 38_AUTH_SESSION.md).
