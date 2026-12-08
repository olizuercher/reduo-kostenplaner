/* ---------- Ausschreibung (Leistungsbeschriebe) & Nachträge ---------- */
const AS_GRUND_DEF='– Allgemeine Bedingungen für Bauarbeiten SIA 118 sowie die einschlägigen SIA-Normen des Gewerks\n– Mengen sind ca.-Angaben und vor Ort zu prüfen; abgerechnet wird nach effektivem Ausmass, sofern nicht pauschal angeboten\n– Preise pro Position als Einheitspreis oder Pauschale, exkl. MWST, inkl. Transporte, Kleinmaterial, Schutzmassnahmen und Entsorgung des eigenen Abfalls\n– Abweichungen, Varianten und Vorbehalte separat und klar ausweisen\n– Optionen separat offerieren; sie werden nur auf Bestellung ausgeführt';
const AS_BAUST_DEF='– Strom und Wasser auf der Baustelle vorhanden\n– Baustellentoilette wird durch die Bauherrschaft gestellt\n– Regieleistungen und Mehrleistungen nur nach schriftlicher Freigabe durch die Bauleitung\n– Die Baustelle ist täglich besenrein zu verlassen';
const NT_ART=['Unvorhergesehenes','Bestellungsänderung Bauherr','Mehrmenge','Minderkosten'];
const NT_ST={offen:'in Prüfung',freigegeben:'freigegeben',abgelehnt:'abgelehnt'};
S.assets=null;S.ntFotos=[];S.ntNew=[];S.ntGone=[];
/* Dateien, auf die kein Nachtrag mehr verweist, aus der Ablage entfernen */
const belegId=x=>x&&x.beleg&&x.beleg.id;
function belegLink(x,was){return x.beleg?`<span class="note ntdoc"><a href="/_blob/${esc(x.beleg.id)}" target="_blank" rel="noopener">${was} öffnen</a> · abgelegt ${esc(dch(x.beleg.datum))}</span>`:''}
function belegBtn(c,x){return `<button class="btn ghost" data-a="beleg" data-c="${c}" data-id="${esc(x.id)}"${S.assets?'':' disabled title="Hochladen ist in dieser Ansicht nicht möglich"'}>${x.beleg?'Beleg ersetzen':'Beleg ablegen'}</button>`}
function ntFileIds(x){return[...((x&&x.fotos)||[]).map(f=>f&&f.id),x&&x.signed&&x.signed.id].filter(Boolean)}
async function dropAssets(ids,opt){opt=opt||{};if(!S.assets||!S.assets.delete)return;const refs=new Set(opt.keep||[]);
  for(const x of S.changes){if(opt.except&&opt.except(x))continue;for(const id of ntFileIds(x))refs.add(id)}
  for(const x of [...S.offers,...S.invoices]){if(opt.except&&opt.except(x))continue;if(belegId(x))refs.add(belegId(x))}
  for(const id of new Set(ids)){if(!id||refs.has(id))continue;try{await S.assets.delete(id)}catch(e){}}}
/* Formular leeren; hochgeladene, aber nie gespeicherte Fotos werden wieder gelöscht */
function ntFormReset(){const neu=S.ntNew||[];S.ntFotos=[];S.ntNew=[];S.ntGone=[];if(neu.length)dropAssets(neu)}
try{claude.use('assets').then(a=>{S.assets=a;if(S.tab==='na')render()}).catch(()=>{})}catch(e){}
function pickFiles(accept,multi,cb){const i=document.createElement('input');i.type='file';i.accept=accept;i.multiple=!!multi;i.style.display='none';document.body.appendChild(i);
  i.addEventListener('change',()=>{const fs=[...(i.files||[])];i.remove();if(fs.length)cb(fs)});i.click()}
async function shrinkImg(file,max=1600){try{const bm=await createImageBitmap(file);const s=Math.min(1,max/Math.max(bm.width,bm.height));const w=Math.round(bm.width*s),h=Math.round(bm.height*s);
  const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(bm,0,0,w,h);
  return await new Promise(r=>c.toBlob(b=>r(b||file),'image/jpeg',0.85))}catch(e){return file}}
async function imgData(id){const r=await fetch('/_blob/'+id);if(!r.ok)throw new Error('img');const bm=await createImageBitmap(await r.blob());
  const c=document.createElement('canvas');c.width=bm.width;c.height=bm.height;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,bm.width,bm.height);g.drawImage(bm,0,0);
  return{d:c.toDataURL('image/jpeg',0.85),w:bm.width,h:bm.height}}
const lbText=x=>x.lb!=null&&String(x.lb).trim()!==''?String(x.lb):[x.text,x.notiz].filter(Boolean).join('\n');
function asGroups(list,p){p=p||cur();const m=new Map();for(const x of list){const c=gwOf(p,x.bkp);if(!m.has(c))m.set(c,[]);m.get(c).push(x)}
  for(const l of m.values())l.sort((a,b)=>(!!a.option-!!b.option)||posCmp(a,b));
  return new Map([...m.entries()].sort((a,b)=>bkpCmp(a[0],b[0])))}
function asLabel(p,code,list){const defs=new Set(list.map(x=>gwKey(x.bkp)));return{codes:gwCodes(code,defs),name:gwName(p,code,defs),merged:defs.size>1}}
async function saveProj(patch){const p=cur();if(!p)return false;const d={...p,...patch};delete d.id;return save('projects',p.id,d)}
async function savePos(x,patch){const d={...x,...patch};delete d.id;return save('positions',x.id,d)}
function asView(p,k){
  const all=[...k.pos,...k.opts];S.asDraft=S.asDraft||{};
  const form=`<p class="steps">Aus den KV-Positionen entsteht pro Gewerk ein Leistungsbeschrieb <b>ohne Preise</b> – bereit für 2–3 Offertanfragen. Texte lassen sich pro Position anpassen, ohne den KV zu ändern. Interne Rechenzeilen gehören nicht in den Beschrieb: dafür «Text anpassen».</p>
  <form class="form" id="fAs" autocomplete="off">
    <label>Offerteingabe bis<input id="asFrist" type="date" value="${esc(p.asFrist||'')}"></label>
    <label>Ausführung (Zeitraum)<input id="asAusf" value="${esc(p.asAusf||'')}" placeholder="z. B. Februar – April 2027"></label>
    <label class="wide">Besichtigung<input id="asBesich" value="${esc(p.asBesich??'nach Vereinbarung mit der Bauleitung')}"></label>
    <label class="wide"><span class="lrow">Grundlagen der Offerte (für alle Gewerke)${fmtBtns('asGrund')}</span><textarea id="asGrund" rows="5">${esc(p.asGrund??AS_GRUND_DEF)}</textarea></label>
    <label class="wide"><span class="lrow">Baustellenbedingungen (für alle Gewerke)${fmtBtns('asBaust')}</span><textarea id="asBaust" rows="4">${esc(p.asBaust??AS_BAUST_DEF)}</textarea></label>
    <div class="wide" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn primary" type="submit">Angaben speichern</button><button class="btn" type="button" data-a="lb-prev" data-code="__all">Vorschau alle Gewerke</button><button class="btn" type="button" data-a="lb-pdf" data-code="__all">Alle als PDF</button></div>
  </form>`;
  if(!all.length)return form+`<div class="empty"><h2>Noch keine Positionen</h2><p>Erfasse zuerst den KV – daraus entstehen die Leistungsbeschriebe.</p></div>`;
  const skip=new Set(p.asSkip||[]);const G=asGroups(all,p);let html=Object.keys(p.gwMap||{}).length?'<p class="steps">Die Gewerke dieses Projekts weichen von der Standard-Gruppierung ab. <button class="btn ghost" data-a="gw-reset">Standard wiederherstellen</button></p>':'';const skipped=[];const allKeys=[...G.keys()];
  for(const [code,list] of G){
    if(skip.has(code)){skipped.push(code);continue}
    let n=0;
    const rowsH=list.map(x=>{const off=!!x.lbSkip;const nr=off?'–':code+'.'+(++n);const ed=S.edit.lb===x.id;
      const txt=ed?`<textarea class="lbed" id="lbEd">${esc(S.lbDraft??lbText(x))}</textarea><div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><button class="btn primary" data-a="lb-save" data-id="${esc(x.id)}">Text speichern</button><button class="btn" data-a="lb-cancel">Abbrechen</button>${x.lb?`<button class="btn ghost" data-a="lb-reset" data-id="${esc(x.id)}">KV-Text verwenden</button>`:''}</div><span class="note">**fett** und *kursiv* möglich. Der KV bleibt unverändert.</span>`
        :(x.lb?`<span class="note" style="color:var(--ink)">${rich(x.lb)}</span><span class="note"><span class="pill">eigener Text</span></span>`:`${x.text?`<span class="desc">${rich(x.text)}</span>`:''}${x.notiz?`<span class="note">${rich(x.notiz)}</span>`:''}${!x.text&&!x.notiz?'<span class="note">ohne Beschrieb – bitte Text anpassen</span>':''}`);
      return `<tr class="pos${off?' skip':''}"><td class="mono">${nr}${x.option?'<br><span class="pill">Option</span>':''}</td><td>${txt}</td><td class="num">${qty(x.menge)}</td><td>${esc(x.einheit||'')}</td>
        <td class="act">${ed?'':`<button class="btn ghost" data-a="lb-edit" data-id="${esc(x.id)}">Text anpassen</button>`}<button class="btn ghost" data-a="lb-skip" data-id="${esc(x.id)}">${off?'Aufnehmen':'Weglassen'}</button></td></tr>`}).join('');
    const lab=asLabel(p,code,list),bk=[...new Set(list.map(x=>String(x.bkp).trim()))].filter(b=>b!==code).sort(bkpCmp);
    const tools=`<div class="gwtools"><select class="gwMerge" data-code="${esc(code)}" aria-label="Gewerk ${esc(code)} mit einem anderen zusammenlegen"><option value="">Zusammenlegen mit …</option>${allKeys.filter(c=>c!==code).map(c=>`<option value="${esc(c)}">${esc(c+' · '+asLabel(p,c,G.get(c)).name)}</option>`).join('')}</select>${bk.length?`<select class="gwSplit" aria-label="BKP aus Gewerk ${esc(code)} abtrennen"><option value="">BKP abtrennen …</option>${bk.map(b=>`<option value="${esc(b)}">${esc(b+' · '+bkpName(b))}</option>`).join('')}</select>`:''}${lab.merged?`<input class="gwName" data-code="${esc(code)}" aria-label="Bezeichnung des Gewerks" placeholder="Eigene Bezeichnung (optional)" value="${esc((p.gwNames||{})[code]||'')}">`:''}</div>`;
    html+=`<section class="gw"><div class="gwh"><h3><span class="mono">BKP ${esc(lab.codes)}</span>${esc(lab.name)}</h3>
      <button class="btn" data-a="lb-prev" data-code="${esc(code)}">Vorschau</button><button class="btn primary" data-a="lb-pdf" data-code="${esc(code)}">PDF</button><button class="btn ghost" data-a="as-skip" data-code="${esc(code)}">Nicht ausschreiben</button></div>${tools}
      <textarea class="asIntro" id="asI-${esc(code)}" data-code="${esc(code)}" placeholder="Einleitung für dieses Gewerk (optional): Umfang, Qualität, Schnittstellen zu anderen Gewerken">${esc(S.asDraft[S.cur+'|'+code]??(p.asIntro||{})[code]??'')}</textarea>
      <div class="tw"><table><thead><tr><th>Pos.</th><th>Leistung</th><th class="num">Menge</th><th>Einh.</th><th></th></tr></thead><tbody>${rowsH}</tbody></table></div></section>`}
  if(skipped.length)html+=`<h3 class="sub">Nicht ausgeschrieben</h3><div class="tw"><table><tbody>${skipped.map(c=>`<tr class="pos"><td class="code">${esc(c)}</td><td>${esc(asLabel(p,c,G.get(c)).name)}<span class="note">${G.get(c).length} ${G.get(c).length===1?'Position':'Positionen'} · direkt bestellt oder anders vergeben</span></td><td class="act"><button class="btn ghost" data-a="as-unskip" data-code="${esc(c)}">Wieder ausschreiben</button></td></tr>`).join('')}</tbody></table></div>`;
  return form+html}
function ntNext(){return rows('changes').reduce((m,x)=>Math.max(m,+x.nr||0),0)+1}
function ntView(p,k){
  const e=S.edit.nt?S.changes.find(x=>x.id===S.edit.nt):null;
  const form=`<p class="steps">Ablauf: Nachtrag mit Fotos erfassen → PDF an die Bauherrschaft → unterschriebenes Dokument mit «Unterschrift ablegen» hochladen (wird automatisch freigegeben) → <b>erst dann ausführen</b>. Freigegebene Nachträge fliessen automatisch in die Prognose der Kostenkontrolle.</p>
  <form class="form" id="fNt" autocomplete="off">
   <label>Nachtrag Nr.<input id="ntNr" inputmode="numeric" required value="${esc(e?.nr??ntNext())}"></label>
   <label>Datum<input id="ntDat" type="date" value="${esc(e?.datum||today())}"></label>
   ${gwField('nt',p,k,e?.bkp)}
   <label>Unternehmer<input id="ntFirma" value="${esc(e?.firma||'')}"></label>
   <label>Art<select id="ntArt">${NT_ART.map(a=>`<option${(e?.art||NT_ART[0])===a?' selected':''}>${a}</option>`).join('')}</select></label>
   <label>Betrag ${k.mwL} MWST<input id="ntBetrag" inputmode="decimal" required value="${esc(e?.betrag??'')}" placeholder="Minderkosten mit −"></label>
   <label class="wide">Titel<input id="ntTitel" required value="${esc(e?.titel||'')}" placeholder="z. B. Ersatz Balken 1.OG"></label>
   <label class="wide"><span class="lrow">Begründung / Beschrieb${fmtBtns('ntGrund')}</span><textarea id="ntGrund" rows="4" placeholder="Was wurde festgestellt? Warum ist es nötig? Was wird gemacht?">${esc(e?.grund||'')}</textarea></label>
   ${e?`<label>Status<select id="ntSt">${Object.keys(NT_ST).map(s=>`<option value="${s}"${(e.status||'offen')===s?' selected':''}>${NT_ST[s]}</option>`).join('')}</select></label>
   <label>Freigabe am<input id="ntFDat" type="date" value="${esc(e.freigabeDatum||'')}"></label>
   <label class="wide">Freigabe durch / Notiz<input id="ntFVon" value="${esc(e.freigabeVon||'')}" placeholder="z. B. M. Steiner per E-Mail"></label>`:''}
   <div class="wide"><span class="lrow">Fotos (erscheinen im PDF als Fotodokumentation)</span><div class="ntf">${(S.ntFotos||[]).map((f,i)=>`<figure><img src="/_blob/${esc(f.id)}" alt="Foto ${i+1}"><button type="button" class="fx" data-a="nt-foto-del" data-i="${i}" title="Foto entfernen" aria-label="Foto ${i+1} entfernen">×</button><figcaption>Foto ${i+1}</figcaption></figure>`).join('')}<button type="button" class="btn" data-a="nt-foto-add"${S.assets?'':' disabled title="Fotos sind in dieser Ansicht nicht möglich"'}>+ Fotos hinzufügen</button></div></div>
   <div class="wide" style="display:flex;gap:8px"><button class="btn primary" type="submit">${e?'Speichern':'Nachtrag erfassen'}</button>${e?'<button class="btn" type="button" data-a="nt-cancel">Abbrechen</button>':''}</div>
  </form>`;
  const list=[...rows('changes')].sort((a,b)=>(+b.nr||0)-(+a.nr||0));
  if(!list.length)return form+`<div class="empty"><h2>Noch keine Nachträge</h2><p>Mehrkosten durch Unvorhergesehenes oder Bestellungsänderungen hier erfassen und vor der Ausführung freigeben lassen.</p></div>`;
  const sum=s=>list.filter(x=>(x.status||'offen')===s).reduce((a,x)=>a+(+x.betrag||0),0);
  const box=`<div class="ntsum"><div><div class="l">Freigegeben ${k.mwL}</div><div class="v">${chf(sum('freigegeben'))}</div></div><div><div class="l">In Prüfung ${k.mwL}</div><div class="v">${chf(sum('offen'))}</div></div><div><div class="l">Abgelehnt ${k.mwL}</div><div class="v">${chf(sum('abgelehnt'))}</div></div><div><div class="l">Prognose Gesamtkosten inkl. MWST</div><div class="v">${chf(k.tot(k.totProg).inc)}</div></div></div>`;
  const pill=s=>`<span class="pill${s==='freigegeben'?' good':s==='abgelehnt'?' bad':''}">${NT_ST[s]||s}</span>`;
  const trs=list.map(x=>{const s=x.status||'offen';return `<tr class="pos"><td class="mono">${esc(x.nr)}</td><td class="mono">${esc(dch(x.datum))}</td><td class="code">${esc(x.bkp)}</td><td><span class="desc">${esc(x.titel)}</span><span class="note">${[x.art,x.firma].filter(Boolean).map(esc).join(' · ')}</span>${x.grund?`<span class="note">${rich(x.grund)}</span>`:''}${s!=='offen'&&x.freigabeDatum?`<span class="note">${s==='freigegeben'?'Freigegeben':'Abgelehnt'} am ${esc(dch(x.freigabeDatum))}${x.freigabeVon?' · '+esc(x.freigabeVon):''}</span>`:''}${x.fotos&&x.fotos.length?`<span class="note">${x.fotos.length} ${x.fotos.length===1?'Foto':'Fotos'}</span>`:''}${x.signed?`<span class="note ntdoc"><a href="/_blob/${esc(x.signed.id)}" target="_blank" rel="noopener">Unterschriebenes Dokument öffnen</a> · abgelegt ${esc(dch(x.signed.datum))}</span>`:''}</td><td class="num">${chf(x.betrag)}</td><td>${pill(s)}</td>
   <td class="act"><button class="btn ghost" data-a="nt-prev" data-id="${esc(x.id)}">Vorschau</button><button class="btn ghost" data-a="nt-pdf" data-id="${esc(x.id)}">PDF</button>${s==='offen'?`<button class="btn ghost" data-a="nt-ok" data-id="${esc(x.id)}">Freigeben</button><button class="btn ghost" data-a="nt-no" data-id="${esc(x.id)}">Ablehnen</button>`:`<button class="btn ghost" data-a="nt-open" data-id="${esc(x.id)}">Zurück auf offen</button>`}<button class="btn ghost" data-a="nt-sign" data-id="${esc(x.id)}"${S.assets?'':' disabled'}>${x.signed?'Unterschrift ersetzen':'Unterschrift ablegen'}</button><button class="btn ghost" data-a="nt-edit" data-id="${esc(x.id)}">Bearbeiten</button><button class="btn ghost danger" data-a="del" data-c="changes" data-id="${esc(x.id)}">Löschen</button></td></tr>`}).join('');
  return form+box+`<div class="tw"><table><thead><tr><th>Nr.</th><th>Datum</th><th>BKP</th><th>Nachtrag</th><th class="num">Betrag ${k.mwL}</th><th>Status</th><th></th></tr></thead><tbody>${trs}</tbody></table></div>`}
document.addEventListener('submit',async ev=>{const f=ev.target;
  if(f.id==='fAs'){if(await saveProj({asFrist:$('#asFrist').value,asAusf:$('#asAusf').value.trim(),asBesich:$('#asBesich').value.trim(),asGrund:$('#asGrund').value,asBaust:$('#asBaust').value}))toast('Angaben gespeichert');return}
  if(f.id==='fNt'){const id=S.edit.nt||uid();const old=S.changes.find(x=>x.id===id);
    const nr0=pnum($('#ntNr').value)||ntNext();if(rows('changes').some(z=>z.id!==id&&(+z.nr||0)===nr0)){toast('Nachtrag Nr. '+nr0+' gibt es in diesem Projekt schon');$('#ntNr').focus();return}
    const d={...(old||{}),pid:S.cur,nr:pnum($('#ntNr').value)||ntNext(),datum:$('#ntDat').value,bkp:gwRead('nt'),firma:$('#ntFirma').value.trim(),art:$('#ntArt').value,betrag:pnum($('#ntBetrag').value),titel:$('#ntTitel').value.trim(),grund:$('#ntGrund').value.trim(),status:old?.status||'offen',freigabeDatum:old?.freigabeDatum||'',freigabeVon:old?.freigabeVon||'',createdAt:old?.createdAt||new Date().toISOString()};
    if($('#ntSt')){d.status=$('#ntSt').value;d.freigabeDatum=$('#ntFDat').value;d.freigabeVon=$('#ntFVon').value.trim()}
    d.fotos=[...(S.ntFotos||[])];delete d.id;if(!d.bkp)return;if(await save('changes',id,d)){const gone=S.ntGone||[];S.edit.nt=null;S.ntFotos=[];S.ntNew=[];S.ntGone=[];if(gone.length)dropAssets(gone,{except:z=>z.id===id,keep:ntFileIds(d)});toast(old?'Nachtrag gespeichert':'Nachtrag erfasst');render()}}
});
document.addEventListener('input',e=>{const t=e.target;if(t.id==='lbEd')S.lbDraft=t.value;
  if(t.classList&&t.classList.contains('asIntro')){(S.asDraft=S.asDraft||{})[S.cur+'|'+t.dataset.code]=t.value}});
document.addEventListener('change',async e=>{const t=e.target;if(!(t.classList&&t.classList.contains('asIntro')))return;const p=cur();if(!p)return;
  const m={...(p.asIntro||{})};m[t.dataset.code]=t.value;if(await saveProj({asIntro:m})){delete S.asDraft[S.cur+'|'+t.dataset.code];toast('Einleitung gespeichert')}});
document.addEventListener('click',async ev=>{const b=ev.target.closest&&ev.target.closest('[data-a]');if(!b)return;const a=b.dataset.a,id=b.dataset.id,code=b.dataset.code;
  if(a==='lb-edit'){S.edit.lb=id;S.lbDraft=null;lastFocus='lbEd';render();return}
  if(a==='lb-cancel'){S.edit.lb=null;S.lbDraft=null;render();return}
  if(a==='lb-save'||a==='lb-reset'){const x=S.positions.find(z=>z.id===id);if(!x)return;let v='';
    if(a==='lb-save'){v=$('#lbEd').value.trim();if(v===[x.text,x.notiz].filter(Boolean).join('\n').trim())v=''}
    if(await savePos(x,{lb:v})){S.edit.lb=null;S.lbDraft=null;toast(v?'Text für Leistungsbeschrieb gespeichert':'KV-Text wird verwendet');render()}return}
  if(a==='lb-skip'){const x=S.positions.find(z=>z.id===id);if(x)await savePos(x,{lbSkip:!x.lbSkip});return}
  if(a==='as-skip'||a==='as-unskip'){const p=cur();if(!p)return;const s=new Set(p.asSkip||[]);if(a==='as-skip')s.add(code);else s.delete(code);
    if(await saveProj({asSkip:[...s]}))toast(a==='as-skip'?'Gewerk wird nicht ausgeschrieben':'Gewerk wieder in der Ausschreibung');return}
  if(a==='lb-pdf'||a==='lb-prev'){makeLbPdf(code,a==='lb-prev');return}
  if(a==='nt-edit'){ntFormReset();S.edit.nt=id;S.ntFotos=[...((S.changes.find(z=>z.id===id)||{}).fotos||[])];lastFocus='ntTitel';render();const f=$('#fNt');if(f)window.scrollTo({top:f.getBoundingClientRect().top+scrollY-20});return}
  if(a==='nt-cancel'){S.edit.nt=null;ntFormReset();render();return}
  if(a==='nt-foto-add'){if(!S.assets){toast('Fotos sind in dieser Ansicht nicht möglich');return}
    pickFiles('image/*',true,async fs=>{let n=0;toast('Fotos werden hochgeladen …');for(const f of fs){try{const r=await S.assets.upload(await shrinkImg(f));(S.ntFotos=S.ntFotos||[]).push({id:r.id,name:f.name});S.ntNew.push(r.id);n++;render()}catch(e){toast('Foto «'+f.name+'» konnte nicht hochgeladen werden')}}
      if(n)toast(n+(n===1?' Foto':' Fotos')+' hinzugefügt – Nachtrag noch speichern')});return}
  if(a==='nt-foto-del'){const g=(S.ntFotos||[]).splice(+b.dataset.i,1)[0];if(g&&g.id){if(S.ntNew.includes(g.id)){S.ntNew=S.ntNew.filter(z=>z!==g.id);dropAssets([g.id])}else S.ntGone.push(g.id)}render();return}
  if(a==='nt-sign'){if(!S.assets){toast('Hochladen ist in dieser Ansicht nicht möglich');return}const x=S.changes.find(z=>z.id===id);if(!x)return;
    pickFiles('application/pdf,image/*',false,async fs=>{const f=fs[0];toast('Dokument wird abgelegt …');
      try{const blob=f.type&&f.type.startsWith('image/')?await shrinkImg(f,2400):f;const r=await S.assets.upload(blob);const cur0=S.changes.find(z=>z.id===x.id)||x;
        const d={...cur0,signed:{id:r.id,name:f.name,datum:today()},status:'freigegeben',freigabeDatum:cur0.status==='freigegeben'&&cur0.freigabeDatum?cur0.freigabeDatum:today(),freigabeVon:cur0.freigabeVon||'unterschriebenes Dokument abgelegt'};delete d.id;
        if(await save('changes',x.id,d)){toast('Unterschrift abgelegt – Nachtrag freigegeben und in der Kostenkontrolle');if(cur0.signed&&cur0.signed.id&&cur0.signed.id!==r.id)dropAssets([cur0.signed.id],{except:z=>z.id===x.id,keep:ntFileIds(d)})}}catch(e){toast('Dokument konnte nicht abgelegt werden')}});return}
  if(a==='beleg'){const c=b.dataset.c;if(!S.assets){toast('Hochladen ist in dieser Ansicht nicht möglich');return}const x=(S[c]||[]).find(z=>z.id===id);if(!x)return;
    pickFiles('application/pdf,image/*',false,async fs=>{const f=fs[0];toast('Beleg wird abgelegt …');
      try{const blob=f.type&&f.type.startsWith('image/')?await shrinkImg(f,2400):f;const r=await S.assets.upload(blob);const cur0=S[c].find(z=>z.id===id)||x;
        const d={...cur0,beleg:{id:r.id,name:f.name,datum:today()}};delete d.id;
        if(await save(c,id,d)){toast('Beleg abgelegt');if(belegId(cur0)&&belegId(cur0)!==r.id)dropAssets([belegId(cur0)],{except:z=>z.id===id,keep:[r.id]})}
        else dropAssets([r.id],{keep:[]})}catch(e){toast('Beleg konnte nicht abgelegt werden')}});return}
  if(a==='nt-ok'||a==='nt-no'||a==='nt-open'){const x=S.changes.find(z=>z.id===id);if(!x)return;const st=a==='nt-ok'?'freigegeben':a==='nt-no'?'abgelehnt':'offen';
    const d={...x,status:st,freigabeDatum:st==='offen'?'':today()};delete d.id;if(await save('changes',id,d))toast(st==='freigegeben'?'Nachtrag freigegeben – zählt jetzt in der Prognose':st==='abgelehnt'?'Nachtrag abgelehnt':'Nachtrag wieder offen');return}
  if(a==='nt-pdf'||a==='nt-prev'){makeNtPdf(id,a==='nt-prev');return}
});
function pdfHead(doc,title,sub){const L=20,R=190;let y=18;
  try{doc.addImage(LOGO_PDF,'PNG',L,y-8,32,32*160/548)}catch(err){doc.setFont('helvetica','bold');doc.setFontSize(14);doc.text('Reduo GmbH',L,y)}
  doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(90);
  doc.text(['Reduo GmbH','Falkensteinstrasse 96','9000 St. Gallen','079 794 57 36'],R,y-9,{align:'right'});
  doc.setDrawColor(8,48,41);doc.setLineWidth(0.8);doc.line(L,y+5,R,y+5);
  y+=15;doc.setTextColor(20);doc.setFont('helvetica','bold');doc.setFontSize(16);doc.text(title,L,y);
  if(sub){y+=7;doc.setFontSize(11);const t=doc.splitTextToSize(sub,R-L);doc.text(t,L,y);y+=(t.length-1)*5}
  doc.setFont('helvetica','normal');return y+6}
function pdfFoot(doc){const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFontSize(7.5);doc.setTextColor(140);doc.text(`Seite ${i}/${n}`,20,287);doc.text('Reduo GmbH · Falkensteinstrasse 96, 9000 St. Gallen · oliver.zuercher@reduo.ch · reduo.ch',190,287,{align:'right'})}}
function metaTable(doc,y,rws){const r=rws.filter(x=>x[1]!=null&&String(x[1]).trim()!=='');
  doc.autoTable({startY:y,body:r.map(([a,b])=>[a,String(b)]),theme:'plain',styles:{fontSize:9,cellPadding:{top:.9,bottom:.9,left:0,right:2},textColor:[20,20,20]},columnStyles:{0:{cellWidth:36,textColor:[110,110,110]}},margin:{left:20,right:20}});
  return doc.lastAutoTable.finalY+4}
function secTitle(doc,y,t){if(y>262){doc.addPage();y=20}doc.setFont('helvetica','bold');doc.setFontSize(10.5);doc.setTextColor(8,48,41);doc.text(t,20,y);doc.setFont('helvetica','normal');doc.setTextColor(20);return y+5}
async function outPdf(doc,fn,kind,preview,again){if(preview){PV.dl=again;showPreview(kind,doc.output('arraybuffer'));return}
  if(!S.dl){toast('Download ist in dieser Ansicht nicht möglich');return}
  try{await S.dl.save({filename:fn.replace(/[\\/:*?"<>|]/g,'-').replace(/\s+/g,' ').trim().slice(0,120)+'.pdf',data:doc.output('blob')});toast('PDF gespeichert')}catch(e){if(e.code!=='declined')toast('PDF konnte nicht gespeichert werden')}}
const PDF_HEAD={fillColor:[236,239,236],textColor:[60,60,60],fontStyle:'bold',fontSize:8};
const lineUnder=(doc,c)=>{doc.setDrawColor(150);doc.setLineWidth(.15);doc.line(c.x+1,c.y+c.height-1.2,c.x+c.width-1,c.y+c.height-1.2)};
function lbTable(doc,y,items){
  const body=items.map(({x,nr})=>{const own=x.lb&&String(x.lb).trim();return[{content:nr+(x.option?'\nOption':''),styles:{fontStyle:'bold',textColor:[8,48,41]}},{content:'',richT:own?'':(x.text||''),richN:own?String(x.lb):(x.notiz||'')},qty(x.menge).replace(/[’’]/g,"'"),(x.einheit||'').replace('²','2').replace('³','3'),'','']});
  doc.autoTable({startY:y,head:[['Pos.','Leistung','Menge','Einh.','EP CHF','Betrag CHF']],body,theme:'plain',headStyles:PDF_HEAD,
    styles:{fontSize:8.5,cellPadding:1.6,lineColor:[205,210,205],lineWidth:{bottom:.1}},rowPageBreak:'avoid',
    columnStyles:{0:{cellWidth:16},1:{cellWidth:84},2:{halign:'right',cellWidth:16},3:{cellWidth:14},4:{cellWidth:20},5:{cellWidth:20}},margin:{left:20,right:20},
    didParseCell:d=>{if(d.section==='body'&&d.cell.raw&&d.cell.raw.richT!=null){const ls=cellLines(doc,d.cell.raw,84-3.3);d.cell.text=[''];d.cell.styles.minCellHeight=Math.max(ls.reduce((h,l)=>h+lineH(doc,l),0)+3.4,8)}},
    didDrawCell:d=>{if(d.section!=='body')return;if(d.cell.raw&&d.cell.raw.richT!=null){const ls=cellLines(doc,d.cell.raw,84-3.3);doc.setTextColor(20);drawLines(doc,ls,d.cell.x+d.cell.padding('left'),d.cell.y+d.cell.padding('top'),null,true)}
      if(d.column.index>=4)lineUnder(doc,d.cell)}});
  return doc.lastAutoTable.finalY}
function lbPage(doc,p,code,list){
  const lab=asLabel(p,code,list);let y=pdfHead(doc,'Leistungsbeschrieb / Offertanfrage','BKP '+lab.codes+' '+lab.name);
  y=metaTable(doc,y,[['Objekt',p.adresse||p.name],['Projekt',p.adresse?p.name:''],['Vorhaben',plainRich(p.beschrieb||'')],['Bauherr',p.bauherr],['Bauleitung',['Reduo GmbH',blOf(p).name,blOf(p).tel,blOf(p).mail].join(', ')],['Offerteingabe bis',p.asFrist?dch(p.asFrist)+', an die Bauleitung':'nach Vereinbarung'],['Ausführung',p.asAusf],['Besichtigung',p.asBesich??'nach Vereinbarung mit der Bauleitung']]);
  const intro=(p.asIntro||{})[code];if(intro&&intro.trim()){y=drawRich(doc,intro,20,y+1,170,9,4.2)+2}
  let n=0;const items=list.filter(x=>!x.lbSkip).map(x=>({x,nr:code+'.'+(++n)}));
  const main=items.filter(i=>!i.x.option),opt=items.filter(i=>i.x.option);
  if(main.length){y=secTitle(doc,y+2,'Leistungen');y=lbTable(doc,y,main)+4}
  if(opt.length){y=secTitle(doc,y+2,'Optionen (separat offerieren, nicht im Total)');y=lbTable(doc,y,opt)+4}
  if(y>228){doc.addPage();y=20}
  const tot=[['Total Leistungen exkl. MWST',''],['Rabatt  ______ %',''],['Skonto  ______ %',''],['MWST '+(p.mwst??8.1)+' %',''],['Total inkl. MWST','']];
  doc.autoTable({startY:y,body:tot,theme:'plain',styles:{fontSize:9,cellPadding:{top:2.2,bottom:2.2,left:1.6,right:1.6}},margin:{left:100,right:20},columnStyles:{1:{cellWidth:40}},
    didParseCell:d=>{if(d.row.index===0||d.row.index===tot.length-1)d.cell.styles.fontStyle='bold'},didDrawCell:d=>{if(d.column.index===1)lineUnder(doc,d.cell)}});
  y=doc.lastAutoTable.finalY+6;
  const g=p.asGrund??AS_GRUND_DEF;if(g&&g.trim()){y=secTitle(doc,y,'Grundlagen der Offerte');y=drawRich(doc,g,20,y,170,8.5,3.9)+3}
  const bs=p.asBaust??AS_BAUST_DEF;if(bs&&bs.trim()){y=secTitle(doc,y,'Baustellenbedingungen');y=drawRich(doc,bs,20,y,170,8.5,3.9)+3}
  if(y>245){doc.addPage();y=24}
  y+=6;doc.setFontSize(9);doc.setTextColor(20);doc.text('Unternehmer (Firma, Adresse):',20,y);doc.setDrawColor(120);doc.setLineWidth(.2);doc.line(70,y+0.5,190,y+0.5);
  y+=16;doc.line(20,y,85,y);doc.line(115,y,190,y);doc.setFontSize(8);doc.setTextColor(110);doc.text('Ort, Datum',20,y+4);doc.text('Stempel und Unterschrift Unternehmer',115,y+4)}
function makeLbPdf(code,preview){const p=cur();if(!p)return;if(!window.jspdf){toast('PDF-Werkzeug nicht geladen');return}
  const G=asGroups(rows('positions'),p);const skip=new Set(p.asSkip||[]);
  const codes=code==='__all'?[...G.keys()].filter(c=>!skip.has(c)&&G.get(c).some(x=>!x.lbSkip)):[code];
  if(!codes.length||!G.get(codes[0])){toast('Keine Positionen zum Ausschreiben');return}
  const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'mm',format:'a4'});
  codes.forEach((c,i)=>{if(i)doc.addPage();lbPage(doc,p,c,G.get(c))});pdfFoot(doc);
  const fn=code==='__all'?`Leistungsbeschriebe ${p.nr||''} ${p.name}`:`Leistungsbeschrieb BKP ${code} ${asLabel(p,code,G.get(code)).name} ${p.nr||''}`;
  outPdf(doc,fn,'lb',preview,()=>makeLbPdf(code,false))}
async function makeNtPdf(id,preview){const p=cur();const x=S.changes.find(z=>z.id===id);if(!p||!x)return;if(!window.jspdf){toast('PDF-Werkzeug nicht geladen');return}
  const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'mm',format:'a4'});const k=calc(p);
  let y=pdfHead(doc,'Nachtrag Nr. '+(x.nr??''),p.name);
  y=metaTable(doc,y,[['Objekt',p.adresse],['Bauherr',p.bauherr],['Projekt-Nr.',p.nr],['Datum',dch(x.datum)],['Gewerk','BKP '+gwOf(p,x.bkp)+' '+((k.row(gwOf(p,x.bkp))||{}).name||bkpName(x.bkp)||'')],['Unternehmer',x.firma],['Art',x.art]]);
  y=secTitle(doc,y+2,x.titel||'Beschrieb');if(x.grund){y=drawRich(doc,x.grund,20,y,170,9.5,4.4)+3}
  const fotos=x.fotos||[];if(fotos.length){doc.setFontSize(9);doc.setTextColor(90);doc.text('Beilage: Fotodokumentation ('+fotos.length+(fotos.length===1?' Foto':' Fotos')+')',20,y+1);doc.setTextColor(20);y+=6}
  const b=+x.betrag||0,nt=k.inkl?{inc:r2(b),ex:r2(b/(1+k.rate)),get mw(){return r2(this.inc-this.ex)}}:{ex:r2(b),mw:r2(b*k.rate),get inc(){return r2(this.ex+this.mw)}};
  y=secTitle(doc,y+3,'Kosten');
  const t1=[['Betrag Nachtrag exkl. MWST',chfPdf(nt.ex)],[`MWST ${p.mwst??8.1} %`,chfPdf(nt.mw)],['Betrag Nachtrag inkl. MWST',chfPdf(nt.inc)]];
  doc.autoTable({startY:y,body:t1,theme:'plain',styles:{fontSize:9.5,cellPadding:1.6},margin:{left:20,right:20},columnStyles:{1:{halign:'right',cellWidth:40}},
    didParseCell:d=>{if(d.row.index===t1.length-1){d.cell.styles.fontStyle='bold';d.cell.styles.lineWidth={top:.4};d.cell.styles.lineColor=[20,20,20]}}});
  y=doc.lastAutoTable.finalY+6;
  const ok=rows('changes').filter(z=>z.status==='freigegeben'&&z.id!==x.id).reduce((a,z)=>a+(+z.betrag||0),0);
  y=secTitle(doc,y,'Auswirkung auf die Gesamtkosten ('+(k.inkl?'inkl.':'exkl.')+' MWST)');
  const t2=[['Kostenvoranschlag (Summe Positionen)',chfPdf(k.kvT)],['Bisher freigegebene Nachträge',chfPdf(ok)],['Dieser Nachtrag',chfPdf(b)],['Stand inkl. Nachträge',chfPdf(k.kvT+ok+b)]];
  doc.autoTable({startY:y,body:t2,theme:'plain',styles:{fontSize:9,cellPadding:1.4},margin:{left:20,right:20},columnStyles:{1:{halign:'right',cellWidth:40}},
    didParseCell:d=>{if(d.row.index===t2.length-1){d.cell.styles.fontStyle='bold';d.cell.styles.lineWidth={top:.3};d.cell.styles.lineColor=[20,20,20]}}});
  y=doc.lastAutoTable.finalY+4;
  if(y>222){doc.addPage();y=24}
  y=secTitle(doc,y+6,'Freigabe durch die Bauherrschaft');
  const st=x.status||'offen';doc.setFontSize(9);doc.setTextColor(20);doc.setDrawColor(60);doc.setLineWidth(.3);
  const box=(yy,on,t)=>{doc.rect(20,yy-3.2,3.6,3.6);if(on){doc.line(20.6,yy-2.6,23,yy-0.2);doc.line(23,yy-2.6,20.6,yy-0.2)}doc.text(t,26,yy)};
  box(y+1,st==='freigegeben','Freigegeben – die Arbeiten dürfen ausgeführt werden');y+=7;box(y+1,st==='abgelehnt','Abgelehnt');y+=6;
  if(st!=='offen'&&x.freigabeDatum){doc.setTextColor(90);doc.text(`${st==='freigegeben'?'Freigegeben':'Abgelehnt'} am ${dch(x.freigabeDatum)}${x.freigabeVon?' – '+x.freigabeVon:''}`,20,y+1);doc.setTextColor(20);y+=6}
  y+=4;doc.text('Bemerkungen:',20,y);doc.setLineWidth(.2);doc.setDrawColor(120);doc.line(44,y+0.5,190,y+0.5);doc.line(20,y+8,190,y+8);
  y+=26;doc.line(20,y,85,y);doc.line(115,y,190,y);doc.setFontSize(8);doc.setTextColor(110);doc.text('Ort, Datum – Reduo GmbH, Bauleitung',20,y+4);doc.text('Ort, Datum – Unterschrift Bauherrschaft',115,y+4);
  doc.setFontSize(8.5);doc.setTextColor(90);doc.text('Bitte unterschrieben retournieren an Reduo GmbH, '+blOf(p).mail,20,y+12);
  if(fotos.length){toast('Fotos werden ins PDF eingefügt …');doc.addPage();let fy=pdfHead(doc,'Fotodokumentation','Nachtrag Nr. '+(x.nr??'')+(x.titel?' – '+x.titel:''));let col=0,rowH=0;
    for(let i=0;i<fotos.length;i++){let im;try{im=await imgData(fotos[i].id)}catch(e){continue}
      let w=82,h=w*im.h/im.w;if(h>100){h=100;w=h*im.w/im.h}
      if(fy+h+8>280){if(col===1){col=0;rowH=0}doc.addPage();fy=20}
      const xx=col?108:20;doc.addImage(im.d,'JPEG',xx,fy,w,h);doc.setFontSize(8);doc.setTextColor(110);doc.text('Foto '+(i+1),xx,fy+h+4);
      rowH=Math.max(rowH,h+9);if(col){fy+=rowH;rowH=0;col=0}else col=1}}
  pdfFoot(doc);
  outPdf(doc,`Nachtrag ${x.nr??''} ${p.nr||''} ${x.titel||''}`,'nt',preview,()=>makeNtPdf(id,false))}

