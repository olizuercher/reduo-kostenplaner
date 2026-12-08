/* ---------- Datenbank ---------- */
async function boot(){
  const [db,dlc]=await Promise.all([claude.use('db'),claude.use('downloads')]);
  S.db=db;S.dl=dlc;
  claude.use('user').then(async u=>{try{if(u&&u.can&&(await u.can('data.write'))===false){S.ro=true;render()}}catch(e){}});
  if(!db){S.err='Die Projektdaten sind in dieser Ansicht nicht erreichbar. Öffne den Kostenplaner angemeldet in claude.ai.';render();return}
  const timer=setTimeout(()=>{S.stale=true;render()},10000);
  ['projects','positions','offers','invoices','prices','tags','changes'].forEach(c=>{
    db.collection(c).onSnapshot(snap=>{
      S[c]=snap.docs.map(d=>({id:d.id,...d.data()}));
      if(!snap.metadata.fromCache){S.ready[c]=true;if(Object.values(S.ready).every(Boolean)){clearTimeout(timer);S.stale=false}}
      if(c==='projects'){S.projects.sort((a,b)=>String(b.createdAt||'').localeCompare(String(a.createdAt||'')));
        if(!cur()&&S.projects.length)S.cur=S.projects[0].id}
      if(c==='prices'&&S.tab==='pr'&&document.activeElement&&document.activeElement.id==='prQ'){renderPrTable();return}
      render();
    },e=>{clearTimeout(timer);S.err='Daten konnten nicht geladen werden ('+e.code+'). Lade die Seite später neu.';render()});
  });
}
const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
function lostKeys(o,n){for(const k in o){if(!(k in n))return true;if(isObj(o[k])&&isObj(n[k])&&lostKeys(o[k],n[k]))return true}return false}
/* Schreibt bei bestehenden Datensätzen nur die geänderten Felder. So überschreibt ein zweites offenes Fenster keine fremden Änderungen. */
async function save(coll,id,data){
  const pc=pendingClear;pendingClear=null;const ref=S.db.collection(coll).doc(id);
  try{const old=(S[coll]||[]).find(x=>x.id===id);
    if(!old)await ref.set(data);
    else{const patch={};for(const k in data)if(bkStable(data[k])!==bkStable(old[k]))patch[k]=data[k];
      const gone=Object.keys(old).filter(k=>k!=='id'&&!(k in data));
      const deep=Object.keys(patch).some(k=>isObj(old[k])&&isObj(patch[k])&&lostKeys(old[k],patch[k]));
      if(gone.length||deep){const snap=await ref.get();const next={...((snap&&snap.exists&&snap.data())||{}),...patch};for(const k of gone)delete next[k];await ref.set(next)}
      else if(Object.keys(patch).length){try{await ref.update(patch)}catch(e){if(e&&e.code==='invalid_argument')await ref.set(data);else throw e}}}
    if(pc)clearDraft(pc);return true}
  catch(e){toast(e&&e.code==='invalid_argument'?'Speichern nicht möglich: keine Schreibrechte oder ungültige Daten':e&&e.code==='quota_exceeded'?'Speichern nicht möglich: Speicher ist voll':'Speichern fehlgeschlagen – bitte nochmals versuchen');return false}
}
async function del(coll,id){try{await S.db.collection(coll).doc(id).delete();return true}catch(e){toast('Löschen fehlgeschlagen – nichts wurde entfernt');return false}}

