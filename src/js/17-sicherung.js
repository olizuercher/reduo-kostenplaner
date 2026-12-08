/* ---------- Datensicherung: Export (JSON, Excel) und Wiederherstellung ---------- */
const BK_COLLS=['projects','positions','offers','invoices','changes','prices','tags'];
const BK_NAMES={projects:'Projekte',positions:'Positionen',offers:'Offerten',invoices:'Rechnungen',changes:'Nachträge',prices:'Preise',tags:'Markierungen'};
const BK_FORMAT='reduo-kostenplaner-sicherung';
S.bk=null;
function bkStamp(){const d=new Date(),z=n=>String(n).padStart(2,'0');return `${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())} ${z(d.getHours())}${z(d.getMinutes())}`}
/* Schlüssel sortiert, damit zwei gleiche Datensätze auch gleich aussehen */
function bkStable(v){if(Array.isArray(v))return'['+v.map(bkStable).join(',')+']';
  if(v&&typeof v==='object')return'{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+bkStable(v[k])).join(',')+'}';
  return JSON.stringify(v===undefined?null:v)}
function bkSnapshot(){const out={};for(const c of BK_COLLS){out[c]={};for(const r of S[c]){const d={...r};delete d.id;out[c][r.id]=d}}return out}
function bkFileIds(colls){const ids=new Map();for(const id in (colls.changes||{})){const x=colls.changes[id];
  for(const f of (x.fotos||[]))if(f&&f.id)ids.set(f.id,f.name||'');if(x.signed&&x.signed.id)ids.set(x.signed.id,x.signed.name||'')}
  for(const c of ['offers','invoices'])for(const id in (colls[c]||{})){const g=colls[c][id].beleg;if(g&&g.id)ids.set(g.id,g.name||'')}
  return ids}
async function blobToB64(blob){const u=new Uint8Array(await blob.arrayBuffer());let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)}
function b64ToBlob(b64,type){const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new Blob([u],{type:type||'application/octet-stream'})}
function bkReady(){return Object.values(S.ready).every(Boolean)}
async function bkExportJson(){
  if(!S.dl){toast('Download ist in dieser Ansicht nicht möglich');return}
  if(!bkReady()){toast('Daten sind noch nicht vollständig geladen');return}
  const colls=bkSnapshot(),files={};let miss=0;
  for(const [id,name] of bkFileIds(colls)){try{const r=await fetch('/_blob/'+id);if(!r.ok)throw 0;const b=await r.blob();files[id]={name,type:b.type,b64:await blobToB64(b)}}catch(e){miss++}}
  const doc={format:BK_FORMAT,version:1,exportedAt:new Date().toISOString(),counts:Object.fromEntries(BK_COLLS.map(c=>[c,Object.keys(colls[c]).length])),collections:colls,files};
  try{await S.dl.save({filename:`Reduo Kostenplaner Sicherung ${bkStamp()}.json`,data:new Blob([JSON.stringify(doc,null,1)],{type:'application/json'})});
    lsSet('kv.lastBackup',doc.exportedAt);toast(miss?`Sicherung gespeichert – ${miss} ${miss===1?'Datei':'Dateien'} nicht lesbar`:'Sicherung gespeichert');render()}
  catch(e){if(e.code!=='declined')toast('Sicherung konnte nicht gespeichert werden')}}
async function bkExportXlsx(){
  if(!S.dl){toast('Download ist in dieser Ansicht nicht möglich');return}
  if(!bkReady()){toast('Daten sind noch nicht vollständig geladen');return}
  if(!window.XLSX){try{await loadScript('lib/xlsx.full.min.js')}catch(e){toast('Excel-Werkzeug konnte nicht geladen werden');return}}
  const X=window.XLSX,pn=id=>{const p=S.projects.find(z=>z.id===id);return p?((p.nr?p.nr+' ':'')+p.name):id},tn=id=>(S.tags.find(t=>t.id===id)||{}).name||'';
  const num=v=>v===''||v==null?'':+v||0,wb=X.utils.book_new();
  const sheet=(name,head,rws)=>{const ws=X.utils.aoa_to_sheet([head,...rws]);ws['!cols']=head.map((h,i)=>({wch:Math.min(60,Math.max(h.length+2,...rws.slice(0,300).map(r=>String(r[i]??'').split('\n')[0].length+2)))}));X.utils.book_append_sheet(wb,ws,name)};
  sheet('Projekte',['Projekt-Nr.','Name','Stand','Bauherr','Adresse','Genauigkeit','MWST %','Reserve %','Honorar %','Preise inkl. MWST','Beschrieb','Vorbehalte','ID'],
    S.projects.map(p=>[p.nr||'',p.name||'',p.datum||'',p.bauherr||'',p.adresse||'',p.genauigkeit||'',num(p.mwst??8.1),num(p.reserve??10),num(p.honorar??0),p.inklMwst?'ja':'nein',p.beschrieb||'',p.vorbehalte||'',p.id]));
  sheet('Positionen',['Projekt','BKP','BKP-Bezeichnung','Beschrieb','Notiz','Menge','Einheit','Preis','Betrag','Option','Markierung','Preisquelle','Ausschreibungstext','In Ausschreibung weglassen','ID'],
    [...S.positions].sort((a,b)=>pn(a.pid).localeCompare(pn(b.pid))||(!!a.option-!!b.option)||posCmp(a,b)).map(x=>[pn(x.pid),x.bkp||'',bkpName(x.bkp),x.text||'',x.notiz||'',num(x.menge),x.einheit||'',num(x.ep),Math.round(posAmt(x)*100)/100,x.option?'ja':'',tn(x.tag),x.preisQuelle||'',x.lb||'',x.lbSkip?'ja':'',x.id]));
  sheet('Offerten',['Projekt','BKP','Unternehmer','Betrag','Rabatt %','Skonto %','Netto','Datum','Vergeben','ID'],
    S.offers.map(o=>[pn(o.pid),o.bkp||'',o.firma||'',num(o.brutto),num(o.rabatt),num(o.skonto),Math.round(offNet(o)*100)/100,o.datum||'',o.vergeben?'ja':'',o.id]));
  sheet('Rechnungen',['Projekt','BKP','Unternehmer','Rechnung Nr.','Art','Datum','Betrag','ID'],S.invoices.map(i=>[pn(i.pid),i.bkp||'',i.firma||'',i.nr||'',i.art||'',i.datum||'',num(i.betrag),i.id]));
  sheet('Nachträge',['Projekt','Nr.','Datum','BKP','Unternehmer','Art','Titel','Begründung','Betrag (wie Projekt inkl./exkl. MWST)','Status','Freigabe am','Freigabe durch','Fotos','Unterschrift abgelegt','ID'],
    S.changes.map(x=>[pn(x.pid),num(x.nr),x.datum||'',x.bkp||'',x.firma||'',x.art||'',x.titel||'',x.grund||'',num(x.betrag),NT_ST[x.status||'offen']||x.status||'',x.freigabeDatum||'',x.freigabeVon||'',(x.fotos||[]).length,x.signed?'ja':'',x.id]));
  sheet('Preise',['BKP','Beschrieb','Einheit','Preis','Herkunft','Firma','Datum','Projekt','Notiz','ID'],
    [...S.prices].sort((a,b)=>String(a.bkp).localeCompare(String(b.bkp))||String(a.text).localeCompare(String(b.text))).map(r=>[r.bkp||'',r.text||'',r.einheit||'',num(r.preis),r.quelle||'',r.firma||'',r.datum||'',r.projekt||'',r.notiz||'',r.id]));
  sheet('Markierungen',['Name','Farbe','ID'],S.tags.map(t=>[t.name||'',t.color||'',t.id]));
  const buf=X.write(wb,{bookType:'xlsx',type:'array'});
  try{await S.dl.save({filename:`Reduo Kostenplaner Daten ${bkStamp()}.xlsx`,data:new Blob([buf],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})});toast('Excel gespeichert')}
  catch(e){if(e.code!=='declined')toast('Excel konnte nicht gespeichert werden')}}
/* Vergleich Sicherung gegen aktuellen Stand; gelöscht wird nie */
function bkDiff(colls){const now=bkSnapshot(),d={};
  for(const c of BK_COLLS){const b=colls[c]||{},n=now[c];const r={neu:[],anders:[],gleich:0,nurHier:0};
    for(const id in b){if(!(id in n))r.neu.push(id);else if(bkStable(b[id])===bkStable(n[id]))r.gleich++;else r.anders.push(id)}
    for(const id in n)if(!(id in b))r.nurHier++;d[c]=r}
  return d}
function bkLoadFile(){pickFiles('application/json,.json',false,async fs=>{
  try{const doc=JSON.parse(await fs[0].text());
    if(!doc||doc.format!==BK_FORMAT||!doc.collections||typeof doc.collections!=='object')throw 0;
    for(const c of BK_COLLS){const v=doc.collections[c];if(v!=null&&(typeof v!=='object'||Array.isArray(v)))throw 0}
    S.bk={name:fs[0].name,doc,busy:false};render()}
  catch(e){toast('Das ist keine Sicherung des Kostenplaners')}})}
async function bkRestore(){const b=S.bk;if(!b||b.busy)return;if(!bkReady()){toast('Daten sind noch nicht vollständig geladen');return}
  b.busy=true;render();const colls=JSON.parse(JSON.stringify(b.doc.collections)),d=bkDiff(colls),files=b.doc.files||{};let ok=0,bad=0,fn=0;
  /* Fotos und Dokumente, die es nicht mehr gibt, zuerst wieder ablegen */
  const map=new Map();
  for(const c of ['changes','offers','invoices'])for(const id of [...d[c].neu,...d[c].anders])for(const fid of bkFileIds({[c]:{[id]:colls[c][id]}}).keys()){
    if(map.has(fid))continue;let there=false;try{there=(await fetch('/_blob/'+fid)).ok}catch(e){}
    if(there){map.set(fid,fid);continue}
    if(files[fid]&&S.assets){try{const r=await S.assets.upload(b64ToBlob(files[fid].b64,files[fid].type));map.set(fid,r.id);fn++}catch(e){}}}
  const remap=x=>{if(x.fotos)x.fotos=x.fotos.map(f=>map.has(f.id)?{...f,id:map.get(f.id)}:f);if(x.signed&&map.has(x.signed.id))x.signed={...x.signed,id:map.get(x.signed.id)};if(x.beleg&&map.has(x.beleg.id))x.beleg={...x.beleg,id:map.get(x.beleg.id)};return x};
  for(const c of ['tags','projects','positions','offers','invoices','changes','prices'])for(const id of [...d[c].neu,...d[c].anders]){
    const data=(c==='changes'||c==='offers'||c==='invoices')?remap(colls[c][id]):colls[c][id];
    try{await S.db.collection(c).doc(id).set(data);ok++}catch(e){bad++}}
  S.bk=null;toast(bad?`${ok} zurückgeschrieben, ${bad} fehlgeschlagen`:`${ok} ${ok===1?'Datensatz':'Datensätze'} zurückgeschrieben`+(fn?`, ${fn} ${fn===1?'Datei':'Dateien'} neu abgelegt`:''));render()}
/* Erinnerung: nach 7 Tagen ohne Sicherung auf diesem Gerät, höchstens einmal pro Tag wegklickbar */
const BK_TAGE=7;
function bkHint(){if(S.ro||!S.dl||!S.positions.length||S.tab==='bk'||lsGet('kv.bkSnooze')===today())return'';
  const last=lsGet('kv.lastBackup'),tage=last?Math.floor((Date.now()-Date.parse(last))/864e5):null;
  if(tage!=null&&!(tage>=BK_TAGE))return'';
  return `<div class="banner">${tage==null?'Auf diesem Gerät wurde noch keine Sicherung erstellt.':`Die letzte Sicherung auf diesem Gerät ist ${tage} Tage alt.`} <button class="btn" data-a="bk-json" style="margin-left:6px;padding:3px 9px">Jetzt sichern</button> <button class="btn ghost" data-a="bk-snooze">Heute nicht mehr erinnern</button></div>`}
function bkView(){
  const last=lsGet('kv.lastBackup');const n=c=>S[c].length;
  const counts=`<div class="tw" style="max-width:460px"><table style="min-width:0"><thead><tr><th>Daten</th><th class="num">Anzahl</th></tr></thead><tbody>${BK_COLLS.map(c=>`<tr><td>${BK_NAMES[c]}</td><td class="num">${n(c)}</td></tr>`).join('')}</tbody></table></div>`;
  let rest='';
  if(S.bk){const d=bkDiff(S.bk.doc.collections),tot=BK_COLLS.reduce((a,c)=>a+d[c].neu.length+d[c].anders.length,0);
    rest=`<div class="banner" style="margin-top:14px"><b>${esc(S.bk.name)}</b> · Stand ${esc(dch(String(S.bk.doc.exportedAt||'').slice(0,10)))} ${esc(String(S.bk.doc.exportedAt||'').slice(11,16))} UTC</div>
    <div class="tw" style="max-width:760px"><table style="min-width:0"><thead><tr><th>Daten</th><th class="num">fehlt hier</th><th class="num">hier anders</th><th class="num">gleich</th><th class="num">nur hier (bleibt)</th></tr></thead><tbody>
    ${BK_COLLS.map(c=>`<tr><td>${BK_NAMES[c]}</td><td class="num">${d[c].neu.length}</td><td class="num">${d[c].anders.length}</td><td class="num">${d[c].gleich}</td><td class="num">${d[c].nurHier}</td></tr>`).join('')}</tbody></table></div>
    <p class="steps">«Fehlt hier» wird neu angelegt, «hier anders» wird mit dem Stand der Sicherung überschrieben. Was es nur hier gibt, bleibt unverändert – gelöscht wird nichts.</p>
    <div style="display:flex;gap:8px;flex-wrap:wrap">${tot?`<button class="btn danger" data-a="bk-restore"${S.bk.busy?' disabled':''}>${S.bk.busy?'Wird zurückgeschrieben …':`${tot} ${tot===1?'Datensatz':'Datensätze'} zurückschreiben`}</button>`:'<span class="pill good">Alles gleich – nichts zu tun</span>'}<button class="btn" data-a="bk-cancel"${S.bk.busy?' disabled':''}>Schliessen</button></div>`}
  return `<p class="lead">Sicherung aller Projekte, Positionen, Offerten, Rechnungen, Nachträge, Preise und Markierungen. Die JSON-Datei enthält alles inklusive Fotos und unterschriebener Dokumente und lässt sich wieder einspielen; die Excel-Datei ist zum Lesen und Weiterrechnen.</p>
  <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn primary" data-a="bk-json">Sicherung herunterladen (JSON)</button><button class="btn" data-a="bk-xlsx">Alle Daten als Excel</button><span class="muted">${last?'Letzte Sicherung auf diesem Gerät: '+esc(dch(last.slice(0,10))):'Auf diesem Gerät wurde noch keine Sicherung erstellt.'}</span></div>
  ${counts}
  <h3 class="sub">Wiederherstellen</h3>
  <p class="steps">Eine früher heruntergeladene Sicherung auswählen. Zuerst siehst du, was sich gegenüber heute unterscheidet; geschrieben wird erst nach deiner Bestätigung.</p>
  ${S.bk?rest:'<button class="btn" data-a="bk-pick">Sicherung auswählen …</button>'}`}
document.addEventListener('click',ev=>{const b=ev.target.closest&&ev.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
  if(a==='bk-json'){bkExportJson();return}
  if(a==='bk-xlsx'){bkExportXlsx();return}
  if(a==='bk-pick'){bkLoadFile();return}
  if(a==='bk-snooze'){lsSet('kv.bkSnooze',today());render();return}
  if(a==='bk-cancel'){S.bk=null;render();return}
  if(a==='bk-restore'){if(!b.classList.contains('armed')){b.classList.add('armed');b.dataset.t=b.textContent;b.textContent='Wirklich zurückschreiben?';setTimeout(()=>{if(b.isConnected){b.classList.remove('armed');b.textContent=b.dataset.t}},3500);return}
    bkRestore();return}
});

