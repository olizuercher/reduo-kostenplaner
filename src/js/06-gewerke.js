/* ---------- Gewerke: Gruppierung der BKP-Codes, pro Projekt anpassbar ---------- */
/* Standard: 23–26 zweistellig (Küche 258 für sich), 281.x einzeln, sonst dreistellig.
   Abweichungen stehen im Projekt: gwMap {BKP-Code oder Gewerk → Gewerk}, gwNames {Gewerk → Bezeichnung}. */
function gwKey(b){const s=String(b||'').trim();if(/^258/.test(s))return'258';if(/^2[3-6]/.test(s))return s.slice(0,2);if(/^28\d\.\d/.test(s))return s.slice(0,5);return s.length>=3?s.slice(0,3):s}
function gwOf(p,b){const m=(p&&p.gwMap)||{},s=String(b||'').trim();if(m[s]!=null)return m[s];const k=gwKey(s);return m[k]!=null?m[k]:k}
const bkpCmp=(a,b)=>bkpKey(String(a)).localeCompare(bkpKey(String(b)));
function gwDefs(key,defs){const d=[...(defs||[])].sort(bkpCmp);return d.length>1?[...(d.includes(key)?[key]:[]),...d.filter(c=>c!==key)]:[key]}
function gwName(p,key,defs){const own=((p&&p.gwNames)||{})[key];if(own&&String(own).trim())return String(own).trim();
  return gwDefs(key,defs).map(c=>bkpName(c)).filter(Boolean).join(' / ')}
function gwCodes(key,defs){return gwDefs(key,defs).join(' / ')}
function gwMerge(p,from,to){const m={...(p.gwMap||{})};
  for(const x of S.positions)if(x.pid===p.id&&gwOf(p,x.bkp)===from)m[String(x.bkp).trim()]=to;
  for(const k in m)if(m[k]===from)m[k]=to;
  m[from]=to;if(m[to]!=null&&m[to]!==to)delete m[to];return m}
function gwSplit(p,bkp){return{...(p.gwMap||{}),[String(bkp).trim()]:String(bkp).trim()}}
/* Auswahl des Gewerks in den Formularen für Offerten, Rechnungen und Nachträge */
function gwField(pre,p,k,val){const cur=val?gwOf(p,val):'';const other=!k.gws.length||(!!val&&!k.gws.some(g=>g.c===cur));
  return `<label>Gewerk<select id="${pre}Gw" class="gwPick" required><option value="">– wählen –</option>${k.gws.map(g=>`<option value="${esc(g.c)}"${!other&&g.c===cur?' selected':''}>${esc(g.c+' · '+g.name)}</option>`).join('')}<option value="__bkp"${other?' selected':''}>Anderes BKP …</option></select>
    <input id="${pre}Bkp" class="bkpIn" autocomplete="off" aria-label="BKP" placeholder="BKP, z. B. 211" value="${esc(other?(val||''):'')}"${other?' required':' hidden'}></label>`}
function gwRead(pre){const s=$('#'+pre+'Gw');if(!s)return'';return s.value==='__bkp'?$('#'+pre+'Bkp').value.trim():s.value}
function gwSync(){document.querySelectorAll('select.gwPick').forEach(s=>{const i=document.getElementById(s.id.replace(/Gw$/,'Bkp'));if(!i)return;const on=s.value==='__bkp';i.hidden=!on;i.required=on})}
document.addEventListener('change',async ev=>{const t=ev.target;if(!t.classList)return;
  if(t.classList.contains('gwPick')){gwSync();if(t.value==='__bkp'){const i=document.getElementById(t.id.replace(/Gw$/,'Bkp'));if(i)i.focus()}return}
  const p=cur();if(!p)return;
  if(t.classList.contains('gwMerge')&&t.value){t.disabled=true;if(await saveProj({gwMap:gwMerge(p,t.dataset.code,t.value)}))toast('Gewerke zusammengelegt');return}
  if(t.classList.contains('gwSplit')&&t.value){t.disabled=true;if(await saveProj({gwMap:gwSplit(p,t.value)}))toast('BKP '+t.value+' ist jetzt ein eigenes Gewerk');return}
  if(t.classList.contains('gwName')){const n={...(p.gwNames||{})};if(t.value.trim())n[t.dataset.code]=t.value.trim();else delete n[t.dataset.code];if(await saveProj({gwNames:n}))toast('Bezeichnung gespeichert');return}
});
document.addEventListener('click',async ev=>{const b=ev.target.closest&&ev.target.closest('[data-a="gw-reset"]');if(!b)return;
  if(!b.classList.contains('armed')){b.classList.add('armed');b.dataset.t=b.textContent;b.textContent='Wirklich zurücksetzen?';setTimeout(()=>{if(b.isConnected){b.classList.remove('armed');b.textContent=b.dataset.t}},3500);return}
  if(await saveProj({gwMap:{},gwNames:{}}))toast('Standard-Gruppierung wiederhergestellt')});

