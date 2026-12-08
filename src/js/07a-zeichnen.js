/* ---------- Gezieltes Neuzeichnen ---------- */
/* paint(el,html) gleicht den Inhalt von el an das neue HTML an, statt ihn zu ersetzen: Unveränderte Elemente bleiben
   dieselben. Darum behalten Eingabefelder den Fokus, aufgeklappte Bereiche bleiben offen und nichts flackert.
   Elemente mit id oder data-pid werden wiedererkannt, auch wenn sie die Reihenfolge wechseln; alle anderen der Reihe nach.
   Kinder eines Elements mit data-keep verwaltet ein anderer Teil des Codes (z. B. die Preistabelle). */
function paint(el,html){const t=document.createElement(el.tagName);t.innerHTML=html;morphKids(el,t)}
const morphKey=n=>n.nodeType===1?(n.id||n.getAttribute('data-pid')||null):null;
function inDraftForm(el){const f=el.closest&&el.closest('form');return!!(f&&typeof DRAFT_FORMS!=='undefined'&&DRAFT_FORMS[f.id])}
function morphEl(a,b){
  for(const{name,value}of[...b.attributes])if(a.getAttribute(name)!==value)a.setAttribute(name,value);
  for(const{name}of[...a.attributes])if(!b.hasAttribute(name)&&!(name==='open'&&a.tagName==='DETAILS'))a.removeAttribute(name);
  const tag=a.tagName;
  /* Ein Feld, in dem gerade getippt wird, behält seinen Inhalt. In den Formularen mit Entwurfssicherung setzt applyDrafts
     das Getippte wieder ein; dort gilt der gespeicherte Stand, damit ein Formular nach dem Speichern leer wird. */
  const keep=a===document.activeElement&&!inDraftForm(a);
  if(tag==='INPUT'){
    if(a.type==='checkbox'||a.type==='radio'){const c=b.hasAttribute('checked');if(a.checked!==c)a.checked=c}
    else if(!keep&&a.type!=='file'){const v=b.getAttribute('value')||'';if(a.value!==v)a.value=v}
    return}
  if(tag==='TEXTAREA'){const v=b.textContent;if(a.defaultValue!==v)a.defaultValue=v;if(!keep&&a.value!==v)a.value=v;return}
  if(b.hasAttribute('data-keep'))return;
  morphKids(a,b);
  if(tag==='SELECT'&&!keep){const o=[...a.options].find(x=>x.defaultSelected)||a.options[0];const v=o?o.value:'';if(a.value!==v)a.value=v}}
function morphKids(a,b){
  const keyed=new Map();for(let c=a.firstChild;c;c=c.nextSibling){const k=morphKey(c);if(k&&!keyed.has(k))keyed.set(k,c)}
  let ref=a.firstChild;
  for(const n of[...b.childNodes]){
    const k=morphKey(n);let m=null;
    if(k){m=keyed.get(k)||null;if(m&&m.nodeName!==n.nodeName)m=null;if(m)keyed.delete(k)}
    else if(ref&&!morphKey(ref)&&ref.nodeType===n.nodeType&&ref.nodeName===n.nodeName)m=ref;
    if(!m){a.insertBefore(n,ref);continue}
    if(m===ref)ref=ref.nextSibling;else a.insertBefore(m,ref);
    if(n.nodeType===1)morphEl(m,n);else if(m.nodeValue!==n.nodeValue)m.nodeValue=n.nodeValue}
  while(ref){const nx=ref.nextSibling;a.removeChild(ref);ref=nx}}
