/* ---------- PDF ---------- */
async function makePdf(kind,preview){
  const p=cur();if(!p)return;
  if(!window.jspdf){toast('PDF-Werkzeug nicht geladen');return}
  if(!preview&&!S.dl){toast('Download ist in dieser Ansicht nicht möglich');return}
  const k=calc(p);const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'mm',format:'a4'});
  const W=210,L=20,R=190;let y=18;
  try{doc.addImage(LOGO_PDF,'PNG',L,y-8,32,32*160/548)}catch(err){doc.setFont('helvetica','bold');doc.setFontSize(14);doc.text('Reduo GmbH',L,y)}
  doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(90);
  doc.text(['Reduo GmbH','Falkensteinstrasse 96','9000 St. Gallen','079 794 57 36'],R,y-9,{align:'right'});
  doc.setDrawColor(8,48,41);doc.setLineWidth(0.8);doc.line(L,y+5,R,y+5);
  y+=15;doc.setTextColor(20);doc.setFont('helvetica','bold');doc.setFontSize(16);
  doc.text(kind==='kv'?'Kostenvoranschlag':'Kostenstand',L,y);
  y+=7;doc.setFontSize(11);doc.text(doc.splitTextToSize(p.name,R-L),L,y);
  y+=6;doc.setFont('helvetica','normal');doc.setFontSize(9);
  const meta=[['Objekt',p.adresse],['Bauherr',p.bauherr],['Projekt-Nr.',p.nr],['Stand',dch(p.datum)],['Genauigkeit',kind==='kv'?p.genauigkeit||'±10 %':null]].filter(x=>x[1]);
  meta.forEach(([a,b])=>{doc.setTextColor(110);doc.text(a,L,y);doc.setTextColor(20);doc.text(String(b),L+28,y);y+=4.6});
  if(kind==='kv'&&p.beschrieb){y+=2;y=drawRich(doc,p.beschrieb,L,y,R-L,9,4.2)}
  y+=3;
  const head={fillColor:[236,239,236],textColor:[60,60,60],fontStyle:'bold',fontSize:8};
  if(kind==='kv'){
    const tot=[[k.inkl?'Summe Positionen inkl. MWST':'Summe Positionen',chfPdf(k.sub)],[`Unvorhergesehenes ${p.reserve??10} %`,chfPdf(k.res)]];
    if(+p.honorar)tot.push([`Honorar / Bauleitung ${p.honorar} %`,chfPdf(k.hon)]);
    tot.push(['Total exkl. MWST',chfPdf(k.net)],[`${k.inkl?'enthaltene ':''}MWST ${p.mwst??8.1} %`,chfPdf(k.mw)],['Total inkl. MWST',chfPdf(k.gross)]);
    const drawTot=yy=>{doc.autoTable({startY:yy,body:tot,theme:'plain',styles:{fontSize:9,cellPadding:1.6},margin:{left:110,right:W-R},columnStyles:{1:{halign:'right'}},
      didParseCell:d=>{if(d.row.index===tot.length-1||d.row.index===tot.length-3){d.cell.styles.fontStyle='bold'}if(d.row.index===tot.length-1){d.cell.styles.fontSize=10.5;d.cell.styles.lineWidth={top:.4};d.cell.styles.lineColor=[20,20,20]}}});return doc.lastAutoTable.finalY};
    /* Grössere KV beginnen mit einer Zusammenfassung nach Hauptgruppen und dem Total; die Positionen folgen ab Seite 2 */
    if(k.pos.length>10){const sg=new Map();for(const x of k.pos){const c2=String(x.bkp).slice(0,2);sg.set(c2,(sg.get(c2)||0)+posAmt(x))}
      doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(8,48,41);doc.text('Zusammenfassung',L,y+3);y+=6;
      doc.autoTable({startY:y,head:[['BKP','Hauptgruppe','Betrag CHF']],body:[...sg.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([c,v])=>[c,BKP[c]||'',chfPdf(v)]),theme:'plain',headStyles:head,
        styles:{fontSize:9.5,cellPadding:1.8,lineColor:[220,224,220],lineWidth:{bottom:.1}},columnStyles:{0:{cellWidth:16,fontStyle:'bold',textColor:[8,48,41]},2:{halign:'right',cellWidth:34}},margin:{left:L,right:W-R},
        didParseCell:d=>{if(d.section==='head'&&d.column.index===2)d.cell.styles.halign='right'}});
      y=drawTot(doc.lastAutoTable.finalY+5)+6;
      doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(110);doc.text(`Die ${k.pos.length} Positionen im Einzelnen folgen ab der nächsten Seite${k.opts.length?', die Optionen danach':''}.`,L,y);
      doc.addPage();y=20;doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(8,48,41);doc.text('Positionen im Einzelnen',L,y);y+=5}
    const body=[];const sorted=[...k.pos].sort(posCmp);
    let g2=null,g3=null;
    for(const x of sorted){const c2=String(x.bkp).slice(0,2);
      if(c2!==g2){g2=c2;g3=null;{const gs={fontStyle:'bold',fontSize:11,fillColor:[228,236,232],textColor:[8,48,41],cellPadding:{top:2.6,bottom:2.6,left:1.6,right:1.6}};body.push([{content:c2,styles:gs},{content:BKP[c2]||'',colSpan:4,styles:gs},{content:chfPdf(sorted.filter(z=>String(z.bkp).slice(0,2)===c2).reduce((a,z)=>a+posAmt(z),0)),styles:{...gs,halign:'right'}}])}}
      if(x.bkp!==g3&&String(x.bkp).length>2){g3=x.bkp;body.push([{content:x.bkp,styles:{fontSize:10,fontStyle:'bold',textColor:[8,48,41],cellPadding:{top:2.4,bottom:1.4,left:1.6,right:1.6}}},{content:bkpName(x.bkp),colSpan:5,styles:{fontSize:10,fontStyle:'bold',textColor:[8,48,41],cellPadding:{top:2.4,bottom:1.4,left:1.6,right:1.6}}}])}
      {body.push([{content:'',tagC:p.pdfTags&&tagOf(x)?tagOf(x).color:null},{content:'',richT:x.text||'',richN:[x.notiz,p.pdfTags&&tagOf(x)?'*Markierung: '+tagOf(x).name+'*':''].filter(Boolean).join('\n')},qty(x.menge).replace(/[’’]/g,"'"),(x.einheit||'').replace('²','2').replace('³','3'),chfPdf(x.ep),chfPdf(posAmt(x))]);}
    }
    doc.autoTable({startY:y,head:[['BKP','Beschrieb','Menge','Einh.','Preis','Betrag CHF']],body,theme:'plain',headStyles:head,
      styles:{fontSize:8.5,cellPadding:1.6,lineColor:[220,224,220],lineWidth:{bottom:.1}},
      rowPageBreak:'avoid',columnStyles:{0:{cellWidth:13},1:{cellWidth:78},2:{halign:'right',cellWidth:16},3:{cellWidth:15},4:{halign:'right',cellWidth:22},5:{halign:'right',cellWidth:26}},margin:{left:L,right:W-R},
      didParseCell:d=>{if(d.section==='body'&&d.cell.raw&&d.cell.raw.richT!=null){const ls=cellLines(doc,d.cell.raw,78-3.3);
        d.cell.text=[''];d.cell.styles.minCellHeight=ls.reduce((h,l)=>h+lineH(doc,l),0)+3.4}},
      didDrawCell:d=>{if(d.section==='body'&&d.cell.raw&&d.cell.raw.tagC){doc.setFillColor(d.cell.raw.tagC);doc.rect(d.cell.x,d.cell.y+0.8,1.5,d.cell.height-1.6,'F')}
        if(d.section==='body'&&d.cell.raw&&d.cell.raw.richT!=null){const ls=cellLines(doc,d.cell.raw,78-3.3);doc.setTextColor(20);
        drawLines(doc,ls,d.cell.x+d.cell.padding('left'),d.cell.y+d.cell.padding('top'),null,true)}}});
    y=doc.lastAutoTable.finalY+6;
    drawTot(y);
    y=doc.lastAutoTable.finalY+8;
    if(k.opts.length){if(y>245){doc.addPage();y=20}
      doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(8,48,41);doc.text('Optionen',L,y);
      doc.setFont('helvetica','normal');doc.setFontSize(8.5);doc.setTextColor(90);doc.text('Nicht im Total enthalten. Auf Wunsch zusätzlich ausführbar. Preise '+(k.inkl?'inkl.':'exkl.')+' MWST.',L,y+4.5);y+=8;
      const os=[...k.opts].sort(posCmp);
      const ob=os.map(x=>[{content:x.bkp,styles:{fontStyle:'bold',textColor:[8,48,41],cellPadding:{top:1.6,bottom:1.6,left:3.2,right:1}},tagC:p.pdfTags&&tagOf(x)?tagOf(x).color:null},{content:'',richT:x.text||'',richN:[x.notiz,p.pdfTags&&tagOf(x)?'*Markierung: '+tagOf(x).name+'*':''].filter(Boolean).join('\n')},qty(x.menge).replace(/[’\u2019]/g,"'"),(x.einheit||'').replace('\u00b2','2').replace('\u00b3','3'),chfPdf(x.ep),chfPdf(posAmt(x))]);
      ob.push(['',{content:'Total Optionen '+(k.inkl?'inkl.':'exkl.')+' MWST',colSpan:4,styles:{fontStyle:'bold'}},{content:chfPdf(k.optT),styles:{fontStyle:'bold',halign:'right'}}]);
      doc.autoTable({startY:y,head:[['BKP','Beschrieb','Menge','Einh.','Preis','Betrag CHF']],body:ob,theme:'plain',headStyles:head,
        styles:{fontSize:8.5,cellPadding:1.6,lineColor:[220,224,220],lineWidth:{bottom:.1}},
        rowPageBreak:'avoid',columnStyles:{0:{cellWidth:13},1:{cellWidth:78},2:{halign:'right',cellWidth:16},3:{cellWidth:15},4:{halign:'right',cellWidth:22},5:{halign:'right',cellWidth:26}},margin:{left:L,right:W-R},
        didParseCell:d=>{if(d.section==='body'&&d.cell.raw&&d.cell.raw.richT!=null){const ls=cellLines(doc,d.cell.raw,78-3.3);
          d.cell.text=[''];d.cell.styles.minCellHeight=ls.reduce((h,l)=>h+lineH(doc,l),0)+3.4}},
        didDrawCell:d=>{if(d.section==='body'&&d.cell.raw&&d.cell.raw.tagC){doc.setFillColor(d.cell.raw.tagC);doc.rect(d.cell.x,d.cell.y+0.8,1.5,d.cell.height-1.6,'F')}
        if(d.section==='body'&&d.cell.raw&&d.cell.raw.richT!=null){const ls=cellLines(doc,d.cell.raw,78-3.3);doc.setTextColor(20);
          drawLines(doc,ls,d.cell.x+d.cell.padding('left'),d.cell.y+d.cell.padding('top'),null,true)}}});
      y=doc.lastAutoTable.finalY+8}
    if(p.pdfTags&&[...k.pos,...k.opts].some(x=>tagOf(x))){if(y>250){doc.addPage();y=20}
      doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(8,48,41);doc.text('Zusammenfassung nach Markierung',L,y);y+=3;
      const gm=new Map();for(const x of k.pos){const t=tagOf(x);const key=t?t.id:'';if(!gm.has(key))gm.set(key,{t,sum:0,osum:0});gm.get(key).sum+=posAmt(x)}
      for(const x of k.opts){const t=tagOf(x);const key=t?t.id:'';if(!gm.has(key))gm.set(key,{t,sum:0,osum:0});gm.get(key).osum+=posAmt(x)}
      const tb=[...gm.values()].sort((a,b)=>(a.t?0:1)-(b.t?0:1)||b.sum-a.sum).map(g=>[{content:g.t?g.t.name:'ohne Markierung',tagC:g.t?g.t.color:null,styles:{cellPadding:{top:1.6,bottom:1.6,left:4,right:1.6}}},chfPdf(g.sum),g.osum?chfPdf(g.osum):'–']);
      doc.autoTable({startY:y,head:[['Markierung','Im Total','Optionen']],body:tb,theme:'plain',headStyles:head,styles:{fontSize:9,cellPadding:1.6,lineColor:[220,224,220],lineWidth:{bottom:.1}},
        columnStyles:{1:{halign:'right',cellWidth:35},2:{halign:'right',cellWidth:35}},margin:{left:L,right:W-R},
        didDrawCell:d=>{if(d.section==='body'&&d.cell.raw&&d.cell.raw.tagC){doc.setFillColor(d.cell.raw.tagC);doc.rect(d.cell.x+0.6,d.cell.y+1.4,2,d.cell.height-2.8,'F')}}});
      y=doc.lastAutoTable.finalY+8}
    if(p.vorbehalte){if(y>255){doc.addPage();y=20}doc.setFontSize(8.5);doc.setTextColor(90);doc.setFont('helvetica','bold');doc.text('Vorbehalte',L,y);y+=4;y=drawRich(doc,p.vorbehalte,L,y,R-L,8.5,3.8)+4}
    if(y>262){doc.addPage();y=24}
    y+=8;doc.setTextColor(20);doc.setFontSize(9);doc.setDrawColor(120);doc.setLineWidth(.2);
    doc.text('St. Gallen, '+dch(p.datum||today()),L,y);doc.line(L,y+14,L+65,y+14);doc.line(115,y+14,R,y+14);
    doc.setFontSize(8);doc.setTextColor(110);doc.text('Reduo GmbH, '+blOf(p).name,L,y+18);doc.text('Bauherrschaft',115,y+18);
  }else{
    const body=k.ctl.map(r=>[r.c,r.name+(r.ohneKv?' (kein KV-Gewerk)':'')+(r.rest?' (teilweise vergeben)':''),chfPdf(r.kv),r.vg?chfPdf(r.vg):'offen',r.nt?chfPdf(r.nt):'',chfPdf(r.ab),chfPdf(r.prog),(r.dev>=0?'+':'')+chfPdf(r.dev)]);
    body.push(['','Total Gewerke '+k.mwL+' MWST',chfPdf(k.kvT),chfPdf(k.vgT),chfPdf(k.ntT),chfPdf(k.abT),chfPdf(k.progT),(k.progT-k.kvT>=0?'+':'')+chfPdf(k.progT-k.kvT)]);
    doc.autoTable({startY:y,head:[['Gewerk','Arbeit','KV','Vergeben','Nachträge','Abgerechnet','Prognose','Abweichung']],body,theme:'plain',headStyles:head,
      styles:{fontSize:8.5,cellPadding:1.6,lineColor:[220,224,220],lineWidth:{bottom:.1}},
      columnStyles:{0:{cellWidth:17},2:{halign:'right'},3:{halign:'right'},4:{halign:'right'},5:{halign:'right'},6:{halign:'right'},7:{halign:'right'}},margin:{left:L,right:W-R},
      didParseCell:d=>{if(d.section==='head'&&d.column.index>=2)d.cell.styles.halign='right';if(d.section==='body'&&d.row.index===body.length-1){d.cell.styles.fontStyle='bold';d.cell.styles.lineWidth={top:.4};d.cell.styles.lineColor=[20,20,20]}}});
    y=doc.lastAutoTable.finalY+5;doc.setFontSize(8);doc.setTextColor(110);
    doc.text(doc.splitTextToSize(`Prognose = vergebener Betrag plus KV-Betrag der nicht vergebenen Positionen (ohne Vergabe der ganze KV-Betrag) plus freigegebene Nachträge; ist mehr abgerechnet, zählt das Abgerechnete. Alle Beträge ${k.mwL} MWST.`,R-L),L,y);
    y+=9;if(y>225){doc.addPage();y=20}
    doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(8,48,41);doc.text('Gesamtkosten mit Reserve',L,y);y+=3;doc.setFont('helvetica','normal');
    const sb=[['Gewerke',chfPdf(k.kvT),chfPdf(k.progT)],[`Reserve für Unvorhergesehenes ${p.reserve??10} %`+(k.resUsed?(k.resLeft<0?` (um ${chfPdf(-k.resLeft)} überschritten)`:` (beansprucht: ${chfPdf(k.resUsed)})`):''),chfPdf(k.res),chfPdf(Math.max(k.resLeft,0))]];
    if(k.hon)sb.push([`Honorar / Bauleitung ${p.honorar} %`,chfPdf(k.hon),chfPdf(k.hon)]);
    const tk=k.tot(k.totKv),tp=k.tot(k.totProg);sb.push(['Total exkl. MWST',chfPdf(tk.ex),chfPdf(tp.ex)],[`MWST ${p.mwst??8.1} %`,chfPdf(tk.mw),chfPdf(tp.mw)],['Total inkl. MWST',chfPdf(tk.inc),chfPdf(tp.inc)]);
    doc.autoTable({startY:y,head:[['Beträge '+k.mwL+' MWST','KV','Prognose']],body:sb,theme:'plain',headStyles:head,styles:{fontSize:9,cellPadding:1.6,lineColor:[220,224,220],lineWidth:{bottom:.1}},
      columnStyles:{1:{halign:'right',cellWidth:34},2:{halign:'right',cellWidth:34}},margin:{left:L,right:W-R},
      didParseCell:d=>{if(d.section==='head'&&d.column.index>=1)d.cell.styles.halign='right';if(d.section==='body'&&(d.row.index===sb.length-1||d.row.index===sb.length-3))d.cell.styles.fontStyle='bold';if(d.section==='body'&&d.row.index===sb.length-1){d.cell.styles.lineWidth={top:.4};d.cell.styles.lineColor=[20,20,20]}}});
    y=doc.lastAutoTable.finalY;
    y+=12;if(k.nts.length){if(y>240){doc.addPage();y=20}doc.setFont('helvetica','bold');doc.setFontSize(11);doc.setTextColor(8,48,41);doc.text('Nachträge',L,y);y+=3;doc.setFont('helvetica','normal');
      const nb=[...k.nts].sort((a,b)=>(+a.nr||0)-(+b.nr||0)).map(x=>[String(x.nr??''),dch(x.datum),x.bkp||'',x.titel||'',NT_ST[x.status||'offen']||'',chfPdf(x.betrag)]);
      doc.autoTable({startY:y,head:[['Nr.','Datum','BKP','Nachtrag','Status','Betrag '+k.mwL]],body:nb,theme:'plain',headStyles:head,styles:{fontSize:8.5,cellPadding:1.6,lineColor:[220,224,220],lineWidth:{bottom:.1}},columnStyles:{0:{cellWidth:10},1:{cellWidth:20},2:{cellWidth:14},4:{cellWidth:24},5:{halign:'right',cellWidth:26}},margin:{left:L,right:W-R}})}
  }
  const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFontSize(7.5);doc.setTextColor(140);doc.text(`Seite ${i}/${n}`,L,287);doc.text('Reduo GmbH · Falkensteinstrasse 96, 9000 St. Gallen · oliver.zuercher@reduo.ch · reduo.ch',R,287,{align:'right'})}
  if(preview){PV.dl=null;showPreview(kind,doc.output('arraybuffer'));return}
  const fn=`${kind==='kv'?'KV':'Kostenstand'} ${p.nr?p.nr+' ':''}${p.name}`.replace(/[\\/:*?"<>|]/g,'-').slice(0,120)+'.pdf';
  try{await S.dl.save({filename:fn,data:doc.output('blob')});toast('PDF gespeichert')}
  catch(e){if(e.code!=='declined')toast('PDF konnte nicht gespeichert werden')}
}

