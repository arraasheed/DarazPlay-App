# 44 — Step 4: Site/Content Seeding (DarazPlay bt/v1)

## যা বানানো হয়েছে
- Migrations: `bt_contents`, `bt_messages`, `bt_promotions`, `bt_vendors`,
  `bt_categories`, `bt_games`, `bt_game_category`
- Seeder: `BtContentSeeder` — harvested fixtures + live-harvested datasets থেকে seed
  (EN `languageTypeId=1` + BN `8` দুই ভাষাতেই)
- Controllers: `BtSettingController`, `BtMessageController`, `BtProviderController`
  — fixture-shaped envelope-এ data; CDN host → `BT_CDN_BASE` rewrite;
  `turnstileSiteKey` → `BT_TURNSTILE_SITE_KEY` (local .env-তে test key)
- Endpoints: getSiteSetting, getCurrencyMapping, getCustomerService,
  getSocialMedia, getRegisterSetting, getSignUpSetting, changeCurrencyLang,
  getMessageByTypes, getMessageDetailById, getFeaturedGames,
  getPromotionCategories, getPromotionListByCategories, getWebsiteCategory,
  getCategoriesByGroup, getVendors, getGameListByCategory,
  getGameListByKeyWord, getJackpotInfo

## Seed পরিমাণ
contents 20 · messages 120 · promotions 33 · vendors 144 ·
categories 104 · games 2,257 · game-category links 2,297

## Gate যাচাই (4310 proxy → Laravel 8002)
- সব endpoint EN+BN curl-এ `000000` + সঠিক shape
- Browser home: slider Laravel data থেকে, broken image 0
  (নতুন banner ছবি 10টা mirror-এ download করে বসানো)
- Slot page: game list Laravel থেকে render

## সীমাবদ্ধতা (সৎ নোট)
- Games: per-category page-1 (40/category) seed — totals seeded subset-এর
  (GT1 seeded 1,477 vs live 6,518)। Pagination page-2+ এখন seeded subset-এর বাইরে খালি।
- `getMessageByTypes`: live variant-ভেদে 42/67/69 আসে; আমাদের implementation
  active সব message দেয় (120 union) — frontend slider ঠিকঠাক render হয় যাচাই করা।
- GT256: BN categories live-এ খালি ফিরেছে; EN partial seed আছে।
- BN GT1 games harvest-এ 6 category fail ছিল (EN-এ আছে, merge-এ cover হয়েছে)।
- Message content (HTML) payload JSON হিসেবে stored — পরের ধাপে panel থেকে edit-যোগ্য করা যাবে।

পরের ধাপ: **ধাপ ৫ — Wallet** (balance আসল DB থেকে আসছে ইতিমধ্যে getPlayerInfo-তে;
deposit/withdraw/records endpoint গুলো Laravel-এ)।
