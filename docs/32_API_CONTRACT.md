# 32 — API CONTRACT
### `/api/bt/v1/*` as captured from the live session

Bodies live in `mirror/capture/api/…` and are replayed by `mirror/serve.js`.
No response below was invented; byte sizes are from `capture/manifest.json`.

---

## 1. Envelope

Success:

```json
{
  "status": "000000",
  "message": "সফল",
  "messageKey": "fs.api.response.success",
  "data": { }
}
```

Error (real example, GET on a POST-only route):

```json
{ "status": "500", "error": "/v1/setting/changeCurrencyLang not found" }
```

Rules the app relies on:

- `status === "000000"` means success; anything else is surfaced to the user.
- `message` is already localized (Bangla when `languageTypeId=8`).
- `messageKey` is the i18n fallback key.
- `data` may be an object or an array — the client branches on the endpoint,
  not on a generic `meta` wrapper. **There is no `{ok,data,meta}` envelope.**
- Gateways answer unknown routes with HTTP 200 + `status:"500"`; parse the
  body, never just the status code.

## 2. Common query parameters (GET)

| Param | Value in this capture | Meaning |
|---|---|---|
| `currencyTypeId` | `8` | BDT |
| `languageTypeId` | `8` | Bengali |
| `platformTypes` | `2` | H5 web |
| `isLogin` | `false` | guest session |

POST endpoints take the same values in a JSON body, plus paging/sort fields.

## 3. Endpoints

### 3.1 `GET /api/bt/v1/setting/getCurrencyMapping` — 860 B
`data.currencyMapping[]` (`currencyTypeId`, `isMaintain`, `mapping[]` of
`{currencySettingTypeId, mappingData[]}`), `accessCurrencyTypeId`,
`accessCountryTypeId`. Drives locale/currency switching and country defaults.

### 3.2 `GET /api/bt/v1/setting/getSiteSetting` — 92,164 B
The brand/tenant config. Keys used by the shell:
`amountPlaceholder, defaultBonusTemplateId, csLiveChatLink, isBonusWallet,
isEnableFriendRefer, isEnableEmbedGame, isAllowDuplicatePlayerInfo,
isNativeApp, enableCSTool, enablePinVerification, isVerifyDocument,
isVerifyBank, isVerifyCryptocurrency, isVerifyEWallet`, plus arrays
`vendorList` (66 providers), `pageSeoData` (32 entries),
`enableVerifyDocumentTypes` (11), `trackingEventSetting` (4).
This is the white-label switchboard: same bundle, different settings per brand.

### 3.3 `GET /api/bt/v1/message/getMessageByTypes` — 1,407,274 B (largest)
`data` = array of 69 message objects. `typesRequireAllPlatform=0,40,41,5,13,35,27,15,25`
selects banners, announcement copy, PWA strip, floating banners, side-menu
items. Any UI copy that is not in `bn.json` comes from here.

### 3.4 `GET /api/bt/v1/message/getSocialMedia` — 790 B
`data[]` = 5 entries: `{socialMediaType, socialMediaTypeName, link, displayOrder, platformTypeId}`
(Facebook, Telegram, Pinterest, …). Footer community row.

### 3.5 `GET /api/bt/v1/provider/getWebsiteCategory` — 103,254 B
`data` = `{ "0": [9], "1": [9] }` — two category trees (platform variants);
each node carries id/name/icon and nested providers. Feeds the 8-icon nav and
the game grid.

### 3.6 `GET /api/bt/v1/setting/getCustomerService` — 370 B
`data[]` = 1 entry: CXGenie live chat (`customerServiceTypeId`,
`customerServiceSettingFilePath`, `value`, `iconPath`, `qrCodePath`).
Controls the floating chat button.

### 3.7 `GET /api/bt/v1/message/getFeaturedGames` — 3,593 B
`data.featuredGameList[]` — the “featured / hot” row. Each item:
`gameType, featuredGameId, gameCode, gameName, vendorCode, imgUrl, …`.

### 3.8 `POST /api/bt/v1/message/getPromotionCategories` — 293 B
Body: `{"languageTypeId":8,"currencyTypeId":8,"platformTypes":[2]}`
`data.promotionCategories[]` = 11 tabs (`অল`, `ওয়েলকাম অফার`, `Slots`,
`Live Casino`, `Sports`, `Fishing`, `Card`, `Lottery`, `Table`, `Arcade`,
`Crash`) + `allLang`, `welcomeOfferLang`.

### 3.9 `POST /api/bt/v1/message/getPromotionListByCategories` — 386,141 B
Body: `{"languageTypeId":8,"currencyTypeId":8,"pageSize":10,"currentPage":1,"sort":null,"platformTypes":[2]}`
`data.pageInfo` + `data.records[]` (10 cards per page). Each record carries
banner image, title, description, `promotionCode`, period, and CTA states.

### 3.10 `POST /api/bt/v1/ranking/getWinnerBoard` — 2,579 B
Body: `{"languageTypeId":8,"currencyTypeId":8,"boardType":0}`
`data.winnerBoardList[]` (1 config: banner, period, countdown, prize rows) +
`data.detail` (top-3 podium with masked usernames, scores, prizes).

### 3.11 `POST /api/bt/v1/setting/changeCurrencyLang` — 90 B
Body: `{"languageTypeId":8,"currencyTypeId":8}` → `data` empty, status 000000.
The client *also* probes this route with GET during boot and receives the
captured 404 object; that is harmless and reproduced as-is.

### 3.12 `GET /api/bt/v1/setting/changeCurrencyLang` — 67 B
The 404-shaped body above. Kept because the real client asks for it.

## 4. Auth model

- Guest pages work with `isLogin=false`; no token needed for any endpoint above.
- Logged-in sessions use the `arabir` test account on the live site (token
  expiry 1797138863). Auth screens are out of scope for this demo.
- POST requests send `Content-Type: application/json` and rely on same-origin
  cookies. A Laravel backend must therefore expose the API on the same origin
  (or CORS with credentials) and accept `Accept: application/json`.

## 5. Serving behaviour in the mirror

`serve.js` resolves fixtures by **method + path**, and for POST by
**method + path + sha1(body)** so two bodies can map to different responses:

```js
// manifest entry
{ "method": "POST",
  "path": "/api/bt/v1/message/getPromotionCategories",
  "bodySha": "e45fdff97802eac1",
  "file": "api/bt/v1/message/getPromotionCategories.__e45fdff97802eac1.json" }
```

Unknown endpoint → HTTP 200 `{"ok":true,"data":null,"meta":{}}` **and a line in
`mirror/api-miss.log`** (method, URL, body). That log is the work queue when a
new route is explored: run it locally, then capture the real body from the live
tab and add it with `node add_fixtures.js`.

## 6. Laravel 10 implementation notes

- Route group: `Route::prefix('api/bt/v1')->middleware(['api','locale'])`.
- Controllers return `response()->json(['status'=>'000000','message'=>__('fs.api.response.success'),'messageKey'=>'fs.api.response.success','data'=>$data])`.
- Keep `status` a **string**; the client compares to `"000000"`.
- `getSiteSetting` is the tenancy document: brand id, colors, CDN domain,
  enabled payment channels, vendor list, SEO pages.
- `getMessageByTypes` is a CMS table keyed by `(type, platformTypeId,
  currencyTypeId, languageTypeId)`.
- `getWebsiteCategory` returns a map keyed by platform variant `"0"/"1"`.
- Cache `getSiteSetting` and `getWebsiteCategory` per brand; they are 100 KB+
  and change rarely.
