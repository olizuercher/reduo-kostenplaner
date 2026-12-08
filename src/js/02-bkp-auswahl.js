/* BKP-Auswahlliste */
const pick=document.createElement('div');pick.className='bkpPick';pick.hidden=true;pick.setAttribute('role','listbox');document.body.appendChild(pick);
let pickFor=null,pickIdx=0,pickList=[];
function bkpMatches(q){
  const n=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'');
  q=n(q).trim();if(!q)return BKP_CODES;
  if(/^[\d.]+$/.test(q))return BKP_CODES.filter(c=>c.startsWith(q)||q.startsWith(c)&&c.length===2);
  return BKP_CODES.filter(c=>n(BKP[c]).includes(q)||n(BKP[c.slice(0,2)]).includes(q))}
function drawPick(){
  pick.innerHTML=pickList.map((c,i)=>`<button type="button" tabindex="-1" class="bp${c.length===2?' h':c.includes('.')?' s':''}${i===pickIdx?' on':''}" data-code="${c}"><span class="mono">${c}</span><span>${esc(BKP[c])}</span></button>`).join('');
  const on=pick.querySelector('.on');if(on)on.scrollIntoView({block:'nearest'})}
function openPick(inp){
  pickFor=inp;pickList=bkpMatches(inp.value);
  const exact=pickList.indexOf(inp.value.trim());pickIdx=exact>=0?exact:0;
  if(!pickList.length){pick.hidden=true;return}
  const r=inp.getBoundingClientRect();
  pick.style.left=Math.max(8,Math.min(r.left,innerWidth-348))+'px';
  const below=innerHeight-r.bottom-12,above=r.top-12;
  if(below<220&&above>below){pick.style.top='';pick.style.bottom=(innerHeight-r.top+4)+'px';pick.style.maxHeight=Math.min(380,above)+'px'}
  else{pick.style.bottom='';pick.style.top=(r.bottom+4)+'px';pick.style.maxHeight=Math.max(160,Math.min(380,below))+'px'}
  pick.hidden=false;drawPick()}
function choosePick(c){if(!pickFor)return;pickFor.value=c;pick.hidden=true;pickFor.dispatchEvent(new Event('input',{bubbles:true}))}
pick.addEventListener('mousedown',e=>{e.preventDefault();const b=e.target.closest('[data-code]');if(b)choosePick(b.dataset.code)});
document.addEventListener('focusin',e=>{if(!noPick&&e.target.classList&&e.target.classList.contains('bkpIn'))openPick(e.target)});
document.addEventListener('focusout',e=>{if(e.target===pickFor)setTimeout(()=>{if(document.activeElement!==pickFor)pick.hidden=true},0)});
document.addEventListener('input',e=>{if(e.isTrusted&&e.target.classList&&e.target.classList.contains('bkpIn'))openPick(e.target)});
document.addEventListener('keydown',e=>{
  if(!e.target.classList||!e.target.classList.contains('bkpIn'))return;
  if(pick.hidden){if(e.key==='ArrowDown'){openPick(e.target);e.preventDefault()}return}
  if(e.key==='ArrowDown'){pickIdx=Math.min(pickIdx+1,pickList.length-1);drawPick();e.preventDefault()}
  else if(e.key==='ArrowUp'){pickIdx=Math.max(pickIdx-1,0);drawPick();e.preventDefault()}
  else if(e.key==='Enter'){if(pickList[pickIdx]){choosePick(pickList[pickIdx]);e.preventDefault()}else pick.hidden=true}
  else if(e.key==='Escape'||e.key==='Tab'){pick.hidden=true}});
window.addEventListener('resize',()=>{pick.hidden=true});
document.addEventListener('scroll',e=>{if(!pick.contains(e.target))pick.hidden=true},true);
const bkpName=c=>BKP[c]||BKP[String(c).slice(0,2)]||BKP[String(c).slice(0,1)]||'';

