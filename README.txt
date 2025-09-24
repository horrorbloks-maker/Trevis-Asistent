Trevis Asistent — detekce objektů + Wikipedie
==========================================

Jak používat:
1) Rozbal tento ZIP.
2) Nahraj soubory na GitHub Pages nebo spusť lokální server:
   - Python: python -m http.server 8000
   - Poté otevři http://localhost:8000

3) Na stránce stiskni "Spustit kameru (zadní)" a povol přístup ke kameře.
4) Model se načte (může chvíli trvat). Jakmile model běží, kolem rozpoznaných objektů se objeví modré rámečky.
5) Klikni do modrého rámečku — zobrazí se panel s informacemi z Wikipedie (nejdřív česká, pak anglická).
6) Pokud Wikipedie nic nenajde, bude nabídnut odkaz na Google search.

Omezení:
- Model COCO-SSD rozpoznává základní objekty (ne specializované věci).
- Přesnost závisí na kvalitě obrazu a modelu.
