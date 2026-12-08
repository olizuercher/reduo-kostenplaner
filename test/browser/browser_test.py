"""Browser-Test des Reduo Kostenplaners in der Artifact-Ansicht (leere Testdatenbank).

Aufruf (Pfade liefert das Einrichten der Vorschau-Umgebung):
  KP_COMMAND=… KP_SHELL=… KP_RUNTIME=… KP_WORK=… python3 -I - < test/browser/browser_test.py
Optional: KP_SICHERUNG=/pfad/sicherung.json spielt eine echte Sicherung ein und vergleicht die KV-Totale mit
KP_ERWARTET='{"<projekt-id>":"366\\'195.25", …}'. Die Sicherung gehört nicht ins Repository.
Ausgabe: JSON mit "ok", "fehler" (Liste), "konsole" (Fehler der Seite). Rückgabewert 1 bei Fehlern."""
import json, os, re, subprocess, sys, tempfile, traceback, struct, zlib
from playwright.sync_api import sync_playwright, TimeoutError as WaitTimeout
E = os.environ
SOURCE = E.get("KP_DIST", "/home/claude/kostenplaner/dist")
os.environ.setdefault("NO_PROXY", "127.0.0.1,localhost"); os.environ.pop("NODE_OPTIONS", None)
out = tempfile.mkdtemp(prefix="kp-", dir=E["KP_WORK"])
def png(path, w, h, rgb):
    raw = b"".join(b"\x00" + bytes(rgb) * w for _ in range(h)); ch = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    open(path, "wb").write(b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw)) + ch(b"IEND", b""))
FOTO, DOK = out + "/foto.png", out + "/dokument.png"; png(FOTO, 320, 240, (180, 120, 60)); png(DOK, 300, 400, (240, 240, 240))
fehler, konsole = [], []
def pruefe(name, ist, soll):
    if ist != soll: fehler.append(f"{name}: erwartet {soll!r}, ist {ist!r}")
serve = subprocess.Popen([E["KP_COMMAND"], "serve", os.path.abspath(SOURCE), "--shell-dir", E["KP_SHELL"], "--runtime-dir", E["KP_RUNTIME"], "--quiet", "--caps", "db,downloads,user,assets"], stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True)
try:
    ready = json.loads(serve.stdout.readline())
    with sync_playwright() as pw:
        page = pw.chromium.connect_over_cdp(ready["cdp"]).contexts[0].new_page()
        page.on("console", lambda m: m.type == "error" and not m.text.startswith("Unrecognized Content-Security-Policy") and "fonts.frame" not in (m.location.get("url") or "") and konsole.append(m.text[:300]))
        page.on("pageerror", lambda e: konsole.append("uncaught: " + str(e)[:400]))
        page.goto(ready["shellUrl"])
        try: page.wait_for_function("() => (window.__frameEmulator?.diag()?.marks ?? []).some(m => m.ev === 'ready')", timeout=15000)
        except WaitTimeout: pass
        a = next(f for f in page.frames if f.url.startswith(ready["contentOrigin"] + "/_f/")); page.wait_for_timeout(1500)
        w = lambda ms=700: page.wait_for_timeout(ms)
        tab = lambda t: (a.locator(f'[data-tab="{t}"]').click(), w(300))
        txt = lambda sel: re.sub(r"\s+", " ", a.locator(sel).first.inner_text(timeout=4000))
        toast = lambda: a.locator("#toast").inner_text()
        zahl = lambda i: re.findall(r"[\d']+\.\d\d", txt(".kpis"))[i]
        def datei(knopf, pfad, warten=2500):
            with page.expect_file_chooser(timeout=8000) as fc: a.locator(knopf).first.click()
            fc.value.set_files(pfad); w(warten)
        def pos(bkp, text, ep):
            a.locator("#kvBkp").fill(bkp); a.locator("#kvText").fill(text); a.locator("#kvEp").fill(ep); a.locator("#kvText").press("Enter"); w(600)
        def schritt(name, fn):
            try: fn()
            except Exception as e:
                fehler.append(f"{name}: {type(e).__name__}: {str(e)[:200]}"); page.screenshot(path=f"{out}/fehler-{len(fehler)}.png")
        # 1 Projekt, Positionen, Formular leert sich
        def s1():
            a.locator("#newProj").click(); a.locator("#pdName").fill("Testprojekt"); a.locator("#pdNr").fill("T-1"); a.locator("#fNew button[type=submit]").click(); w()
            pos("211", "Wanddurchbruch", "2500"); pos("251", "Badapparate", "21000"); pos("254", "Sanitärleitungen", "25000")
            pruefe("KV inkl. MWST", zahl(0), "57'671.35"); pruefe("Formular leer", a.evaluate("() => kvBkp.value + kvText.value + kvEp.value"), "")
        schritt("KV erfassen", s1)
        # 2 Neuzeichnen behält Getipptes, Fokus und Cursor
        def s2():
            a.locator("#kvNote").click(); a.locator("#kvNote").type("Zeile mit Cursor"); a.evaluate("() => { kvNote.setSelectionRange(5,5); render(); render() }")
            pruefe("Neuzeichnen", a.evaluate("() => [document.activeElement.id, kvNote.value, kvNote.selectionStart]"), ["kvNote", "Zeile mit Cursor", 5]); a.locator("#kvNote").fill("")
        schritt("Neuzeichnen", s2)
        # 3 Offerte, Beleg, Teilvergabe, Bearbeiten behält Beleg und Abdeckung
        def s3():
            tab("of"); a.locator("#ofGw").select_option("25"); a.locator("#ofFirma").fill("Sanitär Muster AG"); a.locator("#ofBrutto").fill("20000"); a.locator("#fOf button[type=submit]").click(); w()
            datei('[data-a="beleg"]', DOK); a.locator('[data-a="of-award"]').click(); w(900); a.locator(".dkCk").nth(1).uncheck(); w(900)
            pruefe("Prognose nach Teilvergabe", zahl(-1), "47'500.00")
            a.locator('[data-a="of-edit"]').click(); w(400); a.locator("#ofBrutto").fill("19000"); a.locator("#fOf button[type=submit]").click(); w(900)
            pruefe("Prognose nach Bearbeiten (Abdeckung bleibt)", zahl(-1), "46'500.00"); pruefe("Beleg bleibt", a.locator(".ntdoc a").count(), 1)
        schritt("Offerte", s3)
        # 4 Rechnung, Zahlungsstand
        def s4():
            tab("kk"); a.locator("#ivGw").select_option("25"); a.locator("#ivFirma").fill("sanitär muster ag"); a.locator("#ivBetrag").fill("5000"); a.locator("#fIv button[type=submit]").click(); w()
            z = re.sub(r"\s+", " ", a.locator("h3:has-text('Zahlungsstand') + .tw").inner_text())
            pruefe("Zahlungsstand", "Sanitär Muster AG 19'000.00 5'000.00 14'000.00" in z, True)
            pruefe("Kostenkontrolle Sanitär", "25'000.00 KV noch nicht vergeben" in txt(".panel table tr:has-text('Sanitäranlagen')"), True)
        schritt("Rechnung", s4)
        # 5 Nachtrag mit Foto, PDF, Unterschrift
        def s5():
            tab("na"); a.locator("#ntGw").select_option("211"); a.locator("#ntBetrag").fill("800"); a.locator("#ntTitel").fill("Zusätzlicher Sturz"); datei('[data-a="nt-foto-add"]', FOTO)
            pruefe("Titel bleibt beim Foto", a.evaluate("() => ntTitel.value"), "Zusätzlicher Sturz"); a.locator("#fNt button[type=submit]").click(); w(900)
            a.locator('[data-a="nt-prev"]').click(); w(5000); pruefe("Nachtrag-PDF Seiten", a.locator(".pvpage").count(), 2); a.locator('[data-a="prev-close"]').click(); w(300)
            datei('[data-a="nt-sign"]', DOK, 3000); pruefe("Nachtrag freigegeben", "Freigegeben exkl. 800.00" in txt(".ntsum"), True)
        schritt("Nachtrag", s5)
        # 6 PDFs
        def s6():
            tab("kv"); a.locator('[data-a="prev-kv"]').click(); w(4500); pruefe("KV-PDF", a.locator(".pvpage").count() >= 1, True)
            a.locator('.pvtabs [data-a="prev-kk"]').click(); w(3500); pruefe("Kostenstand-PDF", a.locator(".pvpage").count() >= 1, True); a.locator('[data-a="prev-close"]').click(); w(300)
            tab("as"); a.locator('[data-a="lb-prev"][data-code="__all"]').click(); w(5000); pruefe("Leistungsbeschrieb-PDF Seiten", a.locator(".pvpage").count(), 2); a.locator('[data-a="prev-close"]').click(); w(300)
        schritt("PDFs", s6)
        # 7 Excel-Import der Preise, Vorschlag
        def s7():
            tab("pr"); a.locator("details.imp summary").click(); a.locator("#prImp").fill("BKP\tBeschrieb\tEinheit\tPreis\n282\tWandplatten\tm2\t135\n281\tTeuer\tm2\t1.250,50"); a.locator('[data-a="pr-import"]').click(); w(1500)
            pruefe("Import: abgewiesene Zeile bleibt", a.locator("#prImp").input_value(), "281\tTeuer\tm2\t1.250,50"); pruefe("Import offen", a.evaluate("() => document.querySelector('details.imp').open"), True)
        schritt("Import", s7)
        # 8 MWST-Rückfrage, Variante, Projektliste, Archiv, Löschen
        def s8():
            tab("kv"); a.locator('[data-a="bk-snooze"]').click() if a.locator('[data-a="bk-snooze"]').count() else None
            a.locator("#inklCk").click(); w(300); pruefe("MWST 1. Klick ändert nichts", a.locator("#inklCk").is_checked(), False); a.locator("#inklCk").click(); w(800); pruefe("MWST 2. Klick", a.locator("#inklCk").is_checked(), True)
            a.locator("#inklCk").click(); w(300); a.locator("#inklCk").click(); w(800)
            tab("pd"); a.locator('[data-a="dup-proj"]').click(); w(2500)
            pruefe("Variante", [a.locator("tr.pos").count(), a.locator(".banner.err").count()], [3, 0])
            pruefe("Projektliste", [x.replace(" ", "_") for x in a.locator("#projSelect option").all_inner_texts()], ["T-1 · Testprojekt", "__↳ T-1-V · Testprojekt – Variante"])
            tab("pd"); a.locator('[data-a="arch-proj"]').click(); w(900); a.locator("#projSelect").select_option(index=0); w(600)
            pruefe("Archiv ausgeblendet", a.locator("#projSelect option").all_inner_texts(), ["T-1 · Testprojekt", "Archiv anzeigen (1)"])
            a.locator("#projSelect").select_option("__archiv"); w(600); a.locator("#projSelect").select_option(index=1); w(600); tab("pd")
            a.locator('[data-a="del-proj"]').click(); w(300); a.locator('[data-a="del-proj"]').click(); w(2500)
            pruefe("nach Löschen gewählt", a.locator(".phead h1").inner_text(timeout=4000), "Testprojekt")
        schritt("Projekte", s8)
        # 9 Handy-Breite: KV-Tabelle ohne seitliches Scrollen
        def s9():
            tab("kv"); page.set_viewport_size({"width": 390, "height": 800}); w(800)
            pruefe("Handy: Tabelle passt", a.evaluate("() => document.querySelector('table.kvt').offsetWidth <= document.querySelector('.tw').clientWidth + 1"), True); page.set_viewport_size({"width": 1200, "height": 800}); w(500)
        schritt("Handy", s9)
        # 10 Echte Sicherung einspielen und Totale vergleichen
        if E.get("KP_SICHERUNG"):
            def s10():
                tab("bk"); datei('[data-a="bk-pick"]', E["KP_SICHERUNG"], 1500); a.locator('[data-a="bk-restore"]').click(); w(300); a.locator('[data-a="bk-restore"]').click()
                a.locator('[data-a="bk-pick"]').wait_for(timeout=180000); w(1500)
                for pid, soll in json.loads(E.get("KP_ERWARTET", "{}")).items():
                    if a.locator(f'#projSelect option[value="{pid}"]').count() == 0: a.locator("#projSelect").select_option("__archiv"); w(500)
                    a.locator("#projSelect").select_option(pid); w(600); pruefe("KV " + pid, zahl(0), soll)
            schritt("Sicherung", s10)
    print(json.dumps({"ok": not fehler and not konsole, "fehler": fehler, "konsole": konsole[:20], "bilder": out}, ensure_ascii=False, indent=1))
except Exception:
    print(json.dumps({"ok": False, "fehler": ["Abbruch: " + traceback.format_exc()[-800:]]}, ensure_ascii=False)); fehler.append("x")
finally:
    serve.terminate(); serve.wait(timeout=10)
sys.exit(1 if fehler or konsole else 0)
