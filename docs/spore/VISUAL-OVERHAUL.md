# LUMAVORA #2 · vizuální průchod

> Historický přehled prvního kola do `16d5756`. Druhé kolo upravuje také ovládání a herní odezvu: [Paměť přílivu](IMMERSION.md).

Základ: `6e721484c0cd72edd0ffee57f44e1c7aed6bb3ea`. Změny jsou v prezentaci a jejích testech. Herní pravidla, ekonomika, AI, generátor náhodných čísel, formát uložených her a přechody mezi etapami se nemění. Žádné nové externí služby, fonty ani runtime balíčky.

## Co jsme ponechali a proč

První průřez byla živá planeta z orbity. Její modrý lem a teplé protisvětlo spojují zbytek hry. Čísla jsou počty vykreslovacích volání u konkrétních dvojic, ne rozpočet celé etapy.

| Scéna | Pozorování → řešení | Před → po |
| --- | --- | ---: |
| Orbita | Plochá slupka → soumrak, proměnlivá oblačnost, odlesky vody podle původních barev biomu, směrový lem, hvězdy ze seedu | 51 → 52 |
| První buňka | Tělo splývalo s vodou → prosvětlená membrána, rytmus růstu a tmavší podloží | 183 → 183 |
| Útes | Jednolitá voda → hloubkový útlum, krátké světelné odlesky a jedna dávka paprsků | 232 → 233 |
| Souš | Tvrdé klouby a plovoucí klády → modelace povrchu, propletená hnízda sledující svah | 648 → 626¹ |
| Kmen | Výběr zanikal v terénu → směrový obrys s tmavou hranou, prapory, nasvícení osady | 1349 → 1347 |
| Stroje a město | Nejasný směr jednotky, opakované stavby → obrys podle směru, členění ulic, sdružené prvky | 626 → 627; 149 → 121 |
| Planeta | Stejnobarevné skály → vrstvy čediče, živý lem jen při dostatečném klimatu a fungující opoře | 399 → 399 |
| Klimatický nástroj a kolonie | Obtížně čitelná výška a stav dílny → projekce podle aktivního nástroje, kontakt se zemí a stavová světla | 32 → 31; 748 → 747 |
| Menu, HUD, pět dílen | Scházející nadpisy na testovacím Linuxu a překryv rady při 960 × 540 → lokální náhradní písma, tmavší panely, oddělená rada | menu 22 → 22 |

¹ Hnízdo: low, 1024 × 640, omezený pohyb. Ostatní řádky: medium, stejná uložená pozice či výchozí stav v každé dvojici. Snímky jednotlivých etap jsou v samostatné galerii označeny odlišně od společné sestavy. Drobné rozdíly v ustálení kamery a klidové animaci nejsou změnou herního stavu.

**Vyřazeno:** souvislé pruhy světla na útesu přebíjely korály. První trsy na T3 mizely ve skále, proto jsou nyní mimo její obvod. Pohyb kamery se nepřidává při boji, v low ani při omezeném pohybu. Místo objemových oblaků a řetězce postprocesů sdílí obloha a povrch procedurální mapu R8 256 × 256 s mipmapami. Low mapu ani mlhovinu nevytváří. Omezený pohyb zastaví posun počasí, dekorativní proudění a přechody rozhraní, nikoli pohyb ovládaných objektů.

## Reprodukce

Na obou revizích použijte shodný prohlížeč, rozlišení, DPR, nastavení a vstup. Na základní revizi přeneste pouze příslušné měřicí skripty; před porovnáním ověřte otisk souboru, kameru a okamžik. Spouštějte bez souběžných benchmarků.

```sh
pnpm typecheck
pnpm build
pnpm exec vitest run --minWorkers=1 --maxWorkers=2 --testTimeout=90000 tests/{planet-presentation,space-presentation,space-climate-presentation,space-atmosphere,creature-presentation,presentation,cell-optics,reef-light,society-visual,creature-land-detail,simulation,tribe-five-navigation,command-picking}.test.ts tests/*persistence*.test.ts tests/*fixture*.test.ts
node scripts/interface-browser.mjs
node scripts/visual-audit.mjs evidence/medium
QUALITY=low REDUCED=1 WIDTH=960 HEIGHT=540 node scripts/visual-audit.mjs evidence/low
node scripts/society-visual.mjs
```

`visual-audit` kompiluje do paměti s existujícím testovacím režimem a zastavenou simulací; neudává herní FPS. `society-visual` měří výběr jednotek a městskou kameru. Pro skutečný sestavený web spusťte `pnpm exec vite preview --host 127.0.0.1 --port 5328` a ve druhém terminálu `FRAMES=30 node scripts/orbit-overhaul.mjs before`. Nad sestavenou upravenou verzí opakujte s `after` a stejným výstupním adresářem. Pro živou kontrolu použijte `PRODUCTION_URL=http://127.0.0.1:5328 node scripts/production-test.mjs`.

## Ověření a limity

- TypeScript a produkční build prošly. Upozornění Vite na velký JS soubor zůstává (gzip 603,51 → 615,96 kB). 913 různých testů ve 41 souborech prošlo, včetně původních exportů, deterministiky, navigace, výběru a uvolnění zdrojů. Nejde o celou testovací sadu.
- Kontrola rozhraní ověřila klávesnici, skládání panelů, uložení a obnovu předvoleb i šest scén při 1024 × 640 a textu na 130 %. Import staré hry a všech pět dílen proběhly také v samostatném průchodu. Při 960 × 540 v low s omezením pohybu už úvodní rada nezakrývá akci u potravy.
- Produkční sestava prošla živou kontrolou pohybu, krmení, pozastavení, uložení a obnovy. Vznikly skutečné uzly Web Audio, ztišení i obnovení zvuku fungovalo. Bez chyb konzole či externích požadavků. Testovací časovač není v sestavě.
- Živá orbita, medium 1440 × 900, DPR 1, Chromium 140, SwiftShader bez fyzického GPU. Čtyři oddělené běhy A–B–B–A (A = základ, B = úprava), vždy stejný import a kamera, 10 zahřívacích a 30 měřených intervalů RAF. V součtu 60 vzorků na verzi: **4,11 → 3,17 FPS**, p50 216,7 → 300,0 ms, p95 416,7 → 500,0 ms, JS heap na konci průměrně 28,3 → 33,1 MB. Trojúhelníky 8 386 → 9 346, textury 0 → 1. V jednotlivých bězích 3,05 / 2,83 / 3,62 / 6,34 FPS. Zpomalení je riziko, ale i na nezměněném základu se výkon lišil více než dvojnásobně. V low zůstalo na orbitě 51 vykreslení a žádná nová textura.
- Průběžná měření dalších etap při souběžné zátěži jsou jen diagnostika. JS heap není paměť GPU. Na běžném GPU zbývá ověřit plynulost za pohybu u kolonie a velké osady, dlouhodobé přepínání scén, kvalitu zvuku vůči animacím a přečtení HUD v průběhu hry. Lidský playtest a hardwarové schválení čekají.
