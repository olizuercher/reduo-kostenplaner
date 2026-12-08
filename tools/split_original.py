"""Einmalig: zerlegt original/index.html in die Quelldateien unter src/. Zeilenbereiche 1-basiert, inklusive."""
import sys, pathlib
root = pathlib.Path(sys.argv[1])
lines = (root / "original/index.html").read_bytes().split(b"\n")
parts = [
 ("00-kopf.html",1,6),("styles.css",7,233),("10-seite.html",234,250),
 ("js/01-bkp-daten.js",251,309),("js/02-bkp-auswahl.js",310,346),("js/03-helfer.js",347,366),
 ("js/04-zustand.js",367,373),("js/05-berechnung.js",374,409),("js/06-gewerke.js",410,441),
 ("js/07-datenbank.js",442,476),("js/08-ansichten.js",477,768),("js/09-ereignisse.js",769,866),
 ("js/10-eingabepruefung.js",867,876),("js/11-entwuerfe.js",877,926),("js/12-rich-text.js",927,963),
 ("js/13-logo.js",964,964),("js/14-pdf-vorschau.js",965,990),("js/15-pdf.js",991,1091),
 ("js/16-ausschreibung-nachtraege.js",1092,1302),("js/17-sicherung.js",1303,1399),("js/18-start.js",1400,1401),
 ("99-ende.html",1402,len(lines)),
]
assert parts[0][1]==1 and all(parts[i][2]+1==parts[i+1][1] for i in range(len(parts)-1))
for name,a,b in parts:
    data = b"\n".join(lines[a-1:b])
    if b != len(lines): data += b"\n"
    (root/"src"/name).write_bytes(data)
(root/"src/manifest.txt").write_text("\n".join(p[0] for p in parts)+"\n")
