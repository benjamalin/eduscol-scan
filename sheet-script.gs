// Bouquinerie Eduscol : sauvegarde des achats dans ce Google Sheet.
// 1. Changez la clé ci-dessous (un mot de passe de votre choix, sans espace).
// 2. Déployer > Nouveau déploiement > Application Web
//    Exécuter en tant que : moi ; Qui a accès : Tout le monde.
// 3. Collez l'URL du déploiement et la clé dans l'appli (onglet Réglages).

const KEY = 'changez-moi';
const SHEET = 'Achats';
const HEAD = ['ID', 'Date', 'Visite', 'ISBN', 'Titre', 'Auteur', 'Dans la liste',
  'Cycle', 'Catégorie', 'Niveau', 'Réf. liste'];

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) {
    sh = ss.insertSheet(SHEET);
    sh.appendRow(HEAD);
    sh.setFrozenRows(1);
    sh.getRange('A:B').setNumberFormat('@');
    sh.getRange('D:D').setNumberFormat('@');
    sh.getRange('K:K').setNumberFormat('@');
  }
  return sh;
}

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o))
    .setMimeType(ContentService.MimeType.JSON);
}

// Lecture : renvoie toutes les lignes
function doGet(e) {
  if (!e.parameter || e.parameter.key !== KEY) return out_({ ok: false, error: 'Clé incorrecte' });
  const v = sheet_().getDataRange().getDisplayValues();
  return out_({ ok: true, rows: v.slice(1) });
}

// Écriture : ajoute ou supprime des achats
function doPost(e) {
  let b;
  try { b = JSON.parse(e.postData.contents); } catch (err) { return out_({ ok: false, error: 'Requête illisible' }); }
  if (b.key !== KEY) return out_({ ok: false, error: 'Clé incorrecte' });
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const sh = sheet_();
    const n = Math.max(sh.getLastRow() - 1, 0);
    const ids = n ? sh.getRange(2, 1, n, 1).getDisplayValues().map(r => r[0]) : [];
    for (const op of b.ops || []) {
      if (op.op === 'add' && Array.isArray(op.row)) {
        if (!ids.includes(String(op.row[0]))) { sh.appendRow(op.row.map(String)); ids.push(String(op.row[0])); }
      } else if (op.op === 'del') {
        const i = ids.indexOf(String(op.id));
        if (i >= 0) { sh.deleteRow(i + 2); ids.splice(i, 1); }
      }
    }
  } finally {
    lock.releaseLock();
  }
  return out_({ ok: true });
}
