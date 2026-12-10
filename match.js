// Fonctions pures : normalisation, ISBN, rapprochement titre/auteur.
(function (root) {
  const STOP = new Set(('le la les l un une des de du d et a au aux en pour par sur dans qui que ou ' +
    'ne pas se sa son ses ce cette mon ma mes tu te il elle on y vol tome t the of and').split(' '));

  function norm(s) {
    return (s || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/ø/g, 'o').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  const toks = s => norm(s).split(' ').filter(Boolean);
  const sig = s => { const t = toks(s); const f = t.filter(w => !STOP.has(w) && !/^\d+$/.test(w)); return f.length ? f : t; };

  // Titre utilisé pour chercher et comparer : sans parenthèses ; pour une BD « Série, Album » on garde l'album.
  function queryTitle(e) {
    let t = e.t.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    if (e.k === 'Bandes dessinées' && t.includes(', ')) t = t.slice(t.indexOf(', ') + 2);
    return t.replace(/[,….]+$/, '').trim();
  }
  // Noms de famille des auteurs ("Grimm, Jacob & Wilhelm" -> ["grimm"])
  function surnames(e) {
    if (!e.a) return [];
    return e.a.split(/\s*&\s*/).map(p => p.split(',')[0]).flatMap(p => sig(p)).filter(w => w.length >= 3);
  }
  function isbnCheck13(d12) {
    let s = 0; for (let i = 0; i < 12; i++) s += +d12[i] * (i % 2 ? 3 : 1);
    return (10 - s % 10) % 10;
  }
  // Renvoie un ISBN-13 valide ou null. Accepte ISBN-10 et EAN-13.
  function toIsbn13(raw) {
    const s = String(raw || '').toUpperCase().replace(/[^0-9X]/g, '');
    if (s.length === 13 && /^97[89]\d{10}$/.test(s)) return isbnCheck13(s) === +s[12] ? s : null;
    if (s.length === 10 && /^\d{9}[\dX]$/.test(s)) {
      let sum = 0; for (let i = 0; i < 10; i++) sum += (s[i] === 'X' ? 10 : +s[i]) * (10 - i);
      if (sum % 11) return null;
      const d12 = '978' + s.slice(0, 9); return d12 + isbnCheck13(d12);
    }
    return null;
  }
  // Éditions en langue française : 978-2 et 979-10/11/12
  const isFrench = i => /^(9782|97910|97911|97912)/.test(i);

  // Le livre trouvé (titre + auteurs) correspond-il à l'entrée de la liste ?
  function matches(e, title, authors) {
    const lt = sig(queryTitle(e));
    const ct = new Set(toks(title));
    const hits = lt.filter(w => ct.has(w)).length;
    const frac = hits / lt.length;
    if (lt.length <= 2 ? frac < 1 : frac < 0.75) return false;
    // le titre trouvé ne doit pas être beaucoup plus long (évite les faux amis)
    const extra = sig(title).length - hits;
    const sn = surnames(e);
    const auth = norm((authors || []).join(' '));
    const authorOk = sn.some(w => auth.split(' ').includes(w));
    const several = /plusieurs/i.test(e.e) || e.g === 'P';
    if (authorOk) return extra <= 6;
    if (!sn.length) return frac === 1 && extra <= (lt.length <= 2 ? 2 : 3);
    // œuvre du patrimoine éditée sous un autre nom (adaptateur, illustrateur) : titre exact exigé
    if (several) return frac === 1 && extra <= (auth ? 0 : 2);
    return false;
  }

  const api = { norm, toks, sig, queryTitle, surnames, toIsbn13, isFrench, matches };
  if (typeof module !== 'undefined') module.exports = api; else root.M = api;
})(this);
