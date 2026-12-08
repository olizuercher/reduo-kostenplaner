# Reduo Kostenplaner – Quellcode

Artifact: «Reduo Kostenplaner», Slug 0223fcc5-ee30-44e3-9cc4-dd8cbd202172

- `original/` – veröffentlichter Stand vom 08.12.2026 (Version 1796659597-58b6), unverändert
- `src/` – derselbe Stand, in Module zerlegt (Reihenfolge in `src/manifest.txt`)
- `tools/build.py` – baut aus `src/` wieder eine einzige Seite nach `dist/`
- `test/` – Rechentests (ohne Browser)

Bauen:  `python3 tools/build.py .`
Testen: `node --test test/*.test.mjs`

Vor jeder Veröffentlichung: bauen, testen, Seite im Browser prüfen. Veröffentlicht wird `dist/`.

Veröffentlicht am 08.12.2026: Version 1796722799-a0a0 (Befunde 1–6, Rundung, Risiken 8–10, Bauleitung pro Projekt, Preisvorschläge).
Offen: Preisbibliothek feiner nach BKP gliedern (Datenänderung), gezieltes Neuzeichnen statt ganzer Seite, Freigabe für weitere Nutzer.
