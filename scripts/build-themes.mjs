// Construit themes.json : quelques thèmes par titre des listes Eduscol, déduits du titre,
// des descriptions Google Books et des sujets / descriptions Open Library.
// Seuls les thèmes sont enregistrés, jamais les textes des descriptions.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const M = require(join(ROOT, 'match.js'));
const T = require(join(ROOT, 'scripts', 'themes.js'));
const D = JSON.parse(readFileSync(join(ROOT, 'data.json'), 'utf8'));
const GB = process.env.GB_BASE || 'https://www.googleapis.com/books/v1';
const OL = process.env.OL_BASE || 'https://openlibrary.org';
const ONLY = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null;
const UA = 'eduscol-scan (https://github.com/benjamalin/eduscol-scan)';
const sleep = ms => new Promise(r => setTimeout(r, ms));

let gbPauseUntil = 0; // Google Books nous limite : on le saute quelques minutes, sans attendre
async function getJSON(url) {
  for (let k = 0; k < 3; k++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(15000) });
      if (r.ok) return await r.json();
      if (r.status === 404) return null;
      if (r.status === 429 || r.status === 403) { if (url.startsWith(GB)) gbPauseUntil = Date.now() + 5 * 60000; throw new Error('HTTP ' + r.status); }
      if (r.status < 500) throw new Error('HTTP ' + r.status);
    } catch (e) { if (k === 2 || /HTTP 4/.test(e.message)) throw e; }
    await sleep(2000);
  }
  throw new Error('échec');
}
const match = (e, title, authors) => M.matches(e, title || '', authors || []);
const strip = s => String(s || '').replace(/<[^>]+>/g, ' ');

async function texts(e) {
  const qt = M.queryTitle(e), sn = M.surnames(e)[0];
  const out = { desc: [], subj: [] };
  const gb = Date.now() < gbPauseUntil ? null : await getJSON(`${GB}/volumes?q=${encodeURIComponent('intitle:' + qt + (sn ? ' inauthor:' + sn : ''))}&maxResults=15&printType=books&langRestrict=fr`).catch(() => null);
  for (const it of gb?.items || []) {
    const v = it.volumeInfo || {};
    if (!match(e, v.title, v.authors) && !match(e, `${v.title} ${v.subtitle || ''}`, v.authors)) continue;
    if (v.description) out.desc.push(strip(v.description));
    if (out.desc.length >= 3) break;
  }
  const ol = await getJSON(`${OL}/search.json?title=${encodeURIComponent(qt)}${sn ? '&author=' + encodeURIComponent(sn) : ''}&fields=key,title,author_name,subject&limit=10`).catch(() => null);
  const docs = (ol?.docs || []).filter(d => match(e, d.title, d.author_name));
  for (const d of docs.slice(0, 3)) out.subj.push(...(d.subject || []).slice(0, 40));
  if (docs[0]?.key) {
    const w = await getJSON(`${OL}${docs[0].key}.json`).catch(() => null);
    const desc = w && (typeof w.description === 'string' ? w.description : w.description?.value);
    if (desc) out.desc.push(strip(desc));
  }
  return { ...out, gbOk: !!gb, olOk: !!ol };
}

function themesOf(e, t) {
  const total = {};
  const add = (sc, w) => { for (const [k, n] of Object.entries(sc)) total[k] = (total[k] || 0) + n * w; };
  add(T.score(M.norm(e.t)), 3);
  for (const d of t.desc) add(T.score(M.norm(d)), 1);
  add(T.score(M.norm(t.subj.join(' . '))), 2);
  return Object.entries(total).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k]) => k);
}

async function main() {
  const out = {}, todo = ONLY ? D.filter(e => ONLY.includes(e.i)) : D;
  let n = 0, withText = 0, fails = 0;
  for (const e of todo) {
    let t;
    try { t = await texts(e); } catch { t = { desc: [], subj: [], gbOk: false, olOk: false }; }
    if (!t.gbOk && !t.olOk) fails++;
    if (t.desc.length || t.subj.length) withText++;
    out[e.i] = themesOf(e, t);
    console.log(`${String(++n).padStart(3)}/${todo.length}  ${out[e.i].join(', ') || '—'}  ·  ${e.t}`);
    await sleep(600);
  }
  const tagged = Object.values(out).filter(x => x.length).length;
  console.log(`\nTitres avec un texte : ${withText}/${todo.length} · avec au moins un thème : ${tagged} · échecs : ${fails}`);
  if (ONLY) return;
  const file = join(ROOT, 'themes.json');
  if (existsSync(file)) {
    const prev = JSON.parse(readFileSync(file, 'utf8'));
    const prevTagged = Object.values(prev.t || {}).filter(x => x.length).length;
    if (tagged < prevTagged * 0.8) { console.error('Forte baisse des thèmes : fichier non remplacé.'); process.exit(1); }
  }
  if (fails > todo.length * 0.3) { console.error('Trop d\'échecs réseau : fichier non écrit.'); process.exit(1); }
  writeFileSync(file, JSON.stringify({ generated: new Date().toISOString().slice(0, 10), t: out }));
  console.log('themes.json écrit.');
}
main();
