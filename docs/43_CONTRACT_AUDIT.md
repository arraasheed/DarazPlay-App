# 43 — Contract Audit (ধাপ ১): ViperPro API বনাম DarazPlay bt/v1 Contract

তারিখ: 2026-12-16
উৎস: combined backend-এর registered routes (Route::getRoutes, 150 routes / 63 API)
বনাম DarazPlay manifest (`frontend/capture/manifest.json`: 256 entries, 56 unique paths)
+ auth contract (doc 38)।

## প্রধান সিদ্ধান্ত

- **ViperPro-তে bt/v1 route একটাও নেই (0/56)।** এর registered API (63টা) হলো
  **ViperPro-র নিজস্ব frontend-এর API** (`api/auth/*`, `api/games/*`, `api/profile/*`...)।
- তাই integration মানে নতুন **bt/v1 adapter layer** বানানো — ViperPro-র model/logic
  reuse করে, কিন্তু নতুন controller + নতুন response envelope।
- Response shape মেলে না: DarazPlay `{status:"000000", data, ...}` envelope
  (doc 32) বনাম ViperPro-র নিজস্ব JSON। JWT payload-ও আলাদা করতে হবে
  (`{ty,un,exp,iat,uc}` — doc 38)।

## Endpoint mapping (concept level)

| DarazPlay bt/v1 contract | ViperPro-তে concept আছে? | কাজ |
|---|---|---|
| POST user/login (v2_1), register, refreshToken, logout | হ্যাঁ — `api/auth/login|register|refresh|logout` (AuthController) | ADAPT: নতুন bt controller, JWT payload বদল |
| user/getPlayerInfo, getProfile, getBalance | আংশিক — `api/profile`, `api/profile/wallet` | ADAPT/NEW fields |
| setting/getSiteSetting, getCurrencyMapping, changeCurrencyLang | আংশিক — `api/settings/data|currency` | ADAPT |
| setting/getCustomerService, getSocialMedia | নেই | NEW |
| setting/getRegisterSetting, getSignUpSetting, user/getCaptchaCode | নেই (ViperPro-তে OTP আছে: send-email/whatsapp-otp) | NEW (Turnstile ধাপ ১০) |
| message/getMessageByTypes (banner/announcement) | আংশিক — `api/settings/banners` | ADAPT |
| message/getFeaturedGames | হ্যাঁ — `api/featured/games` | ADAPT |
| message/getPromotionCategories, getPromotionListByCategories, getMessageDetailById | নেই | NEW |
| provider/getWebsiteCategory, getCategoriesByGroup, getVendors | আংশিক — `api/categories`, provider routes (games.php/venix/kagaming/salsa/vibra) | ADAPT |
| provider/getGameListByCategory, getGameListByKeyWord, getJackpotInfo | আংশিক — `api/games/all`, `api/search/games`, `api/casinos/games` | ADAPT (POST checkbox contract আলাদা) |
| provider/getGameUrl | আংশিক — `api/vgames/{token}/{action}` (sourceProvider) | ADAPT (ধাপ ৭) |
| payment/getDepositPaymentInfo, getDepositSetting | আংশিক — `api/wallet/deposit` (index/submitPayment), gateway: digitopay/sharkpay (PIX, BR) | ADAPT + BD gateway NEW (ধাপ ৮) |
| payment/getWithdrawPageDetail | আংশিক — `api/wallet/withdraw`, withdraw/request | ADAPT |
| report/generateTransactionDetail, Settled/UnsettledBets | নেই (wallet history concept profile/mywallet-এ) | NEW |
| bonus/getTurnoverList, getMyRewardsList, getDailyStreakChallengeData, getRealTimeBonusData, getMyPromotionList, getVoucherListWithLatestStatus, getBonusWalletList, getMissionData, getTicketList, getRealTimeRescueData, getReferBonus | আংশিক — missions CRUD, spin, settings/bonus আছে; বাকিগুলো নেই | NEW বেশিরভাগ |
| referral/getSiteRafRecordData, getRafSettingData, getUserRafProfileData, getUserRafDetailData | আংশিক — `api/profile/affiliates*` | ADAPT/NEW |
| vip/getVipExperienceHistory, getVipPointReceivedHistory, getPointExchangeSetting | আংশিক — `api/profile/vip` | ADAPT/NEW |
| user/getInboxList, getUnNotifiedTxn, getPinStatus, getPlayerApprovedTxn, getVerifyBankPageDetail, getVerifyDocumentDetailByGroupType, getServerTime, getRealTimeInfo | নেই | NEW |
| ranking/getWinnerBoard, getWinnerBoardHistory | আংশিক — `api/spin/winners` | NEW/ADAPT |

## অতিরিক্ত findings

1. **DigitoPayController ভাঙা:** `App\Http\Controllers\Gateway\VenixpayTrait`
   trait-টাই নেই (original-এও নেই) — route hit করলেই 500। BD integration-এ
   অপ্রাসঙ্গিক (BR PIX gateway), audit-এ চিহ্নিত; fix ধাপ ২-তে দরকার হবে না
   যদি route bt adapter-এর বাইরে থাকে।
2. **DB প্রায় খালি:** restored dump-এ 138 tables, মাত্র 2 users (admin + test)।
   Games/vendors/banners/promotions seed করতে হবে fixture থেকে (ধাপ ৪)।
3. **JWT infrastructure আছে:** tymon/jwt-auth + `auth.jwt` middleware groups-এ
   বিদ্যমান — adapter-এ reuse করা যাবে, শুধু claims (`ty/un/uc`) যোগ করতে হবে।
4. **Provider plumbing আছে:** routes/groups/provider/* (venix, kagaming, salsa,
   vibra) + generate_game_url.php (app root) — ধাপ ৭/৯-এ কাজে লাগবে।
5. **JeetBuzz wv/v1:** এই audit DarazPlay (bt) নিয়ে; wv/v1 একই convention,
   ধাপ ১০-এ parity (doc 38-এর wv notes)।

## ধাপ ১ Gate

✅ **সম্পন্ন** — gap list তৈরি: 0/56 bt/v1 route বিদ্যমান; 56 endpoint-এর
সবগুলোই adapter layer-এ বানাতে হবে (concept/logic ViperPro model থেকে reuse),
BD gateway + bonus/report/inbox/VIP/referral-এর বড় অংশ NEW।
পরের ধাপ: **ধাপ ২ — Backend Core** (envelope, JWT claims, CORS, languageTypeId)।
