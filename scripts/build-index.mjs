// Construit isbn-index.json : pour chaque titre des listes Eduscol, les ISBN de ses
// éditions françaises, trouvés dans le catalogue de la BnF (SRU) et dans Open Library.
// Lancé par la GitHub Action .github/workflows/build-index.yml (Node 20+).
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const M = require(join(ROOT, 'match.js'));
const D = JSON.parse(readFileSync(join(ROOT, 'data.json'), 'utf8'));

const BNF = process.env.BNF_BASE || 'https://catalogue.bnf.fr/api/SRU';
const OL = process.env.OL_BASE || 'https://openlibrary.org';
const ONLY = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null; // pour tester quelques titres
const PAGE = 50;
const UA = 'eduscol-scan (https://github.com/benjamalin/eduscol-scan)';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function get(url, tries = 4) {
  for (let k = 0; k < tries; k++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': UA }, signal: AbortSignal.timeout(30000) });
      if (r.ok) return await r.text();
      if (r.status !== 429 && r.status < 500) throw new Error('HTTP ' + r.status);
    } catch (e) { if (k === tries - 1) throw e; }
    await sleep(2000 * (k + 1) ** 2);
  }
  throw new Error('échec ' + url);
}

const ent = s => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
const all = (xml, tag) => [...xml.matchAll(new RegExp(`<dc:${tag}[^>]*>([\\s\\S]*?)</dc:${tag}>`, 'g'))].map(m => ent(m[1]).trim());

// Notices Dublin Core de la BnF -> [{title, sub, authors, isbns}]
export function parseBnf(xml) {
  const out = [];
  for (const m of xml.matchAll(/<(?:\w+:)?recordData>([\s\S]*?)<\/(?:\w+:)?recordData>/g)) {
    const rec = m[1];
    const full = all(rec, 'title')[0] || '';
    const main = full.split(' / ')[0];                 // « Titre : sous-titre / Auteur ; illustrations… »
    const [title, ...rest] = main.split(' : ');
    const authors = [...all(rec, 'creator'), ...all(rec, 'contributor')];
    const isbns = [];
    for (const id of all(rec, 'identifier')) {
      if (!/ISBN|EAN/i.test(id)) continue;
      for (const c of id.match(/[0-9][0-9Xx -]{8,20}[0-9Xx]/g) || []) isbns.push(c);
    }
    out.push({ title: title.trim(), sub: rest.join(' : ').trim(), authors, isbns });
  }
  const n = +(xml.match(/<(?:\w+:)?numberOfRecords>(\d+)</) || [])[1] || 0;
  return { records: out, total: n };
}

// mots significatifs seulement : évite les échecs sur les apostrophes (« d'Houdini ») et la ponctuation
const cql = s => M.sig(s).filter(w => w.length > 1).join(' ');
async function bnf(e, { withAuthor = true } = {}) {
  const qt = cql(M.queryTitle(e)), sn = M.surnames(e)[0];
  let q = `bib.title all "${qt}"`;
  if (sn && withAuthor) q += ` and bib.author all "${sn}"`;
  const several = !sn || /plusieurs/i.test(e.e) || e.g === 'P';
  const maxPages = several ? 8 : 3;
  const recs = [];
  for (let p = 0; p < maxPages; p++) {
    const url = `${BNF}?version=1.2&operation=searchRetrieve&recordSchema=dublincore&maximumRecords=${PAGE}&startRecord=${p * PAGE + 1}&query=${encodeURIComponent(q)}`;
    const { records, total } = parseBnf(await get(url));
    recs.push(...records);
    if ((p + 1) * PAGE >= total || !records.length) break;
    await sleep(300);
  }
  return recs;
}
async function openLibrary(e) {
  const qt = M.queryTitle(e), sn = M.surnames(e)[0];
  const url = `${OL}/search.json?title=${encodeURIComponent(qt)}${sn ? '&author=' + encodeURIComponent(sn) : ''}&fields=title,subtitle,author_name,isbn&limit=100`;
  const j = JSON.parse(await get(url));
  return (j.docs || []).map(d => ({ title: d.title || '', sub: d.subtitle || '', authors: d.author_name || [], isbns: d.isbn || [] }));
}

const match = (e, c) => M.matches(e, c.title, c.authors) || (c.sub && M.matches(e, c.title + ' ' + c.sub, c.authors));

async function main() {
  const isbn = {}, counts = {}, fails = [];
  const src = { bnf: 0, ol: 0 };
  const todo = ONLY ? D.filter(e => ONLY.includes(e.i)) : D;
  let pos = 0, n = 0;
  const worker = async () => {
    while (pos < todo.length) {
      const e = todo[pos++];
      const found = new Set();
      let ok = 0;
      for (const [name, fn] of [['bnf', bnf], ['ol', openLibrary]]) {
        try {
          for (const c of await fn(e)) if (match(e, c)) for (const raw of c.isbns) {
            const i = M.toIsbn13(raw);
            if (i && M.isFrench(i) && !found.has(i)) { found.add(i); src[name]++; }
          }
          ok++;
        } catch (err) { console.warn(`  ${name} ✗ ${e.t} : ${err.message}`); }
      }
      // 2e chance : sans l'auteur dans la requête, puis morceau par morceau pour les titres à virgule
      if (ok && !found.size) {
        const variants = [e];
        if (e.t.includes(', ')) for (const part of e.t.replace(/\([^)]*\)/g, '').split(', ')) if (M.sig(part).some(w => w.length >= 4)) variants.push({ ...e, k: 'Variante', t: part.trim() });
        for (const v of variants) {
          try {
            for (const c of await bnf(v, { withAuthor: v !== e })) if (match(v, c)) for (const raw of c.isbns) {
              const i = M.toIsbn13(raw);
              if (i && M.isFrench(i) && !found.has(i)) { found.add(i); src.bnf++; }
            }
          } catch {}
          if (found.size) break;
          await sleep(300);
        }
      }
      if (!ok) fails.push(e.i);
      for (const i of found) (isbn[i] ||= []).includes(e.i) || isbn[i].push(e.i);
      counts[e.i] = found.size;
      n++;
      console.log(`${String(n).padStart(3)}/${todo.length}  ${String(found.size).padStart(3)} ISBN  ${e.t}`);
      await sleep(400);
    }
  };
  await Promise.all([worker(), worker(), worker()]);

  const covered = Object.values(counts).filter(x => x > 0).length;
  console.log(`\nTitres couverts : ${covered}/${todo.length} · ISBN : ${Object.keys(isbn).length} (BnF ${src.bnf}, Open Library ${src.ol}) · échecs : ${fails.length}`);
  if (ONLY) return;
  // garde-fou : si le réseau a lâché, on ne remplace pas un bon index par un mauvais
  const file = join(ROOT, 'isbn-index.json');
  if (existsSync(file)) {
    const prev = JSON.parse(readFileSync(file, 'utf8'));
    const prevCovered = Object.values(prev.counts || {}).filter(x => x > 0).length;
    if (covered < prevCovered * 0.8) { console.error(`Couverture en forte baisse (${covered} < ${prevCovered}) : index non remplacé.`); process.exit(1); }
  }
  if (fails.length > D.length * 0.2) { console.error('Trop d\'échecs réseau : index non écrit.'); process.exit(1); }
  const sorted = Object.fromEntries(Object.keys(isbn).sort().map(k => [k, isbn[k].sort((a, b) => a - b)]));
  writeFileSync(file, JSON.stringify({ generated: new Date().toISOString().slice(0, 10), counts, isbn: sorted }));
  console.log('isbn-index.json écrit.');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();
