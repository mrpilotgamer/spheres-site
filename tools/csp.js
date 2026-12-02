#!/usr/bin/env node
/* Spheres Character Sheet: the page's script policy (Content-Security-Policy).

   Since 2026-12-02 the sheet's scripts are files (public/js/*.js, public/lib/libs.js), so the policy allows the site's own
   scripts ('self') instead of naming inline scripts by hash, and it no longer changes when the page is edited. It is kept in
   firebase.json and firebase.emulators.json (tests/config-check.js fails if they differ from what this tool works out).

     node tools/csp.js                                print the policy for public/index.html
     node tools/csp.js --write firebase.json          put it into that config (run it for firebase.emulators.json too)

   Enforced (2026-12-02; report-only from 2026-11-09): browsers block anything the policy doesn't allow. If something real is
   blocked (the console, F12, says "Content-Security-Policy"), the quick way back is MODE = 'report-only' below, then --write
   both configs and deploy. If the page ever gets an inline script again, its hash is added automatically (still allowed).

   Kept out of public/, so it's never deployed. */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const MODE = 'enforce';   // 'enforce' or 'report-only'
const ROOT = path.resolve(__dirname, '..');

/* every inline script the browser runs (type="module" or no type): not the JSON data blocks, not scripts with src= */
function inlineScripts(html) {
  const out = [], re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    const attrs = m[1], type = (/\btype\s*=\s*"([^"]*)"/i.exec(attrs) || [])[1] || '';
    if (/\bsrc\s*=/i.test(attrs)) continue;
    if (type && !/^(module|text\/javascript|application\/javascript)$/i.test(type)) continue;
    out.push(m[2]);
  }
  return out;
}
const hash = s => "'sha256-" + crypto.createHash('sha256').update(s, 'utf8').digest('base64') + "'";

function policy(html) {
  const scripts = inlineScripts(html);
  if (!/<script src="js\/[a-z0-9-]+\.js"><\/script>/.test(html)) throw new Error('no js/*.js script tags found in the page: is this the sheet?');
  const d = {
    'default-src': ["'self'"],
    /* the sheet's own scripts; Firebase from gstatic; Google sign-in loads its helper from apis.google.com */
    'script-src': ["'self'"].concat(scripts.map(hash), ['https://www.gstatic.com', 'https://apis.google.com']),
    /* nobody else's site may show the sheet in a frame */
    'frame-ancestors': ["'self'"],
    /* the database, sign-in and its tokens */
    'connect-src': ["'self'", 'https://firestore.googleapis.com', 'https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com',
      'https://www.googleapis.com', 'https://apis.google.com', 'https://www.gstatic.com'],
    /* the sign-in window and its hidden helper frame (served from the site itself, or the firebaseapp.com address) */
    'frame-src': ["'self'", 'https://spheres-character-sheet.firebaseapp.com', 'https://spheres-character-sheet.web.app', 'https://accounts.google.com', 'https://apis.google.com'],
    /* account pictures come from Google; downloads and pictures made by the page use blob: and data: */
    'img-src': ["'self'", 'data:', 'blob:', 'https://*.googleusercontent.com'],
    /* the page sets styles inline all over (style="…"), and loads its fonts from Google Fonts */
    'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
    'font-src': ["'self'", 'https://fonts.gstatic.com'],
    'object-src': ["'none'"],
    'base-uri': ["'none'"],
    'form-action': ["'none'"],
  };
  return { text: Object.keys(d).map(k => k + ' ' + d[k].join(' ')).join('; '), scripts: scripts.length };
}

function write(configPath, text) {
  const file = path.resolve(configPath), cfg = JSON.parse(fs.readFileSync(file, 'utf8'));
  let n = 0;
  for (const h of cfg.hosting.headers || []) {
    /* the page blocks that already carry the framing policy (the same paths also have separate caching blocks) */
    if ((h.source !== '/' && h.source !== '**/*.html') || !h.headers.some(x => /^Content-Security-Policy/.test(x.key))) continue;
    /* the whole policy in one header, framing rules included (frame-ancestors only counts in an enforced header, so in
       report-only mode the enforced header keeps just the framing rules); writing again gives the same result */
    h.headers = h.headers.filter(x => x.key !== 'Content-Security-Policy-Report-Only' && x.key !== 'Content-Security-Policy');
    if (MODE === 'enforce') h.headers.push({ key: 'Content-Security-Policy', value: text });
    else h.headers.push({ key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'none'; form-action 'none'" },
      { key: 'Content-Security-Policy-Report-Only', value: text });
    n++;
  }
  if (n !== 2) throw new Error(configPath + ': expected the "/" and "**/*.html" header blocks, found ' + n);
  const raw = fs.readFileSync(file, 'utf8'), ind = /\n( +)"/.exec(raw);
  fs.writeFileSync(file, JSON.stringify(cfg, null, ind ? ind[1].length : 2) + '\n');
  return n;
}

if (require.main === module) {
  const html = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8'), p = policy(html);
  const i = process.argv.indexOf('--write');
  if (i > 0) { write(process.argv[i + 1] || path.join(ROOT, 'firebase.json'), p.text); console.log('Wrote the script policy (' + MODE + ', ' + p.scripts + ' inline scripts) to ' + (process.argv[i + 1] || 'firebase.json')); }
  else console.log(p.text);
}
module.exports = { policy, inlineScripts, MODE, write };
