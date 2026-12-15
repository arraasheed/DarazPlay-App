/**
 * split_capture.js — unpack capture/dp-capture.json (pulled from the live tab)
 * into a runtime fixture tree the local server can serve verbatim.
 *
 *   capture/api/<path>.json          real /api/bt/v1/* response bodies
 *   capture/i18n/bn.json             real translation bundle
 *   capture/resources.json           every URL the live session requested
 *   capture/manifest.json            per-endpoint index (path -> file, bytes, status)
 */
'use strict';
const fs = require('fs');
const path = require('path');

const DIR = __dirname;
const cap = JSON.parse(fs.readFileSync(path.join(DIR, 'dp-capture.json'), 'utf8'));

const apiDir = path.join(DIR, 'api');
const i18nDir = path.join(DIR, 'i18n');
fs.mkdirSync(apiDir, { recursive: true });
fs.mkdirSync(i18nDir, { recursive: true });

function safePath(u) {
  const p = new URL(u);
  return p.pathname.replace(/^\/+/, '');
}

const manifest = { capturedAt: cap.capturedAt, origin: cap.origin, endpoints: [] };

for (const [u, rec] of Object.entries(cap.api)) {
  const rel = safePath(u); // api/bt/v1/...
  const dest = path.join(DIR, rel.split('/').join(path.sep));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  let body = rec.body || '';
  try { body = JSON.stringify(JSON.parse(body), null, 0); } catch {}
  fs.writeFileSync(dest, body, 'utf8');
  manifest.endpoints.push({
    url: u,
    path: '/' + rel,
    status: rec.status || null,
    bytes: Buffer.byteLength(body),
    file: path.relative(DIR, dest).split(path.sep).join('/')
  });
}

if (cap.i18n && cap.i18n.body) {
  const dest = path.join(i18nDir, 'bn.json');
  fs.writeFileSync(dest, cap.i18n.body, 'utf8');
  manifest.i18n = { url: cap.i18n.url, bytes: Buffer.byteLength(cap.i18n.body) };
}

fs.writeFileSync(path.join(DIR, 'resources.json'), JSON.stringify(cap.resources, null, 2), 'utf8');
fs.writeFileSync(path.join(DIR, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');

console.log('api endpoints:', manifest.endpoints.length);
for (const e of manifest.endpoints) console.log('  ', String(e.bytes).padStart(8), e.path);
console.log('i18n:', manifest.i18n ? manifest.i18n.bytes + ' bytes' : 'none');
console.log('resources:', cap.resources.length);
