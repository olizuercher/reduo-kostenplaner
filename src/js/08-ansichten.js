/* ---------- Projektliste: Varianten stehen unter ihrem Hauptprojekt, archivierte Projekte sind ausgeblendet ---------- */
/* Hauptprojekt einer Variante: Feld «von» (beim Kopieren gesetzt) oder dieselbe Projekt-Nr. ohne «-V…» */
function projBase(p){if(!p)return null;if(p.von&&p.von!==p.id&&S.projects.some(z=>z.id===p.von))return p.von;
  const m=String(p.nr||'').match(/^(.+)-V\d*$/);if(m){const b=S.projects.find(z=>z.id!==p.id&&String(z.nr||'')===m[1]);if(b)return b.id}return null}
function projRoot(p){let r=p,n=0;for(;;){const b=projBase(r);if(!b||n++>5)return r.id;r=S.projects.find(z=>z.id===b)}}
const projFirst=()=>(S.projects.find(z=>!z.archiv)||S.projects[0]||{}).id||null;
function projOptions(){const show=p=>!p.archiv||S.showArchiv||p.id===S.cur,lab=p=>(p.nr?p.nr+' · ':'')+p.name;let h='';
  for(const m of S.projects.filter(p=>projRoot(p)===p.id)){
    const vs=S.projects.filter(p=>p.id!==m.id&&projRoot(p)===m.id).sort((a,b)=>String(a.createdAt||'').localeCompare(String(b.createdAt||'')));
    for(const[p,v]of[[m,false],...vs.map(x=>[x,true])])if(show(p))h+=`<option value="${esc(p.id)}"${p.id===S.cur?' selected':''}>${v?'\u00a0\u00a0\u21b3 ':''}${esc(lab(p))}${p.archiv?' (Archiv)':''}</option>`}
  const nA=S.projects.filter(p=>p.archiv).length;if(nA)h+=`<option value="__archiv">${S.showArchiv?'Archiv ausblenden':`Archiv anzeigen (${nA})`}</option>`;
  return h}
/* ---------- Rendering ---------- */
let lastFocus=null;
function renderInner(){
  if(typeof pick!=='undefined')pick.hidden=true;
  const app=$('#app');
  const sel=$('#projSelect');
  paint(sel,S.projects.length?projOptions():'<option>Noch kein Projekt</option>');
  if(S.projects.length&&document.activeElement!==sel&&sel.value!==S.cur&&cur())sel.value=S.cur;
  sel.disabled=!S.projects.length;
  if(S.err){paint(app,`<div class="banner err">${esc(S.err)}</div>`);return}
  if(S.newMode){paint(app,newProjectView());return}
  if(!cur()&&S.projects.length){S.cur=projFirst();paint(sel,projOptions());sel.value=S.cur}
  const p=cur();
  if(!p){
    const loading=!S.ready.projects;
    paint(app,`<div class="empty"><h2>${loading?'Projekte werden geladen':'Noch keine Projekte'}</h2>
      <p>${loading?(S.stale?'Die Daten sind noch nicht erreichbar. Prüfe die Verbindung.':'Einen Moment.'):'Lege ein Projekt an oder beschreibe Claude im Chat, was gebaut wird – Claude füllt den KV hier ein.'}</p>
      ${loading?'':'<p><button class="btn primary" data-a="new">Erstes Projekt anlegen</button></p>'}</div>`);return}
  const k=calc(p);
  const devPct=k.kvT?((k.progT-k.kvT)/k.kvT*100):0;
  paint(app,`
  ${S.stale?'<div class="banner">Verbindung langsam – angezeigte Zahlen sind eventuell nicht aktuell.</div>':''}
  ${p.unvollstaendig?'<div class="banner err">Positionen werden kopiert … Bleibt diese Meldung stehen, wurde das Kopieren unterbrochen und das Projekt ist unvollständig: unter «Projektdaten» löschen und nochmals kopieren.</div>':''}
  ${bkHint()}
  ${p.beispiel?'<div class="banner">Beispielprojekt mit erfundenen Zahlen. Unter «Projektdaten» kannst du es löschen.</div>':''}
  <section class="phead">
    <div><h1>${esc(p.name)}</h1>
      <div class="meta">${p.nr?`<span class="mono">${esc(p.nr)}</span>`:''}${p.adresse?`<span>${esc(p.adresse)}</span>`:''}${p.bauherr?`<span>Bauherr: ${esc(p.bauherr)}</span>`:''}<span>Stand ${dch(p.datum)||'–'}</span><span>Genauigkeit ${esc(p.genauigkeit||'±10 %')}</span></div></div>
    <div class="actions"><button class="btn" data-a="prev-kv">Vorschau</button><button class="btn primary" data-a="pdf-kv">KV als PDF</button><button class="btn" data-a="pdf-kk">Kostenstand als PDF</button></div>
  </section>
  <section class="kpis" aria-label="Kennzahlen">
    <div class="kpi"><div class="l">KV inkl. MWST</div><div class="v">${chf(k.gross)}</div><div class="s">${k.pos.length} Positionen${k.opts.length?` · ${k.opts.length} Optionen`:''}</div></div>
    <div class="kpi"><div class="l">Vergeben ${k.mwL}</div><div class="v">${chf(k.vgT)}</div><div class="s">${k.ctl.filter(r=>r.vg>0).length} von ${k.ctl.filter(r=>r.nPos>0).length} Gewerken</div></div>
    <div class="kpi"><div class="l">Abgerechnet ${k.mwL}</div><div class="v">${chf(k.abT)}</div><div class="s">${k.kvT?Math.round(k.abT/k.kvT*100):0} % vom KV</div></div>
    <div class="kpi"><div class="l">Prognose ${k.mwL}</div><div class="v">${chf(k.progT)}</div><div class="s ${devPct>0.05?'bad':devPct<-0.05?'good':''}">${devPct>=0?'+':''}${devPct.toFixed(1)} % zum KV</div></div>
  </section>
  <nav class="tabs" role="tablist">
    ${[['kv','Kostenvoranschlag',k.pos.length],['as','Ausschreibung',''],['of','Offertvergleich',k.offs.length],['na','Nachträge',k.nts.length||''],['kk','Kostenkontrolle',k.invs.length],['pr','Preisbibliothek',S.prices.length],['pd','Projektdaten',''],['bk','Sicherung','']].map(([id,l,c])=>`<button class="tab" role="tab" aria-selected="${S.tab===id}" data-tab="${id}">${l}${c!==''?`<span class="c">${c}</span>`:''}</button>`).join('')}
  </nav>
  <section class="panel">${S.tab==='kv'?kvView(p,k):S.tab==='of'?ofView(p,k):S.tab==='kk'?kkView(p,k):S.tab==='pr'?prView():S.tab==='as'?asView(p,k):S.tab==='na'?ntView(p,k):S.tab==='bk'?bkView():pdView(p)}</section>`);
  if(S.tab==='pr')renderPrTable();
  if(lastFocus){const el=document.getElementById(lastFocus);if(el)el.focus();lastFocus=null}
}

/* --- KV --- */
function kvView(p,k){
  const e=S.edit.kv?[...k.pos,...k.opts].find(x=>x.id===S.edit.kv):null;
  const form=`<form class="entry${e?' editing':''}" id="fKv" autocomplete="off">
    <label>BKP<input id="kvBkp" class="bkpIn" autocomplete="off" inputmode="numeric" required value="${esc(e?.bkp||'')}" placeholder="211"></label>
    <label class="wide"><span class="lrow">Beschrieb (optional)${fmtBtns('kvText')}</span><input id="kvText" value="${esc(e?.text||'')}" placeholder="z. B. Wanddurchbruch Küche inkl. Sturz"></label>
    <label>Menge<input id="kvMenge" inputmode="decimal" value="${esc(e?.menge??'')}" placeholder="1"></label>
    <label>Einheit${ehSel('kvEh',e?.einheit||'psch')}</label>
    <label>Preis CHF<input id="kvEp" inputmode="decimal" required value="${esc(e?.ep??'')}" placeholder="0.00"></label>
    <div class="go"><button class="btn primary" type="submit">${e?'Speichern':'Hinzufügen'}</button>${e?'<button class="btn" type="button" data-a="kv-cancel">Abbrechen</button>':''}</div>
    <div class="sugg" id="sugg" hidden></div>
    <label class="wide" style="grid-column:1/-1"><span class="lrow">Notiz (optional, mehrere Zeilen)${fmtBtns('kvNote')}</span><textarea id="kvNote" rows="3" placeholder="z. B.&#10;EG / UG&#10;– Abbruch Wände, Böden, Plättli&#10;– Entsorgung">${esc(e?.notiz||'')}</textarea></label>
    <div class="optrow"><label class="tagsel">Markierung<select id="kvTag"><option value="">– keine –</option>${S.tags.map(t=>`<option value="${esc(t.id)}"${e?.tag===t.id?' selected':''}>${esc(t.name)}</option>`).join('')}</select></label>
    <label class="optck"><input type="checkbox" id="kvOpt"${e?.option?' checked':''}> Als <b>Option</b> erfassen (erscheint separat, nicht im Total)</label></div>
    ${S.prices.length?'<div class="hint">Tipp: Beim Tippen im Beschrieb erscheinen passende Preise aus deiner Preisbibliothek.</div>':''}
  </form>`;
  if(!k.pos.length&&!k.opts.length)return form+`<div class="empty"><h2>Noch keine Positionen</h2><p>Erfasse die erste Position oben – oder schreib Claude im Chat, was gemacht wird.</p></div>`;
  const sorted=[...k.pos].sort(posCmp);
  let html='',g2=null,g3=null;
  const sum2=c=>sorted.filter(x=>String(x.bkp).slice(0,2)===c).reduce((a,x)=>a+posAmt(x),0);
  const sum3=c=>sorted.filter(x=>x.bkp===c).reduce((a,x)=>a+posAmt(x),0);
  for(const x of sorted){
    const c2=String(x.bkp).slice(0,2);
    if(c2!==g2){g2=c2;g3=null;html+=`<tr class="g1"><td class="mono">${esc(c2)}</td><td colspan="4">${esc(BKP[c2]||'')}</td><td class="num">${chf(sum2(c2))}</td><td class="act">${grpSel(c2)}</td></tr>`}
    if(x.bkp!==g3&&String(x.bkp).length>2){g3=x.bkp;html+=`<tr class="g2"><td class="code">${esc(x.bkp)}</td><td colspan="4">${esc(bkpName(x.bkp))}</td><td class="num">${chf(sum3(x.bkp))}</td><td class="act">${grpSel(x.bkp)}</td></tr>`}
    html+=`<tr class="pos${tagOf(x)?' tagged':''}"${tagOf(x)?` style="--tc:${col(tagOf(x).color)}"`:''} data-pid="${esc(x.id)}"><td></td><td>${tagChip(x)}${x.text?`<span class="desc">${rich(x.text)}</span>`:''}${x.notiz?`<span class="note">${rich(x.notiz)}</span>`:''}${x.preisQuelle?`<span class="note">${x.preisBasis!=null&&r2(x.preisBasis)!==r2(x.ep)?`Preis angepasst – in der Bibliothek ${chf(x.preisBasis)}: `:'Preis aus Bibliothek: '}${esc(x.preisQuelle)} (intern, nicht im PDF)</span>`:''}</td><td class="num">${qty(x.menge)}</td><td>${esc(x.einheit||'')}</td><td class="num">${chf(x.ep)}</td><td class="num">${chf(posAmt(x))}</td>
      <td class="act">${moveBtns(x)}${rowSel(x)}<button class="btn ghost" data-a="kv-remember" data-id="${esc(x.id)}" title="Preis in die Preisbibliothek übernehmen">Merken</button><button class="btn ghost" data-a="kv-edit" data-id="${esc(x.id)}">Bearbeiten</button><button class="btn ghost danger" data-a="del" data-c="positions" data-id="${esc(x.id)}">Löschen</button></td></tr>`;
  }
  return form+tagBar(p)+`<div class="tw"><table class="kvt"><thead><tr><th>BKP</th><th>Beschrieb</th><th class="num">Menge</th><th>Einh.</th><th class="num">Preis</th><th class="num">Betrag CHF</th><th></th></tr></thead><tbody>${html}</tbody></table></div>
  <div class="sumbox"><div class="note">Alle Preise ${k.inkl?'inkl.':'exkl.'} MWST. <label class="pdfck" style="display:inline-flex;margin:0 0 6px"><input type="checkbox" id="inklCk"${p.inklMwst?' checked':''}> Preise sind inkl. MWST erfasst</label> <span class="muted">(gilt auch für Offerten, Rechnungen und Nachträge)</span><br>Unvorhergesehenes und Honorar werden in Prozent der Positionssumme gerechnet; die Sätze lassen sich rechts direkt ändern.</div>
  <div class="sumtable">
    <div><span>Summe Positionen${k.inkl?' inkl. MWST':''}</span><span class="num">${chf(k.sub)}</span></div>
    <div><span>Unvorhergesehenes <input class="pct" id="pReserve" data-f="reserve" value="${esc(p.reserve??10)}"> %</span><span class="num">${chf(k.res)}</span></div>
    <div><span>Honorar / Bauleitung <input class="pct" id="pHon" data-f="honorar" value="${esc(p.honorar??0)}"> %</span><span class="num">${chf(k.hon)}</span></div>
    <div><span><b>Total exkl. MWST</b></span><span class="num"><b>${chf(k.net)}</b></span></div>
    <div><span>${k.inkl?'enthaltene ':''}MWST <input class="pct" id="pMwst" data-f="mwst" value="${esc(p.mwst??8.1)}"> %</span><span class="num">${chf(k.mw)}</span></div>
    <div class="big"><span>Total inkl. MWST</span><span class="num">${chf(k.gross)}</span></div>
  </div></div>${optsTable(k)}${tagSummary(k)}`;
}
const TAG_COLORS=['#2b8a57','#2f6fd1','#e07b16','#7b4fd0','#d0453a','#c9a100','#1a9aa0','#8a5a3c'];
const posKey=x=>x.ord!=null?+x.ord:(Date.parse(x.createdAt||'')||0)/1e6;
function posCmp(a,b){return String(a.bkp).localeCompare(String(b.bkp))||posKey(a)-posKey(b)||String(a.createdAt||'').localeCompare(String(b.createdAt||''))}
function sibs(x){return S.positions.filter(z=>z.pid===x.pid&&String(z.bkp)===String(x.bkp)&&!!z.option===!!x.option).sort(posCmp)}
function moveBtns(x){const sb=sibs(x);if(sb.length<2)return'';const i=sb.findIndex(z=>z.id===x.id);
  return `<span class="mv"><span class="grip" draggable="true" data-drag="${esc(x.id)}" title="Mit der Maus ziehen zum Verschieben" aria-hidden="true">⠿</span><button class="btn ghost" data-a="mv-up" data-id="${esc(x.id)}" title="Nach oben schieben" aria-label="Nach oben schieben"${i===0?' disabled':''}>▲</button><button class="btn ghost" data-a="mv-down" data-id="${esc(x.id)}" title="Nach unten schieben" aria-label="Nach unten schieben"${i===sb.length-1?' disabled':''}>▼</button></span>`}
async function movePos(id,dir){const x=S.positions.find(z=>z.id===id);if(!x)return;const sb=sibs(x);const i=sb.findIndex(z=>z.id===id),j=i+dir;
  if(j<0||j>=sb.length)return;[sb[i],sb[j]]=[sb[j],sb[i]];await applyOrder(sb)}
async function applyOrder(sb){for(let k=0;k<sb.length;k++){const z=sb[k];if(z.ord===k*10)continue;const d={...z,ord:k*10};delete d.id;await save('positions',z.id,d)}
  render()}
/* Ziehen mit der Maus */
let dragId=null;
function clearDrop(){document.querySelectorAll('tr.drop-before,tr.drop-after,tr.dragging').forEach(r=>r.classList.remove('drop-before','drop-after','dragging'))}
function dropTarget(e){const tr=e.target.closest&&e.target.closest('tr.pos[data-pid]');if(!tr||!dragId||tr.dataset.pid===dragId)return null;
  const x=S.positions.find(z=>z.id===dragId);if(!x||!sibs(x).some(z=>z.id===tr.dataset.pid))return null;return tr}
document.addEventListener('dragstart',e=>{const h=e.target.closest&&e.target.closest('[data-drag]');if(!h)return;dragId=h.dataset.drag;
  const tr=h.closest('tr');try{e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain',dragId);if(tr)e.dataTransfer.setDragImage(tr,30,16)}catch(err){}
  setTimeout(()=>tr&&tr.classList.add('dragging'),0)});
document.addEventListener('dragover',e=>{const tr=dropTarget(e);if(!tr)return;e.preventDefault();try{e.dataTransfer.dropEffect='move'}catch(err){}
  const r=tr.getBoundingClientRect(),after=e.clientY>r.top+r.height/2;
  document.querySelectorAll('tr.drop-before,tr.drop-after').forEach(q=>{if(q!==tr)q.classList.remove('drop-before','drop-after')});
  tr.classList.toggle('drop-after',after);tr.classList.toggle('drop-before',!after)});
document.addEventListener('drop',async e=>{const tr=dropTarget(e);if(!tr){clearDrop();return}e.preventDefault();
  const after=tr.classList.contains('drop-after');const x=S.positions.find(z=>z.id===dragId);const sb=sibs(x).filter(z=>z.id!==dragId);
  let k=sb.findIndex(z=>z.id===tr.dataset.pid);if(after)k++;sb.splice(k,0,x);dragId=null;clearDrop();await applyOrder(sb)});
document.addEventListener('dragend',()=>{dragId=null;clearDrop()});
function grpMatch(x,code){if(code==='__opt')return!!x.option;const b=String(x.bkp);return code.length===2?b.slice(0,2)===code:b===code}
function grpSel(code){if(!S.tags.length)return'';
  const ts=[...S.tags].sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  return `<select class="grpTag" data-grp="${esc(code)}" aria-label="Ganze Gruppe ${esc(code)} markieren" title="Alle Positionen dieser Gruppe markieren"><option value="">Gruppe markieren …</option>${ts.map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('')}<option value="__none">Markierung entfernen</option></select>`}
function rowSel(x){if(!S.tags.length)return'';const ts=[...S.tags].sort((a,b)=>String(a.name).localeCompare(String(b.name)));
  return `<select class="rowTag grpTag" data-id="${esc(x.id)}" aria-label="Markierung für diese Position"><option value=""${x.tag?'':' selected'}>Markierung …</option>${ts.map(t=>`<option value="${esc(t.id)}"${x.tag===t.id?' selected':''}>${esc(t.name)}</option>`).join('')}${x.tag?'<option value="__none">Markierung entfernen</option>':''}</select>`}
function tagOf(x){return x&&x.tag?S.tags.find(t=>t.id===x.tag)||null:null}
function tagChip(x){const t=tagOf(x);return t?`<span class="tchip" style="--tc:${col(t.color)}">${esc(t.name)}</span>`:''}
function tagBar(p){
  const chips=[...S.tags].sort((a,b)=>String(a.name).localeCompare(String(b.name))).map(t=>`<span class="tchip big" style="--tc:${col(t.color)}">${esc(t.name)}<button class="tx" data-a="del" data-c="tags" data-id="${esc(t.id)}" title="Markierung löschen" aria-label="Markierung ${esc(t.name)} löschen">×</button></span>`).join('');
  const nf=S.tagNew?`<form class="tagform" id="fTag"><input id="tagName" required placeholder="z. B. Eigenleistung oder Firmenname" autocomplete="off">
    <span class="tcols">${TAG_COLORS.map((c,i)=>`<label class="tcol" style="--tc:${c}"><input type="radio" name="tagCol" value="${c}"${i===(S.tags.length%TAG_COLORS.length)?' checked':''}><i></i></label>`).join('')}</span>
    <button class="btn primary" type="submit">Anlegen</button><button class="btn" type="button" data-a="tag-cancel">Abbrechen</button></form>`:'';
  return `<div class="tagbar"><span class="tl">Markierungen</span>${chips||'<span class="muted">noch keine</span>'}<button class="btn ghost" data-a="tag-new">+ Markierung</button>
    <label class="pdfck"><input type="checkbox" id="pdfTagsCk"${p.pdfTags?' checked':''}> im PDF anzeigen</label></div>${nf}`}
function tagGroups(list){const m=new Map();for(const x of list){const t=tagOf(x);const key=t?t.id:'';if(!m.has(key))m.set(key,{t,n:0,sum:0});const g=m.get(key);g.n++;g.sum+=posAmt(x)}
  return [...m.values()].sort((a,b)=>(a.t?0:1)-(b.t?0:1)||b.sum-a.sum)}
function tagSummary(k){const all=[...k.pos,...k.opts];if(!all.some(x=>tagOf(x)))return'';
  const g=tagGroups(k.pos),go=tagGroups(k.opts);const keys=new Map();
  for(const x of g)keys.set(x.t?x.t.id:'',{t:x.t,n:x.n,sum:x.sum,on:0,osum:0});
  for(const x of go){const key=x.t?x.t.id:'';const r=keys.get(key)||{t:x.t,n:0,sum:0,on:0,osum:0};r.on=x.n;r.osum=x.sum;keys.set(key,r)}
  const rows=[...keys.values()].sort((a,b)=>(a.t?0:1)-(b.t?0:1)||b.sum-a.sum);
  return `<h3 class="sub">Zusammenfassung nach Markierung</h3><div class="tw"><table class="tsum"><thead><tr><th>Markierung</th><th class="num">Positionen</th><th class="num">Betrag im Total</th><th class="num">Optionen</th></tr></thead><tbody>
    ${rows.map(r=>`<tr><td>${r.t?`<span class="tchip big" style="--tc:${col(r.t.color)}">${esc(r.t.name)}</span>`:'<span class="muted">ohne Markierung</span>'}</td><td class="num">${r.n+r.on}</td><td class="num">${chf(r.sum)}</td><td class="num">${r.osum?chf(r.osum):'–'}</td></tr>`).join('')}
    <tr class="total"><td>Total ${k.inkl?'inkl.':'exkl.'} MWST, ohne Zuschläge</td><td class="num">${all.length}</td><td class="num">${chf(k.sub)}</td><td class="num">${k.optT?chf(k.optT):'–'}</td></tr></tbody></table></div>`}
function optsTable(k){if(!k.opts.length)return'';
  const os=[...k.opts].sort(posCmp);
  return `<div class="opthead"><h3 class="sub">Optionen <span class="pill">nicht im Total enthalten</span></h3>${S.tags.length?grpSel('__opt').replace('Gruppe markieren …','Alle Optionen markieren …'):''}</div><div class="tw"><table class="kvt"><thead><tr><th>BKP</th><th>Beschrieb</th><th class="num">Menge</th><th>Einh.</th><th class="num">Preis</th><th class="num">Betrag CHF</th><th></th></tr></thead><tbody>${os.map(x=>`<tr class="pos${tagOf(x)?' tagged':''}"${tagOf(x)?` style="--tc:${col(tagOf(x).color)}"`:''} data-pid="${esc(x.id)}"><td class="code">${esc(x.bkp)}</td><td>${tagChip(x)}${x.text?`<span class="desc">${rich(x.text)}</span>`:''}${x.notiz?`<span class="note">${rich(x.notiz)}</span>`:''}</td><td class="num">${qty(x.menge)}</td><td>${esc(x.einheit||'')}</td><td class="num">${chf(x.ep)}</td><td class="num">${chf(posAmt(x))}</td>
    <td class="act">${moveBtns(x)}${rowSel(x)}<button class="btn ghost" data-a="kv-edit" data-id="${esc(x.id)}">Bearbeiten</button><button class="btn ghost danger" data-a="del" data-c="positions" data-id="${esc(x.id)}">Löschen</button></td></tr>`).join('')}<tr class="total"><td></td><td colspan="4">Total Optionen ${k.inkl?'inkl.':'exkl.'} MWST</td><td class="num">${chf(k.optT)}</td><td></td></tr></tbody></table></div>`}

/* --- Einheiten --- */
const UNITS=['psch','m²','m','m³','Stk','h','kg','l','Woche','Tritt','Sack','Paar','Set'];
function ehSel(id,val){const v=String(val||'psch');const list=UNITS.includes(v)?UNITS:[v,...UNITS];
  return `<select id="${id}">${list.map(u=>`<option${u===v?' selected':''}>${esc(u)}</option>`).join('')}</select>`}
function setEh(el,v){v=String(v||'psch');if(v==='m2')v='m²';if(v==='m3')v='m³';if(v==='St'||v==='Stück')v='Stk';
  if(![...el.options].some(o=>o.value===v)){const o=document.createElement('option');o.textContent=v;el.prepend(o)}el.value=v}

/* --- Preisbibliothek --- */
function autoText(bkp){const p=cur(),c=gwOf(p,bkp),pos=S.positions.filter(x=>x.pid===S.cur&&!x.option&&gwOf(p,x.bkp)===c);
  return (gwName(p,c,new Set(pos.map(x=>gwKey(x.bkp))))||'Arbeiten BKP '+c)+(pos.length===1&&pos[0].text?': '+pos[0].text:'')+(p?.name?' ('+p.name+')':'')}
function autoPrice(o){return{bkp:o.bkp,text:autoText(o.bkp),einheit:'psch',preis:r2((+o.brutto||0)/mwF(cur())),quelle:'Vergabe',firma:o.firma,datum:o.datum||today(),projekt:cur()?.name||'',notiz:'Offertbetrag ohne Rabatt/Skonto, exkl. MWST',auto:true}}
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
function matchPrices(q,bkp,limit){
  const toks=norm(q).split(/\s+/).filter(t=>t.length>1);const b=String(bkp||'').trim();
  let list=S.prices.filter(r=>{const hay=norm([r.bkp,r.text,bkpName(r.bkp),r.firma,r.projekt,r.notiz,r.einheit].join(' '));return toks.every(t=>hay.includes(t))});
  const nah=r=>{const c=String(r.bkp||'');return!!b&&(c.startsWith(b)||(c.length>=3&&b.startsWith(c)))};
  if(!toks.length&&b)list=S.prices.filter(nah);
  list.sort((x,y)=>nah(y)-nah(x)||(String(y.bkp)===b)-(String(x.bkp)===b)||String(y.datum||'').localeCompare(String(x.datum||'')));
  return limit?list.slice(0,limit):list}
const srcPill=r=>`<span class="pill${r.quelle==='Vergabe'||r.quelle==='Schlussrechnung'?' good':''}">${esc(r.quelle||'Manuell')}</span>`;
function showSugg(){
  const box=$('#sugg');if(!box)return;const q=$('#kvText').value,b=$('#kvBkp').value;
  if(!S.prices.length||(q.trim().length<2&&b.trim().length<3)||S.edit.kv){box.hidden=true;return}
  const m=matchPrices(q,b,8);
  if(!m.length){box.hidden=true;return}
  box.innerHTML=`<div class="sh">Aus der Preisbibliothek übernehmen</div>`+m.map(r=>`<button type="button" class="si" data-a="use-price" data-id="${esc(r.id)}">
    <span class="mono c">${esc(r.bkp)}</span><span class="t">${esc(r.text)}<small>${[r.firma,dch(r.datum),r.projekt].filter(Boolean).map(esc).join(' · ')}</small></span>
    <span class="num p">${chf(r2(r.preis*mwF(cur())))} <small>/ ${esc(r.einheit||'psch')}${mwF(cur())>1?' inkl. MWST':''}</small></span></button>`).join('');
  box.hidden=false}
function prView(){
  const e=S.edit.pr?S.prices.find(x=>x.id===S.edit.pr):null;
  return`<p class="lead">Deine eigenen Preise für alle Projekte, immer <b>ohne Rabatt</b> (Listen- bzw. Bruttopreise) und <b>exkl. MWST</b>. In Projekten mit Preisen inkl. MWST rechnet der Kostenplaner beim Übernehmen und Merken um. Ausgehandelte Reduo-Konditionen gehören nicht hierher. Beim Erfassen im KV werden die Preise vorgeschlagen; vergebene Offerten kommen mit dem Betrag vor Rabatt und Skonto automatisch dazu, KV-Positionen mit «Merken».</p>
  <form class="entry prf${e?' editing':''}" id="fPr" autocomplete="off">
    <label>BKP<input id="prBkp" class="bkpIn" autocomplete="off" required value="${esc(e?.bkp||'')}" placeholder="282"></label>
    <label class="wide">Beschrieb<input id="prText" required value="${esc(e?.text||'')}" placeholder="z. B. Wandplatten raumhoch inkl. Abdichtung"></label>
    <label>Einheit${ehSel('prEh',e?.einheit||'m²')}</label>
    <label>Preis CHF<input id="prPreis" inputmode="decimal" required value="${esc(e?.preis??'')}"></label>
    <label>Firma / Quelle<input id="prFirma" value="${esc(e?.firma||'')}"></label>
    <label>Datum<input id="prDat" type="date" value="${esc(e?.datum||today())}"></label>
    <div class="go"><button class="btn primary" type="submit">${e?'Speichern':'Preis erfassen'}</button>${e?'<button class="btn" type="button" data-a="pr-cancel">Abbrechen</button>':''}</div>
    <label class="wide" style="grid-column:1/-1"><span class="lrow">Notiz (optional, mehrere Zeilen)${fmtBtns('prNote')}</span><textarea id="prNote" rows="2" placeholder="inkl./exkl., Qualität, Mindestmenge …">${esc(e?.notiz||'')}</textarea></label>
  </form>
  <details class="imp"><summary>Mehrere Preise aus Excel einfügen</summary>
    <p>In Excel die Spalten <b>BKP · Beschrieb · Einheit · Preis</b> (optional <b>Firma · Datum</b>) markieren, kopieren und hier einfügen. Eine Kopfzeile wird übersprungen.</p>
    <textarea id="prImp" placeholder="282&#9;Wandplatten raumhoch&#9;m2&#9;135&#9;Plattenleger AG&#9;12.10.2026">${esc(S.impText||'')}</textarea>
    <button class="btn" type="button" data-a="pr-import">Importieren</button></details>
  <div class="prbar"><input id="prQ" type="search" placeholder="Suchen: Beschrieb, BKP, Firma …" value="${esc(S.prQ)}" aria-label="Preise suchen"><span id="prCount" class="mono" style="color:var(--muted)"></span></div>
  <div id="prTable" data-keep></div>`}
function renderPrTable(){
  const el=$('#prTable');if(!el)return;
  const list=S.prQ.trim()?matchPrices(S.prQ,''):[...S.prices].sort((a,b)=>String(a.bkp).localeCompare(String(b.bkp))||norm(a.text).localeCompare(norm(b.text))||String(b.datum||'').localeCompare(String(a.datum||'')));
  $('#prCount').textContent=`${list.length} von ${S.prices.length}`;
  if(!S.prices.length){paint(el,`<div class="empty"><h2>Noch keine Preise</h2><p>Erfasse oben deinen ersten Preis, füge eine Excel-Liste ein oder schick Claude im Chat Offerten und Rechnungen als PDF.</p></div>`);return}
  if(!list.length){paint(el,`<p style="color:var(--muted);margin-top:14px">Kein Preis passt zu «${esc(S.prQ)}».</p>`);return}
  paint(el,`<div class="tw"><table><thead><tr><th>BKP</th><th>Beschrieb</th><th>Einh.</th><th class="num">Preis exkl. MWST</th><th>Herkunft</th><th></th></tr></thead><tbody>${list.map(r=>`<tr class="pos">
    <td class="code">${esc(r.bkp)}</td><td>${rich(r.text)}${r.notiz?`<span class="note">${rich(r.notiz)}</span>`:''}</td><td>${esc(r.einheit||'')}</td><td class="num"><b>${chf(r.preis)}</b></td>
    <td>${srcPill(r)}<span class="note">${[r.firma,dch(r.datum),r.projekt].filter(Boolean).map(esc).join(' · ')}</span></td>
    <td class="act"><button class="btn ghost" data-a="pr-edit" data-id="${esc(r.id)}">Bearbeiten</button><button class="btn ghost danger" data-a="del" data-c="prices" data-id="${esc(r.id)}">Löschen</button></td></tr>`).join('')}</tbody></table></div>`)}
async function importPrices(){
  const raw=$('#prImp').value.trim();if(!raw){toast('Erst Zeilen aus Excel einfügen');return}
  const out=[],bad=[];
  for(const line of raw.split(/\r?\n/)){
    const c=line.split(/\t|;/).map(s=>s.trim());if(c.length<4)continue;
    if(!/\d/.test(c[3]))continue; /* Kopfzeile */
    if(!zahlOk(c[3])||!bkpOk(c[0])){bad.push(line);continue}
    const pr=pnum(c[3]);
    let dat=c[5]||'';const m=dat.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2,4})$/);if(m)dat=`${m[3].length===2?'20'+m[3]:m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`;
    out.push({bkp:c[0],text:c[1],einheit:c[2]||'psch',preis:pr,quelle:'Import',firma:c[4]||'',datum:dat||today(),projekt:''});
  }
  if(!out.length){toast(bad.length?`Keine Zeile importiert – ${bad.length} mit nicht eindeutiger Zahl oder ungültigem BKP`:'Keine gültigen Zeilen gefunden – 4 Spalten nötig');return}
  let n=0;for(const d of out){if(await save('prices',uid(),d))n++}
  /* Abgewiesene Zeilen bleiben zum Korrigieren stehen */
  S.impText=bad.join('\n');$('#prImp').value=S.impText;toast(bad.length?`${n} Preise importiert – ${bad.length} ${bad.length===1?'Zeile':'Zeilen'} nicht übernommen (Zahl nicht eindeutig oder BKP ungültig), bitte korrigieren`:`${n} Preise importiert`)}

/* --- Projektdaten --- */
function projFields(p){return`
  <label class="wide">Projektname<input id="pdName" required value="${esc(p.name||'')}" placeholder="Umbau EFH …"></label>
  <label>Projekt-Nr.<input id="pdNr" value="${esc(p.nr||'')}" placeholder="z. B. 2026-014"></label>
  <label>Stand (Datum)<input id="pdDatum" type="date" value="${esc(p.datum||today())}"></label>
  <label>Bauherr<input id="pdBauherr" value="${esc(p.bauherr||'')}"></label>
  <label>Adresse Objekt<input id="pdAdresse" value="${esc(p.adresse||'')}"></label>
  <label>Genauigkeit<select id="pdGen">${['±25 % (Grobschätzung)','±15 %','±10 %','±5 %'].map(g=>`<option${(p.genauigkeit||'±10 %')===g?' selected':''}>${g}</option>`).join('')}</select></label>
  <label>MWST %<input id="pdMwst" inputmode="decimal" value="${esc(p.mwst??8.1)}"></label>
  <label>Unvorhergesehenes %<input id="pdRes" inputmode="decimal" value="${esc(p.reserve??10)}"></label>
  <label>Honorar / Bauleitung %<input id="pdHon" inputmode="decimal" value="${esc(p.honorar??0)}"></label>
  <label>Bauleitung (für die PDFs)<input id="pdBl" value="${esc(blOf(p).name)}"></label>
  <label>Bauleitung Telefon<input id="pdBlTel" value="${esc(blOf(p).tel)}"></label>
  <label>Bauleitung E-Mail<input id="pdBlMail" type="email" value="${esc(blOf(p).mail)}"></label>
  <label class="wide"><span class="lrow">Projektbeschrieb / Grundlagen (erscheint im PDF)${fmtBtns('pdBesch')}</span><textarea id="pdBesch">${esc(p.beschrieb||'')}</textarea></label>
  <label class="wide"><span class="lrow">Vorbehalte (erscheint im PDF)${fmtBtns('pdVorb')}</span><textarea id="pdVorb">${esc(p.vorbehalte??'Preise exkl. Bewilligungsgebühren, sofern nicht aufgeführt. Grundlage: Begehung und Angaben Bauherrschaft. Mehr- und Minderkosten aus Unvorhergesehenem bleiben vorbehalten.')}</textarea></label>`}
function readProjFields(){return{name:$('#pdName').value.trim(),nr:$('#pdNr').value.trim(),datum:$('#pdDatum').value,bauherr:$('#pdBauherr').value.trim(),adresse:$('#pdAdresse').value.trim(),
  genauigkeit:$('#pdGen').value,mwst:pnum($('#pdMwst').value),reserve:pnum($('#pdRes').value),honorar:pnum($('#pdHon').value),beschrieb:$('#pdBesch').value,vorbehalte:$('#pdVorb').value,blName:$('#pdBl').value.trim(),blTel:$('#pdBlTel').value.trim(),blMail:$('#pdBlMail').value.trim()}}
/* Bauleitung des Projekts für die PDFs; ohne Angabe gilt der bisherige Stand */
function blOf(p){p=p||{};return{name:p.blName||'Oliver Zürcher',tel:p.blTel||'079 794 57 36',mail:p.blMail||'oliver.zuercher@reduo.ch'}}
function pdView(p){return`<form class="form" id="fPd">${projFields(p)}<div class="wide"><button class="btn primary" type="submit">Projektdaten speichern</button></div></form>
  <div class="danger-zone" style="border-top:0;margin-top:20px;padding-top:0"><span>Kopie dieses KV als Variante anlegen (alle Positionen, ohne Offerten und Rechnungen).</span><button class="btn" data-a="dup-proj">Als Variante kopieren</button></div>
  <div class="danger-zone" style="border-top:0;margin-top:12px;padding-top:0"><span>${p.archiv?'Dieses Projekt ist archiviert und erscheint nur mit «Archiv anzeigen» in der Auswahl.':'Abgeschlossenes Projekt aus der Auswahl nehmen. Die Daten bleiben erhalten.'}</span><button class="btn" data-a="arch-proj">${p.archiv?'Aus dem Archiv holen':'Archivieren'}</button></div>
  <div class="danger-zone"><span>Projekt mit allen Positionen, Offerten, Rechnungen und Nachträgen löschen. Das lässt sich nur aus einer Sicherung rückgängig machen${lsGet('kv.lastBackup')?' (letzte auf diesem Gerät: '+esc(dch(lsGet('kv.lastBackup').slice(0,10)))+')':' – auf diesem Gerät gibt es noch keine'}.</span><button class="btn danger" data-a="del-proj">Projekt löschen</button></div>`}
function newProjectView(){return`<section class="phead"><div><h1>Neues Projekt</h1><div class="meta">Die Angaben lassen sich später unter «Projektdaten» ändern.</div></div></section>
  <form class="form" id="fNew">${projFields({})}
  ${S.projects.length?`<label class="wide">Positionen übernehmen aus (optional)<select id="newTpl"><option value="">– leer beginnen –</option>${S.projects.map(q=>`<option value="${esc(q.id)}">${esc((q.nr?q.nr+' · ':'')+q.name)} (${S.positions.filter(z=>z.pid===q.id).length} Positionen)</option>`).join('')}</select></label>
  <label class="wide optck"><input type="checkbox" id="newTplPreis" checked> Mengen und Preise der Vorlage übernehmen (sonst nur Texte, Menge 1, Preis 0)</label>`:''}
  <div class="wide" style="display:flex;gap:8px"><button class="btn primary" type="submit">Projekt anlegen</button>${S.projects.length?'<button class="btn" type="button" data-a="new-cancel">Abbrechen</button>':''}</div></form>`}

/* --- Offerten --- */
function ofView(p,k){
  const e=S.edit.of?k.offs.find(x=>x.id===S.edit.of):null;
  const form=`<form class="entry offer${e?' editing':''}" id="fOf" autocomplete="off">
    ${gwField('of',p,k,e?.bkp)}
    <label class="wide">Unternehmer<input id="ofFirma" required value="${esc(e?.firma||'')}" placeholder="Firma"></label>
    <label>Betrag ${k.mwL}<input id="ofBrutto" inputmode="decimal" required value="${esc(e?.brutto??'')}"></label>
    <label>Rabatt %<input id="ofRab" inputmode="decimal" value="${esc(e?.rabatt??'')}" placeholder="0"></label>
    <label>Skonto %<input id="ofSko" inputmode="decimal" value="${esc(e?.skonto??'')}" placeholder="0"></label>
    <label>Datum<input id="ofDat" type="date" value="${esc(e?.datum||today())}"></label>
    <div class="go"><button class="btn primary" type="submit">${e?'Speichern':'Offerte erfassen'}</button>${e?'<button class="btn" type="button" data-a="of-cancel">Abbrechen</button>':''}</div>
  </form>`;
  if(!k.offs.length)return form+`<div class="empty"><h2>Noch keine Offerten</h2><p>Erfasse Unternehmerofferten pro Gewerk. Sie werden mit dem KV-Betrag des Gewerks verglichen; die günstigste ist markiert.</p></div>`;
  const keys=[...new Set([...k.ctl.filter(r=>r.nPos>0).map(r=>r.c),...k.offs.map(o=>gwOf(p,o.bkp))])].sort(bkpCmp);
  let html='';
  for(const c of keys){const r=k.row(c);
    const list=k.offs.filter(o=>gwOf(p,o.bkp)===c).sort((a,b)=>offNet(a)-offNet(b));const kv=r.kv;
    html+=`<tr class="g1"><td class="mono">${esc(c)}</td><td colspan="4">${esc(r.name)}${r.ohneKv?' <span class="pill bad">kein KV-Gewerk</span>':''}</td><td class="num"><span class="pill">KV ${chf(kv)}</span></td><td colspan="2"></td></tr>`;
    if(!list.length){html+=`<tr><td></td><td colspan="7" style="color:var(--muted)">Noch keine Offerte für dieses Gewerk</td></tr>`;continue}
    list.forEach((o,i)=>{const n=offNet(o),teil=o.vergeben&&Array.isArray(o.deckt),kvO=teil?r2(r.pos.filter(x=>o.deckt.includes(x.id)).reduce((a,x)=>a+posAmt(x),0)):kv,d=kvO?(n-kvO)/kvO*100:null;
      html+=`<tr class="pos"><td></td><td>${esc(o.firma)} ${i===0&&list.length>1?'<span class="pill good">günstigste</span>':''} ${o.vergeben?'<span class="pill acc">vergeben</span>':''}<span class="note">${esc(dch(o.datum))}${o.rabatt?` · Rabatt ${esc(o.rabatt)} %`:''}${o.skonto?` · Skonto ${esc(o.skonto)} %`:''}</span>${belegLink(o,'Offerte')}</td>
      <td class="num">${chf(o.brutto)}</td><td class="num">${o.rabatt||o.skonto?'−'+chf((+o.brutto||0)-n):''}</td><td></td><td class="num"><b>${chf(n)}</b></td>
      <td class="num">${d==null?'':`<span class="delta ${d>0.05?'bad':d<-0.05?'good':''}">${d>=0?'+':''}${d.toFixed(1)} %</span>`}</td>
      <td class="act"><button class="btn ghost" data-a="of-award" data-id="${esc(o.id)}">${o.vergeben?'Vergabe aufheben':'Vergeben'}</button>${belegBtn('offers',o)}<button class="btn ghost" data-a="of-edit" data-id="${esc(o.id)}">Bearbeiten</button><button class="btn ghost danger" data-a="del" data-c="offers" data-id="${esc(o.id)}">Löschen</button></td></tr>`;
      if(o.vergeben&&r.pos.length>1)html+=`<tr class="deckt"><td></td><td colspan="7"><span class="note">Diese Vergabe deckt ab:</span>${[...r.pos].sort(posCmp).map(x=>`<label class="dk"><input type="checkbox" class="dkCk" data-of="${esc(o.id)}" data-pos="${esc(x.id)}"${!teil||o.deckt.includes(x.id)?' checked':''}> <span class="mono">${esc(x.bkp)}</span> ${esc(plainRich(x.text||bkpName(x.bkp)))} <span class="mono">${chf(posAmt(x))}</span></label>`).join('')}<span class="note">Nicht abgedeckte Positionen bleiben mit ihrem KV-Betrag in der Prognose${teil?` (KV der abgedeckten Positionen: ${chf(kvO)})`:''}.</span></td></tr>`});
  }
  return form+`<div class="tw"><table><thead><tr><th>Gewerk</th><th>Unternehmer</th><th class="num">Offerte</th><th class="num">Abzüge</th><th></th><th class="num">Netto CHF</th><th class="num">zum KV</th><th></th></tr></thead><tbody>${html}</tbody></table></div>
  <p class="kknote">Alle Beträge ${k.mwL} MWST, wie im Kostenvoranschlag dieses Projekts.</p>`;
}

/* --- Kostenkontrolle --- */
function kkSummary(p,k){
  const rowsS=[['Gewerke',k.kvT,k.progT,''],
    [`Reserve für Unvorhergesehenes ${esc(p.reserve??10)} %`,k.res,Math.max(k.resLeft,0),k.resUsed?(k.resLeft<0?`<span class="delta bad">durch Nachträge um ${chf(-k.resLeft)} überschritten</span>`:`davon durch Nachträge beansprucht: ${chf(k.resUsed)}`):'noch nicht beansprucht']];
  if(k.hon)rowsS.push([`Honorar / Bauleitung ${esc(p.honorar)} %`,k.hon,k.hon,'']);
  const tk=k.tot(k.totKv),tp=k.tot(k.totProg);
  const line=(l,a,b,cls)=>`<tr${cls?` class="${cls}"`:''}><td>${l}</td><td class="num">${chf(a)}</td><td class="num">${chf(b)}</td></tr>`;
  return `<h3 class="sub">Gesamtkosten mit Reserve</h3><div class="tw kksum"><table style="min-width:0"><thead><tr><th>Beträge ${k.mwL} MWST</th><th class="num">KV</th><th class="num">Prognose</th></tr></thead><tbody>
    ${rowsS.map(([l,a,b,n])=>`<tr><td>${l}${n?`<span class="note">${n}</span>`:''}</td><td class="num">${chf(a)}</td><td class="num">${chf(b)}</td></tr>`).join('')}
    ${line('Total exkl. MWST',tk.ex,tp.ex,'sum')}${line(`MWST ${esc(p.mwst??8.1)} %`,tk.mw,tp.mw)}${line('Total inkl. MWST',tk.inc,tp.inc,'total')}</tbody></table></div>`}
function kkFirmen(k){const fs=firmen();if(!fs.length)return'';
  const st=r=>r.schluss?'<span class="pill good">Schlussrechnung</span>':!r.soll?'<span class="pill bad">ohne Vergabe</span>':r.mehr?'<span class="pill bad">über Vergabe</span>':r.nRe?`<span class="pill">${r.nRe} ${r.nRe===1?'Rechnung':'Rechnungen'}</span>`:'<span class="pill">noch keine Rechnung</span>';
  const T=key=>r2(fs.reduce((a,r)=>a+r[key],0));
  return `<h3 class="sub">Zahlungsstand pro Unternehmer</h3><div class="tw"><table><thead><tr><th>Unternehmer</th><th class="num">Vergeben</th><th class="num">Nachträge</th><th class="num">Abgerechnet</th><th class="num">Offen</th><th>Stand</th></tr></thead><tbody>${fs.map(r=>`<tr><td>${esc(r.name)}</td><td class="num">${r.vg?chf(r.vg):''}</td><td class="num">${r.nt?chf(r.nt):''}</td><td class="num">${chf(r.ab)}</td><td class="num">${chf(r.offen)}</td><td>${st(r)}</td></tr>`).join('')}<tr class="total"><td>Total ${k.mwL} MWST</td><td class="num">${chf(T('vg'))}</td><td class="num">${chf(T('nt'))}</td><td class="num">${chf(T('ab'))}</td><td class="num">${chf(T('offen'))}</td><td></td></tr></tbody></table></div>
  <p class="kknote">Offen = vergeben plus freigegebene Nachträge minus abgerechnet; nach einer Schlussrechnung gilt der Unternehmer als abgerechnet. Die Zuordnung läuft über den Firmennamen.</p>`}
function kkView(p,k){
  const e=S.edit.iv?k.invs.find(x=>x.id===S.edit.iv):null;
  const form=`<form class="entry inv${e?' editing':''}" id="fIv" autocomplete="off">
    ${gwField('iv',p,k,e?.bkp)}
    <label class="wide">Unternehmer<input id="ivFirma" required value="${esc(e?.firma||'')}"></label>
    <label>Rechnung Nr.<input id="ivNr" value="${esc(e?.nr||'')}"></label>
    <label>Art<select id="ivArt">${['Akonto','Teilrechnung','Schlussrechnung','Regie'].map(a=>`<option${(e?.art||'Akonto')===a?' selected':''}>${a}</option>`).join('')}</select></label>
    <label>Datum<input id="ivDat" type="date" value="${esc(e?.datum||today())}"></label>
    <label>Betrag ${k.mwL}<input id="ivBetrag" inputmode="decimal" required value="${esc(e?.betrag??'')}"></label>
    <div class="go"><button class="btn primary" type="submit">${e?'Speichern':'Rechnung erfassen'}</button>${e?'<button class="btn" type="button" data-a="iv-cancel">Abbrechen</button>':''}</div>
  </form>`;
  if(!k.ctl.length)return form+`<div class="empty"><h2>Noch nichts zu kontrollieren</h2><p>Sobald KV-Positionen, Vergaben und Rechnungen erfasst sind, zeigt diese Übersicht die Prognose pro Gewerk.</p></div>`;
  const lose=k.ctl.filter(r=>r.ohneKv);
  const rowsH=k.ctl.map(r=>`<tr><td class="code">${esc(r.c)}</td><td>${esc(r.name)}${r.ohneKv?' <span class="pill bad">kein KV-Gewerk</span>':''}</td><td class="num">${chf(r.kv)}</td><td class="num">${r.vg?chf(r.vg)+(r.rest?`<span class="note">+ ${chf(r.rest)} KV noch nicht vergeben</span>`:''):'<span class="pill">offen</span>'}</td><td class="num">${r.nt?chf(r.nt):''}</td><td class="num">${chf(r.ab)}</td><td class="num">${chf(r.open)}</td><td class="num">${chf(r.prog)}</td><td class="num"><span class="delta ${r.dev>0.5?'bad':r.dev<-0.5?'good':''}">${r.dev>=0?'+':''}${chf(r.dev)}</span></td></tr>`).join('');
  const inv=[...k.invs].sort((a,b)=>String(b.datum).localeCompare(String(a.datum)));
  return form+(lose.length?`<div class="banner err">${lose.length===1?'Ein Gewerk hat':lose.length+' Gewerke haben'} Offerten, Rechnungen oder Nachträge, aber keine KV-Position (${lose.map(r=>esc(r.c)).join(', ')}). Diese Beträge zählen zusätzlich zur Prognose. Falls sie zu einem bestehenden Gewerk gehören: Eintrag bearbeiten und das Gewerk wählen.</div>`:'')+`<div class="tw"><table><thead><tr><th>Gewerk</th><th>Arbeit</th><th class="num">KV</th><th class="num">Vergeben</th><th class="num">Nachträge</th><th class="num">Abgerechnet</th><th class="num">Offen</th><th class="num">Prognose</th><th class="num">Abweichung</th></tr></thead>
  <tbody>${rowsH}<tr class="total"><td></td><td>Total Gewerke ${k.mwL} MWST</td><td class="num">${chf(k.kvT)}</td><td class="num">${chf(k.vgT)}</td><td class="num">${chf(k.ntT)}</td><td class="num">${chf(k.abT)}</td><td class="num">${chf(k.openT)}</td><td class="num">${chf(k.progT)}</td><td class="num"><span class="delta ${k.progT-k.kvT>0.5?'bad':'good'}">${k.progT-k.kvT>=0?'+':''}${chf(k.progT-k.kvT)}</span></td></tr></tbody></table></div>
  <p class="kknote">Prognose = vergebener Betrag plus KV-Betrag der nicht vergebenen Positionen (ohne Vergabe der ganze KV-Betrag) plus freigegebene Nachträge; ist mehr abgerechnet, zählt das Abgerechnete. Alle Beträge ${k.mwL} MWST.</p>
  ${kkSummary(p,k)}
  ${kkFirmen(k)}
  <p class="kknote">Freigegebene Nachträge der Art «Unvorhergesehenes» zehren an der Reserve; was übrig bleibt, zählt weiterhin zur Prognose.</p>
  <h3 class="sub">Rechnungen</h3>
  ${inv.length?`<div class="tw"><table><thead><tr><th>Datum</th><th>Gewerk</th><th>Unternehmer</th><th>Nr.</th><th>Art</th><th class="num">Betrag ${k.mwL}</th><th></th></tr></thead><tbody>${inv.map(i=>`<tr class="pos"><td class="mono">${esc(dch(i.datum))}</td><td class="code">${esc(gwOf(p,i.bkp))}</td><td>${esc(i.firma)}${belegLink(i,'Rechnung')}</td><td class="mono">${esc(i.nr||'')}</td><td>${esc(i.art||'')}</td><td class="num">${chf(i.betrag)}</td><td class="act">${belegBtn('invoices',i)}<button class="btn ghost" data-a="iv-edit" data-id="${esc(i.id)}">Bearbeiten</button><button class="btn ghost danger" data-a="del" data-c="invoices" data-id="${esc(i.id)}">Löschen</button></td></tr>`).join('')}</tbody></table></div>`:'<p style="color:var(--muted)">Noch keine Rechnungen erfasst.</p>'}`;
}

