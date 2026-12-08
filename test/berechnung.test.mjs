import test from 'node:test';
import assert from 'node:assert/strict';
import { laden } from './laden.mjs';
const k = laden();
const P = (o = {}) => ({ id: 'p1', name: 'Test', mwst: 8.1, reserve: 10, honorar: 5, ...o });
const eq = (a, b, msg) => assert.ok(Math.abs(a - b) < 1e-9, `${msg || ''} erwartet ${b}, ist ${a}`);

test('Rundung auf 5 Rappen und auf Rappen', () => {
  eq(k.r5(1.025), 1.05); eq(k.r5(1.024), 1.00); eq(k.r5(999.99), 1000); eq(k.r5(-2.63), -2.65); eq(k.r5(0), 0);
  eq(k.r2(2377.150786), 2377.15); eq(k.r2(0.125), 0.13);
});
test('Halbe Rappen wie 1.005 werden aufgerundet', () => { eq(k.r2(1.005), 1.01); eq(k.r2(-1.005), -1.01); eq(k.r2(10.075), 10.08); eq(k.r2(57671.35), 57671.35); });
test('Zahlen lesen: Apostroph, Komma, Minuszeichen', () => {
  eq(k.pnum("1'250.50"), 1250.5); eq(k.pnum('12,5'), 12.5); eq(k.pnum('−300'), -300); eq(k.pnum(''), 0); eq(k.pnum('abc'), 0);
});
test('Eingabeprüfung: mehrdeutige Zahlen und ungültige BKP werden abgewiesen', () => {
  for (const v of ['', '12000', '12000.50', "12'000.50", '12,5', '-300']) assert.equal(k.zahlOk(v), true, v);
  for (const v of ['12,500', '1.250,50', '12 Fr.', '1.2.3']) assert.equal(k.zahlOk(v), false, v);
  for (const v of ['2', '21', '211', '281.6', '211.1']) assert.equal(k.bkpOk(v), true, v);
  for (const v of ['2111', '28a', '281.', '.6']) assert.equal(k.bkpOk(v), false, v);
});
test('Positionsbetrag: leere Menge zählt als 1, Betrag auf 5 Rappen', () => {
  eq(k.posAmt({ menge: '', ep: 2500 }), 2500); eq(k.posAmt({ menge: 100, ep: 12.345 }), 1234.5);
  eq(k.posAmt({ menge: 1, ep: 999.99 }), 1000); eq(k.posAmt({ menge: 0, ep: 50 }), 0);
});
test('Offerte netto: Rabatt, dann Skonto', () => { eq(k.offNet({ brutto: 10200, rabatt: 5, skonto: 2 }), 9496.2); eq(k.offNet({ brutto: 9900 }), 9900); });

const POS = [{ bkp: '211', menge: 100, ep: 12.345 }, { bkp: '271', menge: 1, ep: 999.99 }];
test('KV exkl. MWST: Reserve, Honorar, MWST, Total', () => {
  const p = k.setze(P(), { positions: POS }); const c = k.calc(p);
  eq(c.sub, 2234.5); eq(c.res, 223.45); eq(c.hon, 111.75); eq(c.net, 2569.7); eq(c.mw, 208.15); eq(c.gross, 2777.85);
});
test('KV inkl. MWST: Total bleibt, MWST wird herausgerechnet', () => {
  const p = k.setze(P({ inklMwst: true }), { positions: POS }); const c = k.calc(p);
  eq(c.gross, 2569.7); eq(c.net, 2377.15); eq(c.mw, 192.55); assert.equal(c.mwL, 'inkl.');
});
test('Optionen zählen nicht zum Total', () => {
  const p = k.setze(P(), { positions: [...POS, { bkp: '273', menge: 2, ep: 500, option: true }] }); const c = k.calc(p);
  eq(c.sub, 2234.5); eq(c.optT, 1000); assert.equal(c.pos.length, 2); assert.equal(c.opts.length, 1);
});
test('Prognose: vergeben ersetzt KV, Nachtrag kommt dazu, Abgerechnetes zählt wenn höher', () => {
  const p = k.setze(P({ honorar: 0 }), {
    positions: [{ bkp: '211', menge: 1, ep: 10000 }, { bkp: '271', menge: 1, ep: 5000 }, { bkp: '285', menge: 1, ep: 3000 }],
    offers: [{ bkp: '211', brutto: 9000, rabatt: 0, skonto: 0, vergeben: true }, { bkp: '211', brutto: 8000, vergeben: false }],
    invoices: [{ bkp: '271', betrag: 5600 }, { bkp: '211', betrag: 2000 }],
    changes: [{ bkp: '211', betrag: 700, status: 'freigegeben', art: 'Unvorhergesehenes' }, { bkp: '285', betrag: 900, status: 'offen', art: 'Mehrmenge' },
              { bkp: '285', betrag: -400, status: 'freigegeben', art: 'Minderkosten' }] });
  const c = k.calc(p), g = x => c.row(x);
  eq(g('211').prog, 9700); eq(g('211').open, 7700); eq(g('271').prog, 5600); eq(g('285').prog, 2600);
  eq(c.kvT, 18000); eq(c.vgT, 9000); eq(c.ntT, 300); eq(c.abT, 7600); eq(c.progT, 17900);
  eq(c.res, 1800); eq(c.resUsed, 700); eq(c.resLeft, 1100); eq(c.totKv, 19800); eq(c.totProg, 19000);
});
test('Reserve überschritten: Rest ist 0, nicht negativ', () => {
  const p = k.setze(P({ honorar: 0, reserve: 2 }), { positions: [{ bkp: '211', menge: 1, ep: 10000 }],
    changes: [{ bkp: '211', betrag: 500, status: 'freigegeben', art: 'Unvorhergesehenes' }] });
  const c = k.calc(p); eq(c.res, 200); eq(c.resLeft, -300); eq(c.totProg, 10500);
});
test('Gewerke: Standard-Gruppierung', () => {
  const m = { '232': '23', '233': '23', '254': '25', '258': '258', '281.6': '281.6', '281': '281', '211': '211', '211.1': '211', '23': '23' };
  for (const b in m) assert.equal(k.gwKey(b), m[b], b);
});
test('Gewerke: zusammenlegen und trennen pro Projekt', () => {
  const p = k.setze(P(), { positions: [{ bkp: '271', menge: 1, ep: 1 }, { bkp: '285', menge: 1, ep: 1 }] });
  p.gwMap = k.gwMerge(p, '285', '271'); assert.equal(k.gwOf(p, '285'), '271'); assert.equal(k.gwOf(p, '271'), '271');
  eq(k.calc(p).ctl.length, 1);
  p.gwMap = k.gwSplit(p, '285'); assert.equal(k.gwOf(p, '285'), '285');
});
test('Offerte und Rechnung auf feinerem BKP landen im selben Gewerk wie der KV', () => {
  const p = k.setze(P(), { positions: [{ bkp: '254', menge: 1, ep: 25000 }], offers: [{ bkp: '25', brutto: 24000, vergeben: true }], invoices: [{ bkp: '251', betrag: 100 }] });
  const c = k.calc(p); assert.equal(c.ctl.length, 1); eq(c.row('25').vg, 24000); eq(c.row('25').ab, 100);
});
test('Fett/kursiv wird sauber zerlegt', () => {
  assert.equal(k.plainRich('**EG:** Wand *neu*\n3.5k pro Einheit'), 'EG: Wand neu\n3.5k pro Einheit');
});
test('Teilvergabe: nicht abgedeckte Positionen bleiben mit dem KV-Betrag in der Prognose', () => {
  const pos = [{ bkp: '251', menge: 1, ep: 21000 }, { bkp: '254', menge: 1, ep: 25000 }];
  const p = k.setze(P({ honorar: 0 }), { positions: pos, offers: [{ bkp: '251', brutto: 20000, vergeben: true, deckt: ['positions0'] }] });
  let r = k.calc(p).row('25'); eq(r.vg, 20000); eq(r.rest, 25000); eq(r.prog, 45000); eq(r.dev, -1000);
  // ohne «deckt» gilt die Vergabe wie bisher für das ganze Gewerk
  k.setze(p, { positions: pos, offers: [{ bkp: '25', brutto: 44000, vergeben: true }] });
  r = k.calc(p).row('25'); eq(r.rest, 0); eq(r.prog, 44000);
  // zwei Vergaben decken zusammen alles ab; gelöschte Positionen in «deckt» stören nicht
  k.setze(p, { positions: pos, offers: [{ bkp: '25', brutto: 20000, vergeben: true, deckt: ['positions0', 'gibtsnichtmehr'] }, { bkp: '25', brutto: 24000, vergeben: true, deckt: ['positions1'] }] });
  r = k.calc(p).row('25'); eq(r.rest, 0); eq(r.prog, 44000);
  // nicht vergebene Offerte ändert nichts; Optionen zählen nie zum Rest
  k.setze(p, { positions: [...pos, { bkp: '252', menge: 1, ep: 999, option: true }], offers: [{ bkp: '25', brutto: 1, vergeben: false, deckt: [] }, { bkp: '25', brutto: 20000, vergeben: true, deckt: ['positions0'] }] });
  r = k.calc(p).row('25'); eq(r.prog, 45000);
});
test('Preisvorschläge: gröberer BKP der Bibliothek passt zum feineren BKP der Position', () => {
  k.S.prices = [{ id: 'a', bkp: '281', text: 'Platten verlegen', datum: '2026-06-16' }, { id: 'b', bkp: '281.6', text: 'Platten Material', datum: '2026-01-01' },
                { id: 'c', bkp: '285', text: 'Decke streichen', datum: '2026-06-01' }, { id: 'd', bkp: '28', text: 'zu grob', datum: '2026-06-01' }];
  assert.deepEqual(k.matchPrices('', '281.6').map(r => r.id), ['b', 'a']);
  assert.deepEqual(k.matchPrices('', '281').map(r => r.id), ['a', 'b']);
  assert.deepEqual(k.matchPrices('platten', '').map(r => r.id).sort(), ['a', 'b']);
  assert.deepEqual(k.matchPrices('streichen', '281.6').map(r => r.id), ['c']);
});
test('Bauleitung: ohne Angabe im Projekt gilt der bisherige Stand', () => {
  assert.equal(k.blOf({}).name, 'Oliver Zürcher'); assert.equal(k.blOf({ blName: 'Robin Tobler' }).name, 'Robin Tobler'); assert.equal(k.blOf({ blName: 'X' }).tel, '079 794 57 36');
});
test('Zahlungsstand pro Unternehmer', () => {
  k.setze(P({ honorar: 0 }), { positions: [{ bkp: '211', menge: 1, ep: 10000 }],
    offers: [{ bkp: '211', firma: 'Bau AG', brutto: 9000, vergeben: true }, { bkp: '25', firma: 'Sanitär GmbH', brutto: 5000, rabatt: 10, vergeben: true }, { bkp: '25', firma: 'Andere', brutto: 1, vergeben: false }],
    invoices: [{ bkp: '211', firma: 'bau  ag', betrag: 3000, art: 'Akonto' }, { bkp: '211', firma: 'Bau AG', betrag: 2000, art: 'Akonto' }, { bkp: '25', firma: 'Sanitär GmbH', betrag: 4400, art: 'Schlussrechnung' }, { bkp: '285', firma: 'Maler X', betrag: 700, art: 'Regie' }],
    changes: [{ bkp: '211', firma: 'Bau AG', betrag: 800, status: 'freigegeben' }, { bkp: '211', firma: 'Bau AG', betrag: 500, status: 'offen' }, { bkp: '211', firma: '', betrag: 300, status: 'freigegeben' }] });
  const f = Object.fromEntries(k.firmen().map(r => [r.name, r]));
  assert.deepEqual(Object.keys(f), ['Bau AG', 'Maler X', 'Sanitär GmbH']);
  eq(f['Bau AG'].vg, 9000); eq(f['Bau AG'].nt, 800); eq(f['Bau AG'].ab, 5000); eq(f['Bau AG'].offen, 4800); assert.equal(f['Bau AG'].nRe, 2);
  eq(f['Sanitär GmbH'].vg, 4500); eq(f['Sanitär GmbH'].offen, 0); assert.equal(f['Sanitär GmbH'].schluss, true);
  eq(f['Maler X'].soll, 0); eq(f['Maler X'].ab, 700); eq(f['Maler X'].offen, 0);
});
test('Projektliste: Varianten unter dem Hauptprojekt, Archiv ausgeblendet', () => {
  k.S.projects = [{ id: 'a', nr: '10019', name: 'Haus', createdAt: '1' }, { id: 'b', nr: '10019-V2', name: 'Haus günstig', createdAt: '2' }, { id: 'c', nr: '', name: 'Kopie', von: 'b', createdAt: '3' },
                  { id: 'd', nr: '', name: 'Flawil', createdAt: '4' }, { id: 'e', nr: 'BSP-01', name: 'Beispiel', archiv: true, createdAt: '0' }, { id: 'f', nr: '9-V', name: 'ohne Hauptprojekt', createdAt: '5' }];
  k.S.cur = 'd'; k.S.showArchiv = false;
  assert.equal(k.projBase(k.S.projects[1]), 'a'); assert.equal(k.projRoot(k.S.projects[2]), 'a'); assert.equal(k.projBase(k.S.projects[5]), null);
  const werte = h => [...h.matchAll(/value="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(werte(k.projOptions()), ['a', 'b', 'c', 'd', 'f', '__archiv']);
  k.S.showArchiv = true; assert.deepEqual(werte(k.projOptions()), ['a', 'b', 'c', 'd', 'e', 'f', '__archiv']);
  k.S.showArchiv = false; k.S.cur = 'e'; assert.ok(werte(k.projOptions()).includes('e'), 'das gewählte Projekt bleibt sichtbar');
});
test('OneDrive-Sicherung: Daten werden bei Bedarf in Teile unter der Grössengrenze zerlegt, nichts geht verloren', () => {
  const colls = { projects: { p1: { name: 'A' } }, positions: {}, offers: {}, invoices: {}, changes: {}, prices: {}, tags: {} };
  for (let i = 0; i < 200; i++) colls.positions['id' + i] = { pid: 'p1', bkp: '211', text: 'Position ä ' + 'x'.repeat(80), ep: i };
  assert.equal(k.bkParts(colls, 900000).length, 1);
  const parts = k.bkParts(colls, 4000); assert.ok(parts.length > 3);
  for (const p of parts) assert.ok(new TextEncoder().encode(JSON.stringify(p)).length <= 4400);
  const ids = parts.flatMap(p => Object.entries(p).flatMap(([c, o]) => Object.keys(o).map(id => c + '/' + id)));
  assert.equal(ids.length, 201); assert.equal(new Set(ids).size, 201);
});
test('OneDrive-Sicherung: jede Fehlerart bekommt ihren eigenen Hinweis', () => {
  assert.match(k.bkCloudErr({ code: 'needs_reauth' }, 0, 1), /neu verbunden/);
  assert.match(k.bkCloudErr({ code: 'server_not_connected' }, 0, 1), /nicht verbunden/);
  assert.match(k.bkCloudErr({ code: 'approval_required' }, 0, 1), /nicht erlaubt/);
  assert.match(k.bkCloudErr({ code: 'tool_error', message: 'zu gross' }, 1, 2), /^1 von 2 Teilen gespeichert\. OneDrive hat die Datei abgelehnt: zu gross/);
  assert.match(k.bkCloudErr({ code: 'server_unavailable' }, 0, 1), /möglicherweise trotzdem angekommen/);
});
