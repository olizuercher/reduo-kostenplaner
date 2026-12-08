/* ---------- Ereignisse ---------- */
document.addEventListener('submit',async ev=>{
  ev.preventDefault();const f=ev.target;
  if(f.id==='fTag'){const name=$('#tagName').value.trim();if(!name)return;const col=(f.querySelector('input[name=tagCol]:checked')||{}).value||TAG_COLORS[0];
    if(await save('tags',uid(),{name,color:col})){S.tagNew=false;toast('Markierung angelegt');render()}return}
  if(f.id==='fKv'){const id=S.edit.kv||uid();const old=S.positions.find(x=>x.id===id);
    const m=$('#kvMenge').value.trim();
    const d={...(old||{}),pid:S.cur,bkp:$('#kvBkp').value.trim(),text:$('#kvText').value.trim(),menge:m===''?1:pnum(m),einheit:$('#kvEh').value.trim()||'psch',ep:pnum($('#kvEp').value),notiz:$('#kvNote').value.trim(),tag:($('#kvTag')&&$('#kvTag').value)||'',option:!!($('#kvOpt')&&$('#kvOpt').checked),createdAt:old?.createdAt||new Date().toISOString(),
      preisQuelle:S.srcPick&&S.srcPick.text===$('#kvText').value.trim()?S.srcPick.src:(old?.preisQuelle||'')};
    if(S.srcPick&&S.srcPick.text===d.text)d.preisBasis=S.srcPick.ep;
    S.srcPick=null;delete d.id;
    if(await save('positions',id,d)){S.edit.kv=null;lastFocus='kvBkp';toast(old?'Position gespeichert':'Position hinzugefügt');render()}}
  if(f.id==='fOf'){const id=S.edit.of||uid();const old=S.offers.find(x=>x.id===id);
    const d={...(old||{}),pid:S.cur,bkp:gwRead('of'),firma:$('#ofFirma').value.trim(),brutto:pnum($('#ofBrutto').value),rabatt:pnum($('#ofRab').value),skonto:pnum($('#ofSko').value),datum:$('#ofDat').value,vergeben:old?.vergeben||false,notiz:old?.notiz||''};delete d.id;
    if(!d.bkp)return;if(await save('offers',id,d)){const ap=d.vergeben&&S.prices.find(r=>r.id==='auto-of-'+id);if(ap){const n={...ap,bkp:d.bkp,preis:autoPrice(d).preis,firma:d.firma,datum:d.datum||ap.datum};delete n.id;await save('prices','auto-of-'+id,n)}S.edit.of=null;lastFocus='ofGw';toast(old?'Offerte gespeichert':'Offerte erfasst');render()}}
  if(f.id==='fIv'){const id=S.edit.iv||uid();const old=S.invoices.find(x=>x.id===id);
    const d={...(old||{}),pid:S.cur,bkp:gwRead('iv'),firma:$('#ivFirma').value.trim(),nr:$('#ivNr').value.trim(),art:$('#ivArt').value,datum:$('#ivDat').value,betrag:pnum($('#ivBetrag').value)};delete d.id;
    if(!d.bkp)return;if(await save('invoices',id,d)){S.edit.iv=null;lastFocus='ivGw';toast(old?'Rechnung gespeichert':'Rechnung erfasst');render()}}
  if(f.id==='fPr'){const id=S.edit.pr||uid();const old=S.prices.find(x=>x.id===id);
    const d={bkp:$('#prBkp').value.trim(),text:$('#prText').value.trim(),einheit:$('#prEh').value.trim()||'psch',preis:pnum($('#prPreis').value),quelle:old?.quelle||'Manuell',firma:$('#prFirma').value.trim(),datum:$('#prDat').value,projekt:old?.projekt||'',notiz:$('#prNote').value.trim()};
    if(await save('prices',id,d)){S.edit.pr=null;lastFocus='prBkp';toast(old?'Preis gespeichert':'Preis erfasst');render()}}
  if(f.id==='fPd'){const p=cur();const d={...p,...readProjFields()};delete d.id;if(!d.name)return;
    if(await save('projects',p.id,d))toast('Projektdaten gespeichert')}
  if(f.id==='fNew'){const d=readProjFields();if(!d.name)return;const id=uid();d.createdAt=new Date().toISOString();
    const tpl=S.projects.find(z=>z.id===($('#newTpl')||{}).value),mitPreis=!$('#newTplPreis')||$('#newTplPreis').checked;
    if(tpl){for(const k of ['gwMap','gwNames','asGrund','asBaust','inklMwst'])if(tpl[k]!=null)d[k]=tpl[k];d.unvollstaendig=true}
    if(await save('projects',id,d)){let ok=true;
      if(tpl){toast(`${S.positions.filter(z=>z.pid===tpl.id).length} Positionen werden übernommen …`);ok=await copyPositions(tpl.id,id,mitPreis)}
      S.newMode=false;S.cur=id;S.tab='kv';lsSet('kv.cur',id);lsSet('kv.tab','kv');render();toast(ok?'Projekt angelegt':'Projekt ist unvollständig – bitte löschen und nochmals anlegen')}}
});
/* Kopiert alle Positionen eines Projekts. Das Zielprojekt trägt «unvollstaendig», bis jede Position gespeichert ist. */
async function copyPositions(from,to,mitPreis){let ok=true;
  for(const x of S.positions.filter(z=>z.pid===from)){const c={...x,pid:to,createdAt:x.createdAt||new Date().toISOString()};delete c.id;
    if(!mitPreis){c.menge=1;c.ep=0;c.preisQuelle='';delete c.preisBasis}
    if(!(await save('positions',uid(),c))){ok=false;break}}
  if(ok){try{await S.db.collection('projects').doc(to).update({unvollstaendig:false})}catch(e){ok=false}}
  return ok}
document.addEventListener('change',async ev=>{
  const t=ev.target;
  if(t.id==='projSelect'&&t.value==='__archiv'){S.showArchiv=!S.showArchiv;render();t.value=S.cur;return}
  if(t.id==='projSelect'){ntFormReset();S.cur=t.value;S.edit={kv:null,of:null,iv:null,pr:null,nt:null,lb:null};lsSet('kv.cur',S.cur);render()}
  if(t.classList.contains('rowTag')){const x=S.positions.find(z=>z.id===t.dataset.id);if(!x||!t.value)return;const tag=t.value==='__none'?'':t.value;
    const d={...x,tag};delete d.id;if(await save('positions',x.id,d))toast(tag?'Markiert':'Markierung entfernt');return}
  if(t.classList.contains('grpTag')){const code=t.dataset.grp,v=t.value;if(!v)return;const tag=v==='__none'?'':v;t.disabled=true;
    const list=S.positions.filter(x=>x.pid===S.cur&&grpMatch(x,code)&&(x.tag||'')!==tag);let n=0;
    for(const x of list){const d={...x,tag};delete d.id;if(await save('positions',x.id,d))n++}
    const tn=tag?(S.tags.find(z=>z.id===tag)||{}).name:'';toast(n?(tag?`${n} ${n===1?'Position':'Positionen'} als «${tn}» markiert`:`Markierung bei ${n} ${n===1?'Position':'Positionen'} entfernt`):'Keine Änderung nötig');render();return}
  if(t.classList.contains('dkCk')){const p=cur(),o=S.offers.find(z=>z.id===t.dataset.of);if(!p||!o)return;const c=gwOf(p,o.bkp);
    const ids=S.positions.filter(x=>x.pid===p.id&&!x.option&&gwOf(p,x.bkp)===c).map(x=>x.id);const set=new Set(Array.isArray(o.deckt)?o.deckt.filter(i=>ids.includes(i)):ids);
    if(t.checked)set.add(t.dataset.pos);else set.delete(t.dataset.pos);
    const d={...o};delete d.id;if(ids.every(i=>set.has(i)))delete d.deckt;else d.deckt=ids.filter(i=>set.has(i));
    if(await save('offers',o.id,d))toast('Vergabe angepasst – Prognose neu gerechnet');return}
  if(t.id==='inklCk'){const p=cur();if(!p)return;
    const hat=['positions','offers','invoices','changes'].some(c=>rows(c).length);
    if(hat&&!(S.inklArm&&Date.now()-S.inklArm<6000)){S.inklArm=Date.now();t.checked=!t.checked;const l=t.closest('label');
      if(l&&!document.querySelector('.armnote'))l.insertAdjacentHTML('afterend',' <b class="armnote">Zum Bestätigen nochmals anklicken: Alle erfassten Beträge gelten dann als '+(t.checked?'exkl.':'inkl.')+' MWST. Sie werden nicht umgerechnet.</b>');
      setTimeout(()=>{const n=document.querySelector('.armnote');if(n)n.remove()},6000);return}
    S.inklArm=0;const d={...p,inklMwst:t.checked};delete d.id;if(await save('projects',p.id,d))toast(t.checked?'Alle Beträge des Projekts gelten als inkl. MWST':'Alle Beträge des Projekts gelten als exkl. MWST');return}
  if(t.id==='pvTags'){const p=cur();if(!p)return;const d={...p,pdfTags:t.checked};delete d.id;if(await save('projects',p.id,d)){p.pdfTags=t.checked;makePdf(PV.kind,true)}return}
  if(t.id==='pdfTagsCk'){const p=cur();const d={...p,pdfTags:t.checked};delete d.id;await save('projects',p.id,d);return}
  if(t.classList.contains('pct')){const p=cur();const d={...p,[t.dataset.f]:pnum(t.value)};delete d.id;await save('projects',p.id,d)}
});
document.addEventListener('click',async ev=>{
  const b=ev.target.closest('[data-tab],[data-a]');if(!b)return;
  if(b.dataset.tab){S.tab=b.dataset.tab;lsSet('kv.tab',S.tab);render();
    const tb=document.querySelector('.tabs'),pn=document.querySelector('.panel');
    if(tb&&pn&&pn.getBoundingClientRect().top<tb.getBoundingClientRect().bottom)window.scrollTo({top:scrollY+pn.getBoundingClientRect().top-tb.offsetHeight});return}
  const a=b.dataset.a,id=b.dataset.id;
  if(a==='new'||ev.target.id==='newProj'){S.newMode=true;render();return}
  if(a==='new-cancel'){S.newMode=false;render();return}
  if(a==='kv-edit'){S.edit.kv=id;lastFocus='kvText';render();window.scrollTo({top:$('#fKv').getBoundingClientRect().top+scrollY-20});return}
  if(a==='kv-cancel'){S.edit.kv=null;render();return}
  if(a==='of-edit'){S.edit.of=id;lastFocus='ofFirma';render();return}
  if(a==='of-cancel'){S.edit.of=null;render();return}
  if(a==='iv-edit'){S.edit.iv=id;lastFocus='ivFirma';render();return}
  if(a==='iv-cancel'){S.edit.iv=null;render();return}
  if(a==='of-award'){const o=S.offers.find(x=>x.id===id);const d={...o,vergeben:!o.vergeben};delete d.id;
    if(await save('offers',id,d)){
      if(d.vergeben){await save('prices','auto-of-'+id,autoPrice(o));toast('Vergeben – Preis ohne Rabatt in Bibliothek übernommen')}
      else{await del('prices','auto-of-'+id)}}
    return}
  if(a==='kv-remember'){const x=S.positions.find(z=>z.id===id);if(!x)return;if(S.prices.some(r=>r.quelle==='KV'&&r.bkp===x.bkp&&(r.text||'')===(x.text||'')&&(r.einheit||'psch')===(x.einheit||'psch')&&r2(r.preis)===r2((+x.ep||0)/mwF(cur())))){toast('Dieser Preis ist schon in der Bibliothek');return}
    if(await save('prices',uid(),{bkp:x.bkp,text:x.text,einheit:x.einheit||'psch',preis:r2((+x.ep||0)/mwF(cur())),quelle:'KV',firma:'',datum:cur()?.datum||today(),projekt:cur()?.name||''}))toast('Preis gemerkt');return}
  if(a==='use-price'){const r=S.prices.find(z=>z.id===id);if(!r)return;
    $('#kvBkp').value=r.bkp||'';$('#kvText').value=r.text||'';setEh($('#kvEh'),r.einheit||'psch');$('#kvEp').value=r.preis==null?'':r2(r.preis*mwF(cur()));
    S.srcPick={text:r.text,src:[r.firma,dch(r.datum)].filter(Boolean).join(', ')||'Bibliothek',ep:r2((+r.preis||0)*mwF(cur()))};
    $('#sugg').hidden=true;$('#kvMenge').focus();$('#kvMenge').select();return}
  if(a==='pr-edit'){S.edit.pr=id;lastFocus='prText';render();return}
  if(a==='pr-cancel'){S.edit.pr=null;render();return}
  if(a==='pr-import'){importPrices();return}
  if(a==='del'||a==='del-proj'){
    if(!b.classList.contains('armed')){b.classList.add('armed');b.dataset.t=b.textContent;b.textContent='Wirklich löschen?';setTimeout(()=>{if(b.isConnected){b.classList.remove('armed');b.textContent=b.dataset.t}},3500);return}
    if(a==='del'){const c=b.dataset.c,gone=c==='changes'?ntFileIds(S.changes.find(z=>z.id===id)):(c==='offers'||c==='invoices')?[belegId(S[c].find(z=>z.id===id))].filter(Boolean):[];if(!(await del(c,id)))return;if(gone.length)dropAssets(gone,{except:z=>z.id===id});
      if(c==='offers'&&S.prices.some(r=>r.id==='auto-of-'+id))await del('prices','auto-of-'+id);
      if(c==='tags'){let n=0;for(const x of S.positions.filter(z=>z.tag===id)){const d={...x,tag:''};delete d.id;if(await save('positions',x.id,d))n++}toast(n?`Markierung gelöscht und bei ${n} ${n===1?'Position':'Positionen'} entfernt`:'Gelöscht');return}
      toast('Gelöscht');return}
    const pid=S.cur;const goneP=S.changes.filter(z=>z.pid===pid).flatMap(ntFileIds).concat([...S.offers,...S.invoices].filter(z=>z.pid===pid).map(belegId).filter(Boolean));for(const c of['positions','offers','invoices','changes'])for(const r of S[c].filter(x=>x.pid===pid))if(!(await del(c,r.id))){toast('Projekt nicht vollständig gelöscht – bitte nochmals versuchen');return}
    if(!(await del('projects',pid)))return;if(goneP.length)dropAssets(goneP,{except:z=>z.pid===pid});S.cur=(S.projects.find(z=>z.id!==pid&&!z.archiv)||S.projects.find(z=>z.id!==pid)||{}).id||null;lsSet('kv.cur',S.cur||'');S.tab='kv';toast('Projekt gelöscht');render();return}
  if(a==='mv-up'||a==='mv-down'){b.disabled=true;await movePos(id,a==='mv-up'?-1:1);return}
  if(a==='tag-new'){S.tagNew=true;lastFocus='tagName';render();return}
  if(a==='tag-cancel'){S.tagNew=false;render();return}
  if(a==='dup-proj'){const p=cur();if(!p)return;b.disabled=true;const nid=uid();const d={...p,name:p.name+' – Variante',nr:p.nr?p.nr+'-V':'',createdAt:new Date().toISOString(),unvollstaendig:true,von:projRoot(p)};delete d.id;delete d.beispiel;delete d.archiv;
    if(!(await save('projects',nid,d))){b.disabled=false;return}
    const ok=await copyPositions(p.id,nid,true);
    S.cur=nid;lsSet('kv.cur',nid);S.tab='kv';lsSet('kv.tab','kv');toast(ok?'Variante angelegt – Original unverändert':'Variante ist unvollständig – bitte löschen und nochmals kopieren');render();return}
  if(a==='arch-proj'){const p=cur();if(p&&await saveProj({archiv:!p.archiv}))toast(p.archiv?'Projekt ist wieder in der Auswahl':'Projekt archiviert – in der Auswahl unter «Archiv anzeigen»');return}
  if(a==='pdf-kv'||a==='pdf-kk'){makePdf(a==='pdf-kv'?'kv':'kk');return}
  if(a==='prev-kv'||a==='prev-kk'){makePdf(a==='prev-kv'?'kv':'kk',true);return}
  if(a==='prev-close'){closePreview();return}
  if(a==='prev-dl'){if(PV.dl)PV.dl();else makePdf(PV.kind);return}
});
document.getElementById('newProj').addEventListener('click',()=>{S.newMode=true;render()});
document.addEventListener('input',ev=>{
  const t=ev.target;
  if(t.id==='kvText'||t.id==='kvBkp')showSugg();
  if(t.id==='prQ'){S.prQ=t.value;renderPrTable()}
  if(t.id==='prImp')S.impText=t.value;
});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){const b=$('#sugg');if(b)b.hidden=true}});

