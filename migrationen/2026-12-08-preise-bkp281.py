"""Migration 08.12.2026: Preise unter BKP 281 feiner gliedern. Aufruf: python3 -I <dies> <sicherung.json>
Prüft die Zuordnung gegen eine Sicherung und gibt die Schreibvorgänge aus. Rückgängig: bkp wieder auf den alten Wert setzen."""
import json,sys
def rng(p,a,b): return [f"{p}-{i:03d}" for i in range(a,b+1)]
MAP={
 "281.0": rng("f",308,314)+rng("imp",50,72),                       # Unterlagsböden
 "281.2": rng("f",72,92)+["f-094","f-095"],                         # Vinyl, Teppich (Kunststoffe, Textilien)
 "281.6": ["f-001"]+rng("f",3,14)+["f-093","f-096","f-097","f-098","imp-081","imp-083","imp-085"],  # Plattenarbeiten Boden
 "281.7": ["imp-001","imp-002"]+rng("imp",108,113)+["imp-152"],     # Holz / Parkett
 "282.4": ["imp-082","imp-084"],                                    # Wandplatten
}
BLEIBT=rng("f",99,105)+rng("f",246,249)                             # Terrassenbeläge bleiben unter 281
d=json.load(open(sys.argv[1],encoding="utf-8")); pr=d["collections"]["prices"]
alle=[i for i,v in pr.items() if str(v.get("bkp"))=="281"]
neu={i:b for b,ids in MAP.items() for i in ids}
assert len(neu)==sum(len(v) for v in MAP.values()), "ID doppelt zugeordnet"
assert set(neu)|set(BLEIBT)==set(alle) and not set(neu)&set(BLEIBT), (set(alle)-set(neu)-set(BLEIBT), set(neu)-set(alle))
for b,ids in MAP.items():
    print(f"\n== {b}: {len(ids)}")
    for i in ids: print("  ",i,"|",pr[i].get("firma"),"|",pr[i].get("text")[:60])
ops=[{"op":"update","path":"prices/"+i,"data":{"bkp":b},"ifVersion":1} for i,b in sorted(neu.items())]
print("\nOPS",len(ops)); print(json.dumps(ops[:42],separators=(",",":"))); print(json.dumps(ops[42:],separators=(",",":")))
