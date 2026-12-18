/**
 * serve.js — লোকাল ডেমো সার্ভার (কোনো npm প্যাকেজ নেই)
 *
 * 두 가지 모드:
 *   /                    → আসল রানটাইম ডেমো (site/rt/index.html + আসল Angular 21 বান্ডল
 *                          + capture/api ফিক্সচার)। এটাই মূল ডেলিভারেবল।
 *   /snapshot/bd/bn/...  → স্ক্রিপ্টবিহীন হাইড্রেটেড DOM স্ন্যাপশট (রেফারেন্স)
 *   /cdn/...             → মিরর করা সব শুধু-পড়ার অ্যাসেট
 *   /assets /fonts /BDT  → darazplay.life থেকে মিরর করা ফাইল
 *
 * চালাতে: node serve.js     → http://localhost:4300
 */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const url = require('url');

const ROOT = __dirname;
const SITE = path.join(ROOT, 'site');
const CDN = path.join(SITE, 'cdn');
const RT = path.join(SITE, 'rt');
const PAGES = path.join(SITE, 'pages');
const FIXTURES = path.join(ROOT, 'capture');
const PORT = Number(process.env.PORT || 4300);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.map': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.eot': 'application/vnd.ms-fontobject',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mp3': 'audio/mpeg'
};

function sendFile(res, file, status = 200, extra = {}) {
  fs.readFile(file, (err, buf) => {
    if (err) return sendText(res, 404, '404 — ' + file);
    res.writeHead(status, Object.assign({
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*'
    }, extra));
    res.end(buf);
  });
}

/* The only mutation applied to any artifact: the two bundles that embed the
   production CDN origin (runtime public path + environment.cdnDomain) are
   re-pointed at the local mirror **at response time**. The files on disk stay
   byte-identical to the live CDN. */
function sendBundle(res, file) {
  fs.readFile(file, 'utf8', (err, text) => {
    if (err) return sendText(res, 404, '404 — ' + file);
    const body = text
      .split('https://img.d4040p.com').join('/cdn/img.d4040p.com')
      .split('https://darazplay.life').join('');
    res.writeHead(200, {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-cache',
      'Access-Control-Allow-Origin': '*'
    });
    res.end(body);
  });
}

function sendText(res, status, body, type = 'text/plain; charset=utf-8') {
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
}

function inside(base, rel) {
  const p = path.resolve(base, '.' + path.sep + rel.replace(/^[\\/]+/, ''));
  return p === base || p.startsWith(base + path.sep) ? p : null;
}

/* ------------------------------------------------------------------ *
 * API fixtures — real response bodies pulled from the live session
 *
 * Keys are `METHOD path` for GET, `POST path#<sha1(body)>` for POST so two
 * different POST bodies can map to different fixtures.
 * ------------------------------------------------------------------ */
const crypto = require('crypto');
const MISS_LOG = path.join(ROOT, 'api-miss.log');
const MANIFEST_FILE = path.join(FIXTURES, 'manifest.json');

function sha1(s) {
  return crypto.createHash('sha1').update(String(s), 'utf8').digest('hex').slice(0, 16);
}

/* normalized query fingerprint — must match the harvester's normalization */
function qshaOf(rawUrl) {
  const i = String(rawUrl).indexOf('?');
  if (i < 0) return '';
  const pairs = [...new URLSearchParams(String(rawUrl).slice(i + 1)).entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  if (!pairs.length) return '';
  return sha1(pairs.map(([k, v]) => k + '=' + v).join('&'));
}

let fixtureEntries = [];
let demoAccountInfo = null;

function loadFixtures() {
  fixtureEntries = [];
  demoAccountInfo = null;
  if (!fs.existsSync(MANIFEST_FILE)) return;
  let manifest;
  try { manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8')); } catch { return; }
  for (const e of manifest.endpoints || []) {
    fixtureEntries.push({
      method: (e.method || 'GET').toUpperCase(),
      path: e.path,
      file: path.join(FIXTURES, e.file),
      bodySha: e.bodySha || null,
      requestBody: e.requestBody || null,
      qsha: e.qsha || null,
      auth: !!e.auth
    });
  }
  const pi = fixtureEntries.find(e => e.method === 'GET' && e.path.endsWith('/user/getPlayerInfo') && e.auth)
        || fixtureEntries.find(e => e.method === 'GET' && e.path.endsWith('/user/getPlayerInfo'));
  if (pi && fs.existsSync(pi.file)) {
    try { demoAccountInfo = JSON.parse(fs.readFileSync(pi.file, 'utf8')).data || null; } catch {}
  }
}
loadFixtures();

/* scored lookup: exact body/query matches and logged-in variants win;
   plain guest fixtures remain the fallback for both states */
function lookupFixture(method, clean, body, qsha, isAuth) {
  let best = null, bestScore = -Infinity;
  for (const e of fixtureEntries) {
    if (e.method !== method || e.path !== clean) continue;
    if (!fs.existsSync(e.file)) continue;
    let s = 0;
    if (e.qsha) s += (qsha && e.qsha === qsha) ? 8 : -3;
    if (e.auth && isAuth) s += 4;
    else if (e.auth && !isAuth) s -= 6;
    else if (!e.auth && isAuth) s -= 1;
    if (method === 'POST') {
      /* exact body wins; otherwise field-overlap decides (vendorIds,
         gameTypeId, promotionCategory, ticketStatus...) so e.g. the PG
         page gets PG games, not whichever fixture was captured last */
      if (e.bodySha && body !== undefined && e.bodySha === sha1(body)) s += 30;
      if (e.requestBody && body !== undefined) {
        try {
          const a = JSON.parse(e.requestBody), b = JSON.parse(body);
          if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
            s -= 2;
            for (const k of Object.keys(b)) {
              if (k === 'languageTypeId' || k === 'currencyTypeId' || k === 'currentPage' || k === 'pageSize') continue;
              if (k in a) s += (JSON.stringify(a[k]) === JSON.stringify(b[k])) ? 6 : -6;
            }
            /* generic request (no vendor filter) must prefer the generic
               fixture over vendor-specific ones on ties */
            if (!('vendorIds' in b) && 'vendorIds' in a) s -= 4;
            if (!('gameTypeId' in b) && 'gameTypeId' in a) s -= 2;
          } else if (e.bodySha) s -= 8;
        } catch { if (e.bodySha) s -= 8; }
      } else if (e.bodySha) s -= 8;
    }
    if (s >= bestScore) { bestScore = s; best = e.file; }
  }
  return best;
}

/* demo session tokens — unsigned JWTs shaped exactly like the real ones
   (payload keys ty/un/exp/iat/uc); the app only decodes exp, never verifies */
function b64u(obj) { return Buffer.from(JSON.stringify(obj)).toString('base64url'); }
function demoJwt(ty, days) {
  const now = Math.floor(Date.now() / 1000);
  const un = (demoAccountInfo && (demoAccountInfo.userName || demoAccountInfo.username)) || 'demo';
  return b64u({ typ: 'JWT', alg: 'HS256' }) + '.' +
         b64u({ ty, un, exp: now + days * 86400, iat: now, uc: 8 }) + '.demo';
}
const demoAccessToken = () => demoJwt(1, 20);
const demoRefreshToken = () => demoJwt(0, 60);
function okEnvelope(data) {
  return JSON.stringify({ status: '000000', message: 'সফল', messageKey: 'fs.api.response.success', data });
}

let lastDepositOrder = null;

/* auth endpoints answered by the demo server itself (real app flow, demo creds) */
function serveAuthSpecial(req, res, clean, method, body) {
  if (method === 'POST' && clean === '/api/bt/v1/user/logout') {
    sendText(res, 200, okEnvelope(null), 'application/json; charset=utf-8');
    return true;
  }
  if (method === 'POST' && clean === '/api/bt/v1/user/refreshToken') {
    sendText(res, 200, okEnvelope({ accessToken: demoAccessToken(), refreshToken: demoRefreshToken() }), 'application/json; charset=utf-8');
    return true;
  }
  if (method === 'POST' && clean === '/api/bt/v1/payment/deposit3rdParty') {
    /* real flow: app posts the deposit payload, API returns a gateway
       paymentLink, result page navigates there. Demo: point at the locally
       mirrored gateway page and remember the amount for value substitution. */
    let amt = '0.00';
    try { amt = String((JSON.parse(body || '{}').depositAmount) || amt); } catch {}
    const num = parseFloat(amt);
    lastDepositOrder = { amount: amt, amountFmt: isNaN(num) ? amt : num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), at: Date.now() };
    sendText(res, 200, okEnvelope({ paymentLink: '/gateway/emoney/api/apay_cashin_multi_src_acc_mask.php' }), 'application/json; charset=utf-8');
    return true;
  }
  if (method === 'POST' && clean === '/api/bt/v1/bonus/getMatchProviderPromotionWallet') {
    /* game-launch pre-check: empty match list => app proceeds to OPEN_GAME */
    sendText(res, 200, okEnvelope({ matchPromotionWalletList: [] }), 'application/json; charset=utf-8');
    return true;
  }
  if (method === 'POST' && (clean === '/api/bt/v1/provider/getGameUrl' || clean === '/api/bt/v1/provider/getTrailGameUrl')) {
    /* launch URL captured from a real provider session (AviaX trial);
       provider session URLs expire — mechanism is faithful, content is
       whatever the provider serves for that captured link */
    sendText(res, 200, okEnvelope({
      gameUrl: 'https://w6g6ury2m3qhxsl0vd.adierpoins.com/htmlgames/game/fhg?productId=2635&casinoId=2635&loginType=FullUPE&gameId=aviaXDesktop&gameName=aviaXDesktop&clientId=50306&moduleId=100785&clientTypeId=40&xmanEndPoints=https%3A%2F%2Fxplaymobile22.gameassists.co.uk%2FXMan%2Fx.x&displayName=AviaX%E2%84%A2&gameTitle=AviaX%E2%84%A2&helpUrl=&GameVersion=aviaX_NitroFox_3_1_10_16&GamePath=%2Ffhg%2FaviaX&disablePluginSuppression=true',
      userRealIP: '127.0.0.1'
    }), 'application/json; charset=utf-8');
    return true;
  }
  if (method === 'POST' && clean === '/api/bt/v2_1/user/register') {
    /* account/phone/email registration: app reads data.successMsg, then
       navigates to the success page and runs checkLogin() */
    const data = Object.assign({}, demoAccountInfo || {
      userName: 'demo', balance: 0, totalMainProviderBalance: 0, currencyTypeId: 8
    }, { successMsg: 'সফলভাবে নিবন্ধন সম্পন্ন হয়েছে', accessToken: demoAccessToken(), refreshToken: demoRefreshToken() });
    sendText(res, 200, okEnvelope(data), 'application/json; charset=utf-8');
    return true;
  }
  if (method === 'POST' && clean === '/api/bt/v2_1/user/login') {
    const data = Object.assign({}, demoAccountInfo || {
      userName: 'demo', balance: 0, totalMainProviderBalance: 0, currencyTypeId: 8
    }, { accessToken: demoAccessToken(), refreshToken: demoRefreshToken() });
    sendText(res, 200, okEnvelope(data), 'application/json; charset=utf-8');
    return true;
  }
  return false;
}

/* harvest receiver — the live logged-in tab POSTs captured responses here;
   files land in capture/api + manifest, same shape as the guest fixtures */
function sendHarvestJson(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(obj));
}
function serveHarvest(req, res) {
  let body = '';
  req.on('data', c => { body += c; if (body.length > 8000000) req.destroy(); });
  req.on('end', () => {
    try {
      const j = JSON.parse(body);
      const rawUrl = String(j.url || '');
      if (!rawUrl.startsWith('/api/') || rawUrl.includes('..')) throw new Error('bad url');
      const clean = rawUrl.split('?')[0].replace(/\/+$/, '');
      const method = String(j.method || 'GET').toUpperCase();
      const respText = String(j.respText || '');
      let file = 'api' + (clean.startsWith('/api/') ? clean.slice(4) : clean);
      const entry = { url: 'https://darazplay.life' + rawUrl, path: clean, method, status: j.httpStatus || 200, bytes: Buffer.byteLength(respText), auth: true };
      if (method === 'POST') {
        entry.bodySha = sha1(j.reqBody || '');
        entry.requestBody = j.reqBody || '';
        file += '.__' + entry.bodySha + '.auth.json';
      } else {
        entry.qsha = qshaOf(rawUrl) || undefined;
        /* same-path GET variants (per-id detail, turnover stats...) must not
           overwrite each other — qsha in the filename keeps them apart */
        file += (entry.qsha ? '.' + entry.qsha : '') + '.auth.json';
      }
      entry.file = file;
      const full = path.join(FIXTURES, file);
      fs.mkdirSync(path.dirname(full), { recursive: true });
      fs.writeFileSync(full, respText, 'utf8');
      const manifest = JSON.parse(fs.readFileSync(MANIFEST_FILE, 'utf8'));
      manifest.endpoints = (manifest.endpoints || []).filter(e => !(
        (e.method || 'GET').toUpperCase() === method && e.path === clean &&
        !!e.auth && (e.bodySha || '') === (entry.bodySha || '') && (e.qsha || '') === (entry.qsha || '')
      ));
      manifest.endpoints.push(entry);
      manifest.authCapturedAt = new Date().toISOString();
      fs.writeFileSync(MANIFEST_FILE, JSON.stringify(manifest, null, 2), 'utf8');
      loadFixtures();
      sendHarvestJson(res, 200, { ok: true, file, entries: fixtureEntries.length });
    } catch (e) {
      sendHarvestJson(res, 400, { ok: false, error: String((e && e.message) || e) });
    }
  });
}

/* asset receiver — the live payment-gateway tab POSTs static files here;
   they land under mirror/site/gateway/ mirroring the gateway's own paths */
function serveHarvestAsset(req, res) {
  let body = '';
  req.on('data', c => { body += c; if (body.length > 6000000) req.destroy(); });
  req.on('end', () => {
    try {
      const j = JSON.parse(body);
      const rel = String(j.path || '').replace(/^\/+/, '');
      if (!rel || rel.includes('..') || rel.includes('\\')) throw new Error('bad path');
      const dest = inside(path.join(SITE, 'gateway'), rel);
      if (!dest) throw new Error('escape');
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const buf = Buffer.from(String(j.base64 || ''), 'base64');
      fs.writeFileSync(dest, buf);
      sendHarvestJson(res, 200, { ok: true, path: rel, bytes: buf.length });
    } catch (e) {
      sendHarvestJson(res, 400, { ok: false, error: String((e && e.message) || e) });
    }
  });
}

/* mirrored payment gateway (autopayhere) files, served under /gateway/*
   with the origin rewritten in memory — same pattern as the JS bundles */
function serveGateway(res, pathname) {
  const f = inside(path.join(SITE, 'gateway'), pathname.slice('/gateway/'.length));
  if (!f || !fs.existsSync(f) || !fs.statSync(f).isFile()) return false;
  const ext = path.extname(f).toLowerCase();
  if (['.php', '.html', '.js', '.css', '.json', '.txt'].includes(ext)) {
    fs.readFile(f, 'utf8', (err, text) => {
      if (err) return sendText(res, 404, '404 — ' + pathname);
      let body = text.split('https://autopayhere.com').join('/gateway').split('http://autopayhere.com').join('/gateway')
        .split("window.location.origin + ''").join("window.location.origin + '/gateway'")
        .split('https://ialb.b888d888888.com/page/api/pg/pg_result.jsp').join('http://localhost:4300/bd/bn/member/transaction-result')
        .split('ialb.b888d888888.com').join('localhost:4300');
      if (pathname.endsWith('apay_cashin_multi_src_acc_mask.php') && lastDepositOrder) {
        body = body.split('5,000.00').join(lastDepositOrder.amountFmt).split('value="5000.00"').join('value="' + lastDepositOrder.amount + '"');
      }
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' });
      res.end(body);
    });
    return true;
  }
  sendFile(res, f);
  return true;
}

function serveApi(req, res, pathname, preBody) {
  const clean = pathname.replace(/\/+$/, '');
  const method = (req.method || 'GET').toUpperCase();

  let body = '';
  const handle = () => {
    if (serveAuthSpecial(req, res, clean, method, body)) return;
    const isAuth = !!req.headers.authorization
      || /[?&]isLogin=true(?:&|$)/.test(req.url || '')
      || (method === 'POST' && body.includes('"isLogin":true'));
    /* multi-select vendor tabs send checkboxGameCategory:["id1,id2,..."] —
       no single fixture exists for combos, so merge the per-category
       fixtures (dedupe by gameId) exactly like the real combined list */
    if (method === 'POST' && clean.endsWith('/provider/getGameListByCategory')) {
      try {
        const b = JSON.parse(body || '{}');
        let ids = [];
        const cbc = b.checkboxGameCategory;
        if (Array.isArray(cbc)) cbc.forEach(x => String(x).split(',').forEach(s => { const t = s.trim(); if (t && !ids.includes(t)) ids.push(t); }));
        else if (typeof cbc === 'string') ids = cbc.split(',').map(s => s.trim()).filter(Boolean);
        if (ids.length > 1) {
          const per = [];
          for (const id of ids) {
            const single = Object.assign({}, b, { checkboxGameCategory: [id] });
            const f = lookupFixture(method, clean, JSON.stringify(single), qshaOf(req.url || ''), isAuth);
            if (!f) continue;
            try { const d = JSON.parse(fs.readFileSync(f, 'utf8')).data; if (d) per.push(d); } catch {}
          }
          if (per.length > 1) {
            /* round-robin interleave: the live combined list is globally
               sorted, so the first page mixes vendors instead of grouping */
            const seen = new Set(), records = [];
            let total = 0;
            const lists = per.map(d => d.records || []);
            for (const d of per) total += (d.pageInfo && d.pageInfo.totalRecords) || (d.records || []).length;
            const pageSize0 = b.pageSize || 24;
            let progressed = true;
            while (progressed && records.length < pageSize0) {
              progressed = false;
              for (let li = 0; li < lists.length && records.length < pageSize0; li++) {
                const arr = lists[li];
                while (arr.length) {
                  const r = arr[0];
                  const k = r.gameId != null ? 'g' + r.gameId : JSON.stringify(r);
                  arr.shift();
                  if (seen.has(k)) continue;
                  seen.add(k); records.push(r); progressed = true;
                  break;
                }
              }
            }
            const pageSize = b.pageSize || 24;
            const data = Object.assign({}, per[0], {
              pageInfo: { totalPage: Math.max(1, Math.ceil(total / pageSize)), currentPage: 1, totalRecords: total, perPageSize: pageSize },
              records: records.slice(0, pageSize)
            });
            sendText(res, 200, okEnvelope(data), 'application/json; charset=utf-8');
            return;
          }
        }
      } catch {}
    }
    const file = lookupFixture(method, clean, method === 'GET' ? undefined : body, qshaOf(req.url || ''), isAuth);
    if (file) {
      /* Turnstile sitekey is domain-bound to the live origin; on localhost
         the widget never issues a token, silently blocking register submit.
         Swap in Cloudflare's always-pass test key at response time
         (fixture on disk untouched) so the demo flow can complete. */
      /* fixture JSON embeds absolute CDN image URLs — repoint them at the
         local mirror at response time so the demo is fully self-contained */
      return fs.readFile(file, 'utf8', (err, text) => {
        if (err) return sendText(res, 404, '404 — ' + file);
        let out = text.split('https://img.d4040p.com').join('/cdn/img.d4040p.com')
          .split('http://img.d4040p.com').join('/cdn/img.d4040p.com');
        if (clean.endsWith('/setting/getSiteSetting')) {
          out = out.replace(/"turnstileSiteKey"\s*:\s*"[^"]*"/, '"turnstileSiteKey":"1x00000000000000000000AA"');
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' });
        res.end(out);
      });
    }
    /* unknown endpoint: log it (method + body), answer with a valid success
       envelope (data null) so guarded pages render their empty states */
    fs.appendFileSync(MISS_LOG, method + ' ' + (req.url || clean) + (body ? ' BODY ' + body.slice(0, 2000) : '') + '\n');
    sendText(res, 200, okEnvelope(null), 'application/json; charset=utf-8');
  };
  if (preBody != null) { body = preBody; return handle(); }
  req.on('data', (c) => { body += c; if (body.length > 200000) req.destroy(); });
  req.on('end', handle);
}

/* Integration mode (step 3+): BT_BACKEND_URL=http://127.0.0.1:8002 makes
   /api/* proxy-first to Laravel; fixture layer is fallback on 404/error,
   and the demo seed is disabled (real guest -> real signup/login). */
const BT_BACKEND = process.env.BT_BACKEND_URL || '';
function proxyBt(req, res, pathname) {
  let body = '';
  req.on('data', (c) => { body += c; if (body.length > 200000) req.destroy(); });
  req.on('end', async () => {
    try {
      const headers = { 'Content-Type': req.headers['content-type'] || 'application/json' };
      if (req.headers.authorization) headers.Authorization = req.headers.authorization;
      const upstream = await fetch(BT_BACKEND.replace(/\/+$/, '') + req.url, {
        method: req.method, headers, body: body || undefined
      });
      const text = await upstream.text();
      if (upstream.status === 404 || upstream.status === 405 || (upstream.status >= 500 && text.trimStart().startsWith('<'))) return serveApi(req, res, pathname, body);
      res.writeHead(upstream.status, { 'Content-Type': upstream.headers.get('content-type') || 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
      res.end(text);
    } catch (e) {
      return serveApi(req, res, pathname, body);
    }
  });
}

/* The shell is served with a one-line demo-session seed injected in memory
   (artifact on disk unchanged): on first visit only (accessToken key absent)
   a demo token pair is planted so the real app boots logged-in and its own
   guards open the member pages. ?guest=1 skips the seed. After logout the
   app stores "" (not null), so the seed never resurrects a session. */
function sendShell(res, file) {
  fs.readFile(file, 'utf8', (err, text) => {
    if (err) return sendText(res, 404, '404 — ' + file);
    const seed = BT_BACKEND ? '' : '<script>try{if(location.search.indexOf("guest=1")<0&&localStorage.getItem("accessToken")===null){localStorage.setItem("accessToken","' + demoAccessToken() + '");localStorage.setItem("refreshToken","' + demoRefreshToken() + '");localStorage.setItem("accessTokenExp","' + (Math.floor(Date.now() / 1000) + 20 * 86400) + '");}}catch(e){}</script>';
    const body = text.replace(/(<head[^>]*>)/i, '$1' + seed);
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' });
    res.end(body === text ? seed + body : body);
  });
}

/* ------------------------------------------------------------------ */
const server = http.createServer((req, res) => {
  let pathname;
  try {
    pathname = decodeURIComponent((url.parse(req.url).pathname || '/'));
  } catch {
    pathname = '/';
  }

  if ((req.method || '').toUpperCase() === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization',
      'Access-Control-Max-Age': '86400'
    });
    return res.end();
  }

  if (pathname === '/__harvest' && req.method === 'POST') return serveHarvest(req, res);
  if (pathname === '/__asset' && req.method === 'POST') return serveHarvestAsset(req, res);

  /* mirrored gateway webservices (bpay_submit/cancel/...) — synthesized
     success responses shaped exactly as the gateway JS expects */
  if (pathname.startsWith('/gateway/emoney/webservices/')) {
    let b = '';
    req.on('data', c => { b += c; if (b.length > 200000) req.destroy(); });
    req.on('end', () => {
      const payload = pathname.endsWith('bpay_cancel.php')
        ? { status: 'ok', message: 'Cancelled' }
        : { status: 'ok', message: 'Success', records: [{ port: '', title: '', notification: '' }] };
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' });
      res.end(JSON.stringify(payload));
    });
    return;
  }

  if (pathname.startsWith('/gateway/')) {
    if (serveGateway(res, pathname)) return;
    return sendText(res, 404, '404 — ' + pathname);
  }

  /* step-7 game-launch stub: backend getGameUrl points here until real
     provider keys are wired (step 9) */
  if (pathname.startsWith('/bt-game-stub/')) {
    const q = new URLSearchParams((req.url || '').split('?')[1] || '');
    const esc = (s) => String(s || '').replace(/[<>&"']/g, '');
    const name = esc(q.get('gameName') || q.get('gameCode') || 'Game');
    const vendor = esc(q.get('vendorCode') || '');
    const code = esc(q.get('gameCode') || '');
    const bn = q.get('lang') === 'bn';
    const html = '<!DOCTYPE html><html lang="' + (bn ? 'bn' : 'en') + '"><head><meta charset="utf-8"><title>' + name + '</title>' +
      '<style>body{margin:0;font-family:sans-serif;background:#111827;color:#e5e7eb;display:flex;align-items:center;justify-content:center;min-height:100vh;text-align:center}h1{font-size:28px;margin:0 0 8px}p{color:#9ca3af;margin:4px 0}.box{max-width:560px;padding:24px}</style></head><body><div class="box">' +
      '<h1>' + name + '</h1><p>' + vendor + ' · ' + code + '</p>' +
      '<p>' + (bn ? 'এটি একটি ডেমো গেম লঞ্চ স্টাব — আসল গেম প্রোভাইডার কী যুক্ত হলে এখানে আসল গেম খুলবে।' : 'Demo game-launch stub — the real game opens here once provider keys are wired.') + '</p>' +
      '</div></body></html>';
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache', 'Access-Control-Allow-Origin': '*' });
    return res.end(html);
  }

  if (pathname.startsWith('/api/')) return BT_BACKEND ? proxyBt(req, res, pathname) : serveApi(req, res, pathname);

  if (pathname.startsWith('/cdn/')) {
    const f = inside(CDN, pathname.slice(5));
    if (!f) return sendText(res, 404, '404 — ' + pathname);
    /* JS bundles get the CDN-origin rewrite in memory; everything else is
       served byte-for-byte from the mirror */
    if (f.toLowerCase().endsWith('.js') && pathname.includes('/dp/h5/')) return sendBundle(res, f);
    return sendFile(res, f);
  }

  if (/^\/(assets|fonts|BDT|awp|upload)\//i.test(pathname)) {
    /* the live site serves these from two roots; check both mirror copies */
    const candidates = [
      inside(path.join(CDN, 'darazplay.life'), pathname),
      inside(path.join(CDN, 'img.d4040p.com', 'dp', 'h5'), pathname)
    ].filter(Boolean);
    for (const f of candidates) if (fs.existsSync(f) && fs.statSync(f).isFile()) return sendFile(res, f);
    return sendText(res, 404, '404 — ' + pathname);
  }

  if (pathname === '/styles-desktop.css' || pathname === '/styles-mobile.css') {
    return sendFile(res, path.join(SITE, pathname.slice(1)));
  }

  /* static snapshot of the hydrated DOM, kept for reference */
  if (pathname === '/snapshot' || pathname.startsWith('/snapshot/')) {
    const rest = pathname.replace(/^\/snapshot/, '') || '/bd/bn';
    const slug = rest.replace(/^\/+|\/+$/g, '').replace(/\//g, '_') || 'bd_bn';
    const f = path.join(PAGES, slug + '.html');
    return sendFile(res, fs.existsSync(f) ? f : path.join(PAGES, 'bd_bn.html'));
  }

  /* anything with an extension: plain file from site/ — a miss is a real 404,
     never the app shell (that would hand scripts a text/html body) */
  if (path.extname(pathname)) {
    const f = inside(SITE, pathname);
    if (f && fs.existsSync(f) && fs.statSync(f).isFile()) return sendFile(res, f);
    return sendText(res, 404, '404 — ' + pathname);
  }

  /* everything else is the Angular app shell (client router takes over) */
  const shell = path.join(RT, 'index.html');
  if (fs.existsSync(shell)) return sendShell(res, shell);
  return sendText(res, 503, 'runtime shell missing — run: node build_runtime.js');
});

server.listen(PORT, () => {
  console.log('demo      → http://localhost:' + PORT + '/bd/bn');
  console.log('snapshot  → http://localhost:' + PORT + '/snapshot/bd/bn');
  console.log('api fixes :', fixtureEntries.length, '(' + FIXTURES + ')');
  console.log('shell     :', fs.existsSync(path.join(RT, 'index.html')) ? 'site/rt/index.html' : 'MISSING');
});
