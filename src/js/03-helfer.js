/* ---------- Helfer ---------- */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=new Intl.NumberFormat('de-CH',{minimumFractionDigits:2,maximumFractionDigits:2});
const nf0=new Intl.NumberFormat('de-CH',{maximumFractionDigits:3});
const chf=v=>nf.format(Math.round((+v||0)*100)/100);
const chfPdf=v=>chf(v).replace(/[’’]/g,"'");
const qty=v=>v===''||v==null?'':nf0.format(+v);
const pnum=v=>{if(v==null)return 0;const s=String(v).replace(/[−–]/g,'-').replace(/[’'\s]/g,'').replace(',','.');const n=parseFloat(s);return isFinite(n)?n:0};
const today=()=>{const d=new Date(),z=n=>String(n).padStart(2,'0');return`${d.getFullYear()}-${z(d.getMonth()+1)}-${z(d.getDate())}`};
const dch=d=>{if(!d)return'';const[y,m,t]=String(d).split('-');return t?`${t}.${m}.${y}`:d};
const uid=()=>(crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+Math.random().toString(36).slice(2));
/* Betrag einer Position: Menge × Preis, auf 5 Rappen gerundet */
const posAmt=p=>r5((p.menge===''||p.menge==null?1:+p.menge||0)*(+p.ep||0));
const offNet=o=>r2((+o.brutto||0)*(1-(+o.rabatt||0)/100)*(1-(+o.skonto||0)/100));
function toast(t){const el=$('#toast');el.textContent=t;el.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>el.hidden=true,2200)}
function lsGet(k){try{return localStorage.getItem(k)}catch(e){return null}}
function lsSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}

const col=c=>/^#[0-9a-fA-F]{3,8}$/.test(String(c))?c:'#888888';
