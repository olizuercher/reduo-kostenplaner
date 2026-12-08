/* ---------- PDF-Vorschau ---------- */
const PV={kind:'kv',el:null,job:0};
function loadScript(src){return new Promise((ok,no)=>{const sc=document.createElement('script');sc.src=src;sc.onload=ok;sc.onerror=()=>no(new Error('load'));document.head.appendChild(sc)})}
async function ensurePdfJs(){if(window.pdfjsLib)return window.pdfjsLib;
  const base='lib/';
  await loadScript(base+'pdf.worker.min.js');await loadScript(base+'pdf.min.js');
  const lib=window.pdfjsLib;lib.GlobalWorkerOptions.workerSrc=base+'pdf.worker.min.js';return lib}
function previewShell(kind){
  if(!PV.el){PV.el=document.createElement('div');PV.el.className='pv';PV.el.setAttribute('role','dialog');PV.el.setAttribute('aria-label','PDF-Vorschau');document.body.appendChild(PV.el)}
  PV.el.innerHTML=`<div class="pvbar"><b>Vorschau</b>${kind==='kv'||kind==='kk'?`<span class="pvtabs"><button class="btn${kind==='kv'?' on':''}" data-a="prev-kv">KV</button><button class="btn${kind==='kk'?' on':''}" data-a="prev-kk">Kostenstand</button></span>`:''}
    ${kind==='kv'&&S.tags.length?`<label class="pvck"><input type="checkbox" id="pvTags"${cur()&&cur().pdfTags?' checked':''}> Markierungen zeigen</label>`:''}
    <span class="grow"></span><button class="btn primary" data-a="prev-dl">Herunterladen</button><button class="btn" data-a="prev-close">Schliessen</button></div>
    <div class="pvbody" id="pvBody"><p class="pvmsg">Vorschau wird erstellt …</p></div>`;
  PV.el.hidden=false;document.documentElement.style.overflow='hidden'}
function closePreview(){if(PV.el){PV.el.hidden=true;PV.el.innerHTML=''}document.documentElement.style.overflow='';PV.job++}
async function showPreview(kind,buf){PV.kind=kind;const job=++PV.job;previewShell(kind);const body=$('#pvBody');
  let lib;try{lib=await ensurePdfJs()}catch(e){body.innerHTML='<p class="pvmsg">Die Vorschau konnte nicht geladen werden. Mit «Herunterladen» bekommst du das PDF trotzdem.</p>';return}
  try{const pdf=await lib.getDocument({data:new Uint8Array(buf),isEvalSupported:false}).promise;if(job!==PV.job)return;body.innerHTML='';
    const w=Math.min(body.clientWidth-32,880);const dpr=Math.min(window.devicePixelRatio||1,2);
    for(let i=1;i<=pdf.numPages;i++){const page=await pdf.getPage(i);if(job!==PV.job)return;
      const vp0=page.getViewport({scale:1});const sc=w/vp0.width;const vp=page.getViewport({scale:sc*dpr});
      const cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;cv.style.width=Math.round(vp0.width*sc)+'px';cv.style.height=Math.round(vp0.height*sc)+'px';cv.className='pvpage';
      body.appendChild(cv);await page.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise}
  }catch(e){if(job===PV.job)body.innerHTML='<p class="pvmsg">Die Vorschau konnte nicht erstellt werden. Mit «Herunterladen» bekommst du das PDF trotzdem.</p>'}}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&PV.el&&!PV.el.hidden)closePreview()});

