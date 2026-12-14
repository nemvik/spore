# LUMAVORA · Paměť přílivu

Druhé kolo nad prvním návrhem PR #3 (`16d5756`). Tentokrát měníme i ovládání a herní odezvu, nejen vzhled. Žádné nové závislosti, vzdálené služby ani stažené herní podklady. Všechny efekty vznikají v samotné hře.

## Co vyzkoušet

- **Nová linie, semínko 481516.** Vlevo čti stav těla, vpravo aktuální cíl. Klikni na květ před tvorem: doplave k němu a jednou kousne. Směrovými klávesami řízení hned převezmeš. Klávesnicí stačí WASD a mezerník. Když po soustu ještě dobíhá krátká prodleva, blízká odemčená schránka si pamatuje jeden stisk T. Při vzdálení povel zanikne.
- **Další generace.** U hnízda stiskni Tab, zaplať za objevenou část a potvrď tělo. Otevřený odtok uvidíš ve světě; vstupuje se klávesou G až na místě. Na útesu hlídej výšku pomocí Q/C. Směr úkolu se přepočítává vůči kameře.
- **Souš a editor.** U souseda zahaj společenské setkání klávesou V, 1–4 odpovídají. V čisté sérii přidá správná odpověď v okně 2,25 až necelé 4 sekundy od předešlé +0,75 bodu. Mimo okno zůstává běžná odměna. V editoru vyzkoušej paletu, vrať změnu a porovnej schopnosti s výchozím tělem.
- **Kmen a stroje.** Shift + 1–4 založí skupinu pro aktuální hru. Číslem ji vybereš, zopakováním výběru zaměříš kameru. I projde nečinné jednotky, Shift + I je vybere všechny. Přes Shift + pravé tlačítko myši řaď další cíle a sleduj jednotlivé úseky trasy.
- **Obnova planety.** 0 ukazuje ke školce, 1–3 k oblastem. Dvojitá šipka sleduje povrch a směr, není to výpočet průchodné trasy ani potvrzení dosahu nástroje.
- **Let.** Podrž B pro návrat k majáku. Uvolnění B nebo ruční řízení vedení přeruší. Žádný teleport ani automatické přistání. Na orbitě si zkus ustoupit ze střetu: kamera drží obě lodě a oblouky ukazují stav soupeře a nabíjení.

## Ověření a limity

- `pnpm build` zahrnuje TypeScript. Build prošel s dosavadním upozorněním Vite na velikost balíčku. Cílená sada: 517 testů ve 41 souborech, nikoli celý repozitář.
- Chromium: spuštění bez vývojových časovačů, WASD, krmení, pozastavení, Web Audio, uložení, předvolby, načtení po obnově stránky a návrat k majáku. Rozhraní: 1024 × 640, text 130 %, panely a klávesové ovládání. Zvlášť jsme ověřili přepnutí kompasu 0 → 3 → 1 a odstup panelu od doku.

- Při semínku 481516 vedl test skutečnými vstupy novou linii až na útes (krok 1422), pokračoval do 60 s simulace a ověřil uložení a načtení. **Pozdější etapy se testovaly z připravených pozic**, ne jedním dohraným tažením. Odlišná cesta odemkla toxin místo ostnů; cíl ukazoval správnou schránku.
- V odděleném prohlížeči zůstaly při otevření produkčního sestavení, obnově stránky a založení nové linie tři staré položky lokálního úložiště (v2, v3 a nečitelná) po bajtech stejné. Přibyl jeden nový záznam. Nejde o garanci kompatibility starých kampaní.
- U 12 dvojic 1280 × 720, střední kvalita, odpovídají výchozí pozice, krok simulace a vstupy. Změny rámování jsou záměrné. Vykreslovací volání: menu 22 → 7, buňka 183 → 133, útes 233 → 198, souš 597 → 401, kmen 1469 → 1440, stroje 695 → 667, město 121 → 103, obnova 399 → 396, orbita 52 → 50, střet 63 → 66. Nejde o měření FPS ani záruku menší geometrie. Zejména hustý kmen a vegetace potřebují zkoušku na skutečné grafice.
- Orbita v produkčním sestavení, 1440 × 900, DPR 1, střední kvalita, Chromium / SwiftShader. Stejná uložená pozice, poloha kamery, bod pohledu a loď; nově komponovaná planeta. A–B–B–A po 30 intervalech snímků po zahřátí: 2,79 → 8,07 → 7,56 → 6,55 FPS. Souhrn A → B: 3,91 → 7,81 FPS, medián 233,4 → 116,7 ms, p95 416,5 → 183,4 ms. Softwarové vykreslení a rozptyl základu neumožňují tvrdit, že se stejnou měrou zrychlí hra na grafické kartě. Dvě orientační hodnoty JS haldy byly vyšší (29,4–37,3 → 53,5–56,8 MB); nejsou důkazem úniku paměti ani měřením VRAM.
- Před sloučením zkontrolovat na skutečném desktopovém GPU: delší let a návrat, hustý kmen a převýšení v souši; zkusit low, medium, high, omezený pohyb i zvětšené písmo. Ověřit 1 % nejpomalejších snímků, chování při opakovaných přechodech mezi kapitolami a růst paměti. Hra je stále navržena pro klávesnici a myš.

## Jak kontrolu zopakovat

Po instalaci závislostí přes `pnpm install --frozen-lockfile` a s dostupným Chromium pro Playwright:

```sh
pnpm typecheck
pnpm build
# Bash, včetně rozbalení složených závorek:
pnpm exec vitest run --minWorkers=1 --maxWorkers=2 --testTimeout=90000 --hookTimeout=90000 tests/{camera*,cell-*,command-picking,creature-{action*,body,coast,compact-presentation,editor,guidance,land-detail,presentation,preview,stage*,terrain},fleet-presentation,foraging,habitat,input-clock,interactions,interface-objective,planet-presentation,reef-{body-presentation,body-ui,canopy-presentation,light},settlement,society-orders,space-atmosphere,space-climate-presentation,space-combat,space-combat-presentation,space-presentation,space,tidal-portrait,tribe-compact-presentation,tribe-five-navigation}.test.ts
node scripts/lineage-storage-browser.mjs
node scripts/playable-audit.mjs
node scripts/interface-browser.mjs
SCENES=cell,reef,orbit,battle node scripts/visual-audit.mjs
```

První dva prohlížečové testy používají vlastní server (produkční náhled, respektive vývojový simulovaný čas). Pro `node scripts/production-test.mjs` spusť ve druhém terminálu `pnpm exec vite preview --host 127.0.0.1 --port 4173`. Pro let pak použij `LUMAVORA_URL=http://127.0.0.1:4173 node scripts/space-beacon-browser.mjs`. Parametry pro vlastní cestu k prohlížeči jsou v jednotlivých skriptech.
