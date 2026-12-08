# Reduo Kostenplaner – Quellcode

Artifact: «Reduo Kostenplaner», Slug 0223fcc5-ee30-44e3-9cc4-dd8cbd202172

- `original/` – veröffentlichter Stand vom 08.12.2026 (Version 1796659597-58b6), unverändert
- `src/` – derselbe Stand, in Module zerlegt (Reihenfolge in `src/manifest.txt`)
- `tools/build.py` – baut aus `src/` wieder eine einzige Seite nach `dist/`
- `test/` – Rechentests (ohne Browser)

Bauen:  `python3 tools/build.py .`
Testen: `node --test test/*.test.mjs`

Vor jeder Veröffentlichung: bauen, testen, Seite im Browser prüfen. Veröffentlicht wird `dist/`.

Veröffentlicht am 08.12.2026: Version 1796733701-32b1.
Fähigkeiten des Artifacts: assets, db, downloads, user, mcp (Microsoft 365: sharepoint_upload_file).

Browser-Test: `test/browser/browser_test.py` (Aufruf steht im Kopf der Datei). Mit einer Sicherung des Nutzers
vergleicht er zusätzlich die KV-Totale der echten Projekte. Die Sicherung gehört nicht ins Repository.

Datenänderungen stehen unter `migrationen/`.

Sicherung ins OneDrive: Ordner Reduo / Reduo GmbH / IT / Reduo-Kostenplaner (OneDrive Robin Tobler), siehe `src/js/17-sicherung.js`.
Das Hochladen aus der Seite lässt sich in der Testumgebung nicht prüfen (kein Connector).

Offen: Freigabe für weitere Nutzer (macht der Besitzer).
