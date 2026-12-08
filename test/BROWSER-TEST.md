# Browser-Test

Seit dem 08.12.2026 läuft der Ablauf als Skript: `test/browser/browser_test.py`.
Die Liste unten beschreibt, was von Hand geprüft wurde, bevor es das Skript gab.


Die gebaute Seite `dist/` wird in der Artifact-Ansicht gestartet (leere Testdatenbank, keine echten Daten).
Ablauf, Stand 08.12.2026 ohne Fehler durchgelaufen:

1. Seite startet, keine Konsolenfehler
2. Neues Projekt anlegen (Name, Nr.)
3. Drei KV-Positionen erfassen (BKP 211, 251, 254) – Kennzahl «KV inkl. MWST» = 57'671.35
4. Alle Register öffnen: Ausschreibung, Offertvergleich, Nachträge, Kostenkontrolle, Preisbibliothek, Projektdaten, Sicherung
5. PDF-Vorschau KV und Kostenstand öffnen und schliessen

6. Offerte erfassen und vergeben, Teilvergabe über «Diese Vergabe deckt ab» – Prognose 47'500.00
7. Kostenkontrolle zeigt «+ 25'000.00 KV noch nicht vergeben»
8. Nachtrag erfassen und löschen, Kasten zeigt «Prognose Gesamtkosten inkl. MWST»
9. Excel-Import: Zeile mit «1.250,50» bleibt im Feld stehen, zwei Preise werden importiert
10. Erinnerung an die Sicherung erscheint mit Positionen und lässt sich für heute wegklicken
11. MWST-Häkchen: erster Klick ändert nichts und zeigt die Rückfrage, zweiter Klick stellt um (57'671.35 -> 53'350.00)
12. Variante kopieren und Projekt aus Vorlage: alle Positionen da, kein Hinweis «unvollständig»
13. Rechnung erfassen – Kostenkontrolle zeigt Abgerechnet und Offen
14. Nachtrag mit Foto erfassen, PDF-Vorschau hat 2 Seiten (mit Fotodokumentation)
15. Unterschrift ablegen – Nachtrag wird freigegeben und zählt in der Prognose
16. Leistungsbeschriebe «alle Gewerke» als PDF-Vorschau (eine Seite pro Gewerk)
17. Preisvorschlag erscheint beim Tippen des BKP
18. Sicherung (JSON): Datei wird erzeugt, die Plattform fragt nach dem Speichern
19. Wiederherstellen: eine echte Sicherung in die leere Testdatenbank einspielen (639 Datensätze)
20. Totale der echten Projekte stimmen mit der Rechnung ohne Browser überein
    (Gossauerstrasse 366'195.25, V2 266'118.85, V3 209'311.00, Flawil 76'275.10, Beispiel 36'646.75; Stand 08.12.2026)
21. Neuzeichnen: getippter Text, Fokus und Cursor bleiben; aufgeklappter Excel-Import und Suche bleiben
22. Formulare sind nach dem Speichern leer; nach dem Löschen eines Projekts ist das nächste gewählt
23. KV-PDF Flawil und Leistungsbeschriebe V3 (25 Seiten) werden erzeugt; Register hell und dunkel angesehen

Für 19 bis 23 braucht es eine Sicherung des Nutzers; sie gehört nicht ins Repository.

Noch nicht abgedeckt: Excel-Export, fehlgeschlagenes Löschen, unterbrochenes Kopieren, Ziehen mit der Maus.
