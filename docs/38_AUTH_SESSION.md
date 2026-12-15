# 38 — Auth / Demo Login Session

How the demo gets a logged-in session without touching any artifact on disk,
and how the real production flow (which the rebuilt app must implement) works.

## Real app auth contract (measured from the bundle + live session)
- Token storage: `localStorage` keys `accessToken`, `refreshToken`,
  `accessTokenExp` (written by `setToken()`; exp decoded from the JWT itself).
- Transport: `Authorization: Bearer <accessToken>` on /api/bt calls
  (interceptor appends only when a token exists).
- JWT payload: `{ty, un, exp, iat, uc}` — ty=1 access, ty=0 refresh, uc=8.
  The app only decodes `exp` (refresh scheduled 5 min before expiry);
  signature is never verified client-side.
- Login: `POST /api/bt/v2_1/user/login` (interceptor injects
  `getIntercomInfo:true`). Success ⇒ `data` IS the accountInfo object
  (balance, currencyTypeId, userName, …) AND carries `accessToken` +
  `refreshToken` fields. `setSystemLogin(data)` stores both.
  (Legacy deep-link flow `?tk=` uses `POST /api/bt/v1/user/getPreLoginToken`
  → `data.tk`; not needed for the demo.)
- Session check: `GET /api/bt/v1/user/getPlayerInfo?getIntercomInfo=true`
  → `data` = accountInfo; sets `authState {isLogin:true, accountInfo}` and
  computes `mainWallet = balance + totalMainProviderBalance`.
- Refresh: `POST /api/bt/v1/user/refreshToken` (no body) → `data`
  `{accessToken, refreshToken}`.
- Logout: `POST /api/bt/v1/user/logout`; success ⇒ `clearToken()` writes
  `accessToken:""` (key present, empty) and `isLogin:false`.
- Guard: `path "member"` has `canActivateChild` — `isLogin` false ⇒
  `checkLogin()` ⇒ success allows, else redirect `/login?returnUrl=…`.
  Member routes are cloned into the `popup` outlet (dialog over page).

## Demo session (serve.js, in-memory only)
1. **Seed**: serving the shell (`site/rt/index.html`) injects one `<script>`
   after `<head>`. On first visit only — `localStorage.getItem('accessToken')
   === null` — it plants a demo token pair. After logout the key holds `""`
   (not null), so the seed never resurrects a session. `?guest=1` skips it.
2. **Demo JWTs**: unsigned, real shape (`ty/un/exp/iat/uc`), access exp =
   now+20d (keeps the app's refresh timer below the 2^31 ms setTimeout
   overflow), refresh = now+60d. `un` = captured account's userName.
3. **Login endpoint**: `serve.js` answers `POST /api/bt/v2_1/user/login`
   itself: captured `getPlayerInfo` data + fresh demo `accessToken`/
   `refreshToken`, envelope status `000000`. Any credentials succeed
   (demo). `refreshToken` and `logout` endpoints are likewise synthesized.
4. **Auth fixtures**: 56 logged-in responses harvested from the live,
   logged-in browser session (page-context fetch — Node TLS gets 403 from
   Cloudflare) and POSTed to `POST /__harvest` on the demo server, which
   writes `capture/api/**.auth.json` files + manifest entries
   (`auth:true`, POSTs keyed by body-sha1, GETs by normalized-query qsha).
   `serve.js` scores candidates: Authorization header or `isLogin=true`
   ⇒ auth variant wins; guest ⇒ guest fixture. One captured game-list
   body serves all category clicks (same path, body mismatch tolerated).
5. Boot flow in demo: seed → token provider reads localStorage →
   `checkLogin()` → auth `getPlayerInfo` fixture → `isLogin:true` →
   every member guard passes and inner pages render their real content.

## Flipping to gate-by-default (later, per product decision)
Remove/condition the seed script in `sendShell()` (serve.js): e.g. seed only
when `localStorage.getItem('demoSeed')==='1'`. Nothing else changes — the
app's own guard then redirects guests to the real login popup, and the demo
login endpoint above becomes the entry. This is the production behavior.

## Re-harvesting (when the live session or data changes)
1. Log in at `https://darazplay.life/bd/bn` in the in-app browser.
2. From that tab (page context), replay the endpoint list recorded in
   `capture/manifest.json` (`authCapturedAt`) with the tab's own
   `accessToken`, POSTing each `{method,url,reqBody,respText}` to
   `http://127.0.0.1:4300/__harvest`. Loopback fetch from the HTTPS page
   works in Chrome. Node-side fetch does NOT (403 bot wall).
3. Restart not required — the receiver reloads fixtures in memory.

## Register (demo)
- Page needs `POST /api/bt/v1/setting/getRegisterSetting` (harvested fixture)
  and `POST /api/bt/v1/setting/getSignUpSetting` (harvested fixture);
  without them the popup falls back to home (looks like a 404).
- Verification type 3 = Cloudflare Turnstile (`mcd-turnstile` component).
  The sitekey in `getSiteSetting` is domain-bound to the live origin, so on
  localhost the widget never issues a token and the submit button stays
  `btn-disabled` forever. Demo fix: serve.js swaps `turnstileSiteKey` to
  Cloudflare's always-pass test key (`1x00000000000000000000AA`) at response
  time (fixture on disk untouched; widget script is the real api.js).
- `POST /api/bt/v2_1/user/register` is synthesized like login: success
  envelope whose `data.successMsg` feeds the success page, then the app's
  own `checkLogin()` lands the user logged-in. Any form values pass.

## Known gaps (honest list)
- `getRecommendGameList`, `getSupportGameList`,
  `getPersonalizedWebsiteCategory`: server errors (E9999/500) even live
  with correct params → demo success-null fallback.
- `getBoundGame` needs a real ticketId (account has none; list is empty).
- Game launch URLs point at external provider iframes — not replayable
  offline; cards/lists are pixel-exact, launch itself is out of scope.
- Demo account data (name/balance/history) is the captured live account's.
  Scrub before sharing the packet beyond the owner.
