# 41 — Two-session plan for Gemini AI Studio (backend first, frontend second)

Verdict: **separate sessions. Never combine both codebases in one prompt.**
Combined upload invites the model to rewrite each side against the other
(frontend judged against backend's old assumptions and vice versa), and
the zips blow past context/file limits. The contract is the ONLY shared
truth; each side builds against it independently, integration becomes
mechanical.

## Session 1 — Backend (do this first)
Upload:
- `36_GEMINI_MASTER_PROMPT.txt` (first message, backend phases)
- `backend_viperpro/` zip (from viperpro `Backend_Panel_Saparate` — copy only;
  `composer install` restores vendor)
- Docs: `32_API_CONTRACT.md`, `38_AUTH_SESSION.md`, `39_BACKEND_ANALYSIS.md`
- `mirror/capture/manifest.json` + a few fixture bodies (envelope examples)

Task for Gemini: adapt viperpro to the bt/v1 contract —
envelope `status "000000"` + `messageKey`, status codes (MUST_BE_LOGIN,
TOKEN_INACTIVE…), JWT Bearer (tymon already present), endpoints:
auth v2_1 (login/register/verify-code), user (getPlayerInfo/getBalance/
getProfile/getPinStatus…), setting (site/register/signup/currency),
message (byTypes/detail/promotions/featured/social), provider
(categories/vendors/game-list by checkboxGameCategory + vendorIds,
gameUrl/trial, jackpot, favorites), bonus (wallet/missions/streak/
real-time/vouchers/tickets), referral, vip, ranking, report
(transactions/bets), payment (deposit3rdParty/deposit/withdraw,
BD gateways AutoPay + TunePay Login/QR/OTC per demo capture).
Keep Filament admin. Discard the Vue shell.

Verify standalone: curl each endpoint group against doc 32 examples;
login → getPlayerInfo → deposit → game-list smoke must pass without
any frontend.

## Session 2 — Frontend
Upload:
- `36_GEMINI_MASTER_PROMPT.txt` (frontend phases)
- Docs: `30_`, `31_`, `33_`, `34_`, `35_`, `37_`, `38_` + `_audit/*.json`
- Frontend truth, in parts if size-limited:
  1. `mirror/site/rt/index.html` + `mirror/site/cdn/.../dp/h5` bundles + CSS
  2. `mirror/capture/` fixtures + i18n bn/en
  3. `mirror/site/cdn/.../upload` images + provider logos (largest; last)

Task: regenerate Angular 21.2.9 standalone + SSR + PWA per docs 30–35,
consuming the Session-1 API exactly as documented. Mock mode = our
`serve.js` fixtures (already proven) while backend finishes.

## Session 3 — Integration (small, only if needed)
One short session with BOTH repos + doc 32: point frontend `apiBase` at
the Laravel backend, align CORS/JWT/envelope edge cases, run doc 37
route tour (login → deposit flow → provider tabs → register).
Fix contract mismatches only — no redesign on either side.

## Afterwards
Per brand: one brand packet (doc 39 schema) in a fresh short session.
Backend untouched; frontend tokens/assets swap via `brand.js`.
