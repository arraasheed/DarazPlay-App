# DarazPlay full app — frontend + backend combined (for Gemini AI Studio)

This repo is ONE complete app:
- `frontend/` — the real Angular 21.2.9 bundle (compiled) as captured from the live
  site, plus `capture/` API fixtures (real live responses) and `serve.js`
  (dev mock server: serves the bundle + fixtures + demo login/deposit synth).
- `backend/` — Laravel 10 (viperpro) backend-only extraction. The Vue shell was
  removed; Filament admin kept. It does NOT yet implement the bt/v1 contract.
- `docs/` — measured truth: 30 artifact truth, 31 runtime, 32 API contract,
  33 DOM/CSS, 34 brand switch, 35 build order, 36 master prompt, 37 fidelity
  gates, 38 auth session, 39 backend analysis, 40 upload guide, 41 session plan.

## Your task (single-app integration)
1. Backend first: implement /api/bt/v1 + /api/bt/v2_1 EXACTLY per docs/32_API_CONTRACT.md
   using frontend/capture fixtures as the response-shape ground truth
   (envelope status "000000", JWT Bearer, isLogin variants, MUST_BE_LOGIN handling).
   JWT claims: frontend only decodes `exp` — any HS256 secret works; keep refresh flow.
2. BD payment drivers (new): AutoPay cash-in (deposit3rdParty -> paymentLink ->
   gateway submit {id, transid, phonenumber} -> callback verify -> wallet credit),
   TunePay Login/QR/OTC, agent-number masking, 20-min order expiry/cancel.
   Deposit page behavior is proven in frontend/serve.js synth endpoints.
3. BD provider drivers (new, behind existing Provider pattern): JILI/PG/FC/PP/JDB/
   MG/SPRIBE/CQ9 etc. Launch chain: bonus pre-check (getMatchProviderPromotionWallet
   -> empty list = open) -> turnover check -> getGameUrl returns data.gameUrl.
4. Frontend wiring: frontend is the compiled bundle — serve it as-is and point its
   /api/* calls at Laravel (same origin or CORS). Do NOT redesign components.
   serve.js fixture layer is the reference mock: replace it endpoint by endpoint.
5. Turnstile: per-domain sitekey + secret in backend .env; dev may use test key swap
   already in serve.js. SMS OTP needs a BD SMS provider credential (else captcha type).
6. Verify with docs/37 gates: login -> getPlayerInfo -> deposit (Nagad) -> provider
   tabs (PG/JILI/combo) -> register -> success. Brand swap: doc 39 brand packet
   (logo + primary color only) -> tokens/assets/config, zero UI changes.

Credentials (DB, JWT_SECRET, gateway/provider keys) go in backend/.env — never commit it.
Run frontend mock: node frontend/serve.js (port 4300). Run backend after: composer install.
