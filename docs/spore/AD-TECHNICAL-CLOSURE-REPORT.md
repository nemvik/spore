# Technické uzavření A–D po říjnových úpravách

Datum: 4. října 2026. Zadání: provést navazující práci z PROGRESS/ROADMAP, která nevyžaduje vstup uživatele. Report odděluje automatické technické důkazy od nového lidského posouzení opravené hry.

## Výsledek a rozsah

Produkční kontroly aktuální hry prošly: **51 skupin kontrol v devíti nativních browserových scénářích**, bez zaznamenaných browserových chyb, a **58 historických exportů** v přesném offline roundtripu a obnově checkpointu. Závěrečná úplná sada po poslední opravě prošla: **219 souborů / 4 820 testů**. Technická část této etapy je dokončená.

Dokumentace nyní rozlišuje hotové systémy A–D od lidského přijetí a odloženého E. Všech 79 původních akceptačních požadavků a jejich checkboxů zůstalo zachovaných. [Aktuální lidské scénáře](A-D-HUMAN-ACCEPTANCE.md) zahrnují nové ovládání, vlastní poslech, porozumění dědictví a tempo nové buňky; žádný lidský výsledek nebyl doplněn za hráče.

Souvislá nová kampaň z 27. září má vlastní [historický report](FINAL-CAMPAIGN-REPORT.md). Tato práce opakovala konkrétní scénáře na současné verzi; nepředstavuje další celou odehranou kampaň. Nová etapa, změna uloženého formátu ani rozšíření odloženého E nebyly součástí práce.

## Nalezená a opravená chyba

Nativní scénář prvního přátelství reprodukoval mezeru mezi simulací a periodickou aktualizací HUD: přijaté gesto spustilo obnovu, ale tlačítka mohla dalších až 150 ms stále ukazovat „připraveno“. Rychlé další kliknutí hra správně odmítla; dostupnost na obrazovce však slibovala opak. Pasivní diagnostika zaznamenala obnovu 1,77 s při viditelném „3 energie · připraveno“.

`src/main.ts` nyní po kroku simulace obnoví HUD ve stejném snímku, pokud se změnil signál akce nebo probíhající setkání. Běžné odpočítávání zůstává na původní periodě; nepřibyla aktualizace celého DOM v každém snímku. Regrese v `scripts/spore-controls-browser.mjs` kontroluje skutečnou připravenost i tlačítko, čte nové kolo až před kliknutím, odmítá zaměnit přerušené setkání za úspěch a po každé přijaté odpovědi okamžitě ověřuje zablokování všech čtyř akcí. Přátelství i následující nábor a přechody pak prošly.

Dále má test opožděných importů volitelnou výstupní cestu `LUMAVORA_EVIDENCE` při zachování původního výchozího chování. Popis Backspace v browserovém výsledku nyní správně říká, že soustředí kameru na domov. Nezávislé review této malé opravy a dokumentace nemělo nález.

## Ověření aktuálního sestavení

- **Úplná sada:** první běh 219 souborů / 4 820 testů prošel za 590,97 s. Závěrečný běh po opravě HUD rovněž prošel: **219 souborů / 4 820 testů za 415,89 s**. Příkaz `pnpm exec vitest run --maxWorkers=1 --testTimeout=30000`, bez souběžných browserových běhů; očekávání ani vlastní testové limity nebyly oslabeny.
- **Typecheck a build:** `pnpm build` prošel, 277 modulů. Finální JavaScript `index-DGw7C5c3.js`, CSS `index-BJ0uR_dA.css`. Známé upozornění Vite na hlavní chunk nad 500 kB zůstává (JS 1 922,58 kB, gzip 601,41 kB).
- **Uložené kampaně:** `scripts/final-campaign-save-audit.mjs` ověřil všech 58 historických exportů. Přesná rovnost parse → serialize → parse; obnova etapy, času, RNG, genomu, kmene, strojů, měst, států, civilizace, obchodu, vesmíru a historie z checkpointu; následná validace a nezměněný hash každého zdroje. Obnova probíhala jen v parsovaných kopiích.
- **Krátký klient develop-web-game:** produkční start a vstupy prošly; stav hry a snímek byly prohlédnuté. Použita dočasná kopie dodaného klienta jen s instalovaným Chrome/Metal pro místní prostředí, bez změny herní logiky.

Importní závody zaznamenávají chyby stránky; ostatní browserové harnessy sledují i chyby konzole. Všechny následující browserové scénáře byly po opravě zopakované sériově proti produkčnímu preview `http://127.0.0.1:5241/`, Chrome, běžný RAF a nativní vstupy:

| Skript | Výsledek | Ověřeno |
| --- | --- | --- |
| `spore-controls-browser.mjs` | 11/11 | Výslovný cíl, prázdné hnízdo, bezpečné klávesy, energie/dosah/obnova, skutečné přátelství a nábor, založení kmene, viditelný výběr/vztahy a placené první spojenectví s odlišným darem. |
| `final-release-browser.mjs` | 5/5 | Veřejný import dokončené linie, uložení, reload, načtení a export; zachovaný checkpoint i původní aktivní kampaň. |
| `final-import-race-browser.mjs` | 5/5 | Zrušené a opožděné importy, návrat do stejného panelu, poslední platný výběr, žádné nechtěné uložené sloty. |
| `final-audio-browser.mjs` | 6/6 | Efekty, hlavní hlasitost a mute; ukončení/odpojení tónu, ticho již naplánovaného zvuku a dostupnost akcí pauzy při 1024/1280 px. |
| `evolution-inheritance-browser.mjs --antenna` | 3/3 | Nová linie bez fixture: růst 2/4/7, objev, placená přestavba, útes, odstranění orgánu a skutečný zděděný průzkumný pulz; export/import a viditelná historie. |
| `evolution-inheritance-browser.mjs --spines` | 3/3 | Druhá nová linie stejnou cestou; skutečné odehnání predátora bez poškození po odstranění ostnů a uložené použití dědictví. |
| `evolution-later-browser.mjs` | 2/2 | Skutečná zděděná diplomacie kmene, měřený příjem regionu, obchodní dávka za 60, přerušení/vratka, doručení a nákup města. |
| `gameplay-polish-browser.mjs` | 11/11 | Menu, nativní modály/fokus/F1, výstroj, stroje, oprava a rozkazy, planeta, Q/R/V vzlet/přistání, posuvné systémy a skutečný ústup z vesmírného boje. |
| `playtest-feedback-browser.mjs` | 5/5 | Hudba, přátelství/smečka, oddělení tvorů, koordinované útoky a sprintový ústup, různé zásahy a zachované vztahy po exportu/importu. |

Hudební měření zachytilo 23 konečných tónů a 14 výšek; potvrdilo uvolnění tónů, pauzu, ztišení a pokračování. V připravené skupině pěti nepřátel útočil na hráče nejvýše jeden současně; po sprintovém ústupu měl hráč 97,72 z původních 115 zdraví. Jde o konkrétní technické scénáře, nikoli obecný závěr o obtížnosti nebo kvalitě poslechu.

## Původ důkazů a meze

Obě buněčné větve začaly veřejným tlačítkem nové hry, seed 8675309, bez vstupního save a bez zápisu živého stavu. Pozdější dědictví pokračovalo z nezměněných dříve odehraných fixtures. Ostatní browserové regrese používají buď historický export, nebo výslovně připravené a validované save scénáře, importované veřejným rozhraním. U devíti scénářů v tabulce jsou instrumentačními výjimkami řízené dokončení `File.text` pro importní závody, pasivní AudioContext pozorování a explicitní událost ztráty fokusu v příslušné regresi. Produkční čas ani stav hry se nepřepisovaly. Samostatný dodaný smoke klient používá vlastní obálky časovačů a čekání na skutečné RAF; jeho výsledek není zahrnut do uvedených 51 kontrol.

Prohlédnuté snímky zahrnují malé rozlišení 1024×640, tvorové akce, kmen s otevřenou výstrojí, stroje, loď a zvukové ovládání. Automatizace nepotvrzuje lidskou zábavnost, první pochopení, kvalitu poslechu nebo hypotézu 3–5 minut pro nového hráče. Nebyl proveden nový dlouhý soak ani Safari/mobil.

Aktivní kampaň `evidence/final-campaign/organism/active-campaign.save.json` má nadále SHA-256 `7f357263d7c2666ce0bb545c6313eee3bbb46df2ace92b106efe084f68ee8aa6`. Finální otisk 624 souborů v `src`, `tests`, `package.json` a `pnpm-lock.yaml` je `72fcc9d75726a7ae31c4a54fffeeff2303b07aae4c7d836d6dd6b216a10c78b7`.

## Evidence a další postup

Výstupy jsou oddělené v `evidence/ad-closure-20261004/`, finální browserové výsledky v podadresáři `final/`. Malé souhrny obsahují příkazy, skutečné výsledky, hashe a popis opraveného selhání. Úklid je zaznamenán v `cleanup-manifest.json` (odstraněno přibližně 29,7 MB, ponecháno přibližně 3,15 MB včetně osmi vybraných snímků); původní fixtures, aktivní kampaň a starší evidence zůstávají zachované. Trace/video byly vypnuté.

SP-007 a část SP-017 pro A–D nadále čekají na [lidské posouzení](A-D-HUMAN-ACCEPTANCE.md). Nejbližší hráčský průchod je tvor → kmen, bezpečné cílení, dostupnost akcí a poslech nové hudby; pak ostatní připravené scénáře. Nové implementační práce mají vycházet z konkrétního nálezu. Dobrodružná část SP-005/SP-017 a SP-016 zůstává odložená.

Bez commitu, pushe, nasazení či změny závislostí. Ruční migrace není potřeba; lokální produkční preview na portu 5241 zůstává dostupné.
