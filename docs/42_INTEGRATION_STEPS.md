# 42 — Frontend ↔ Backend Integration: ধাপে ধাপে কাজের লিস্ট

ভিত্তি: DarazPlay demo (localhost:4300, fixture layer) + combined backend
(`combined_app\backend`, localhost:8002)। প্রতিটা ধাপের **Gate** পূরণ হলেই পরের ধাপ।

## ধাপ ০ — প্রস্তুতি (✅ সম্পন্ন)
- DarazPlay/JeetBuzz demo capture + fixtures (docs 30–38)
- combined_app গঠন: frontend + backend + docs
- viperpro DB live MySQL-এ restore; admin credential reset (`admin@demo.com`)
- combined backend 8002-তে লাইভ, D: original untouched

**Gate:** ✅ দুটোই ব্রাউজারে লাইভ (demo 4300, admin 8002)

## ধাপ ১ — Contract Audit
- ViperPro-র বিদ্যমান API (routes/groups/api/*) বনাম DarazPlay captured contract (doc 32/38) endpoint-by-endpoint তুলনা
- কোন endpoint আছে, কোনটা নেই, কোনটার response shape মেলে না — gap list তৈরি

**Gate:** gap list লিখিতভাবে তৈরি (কী কী বানাতে হবে তার তালিকা)

## ধাপ ২ — Backend Core (adapter ভিত্তি)
- Response envelope (`status:"000000"`), error codes, CORS
- JWT: payload `{ty,un,exp,iat,uc}`, `Authorization: Bearer`, refresh flow
- `languageTypeId` handling: API EN/BN দুই ভাষাতেই content দেবে (panel ভাষার সাথে সম্পর্ক নেই)

**Gate:** curl দিয়ে envelope + login-endpoint shape যাচাই

## ধাপ ৩ — Auth Flow (seed বন্ধ)
- Register (ফোন + নাম + ইমেইলসহ আসল ফর্ম অনুযায়ী), Login, Logout, getPlayerInfo — Laravel-এ
- Frontend demo থেকে auto-login seed সরানো: guest = কোনো টোকেন নেই (আসল সাইটের মতো)
- Demo serve.js-এর fixture/auth-synth layer বাদ দিয়ে API base Laravel-এর দিকে ঘোরানো

**Gate:** fresh browser-এ guest → signup → login → ভেতরের পেজ (real DB user) ✅ সম্পন্ন

## ধাপ ৪ — Site ও Content Seeding
- getSiteSetting, banner/slider, promotions, vendor/game list (per-category, fixture থেকে seed)
- সব content EN+BN দুই title-সহ

**Gate:** Home page-এর সব data Laravel থেকে আসে, চেহারা fixture-demo-র মতোই ✅ সম্পন্ন (doc 44)

## ধাপ ৫ — Wallet
- Balance, deposit order create (gateway stub page + amount), withdraw settings/request, transaction records

**Gate:** deposit flow (stub gateway পর্যন্ত) + records-এ entry দেখা যায়

## ধাপ ৬ — Member Pages
- Inbox, bonus, VIP, referral, missions/records — endpoint + page render

**Gate:** প্রতিটা member page real/seeded data-তে render হয় ✅ সম্পন্ন (doc 45)

## ধাপ ৭ — Game Launch (প্রথমে stub)
- getGameUrl endpoint; provider key ছাড়া placeholder launch

**Gate:** গেমে ক্লিক করলে launch page খোলে ✅ সম্পন্ন (stub, doc 45)

## ধাপ ৮ — Real Payment Gateway
- AutoPay/TunePay merchant credentials (ব্যবহারকারীর কাছ থেকে), callback/TrxID verification

**Gate:** আসল deposit test সফল

## ধাপ ৯ — Real Game Providers
- JILI/PG ইত্যাদি provider API key/account (ব্যবহারকারীর কাছ থেকে), আসল launch

**Gate:** আসল গেম খেলা যায়

## ধাপ ১০ — Hardening ও Final Gate
- Turnstile (per-domain key), SMS OTP provider
- Admin panel language: admin নিজে EN/BN বদলাতে পারবে (panel UI নিজস্ব, frontend-এর সাথে স্বাধীন)
- Multi-brand config (token/logo/CDN prefix বদলেই নতুন brand)
- Doc 37 gates checklist পুরোপুরি run
- JeetBuzz (wv/v1, Angular 17) একই backend-এ parity

**Gate:** doc 37 checklist সর্বশেষ — পুরো কাজ সম্পন্ন
