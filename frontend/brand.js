/**
 * brand.js — the white-label switch, as a working tool.
 *
 * The site has one codebase and 603 CSS custom properties. Only ~32 of them are
 * primitives; the other 571 are var() aliases that follow automatically. So a
 * brand is: 32 colour values + 9 image files + one CDN domain + i18n copy.
 *
 *   node brand.js list                     list registered brands + status
 *   node brand.js css <id>                 print the :root override block
 *   node brand.js css <id> --dark          same, algorithmically darkened
 *   node brand.js check                    validate every brand, write _audit/brands.json
 *   node brand.js harvest "<id>"           print the browser snippet to capture a tenant
 *
 * No network, no dependencies, read-only except for the audit file.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const REG = path.join(ROOT, 'brands.json');
const OUT = path.join(ROOT, '..', 'Gemini_Build_Packet', '_audit', 'brands.json');

/* ---------------------------------------------------------------- helpers */
function readRegistry() {
  if (!fs.existsSync(REG)) {
    console.error('brands.json missing at ' + REG);
    process.exit(1);
  }
  const reg = JSON.parse(fs.readFileSync(REG, 'utf8'));
  if (!Array.isArray(reg.brands)) {
    console.error('brands.json has no "brands" array');
    process.exit(1);
  }
  return reg;
}

const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const VAR = /^var\(--[a-z0-9-]+\)$/i;

function parseColour(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  if (!HEX.test(s)) return null;
  let h = s.slice(1);
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function luminance(rgb) {
  const f = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2];
}

function contrast(a, b) {
  const la = luminance(a), lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function resolve(value, prims, depth = 0) {
  if (depth > 4) return null;
  if (typeof value !== 'string') return null;
  const m = value.match(/^var\((--[a-z0-9-]+)\)$/i);
  if (!m) return parseColour(value) ? value.trim() : null;
  return resolve(prims[m[1]], prims, depth + 1);
}

function toHex(rgb) {
  return '#' + rgb.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

/* RGB ⇄ HSL, so derived themes keep hue and saturation and only move
   lightness. Inverting RGB turns yellow into blue — never do that. */
function rgbToHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h / 6, s, l];
}

function hslToHex([h, s, l]) {
  if (s === 0) return toHex([l * 255, l * 255, l * 255]);
  const hue2rgb = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  return toHex([
    hue2rgb(p, q, h + 1 / 3) * 255,
    hue2rgb(p, q, h) * 255,
    hue2rgb(p, q, h - 1 / 3) * 255
  ]);
}

/* Flip lightness, keep hue + saturation. */
function flipLightness(hex, clampLow = 0.07, clampHigh = 0.93) {
  const rgb = parseColour(hex);
  if (!rgb) return hex;
  const [h, s, l] = rgbToHsl(rgb);
  const nl = Math.min(clampHigh, Math.max(clampLow, 1 - l));
  return hslToHex([h, s, nl]);
}

/* ------------------------------------------------------------------ actions */
function list(reg) {
  const w = Math.max(...reg.brands.map((b) => b.name.length), 4);
  console.log('id'.padEnd(12) + 'brand'.padEnd(w + 3) + 'status');
  console.log('-'.repeat(12 + w + 3 + 18));
  for (const b of reg.brands) console.log(b.id.padEnd(12) + b.name.padEnd(w + 3) + b.status);
  const got = reg.brands.filter((b) => b.primitives).length;
  console.log('\n' + got + ' of ' + reg.brands.length + ' brands carry a captured palette');
}

function css(id, dark) {
  const reg = readRegistry();
  const b = reg.brands.find((x) => x.id === id);
  if (!b) {
    console.error('unknown brand id "' + id + '". known: ' + reg.brands.map((x) => x.id).join(', '));
    process.exit(1);
  }
  if (!b.primitives) {
    console.error('brand "' + id + '" has no palette (status: ' + b.status + ').');
    console.error('harvest it first:  node brand.js harvest "' + id + '"');
    process.exit(1);
  }
  let prims = Object.assign({}, b.primitives);
  if (dark) {
    /* Only the surface ladder and the on-surface inks move. `--black-100` /
       `--white-100` are absolute inks used by overlays and card art in both
       themes, so they stay put — flipping them is what turns a dark theme
       into an unreadable one. Lightness is clamped to [0.07, 0.93] so nothing
       collapses to pure black or pure white. */
    const flipClamped = (hex) => {
      const rgb = parseColour(hex);
      if (!rgb) return hex;
      const [h, s, l] = rgbToHsl(rgb);
      const nl = Math.min(0.93, Math.max(0.07, 1 - l));
      return hslToHex([h, s, nl]);
    };
    for (const k of Object.keys(prims)) {
      if (/^--background-\d+$/.test(k) || k === '--surface-default') {
        if (HEX.test(prims[k])) prims[k] = flipClamped(prims[k]);
      }
    }
    prims['--on-surface-primary'] = 'var(--white-90)';
    prims['--on-surface-secondary'] = 'var(--white-70)';
    prims['--on-surface-tertiary'] = 'var(--white-50)';
    /* pick the legible label colour for the two signal colours */
    const best = (bgKey, light, darkOn) => {
      const bg = resolve(prims[bgKey], prims);
      if (!bg) return light;
      const cLight = contrast(parseColour(bg), parseColour('#ffffff'));
      const cDark = contrast(parseColour(bg), parseColour('#111111'));
      return cLight >= cDark ? light : darkOn;
    };
    prims['--on-primary'] = best('--primary-500', 'var(--white-100)', 'var(--black-100)');
    prims['--on-secondary'] = best('--secondary-500', 'var(--white-100)', 'var(--black-100)');
  }
  const lines = Object.entries(prims).map(([k, v]) => '  ' + k + ': ' + v + ';');
  const header = dark
    ? '/* ' + b.name + ' — DERIVED dark variant (algorithmic inversion, not a captured palette) */'
    : '/* ' + b.name + ' — captured primitives' + (b.status === 'live-capture' ? '' : ' (' + b.status + ')') + ' */';
  return header + '\n:root {\n' + lines.join('\n') + '\n}\n';
}

function check() {
  const reg = readRegistry();
  const required = reg.required || [];
  const report = { generatedAt: new Date().toISOString(), required, brands: [] };
  let fail = 0;

  for (const b of reg.brands) {
    const problems = [];
    const prims = b.primitives || {};

    if (!b.primitives) problems.push('no palette captured (status: ' + b.status + ')');
    else {
      for (const k of required) if (!(k in prims)) problems.push('missing token ' + k);
      for (const [k, v] of Object.entries(prims)) {
        if (typeof v !== 'string') { problems.push(k + ' is not a string'); continue; }
        if (/^--(black|white)-\d+$/.test(k)) continue;           /* alpha ladders are rgba() */
        if (!HEX.test(v) && !VAR.test(v)) problems.push(k + ' is neither hex nor a var(): ' + v);
      }
      const pairs = [
        ['--primary-500', '--on-primary', 4.5, 'CTA label on primary'],
        ['--secondary-500', '--on-secondary', 4.5, 'text on secondary'],
        ['--black-100', '--surface-default', 4.5, 'body text on page']
      ];
      for (const [fg, bg, min, label] of pairs) {
        if (!(fg in prims) || !(bg in prims)) continue;
        const f = resolve(prims[fg], prims), g = resolve(prims[bg], prims);
        if (!f || !g) { problems.push(label + ': cannot resolve ' + fg + '/' + bg); continue; }
        const c = contrast(parseColour(f), parseColour(g));
        if (c < min) problems.push(label + ' contrast ' + c.toFixed(2) + ':1 < ' + min + ':1');
      }
      if (b.assets) {
        for (const [k, rel] of Object.entries(b.assets)) {
          /* root-relative (/awp/…) resolves against the CDN host root, plain
             paths resolve inside the h5 app root */
          const p = rel.startsWith('/')
            ? path.join(ROOT, 'site', 'cdn', 'img.d4040p.com', rel.replace(/^\//, ''))
            : path.join(ROOT, 'site', 'cdn', 'img.d4040p.com', 'dp', 'h5', rel);
          if (!fs.existsSync(p)) problems.push('asset missing in mirror: ' + k + ' → ' + rel);
        }
      } else problems.push('no assets block');
    }

    if (problems.length) fail++;
    report.brands.push({ id: b.id, name: b.name, status: b.status, ok: problems.length === 0, problems });
  }

  fs.mkdirSync(path.dirname(OUT), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(report, null, 2), 'utf8');

  for (const r of report.brands) {
    console.log((r.ok ? 'OK   ' : 'FAIL ') + r.name.padEnd(14) + r.status + (r.ok ? '' : '\n      - ' + r.problems.join('\n      - ')));
  }
  console.log('\n' + (report.brands.length - fail) + ' ok / ' + fail + ' with problems → ' + OUT);
  return fail ? 1 : 0;
}

function harvest(id) {
  return `/* Run in the live tenant's tab (same origin), then save the file as
   capture/brand-<id>.json and merge into brands.json with:
       node brand.js merge <id> capture/brand-<id>.json

   Actually executed snippet: */
(async () => {
  var cs = getComputedStyle(document.documentElement);
  var names = Array.from(cs).filter(function (n) { return n.indexOf('--') === 0; });
  var prims = {};
  names.forEach(function (n) {
    if (/^--(primary|secondary)-\\d00$/.test(n) || n === '--tertiary' ||
        /^--background-\\d+$/.test(n) || n === '--surface-default' ||
        n === '--on-primary' || n === '--on-secondary' || n === '--on-surface-primary' ||
        n === '--black-100' || n === '--white-100') {
      prims[n] = cs.getPropertyValue(n).trim();
    }
  });
  var setting = await fetch('/api/bt/v1/setting/getSiteSetting?isLogin=false&currencyTypeId=8&languageTypeId=8&dataPlatformTypeId=2')
    .then(function (r) { return r.json(); }).then(function (j) { return j.data || {}; });
  var out = {
    id: ${JSON.stringify(id)},
    name: (setting.PWASetting && setting.PWASetting.shortName) || location.host,
    status: 'live-capture',
    cdn: setting.cdnDomain,
    primitives: prims,
    pwa: setting.PWASetting && { name: setting.PWASetting.name, shortName: setting.PWASetting.shortName },
    capturedFrom: location.href,
    capturedAt: new Date().toISOString()
  };
  var blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'brand-${id}.json';
  document.body.appendChild(a); a.click();
  return out;
})()`;
}

function merge(id, file) {
  const reg = readRegistry();
  if (!fs.existsSync(file)) {
    console.error('no such capture file: ' + file);
    process.exit(1);
  }
  const cap = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!cap.primitives || typeof cap.primitives !== 'object') {
    console.error('capture has no "primitives" object — was it produced by `brand.js harvest`?');
    process.exit(1);
  }
  let b = reg.brands.find((x) => x.id === id);
  if (!b) { b = { id }; reg.brands.push(b); }
  Object.assign(b, cap, { id });
  b.status = 'live-capture';
  fs.writeFileSync(REG, JSON.stringify(reg, null, 2) + '\n', 'utf8');
  console.log('merged ' + Object.keys(cap.primitives).length + ' primitives into "' + id + '"');
}

/* --------------------------------------------------------------------- cli */
const [action, arg1, arg2] = process.argv.slice(2);

switch (action) {
  case 'list':
    list(readRegistry());
    break;
  case 'css': {
    if (!arg1) { console.error('usage: node brand.js css <id> [--dark]'); process.exit(1); }
    process.stdout.write(css(arg1, arg2 === '--dark'));
    break;
  }
  case 'check':
    process.exit(check());
    break;
  case 'harvest': {
    if (!arg1) { console.error('usage: node brand.js harvest <id>   (prints a browser snippet)'); process.exit(1); }
    console.log(harvest(arg1));
    break;
  }
  case 'merge': {
    if (!arg1 || !arg2) { console.error('usage: node brand.js merge <id> <capture.json>'); process.exit(1); }
    merge(arg1, arg2);
    break;
  }
  default:
    console.log('usage:');
    console.log('  node brand.js list');
    console.log('  node brand.js css <id> [--dark]');
    console.log('  node brand.js check');
    console.log('  node brand.js harvest <id>');
    console.log('  node brand.js merge <id> <capture.json>');
    process.exit(action ? 1 : 0);
}
