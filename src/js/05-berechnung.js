/* ---------- Berechnung ---------- */
/* Alle Beträge eines Projekts (Positionen, Offerten, Rechnungen, Nachträge) gelten im Projektmodus:
   inkl. MWST, wenn «Preise sind inkl. MWST erfasst» gesetzt ist, sonst exkl. MWST.
   Die Preisbibliothek ist immer exkl. MWST.
   Rundung: Positionsbeträge, Reserve, Honorar, MWST und die Totale des KV liegen auf 5 Rappen.
   Offerten, Rechnungen und Nachträge bleiben auf den Rappen genau, wie sie erfasst sind. */
/* auf Rappen; erst auf Hundertstelrappen, damit 1.005 nicht wegen der Gleitkommazahl abgerundet wird */
const r2=v=>{const n=+v||0;return(n<0?-1:1)*Math.round(Math.round(Math.abs(n)*10000)/100)/100};
/* auf 5 Rappen; erst auf Zehntelrappen, damit 1.025 nicht wegen der Gleitkommazahl abgerundet wird */
const r5=v=>{const n=+v||0;return(n<0?-1:1)*Math.round(Math.round(Math.abs(n)*1000)/50)/20};
/* Total aus einem Betrag im Projektmodus: exkl. MWST, MWST, inkl. MWST; der zu zahlende Betrag liegt auf 5 Rappen */
function totOf(v,inkl,rate){if(inkl){const inc=r5(v),ex=r2(inc/(1+rate));return{ex,mw:r2(inc-ex),inc}}const ex=r5(v),mw=r5(ex*rate);return{ex,mw,inc:r2(ex+mw)}}
function mwF(p){return p&&p.inklMwst?1+(+p.mwst||0)/100:1}
function calc(p){
  const allPos=rows('positions'), pos=allPos.filter(x=>!x.option), opts=allPos.filter(x=>x.option), offs=rows('offers'), invs=rows('invoices'), nts=rows('changes');
  const sub=r2(pos.reduce((a,x)=>a+posAmt(x),0));
  const res=r5(sub*(+p.reserve||0)/100), hon=r5(sub*(+p.honorar||0)/100);
  const inkl=!!p.inklMwst,rate=(+p.mwst||0)/100,f=inkl?1+rate:1;
  const kvTot=totOf(sub+res+hon,inkl,rate),net=kvTot.ex,mw=kvTot.mw,gross=kvTot.inc;
  /* Kostenkontrolle pro Gewerk: KV, Offerten, Rechnungen und Nachträge treffen sich im selben Gewerk, auch wenn die BKP-Codes verschieden fein sind */
  const G=new Map(),g=c=>{if(!G.has(c))G.set(c,{c,kv:0,vg:0,nt:0,ab:0,nPos:0,nAll:0,nOf:0,defs:new Set(),pos:[],cov:new Set(),all:false});return G.get(c)};
  for(const x of allPos){const r=g(gwOf(p,x.bkp));r.nAll++;r.defs.add(gwKey(x.bkp));if(!x.option){r.kv=r2(r.kv+posAmt(x));r.nPos++;r.pos.push(x)}}
  /* Eine vergebene Offerte deckt alle KV-Positionen ihres Gewerks ab, ausser sie nennt in «deckt» die Positionen einzeln.
     Nicht abgedeckte Positionen bleiben mit ihrem KV-Betrag in der Prognose (rest). */
  for(const o of offs){const r=g(gwOf(p,o.bkp));r.nOf++;if(o.vergeben){r.vg+=offNet(o);if(Array.isArray(o.deckt))o.deckt.forEach(id=>r.cov.add(id));else r.all=true}}
  for(const i of invs)g(gwOf(p,i.bkp)).ab+=+i.betrag||0;
  let used=0;
  for(const n of nts)if(n.status==='freigegeben'){g(gwOf(p,n.bkp)).nt+=+n.betrag||0;if(n.art==='Unvorhergesehenes')used+=+n.betrag||0}
  const all=[...G.values()].sort((a,b)=>bkpCmp(a.c,b.c));
  for(const r of all){r.name=gwName(p,r.c,r.defs);r.rest=r.vg>0&&!r.all?r2(r.pos.filter(x=>!r.cov.has(x.id)).reduce((a,x)=>a+posAmt(x),0)):0;r.base=(r.vg>0?r.vg+r.rest:r.kv)+r.nt;r.prog=Math.max(r.base,r.ab);r.dev=r.prog-r.kv;r.open=Math.max(r.base-r.ab,0);r.ohneKv=r.nAll===0}
  const ctl=all.filter(r=>r.nPos>0||r.nOf>0||r.vg||r.ab||r.nt);
  const T=k=>r2(ctl.reduce((a,x)=>a+x[k],0));
  const kvT=T('kv'),progT=T('prog'),resUsed=r2(Math.max(0,used)),resLeft=r2(res-resUsed);
  return{inkl,rate,f,mwL:inkl?'inkl.':'exkl.',pos,opts,optT:r2(opts.reduce((a,x)=>a+posAmt(x),0)),offs,invs,sub,res,hon,net,mw,gross,
    ctl,row:c=>G.get(c),gws:all.filter(r=>r.nAll>0).map(r=>({c:r.c,name:r.name})),
    kvT,vgT:T('vg'),abT:T('ab'),progT,openT:T('open'),nts,ntT:T('nt'),
    resUsed,resLeft,totKv:r2(sub+res+hon),totProg:r2(progT+Math.max(resLeft,0)+hon),ex:v=>v/f,inc:v=>v/f*(1+rate),tot:v=>totOf(v,inkl,rate)};
}
/* Zahlungsstand pro Unternehmer: vergebene Offerten, freigegebene Nachträge und Rechnungen, zusammengeführt über den Firmennamen
   (Gross-/Kleinschreibung und Leerzeichen spielen keine Rolle). Nachträge ohne Unternehmer lassen sich keiner Firma zuordnen. */
function firmen(){const M=new Map(),key=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' '),
  f=n=>{const k=key(n);if(!M.has(k))M.set(k,{name:String(n||'').trim()||'ohne Angabe',vg:0,nt:0,ab:0,nRe:0,schluss:false});return M.get(k)};
  for(const o of rows('offers'))if(o.vergeben)f(o.firma).vg+=offNet(o);
  for(const n of rows('changes'))if(n.status==='freigegeben'&&key(n.firma))f(n.firma).nt+=+n.betrag||0;
  for(const i of rows('invoices')){const r=f(i.firma);r.ab+=+i.betrag||0;r.nRe++;if(i.art==='Schlussrechnung')r.schluss=true}
  const out=[...M.values()];
  for(const r of out){r.vg=r2(r.vg);r.nt=r2(r.nt);r.ab=r2(r.ab);r.soll=r2(r.vg+r.nt);r.offen=r.schluss?0:r2(Math.max(r.soll-r.ab,0));r.mehr=r.soll?r2(Math.max(r.ab-r.soll,0)):0}
  return out.sort((a,b)=>a.name.localeCompare(b.name,'de'))}
