/* ---------- Fett / kursiv: **fett**, *kursiv* ---------- */
function richTokens(s){return String(s??'').split('\n').map(line=>{const segs=[];let b=false,i=false,buf='';
  for(let k=0;k<line.length;k++){
    if(line[k]==='*'&&line[k+1]==='*'){if(buf)segs.push({t:buf,b,i});buf='';b=!b;k++;continue}
    if(line[k]==='*'){if(buf)segs.push({t:buf,b,i});buf='';i=!i;continue}
    buf+=line[k]}
  if(buf)segs.push({t:buf,b,i});return segs})}
function rich(s){return richTokens(s).map(segs=>segs.map(g=>{let h=esc(g.t);if(g.i)h='<em>'+h+'</em>';if(g.b)h='<strong>'+h+'</strong>';return h}).join('')).join('\n')}
function plainRich(s){return richTokens(s).map(segs=>segs.map(g=>g.t).join('')).join('\n')}
const fontFor=(b,i)=>b&&i?'bolditalic':b?'bold':i?'italic':'normal';
function layoutRich(doc,s,maxW,size,fb){doc.setFontSize(size);const out=[];
  for(const segs of richTokens(s)){let line=[],w=0;const words=[];
    segs.forEach(sg=>sg.t.split(/(\s+)/).forEach(p=>{if(p)words.push({t:p,b:sg.b||!!fb,i:sg.i})}));
    for(const wd of words){doc.setFont('helvetica',fontFor(wd.b,wd.i));const ww=doc.getTextWidth(wd.t);
      if(/^\s+$/.test(wd.t)){if(line.length){line.push({...wd,w:ww});w+=ww}continue}
      if(w+ww>maxW&&line.length){while(line.length&&/^\s+$/.test(line[line.length-1].t)){w-=line.pop().w}line.sz=size;out.push(line);line=[];w=0}
      line.push({...wd,w:ww});w+=ww}
    line.sz=size;out.push(line)}
  doc.setFont('helvetica','normal');return out}
const lineH=(doc,ln)=>(ln.sz||8.5)*1.18/doc.internal.scaleFactor+(ln.gap||0);
function drawLines(doc,lines,x,y,lh,top){for(const ln of lines){y+=ln.gap||0;if(ln.sz)doc.setFontSize(ln.sz);let cx=x;for(const wd of ln){doc.setFont('helvetica',fontFor(wd.b,wd.i));if(!/^\s+$/.test(wd.t))doc.text(wd.t,cx,y,top?{baseline:'top'}:undefined);cx+=wd.w}y+=lh!=null?lh:lineH(doc,ln)-(ln.gap||0)}doc.setFont('helvetica','normal');return y}
function cellLines(doc,raw,w){const a=raw.richT?layoutRich(doc,raw.richT,w,9.5,true):[];const b=raw.richN?layoutRich(doc,raw.richN,w,8.5,false):[];
  if(a.length&&b.length)b[0].gap=0.6;return a.concat(b)}
function drawRich(doc,s,x,y,maxW,size,lh){const lines=layoutRich(doc,s,maxW,size);doc.setFontSize(size);
  for(const ln of lines){if(y>280){doc.addPage();y=20}drawLines(doc,[ln],x,y,lh);y+=lh}return y}
function fmtBtns(id){return `<span class="fmt"><button type="button" data-fmt="b" data-for="${id}" title="Fett (Strg+B)" aria-label="Fett"><b>F</b></button><button type="button" data-fmt="i" data-for="${id}" title="Kursiv (Strg+I)" aria-label="Kursiv"><i>K</i></button></span>`}
function fmtWrap(el,m){el.focus();const s=el.selectionStart,e=el.selectionEnd,v=el.value;
  if(s!==e&&v.slice(s-m.length,s)===m&&v.slice(e,e+m.length)===m&&!(m==='*'&&(v[s-2]==='*'||v[e+1]==='*'))){
    el.value=v.slice(0,s-m.length)+v.slice(s,e)+v.slice(e+m.length);el.setSelectionRange(s-m.length,e-m.length)}
  else{el.value=v.slice(0,s)+m+v.slice(s,e)+m+v.slice(e);el.setSelectionRange(s+m.length,e+m.length)}
  el.dispatchEvent(new Event('input',{bubbles:true}))}
const FMT_IDS=['kvText','kvNote','prText','prNote','pdBesch','pdVorb'];
document.addEventListener('mousedown',e=>{const b=e.target.closest&&e.target.closest('[data-fmt]');if(!b)return;e.preventDefault();
  const el=document.getElementById(b.dataset.for);if(el)fmtWrap(el,b.dataset.fmt==='b'?'**':'*')});
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey)return;const k=e.key.toLowerCase();
  if((k==='b'||k==='i')&&FMT_IDS.includes(e.target.id)){e.preventDefault();fmtWrap(e.target,k==='b'?'**':'*')}});

