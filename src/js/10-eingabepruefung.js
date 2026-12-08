/* ---------- Eingabeprüfung vor dem Speichern: Zahlen müssen eindeutig sein, BKP-Codes gültig ---------- */
function zahlOk(v){const s=String(v).replace(/[−–]/g,'-').replace(/[’'\s]/g,'');if(s==='')return true;
  if(!/^-?\d+([.,]\d+)?$/.test(s)&&!/^-?[.,]\d+$/.test(s))return false;
  return!/^-?[1-9]\d{0,2},\d{3}$/.test(s)}
const bkpOk=v=>/^\d{1,3}(\.\d{1,2})?$/.test(String(v).trim());
document.addEventListener('submit',ev=>{const f=ev.target;if(!f||!f.querySelectorAll)return;
  const stop=(el,msg)=>{ev.preventDefault();ev.stopImmediatePropagation();toast(msg);el.focus();if(el.select)el.select()};
  for(const el of f.querySelectorAll('input[inputmode="decimal"],input[inputmode="numeric"]'))if(!el.hidden&&!zahlOk(el.value))return stop(el,`Zahl nicht eindeutig: «${el.value}». Bitte ohne Tausenderkomma eingeben, z. B. 12000 oder 12000.50`);
  for(const el of f.querySelectorAll('input.bkpIn'))if(!el.hidden&&el.value.trim()&&!bkpOk(el.value))return stop(el,`BKP-Code «${el.value}» ist ungültig. Erwartet wird z. B. 211 oder 281.6`);
},true);
