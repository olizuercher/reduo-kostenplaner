/* ---------- Zustand ---------- */
const S={db:null,dl:null,ready:{projects:false,positions:false,offers:false,invoices:false,prices:false,tags:false,changes:false},err:null,
  projects:[],positions:[],offers:[],invoices:[],prices:[],tags:[],changes:[],tagNew:false,cur:lsGet('kv.cur'),tab:lsGet('kv.tab')||'kv',edit:{kv:null,of:null,iv:null,pr:null,nt:null,lb:null},newMode:false,stale:false,prQ:''};

function cur(){return S.projects.find(p=>p.id===S.cur)||null}
function rows(coll){return S[coll].filter(r=>r.pid===S.cur)}

