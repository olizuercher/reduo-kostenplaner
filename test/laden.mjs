// Lädt die Rechen-Module der Seite in eine abgeschottete Umgebung (ohne Browser).
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
const src = path.join(import.meta.dirname, '..', 'src', 'js');
const MODULE = ['01-bkp-daten.js','02-bkp-auswahl.js','03-helfer.js','04-zustand.js','05-berechnung.js','06-gewerke.js','08-ansichten.js','10-eingabepruefung.js','12-rich-text.js','16-ausschreibung-nachtraege.js','17-sicherung.js'];
export function laden() {
  const noop = () => {};
  const ctx = vm.createContext({
    window: { addEventListener: noop }, document: { createElement: () => ({ setAttribute: noop, addEventListener: noop, style: {} }), body: { appendChild: noop }, addEventListener: noop, querySelector: () => null, getElementById: () => null, querySelectorAll: () => [] },
    localStorage: { getItem: () => null, setItem: noop }, Intl, crypto: globalThis.crypto, console, setTimeout, clearTimeout, setInterval, clearInterval, TextEncoder, claude: { use: () => Promise.resolve(null) },
  });
  for (const m of MODULE) vm.runInContext(fs.readFileSync(path.join(src, m), 'utf8'), ctx, { filename: m });
  const api = vm.runInContext('({S,calc,r2,r5,totOf,posAmt,offNet,pnum,chf,gwKey,gwOf,gwMerge,gwSplit,gwName,zahlOk,bkpOk,richTokens,plainRich,bkpName,BKP_CODES,dch,matchPrices,blOf,firmen,projBase,projRoot,projOptions,bkParts,bkCloudErr,BK_COLLS})', ctx);
  api.setze = (proj, d = {}) => { const S = api.S; S.projects = [proj]; S.cur = proj.id;
    for (const c of ['positions','offers','invoices','changes']) S[c] = (d[c] || []).map((x, i) => ({ id: c + i, pid: proj.id, ...x })); return proj; };
  return api;
}
