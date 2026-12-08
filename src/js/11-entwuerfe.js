/* ---------- Entwürfe: alles Getippte wird laufend gesichert ---------- */
var noPick=false;
const DRAFT_FORMS={fKv:'kv',fOf:'of',fIv:'iv',fPr:'pr',fPd:'pd',fNew:'new',fNt:'nt',fAs:'as'};
function draftKey(fid){const t=DRAFT_FORMS[fid];
  const scope=(t==='pr'||t==='new')?'all':(S.cur||'');
  const ed=(t==='pd'||t==='new')?'':(S.edit[t]||'neu');
  return fid+'|'+scope+'|'+ed}
let DRAFTS={};try{DRAFTS=JSON.parse(lsGet('kv.drafts')||'{}')||{}}catch(e){DRAFTS={}}
function saveDrafts(){lsSet('kv.drafts',JSON.stringify(DRAFTS))}
function clearDraft(k){if(k&&DRAFTS[k]){delete DRAFTS[k];saveDrafts()}}
let pendingClear=null;
/* Wert, den ein Feld aus den gespeicherten Daten hat (ohne Entwurf) */
const defOf=el=>el.type==='checkbox'?el.defaultChecked:el.tagName==='SELECT'?(([...el.options].find(o=>o.defaultSelected)||el.options[0]||{}).value??''):el.defaultValue;
function draftBound(fid){const t=DRAFT_FORMS[fid];return t==='pd'||t==='as'||(t!=='new'&&!!S.edit[t])}
function keepDraft(e){const t=e.target;const f=t&&t.closest&&t.closest('form');
  if(!f||!DRAFT_FORMS[f.id]||!t.id)return;
  const k=draftKey(f.id),d=(DRAFTS[k]=DRAFTS[k]||{});d[t.id]=t.type==='checkbox'?t.checked:t.value;
  d.__d=d.__d||{};if(!(t.id in d.__d))d.__d[t.id]=defOf(t);saveDrafts()}
document.addEventListener('input',keepDraft,true);
document.addEventListener('change',keepDraft,true);
document.addEventListener('submit',e=>{if(DRAFT_FORMS[e.target.id]){pendingClear=draftKey(e.target.id);setTimeout(()=>{pendingClear=null},0)}},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-a]');if(!b)return;
  const m={'kv-cancel':'fKv','of-cancel':'fOf','iv-cancel':'fIv','pr-cancel':'fPr','new-cancel':'fNew','nt-cancel':'fNt'}[b.dataset.a];
  if(m)clearDraft(draftKey(m))},true);
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-a="draft-take"],[data-a="draft-drop"]');if(!b)return;const k=b.dataset.k,d=DRAFTS[k];
  if(b.dataset.a==='draft-drop')clearDraft(k);
  else if(d){d.__d=d.__d||{};for(const id in d){if(id==='__d')continue;const el=document.getElementById(id);if(el)d.__d[id]=defOf(el)}saveDrafts()}
  render()});
function applyDrafts(){
  for(const fid in DRAFT_FORMS){const f=document.getElementById(fid);if(!f)continue;
    const k=draftKey(fid),d=DRAFTS[k];if(!d)continue;
    /* Wurden die gespeicherten Daten seit dem Tippen geändert, wird der Entwurf nicht stillschweigend darübergelegt */
    const base=d.__d||{},ids=Object.keys(d).filter(id=>id!=='__d'&&document.getElementById(id)&&f.contains(document.getElementById(id)));
    const conflict=draftBound(fid)?ids.filter(id=>{if(!(id in base))return false;const now=String(defOf(document.getElementById(id)));return now!==String(base[id])&&now!==String(d[id])}):[];
    if(conflict.length){f.insertAdjacentHTML('afterbegin',`<div class="banner draftbar">Du hast hier nicht gespeicherte Eingaben, aber die Daten wurden inzwischen geändert (${conflict.length} ${conflict.length===1?'Feld':'Felder'}). Angezeigt wird der gespeicherte Stand. <button type="button" class="btn" data-a="draft-take" data-k="${esc(k)}">Meine Eingaben übernehmen</button> <button type="button" class="btn" data-a="draft-drop" data-k="${esc(k)}">Verwerfen</button></div>`);continue}
    if((fid==='fPd'||fid==='fAs')&&ids.some(id=>String(d[id])!==String(defOf(document.getElementById(id)))))f.insertAdjacentHTML('afterbegin',`<div class="draftbar muted">Nicht gespeicherte Eingaben. <button type="button" class="btn ghost" data-a="draft-drop" data-k="${esc(k)}">Verwerfen</button></div>`);
    for(const id in d){if(id==='__d')continue;const el=document.getElementById(id);if(!el||!f.contains(el))continue;
      if(el.tagName==='SELECT'){if(![...el.options].some(o=>o.value===d[id])){const o=document.createElement('option');o.textContent=d[id];el.prepend(o)}}
      if(el.type==='checkbox')el.checked=!!d[id];else el.value=d[id]}}}
function render(){
  const ae=document.activeElement;
  const fs=ae&&ae.id&&ae!==document.body?{id:ae.id,s:ae.selectionStart,e:ae.selectionEnd,pk:typeof pick!=='undefined'&&!pick.hidden}:null;
  renderInner();roNote();applyDrafts();gwSync();
  if(fs){const el=document.getElementById(fs.id);
    if(el&&(document.activeElement===document.body||!document.activeElement)){noPick=!fs.pk;el.focus({preventScroll:true});noPick=false}
    else if(el&&document.activeElement===el&&fs.pk&&el.classList.contains('bkpIn'))openPick(el);
    if(el&&document.activeElement===el){try{if(fs.s!=null&&(el.selectionStart!==fs.s||el.selectionEnd!==fs.e))el.setSelectionRange(fs.s,fs.e)}catch(err){}}}
}

/* Hinweis für Personen mit Leserecht: Schreiben lehnt die Plattform ab, das soll niemanden überraschen */
function roNote(){if(!S.ro)return;const m=document.getElementById('app');if(m&&!m.querySelector('.ronote'))m.insertAdjacentHTML('afterbegin','<p class="ronote">Nur Lesen: Du kannst alles ansehen und PDFs herunterladen. Änderungen werden nicht gespeichert.</p>')}
