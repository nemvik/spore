# Kompaktní ovládání tvora a kmene · 2026-10-04

## Výsledek

- Tvor má samostatnou kartu vybraného cíle se zdravím a vztahem, čtyři akce ve spodní liště a přepínač společenského/bojového režimu. V boji zmizí nábor a zahájení setkání. Hnízda, smečka a objevy se otevírají na vyžádání.
- Dostupnost akcí i jejich provedení používají stejná pravidla: tělesná výbava, energie, obnova, probíhající akce, skutečný dosah/kontakt a překážky. Důvod je vidět před stiskem.
- Boj potřebuje výslovně vybraného tvora. Prázdné hnízdo výběr zruší a vysvětlí proč. Space používá stejné podmínky jako kousnutí; ve společenském režimu neútočí. Plošný toxin vyžaduje bojový režim a upozorňuje na zásah přátel. V přepne zpět na společenské akce před zahájením setkání.
- Průvodce Teď / Pomůže / Odemkne vychází ze skutečného postupu. Vede prvním přátelstvím, náborem, dalšími hnízdy a založením kmene, v boji vysvětluje důsledky útoku.
- Profily druhů ukazují jejich existující potravní chování, oblíbený projev, objev a skutečné parametry společníka včetně tvorů z knihovny. Sousední kmeny ukazují povahu a preference a mají rozdílné jednorázové uvítací dary: zahrada jídlo, terasa léčení, svatyně vztahy, rákos hlad, čedič opravy staveb.
- V kmenu zůstává výběr se zdravím a všech pět vztahů viditelné při procházení vybavení a podrobností. Levé tlačítko vybírá; pravé na mírumilovného souseda nabízí setkání, na nepřítele útok. Alt + pravé vždy nabízí smír. Ctrl+A vybere členy, Backspace zaměří kameru na tábor a Escape nejprve zruší výběr. Členy vrací tlačítko Ústup domů.

Rozložení a klávesové vzory vycházejí z [oficiálního ovládání Spore](https://www.spore.com/comm/tutorials/controls) a prohlédnutých snímků tvorové/kmenové fáze. Zachovány jsou zdejší pohybové klávesy, B pro režim a Tab pro vybavení/editor. Nejde o úplnou kopii všech kláves Spore.

## Ověření

- `pnpm typecheck`, `pnpm build` a `git diff --check` prošly. Build hlásí stávající upozornění na velikost hlavního JS chunku.
- Celá sada s `--maxWorkers=2 --testTimeout=20000`: 214 souborů, 4 748 testů; 4 745 prošlo. Jediná nečasová regrese byla ztracená značka „Z knihovny“; vrácena do karty cíle i hnízd. Následné ověření `npc-genome` + nového kompaktního HUD prošlo 23/23.
- Dvě zbývající selhání byly původní explicitní limity dlouhých testů historie vesmírných událostí/válek. Stejné soubory samostatně s `--maxWorkers=1` prošly 64/64 za 80,90 s, bez změny limitů či očekávání. Široký souběžný běh navíc hlásil dvě chyby časového limitu Vitest RPC `onTaskUpdate`; izolovaný běh je nehlásil. Celá sada po opravě nebyla znovu přehrána jako jeden běh.
- Nové cílené regrese ověřují dostupnost a explicitní výběr, vedení, jednorázové dary, zachování historických saveů a kompaktní prezentaci. Následné úzké testy průvodce a HUD prošly 14/14; prezentace hudby a HUD před posledním doplněním testu 13/13.
- Produkční Chrome: **11/11 skupin kontrol, žádné browser chyby**. Výběr, skutečný zásah a obnova, blokování Space/X ve společenském režimu, prázdné hnízdo, energie/dosah, skutečné přátelství/nábor, přechod G do kmene, klávesové zkratky, trvalý výběr/vztahy a placené první spojenectví se zahradou. Rozlišení 1280×800 a 1024×640; pět finálních snímků bylo otevřeno a prohlédnuto.
- Browser scénáře používají připravené, validované savey přes veřejný import a běžné vstupy s nativním RAF. Nepoužívají přepis živého stavu ani `advanceTime`. Poslední browser průchod předcházel pouze návratu značky původu z knihovny, kterou následně ověřily testy a nový build.
- Existující browser scénáře dostaly společný pomocník pro otevření nově sbalených panelů nativním kliknutím. Syntaxe upravených skriptů a pomocník v Chrome ověřeny; všech čtrnáct historických scénářů znovu přehráno nebylo.
- Nezávislé review pokrylo cílení, společná pravidla dostupnosti, přechody režimů a kmenové panely. Nalezené rozdíly ve Space/V, údajích o zdraví, přetékání panelů a textu odměny byly opraveny.

Reprodukce kompaktního browser průchodu po sestavení a spuštění preview:

```sh
pnpm build
pnpm preview --port 5241
# V dalším terminálu:
LUMAVORA_URL=http://127.0.0.1:5241 node scripts/spore-controls-browser.mjs
```

## Data, evidence a meze

Formát save se nemění. Dary se udělí při prvním novém spojenectví; historická spojenectví nepřipisují odměnu zpětně. Aktivní kampaň zůstala beze změny: SHA-256 `7f357263d7c2666ce0bb545c6313eee3bbb46df2ace92b106efe084f68ee8aa6`.

Výsledky jsou v `evidence/spore-controls-20261004/results.json`, snímky ve stejném adresáři. `cleanup-manifest.json` eviduje odstraněné dočasné fixture, duplicitní/neúspěšné snímky, pomocné kopie a surové logy; stručné výsledky logů zachovává tento report. Trace ani video nebyly pořizovány. Starší evidence a cizí rozpracované změny zachovány; po úklidu 15 GiB volného místa.

Bez nových závislostí, migrace nebo povinného ručního kroku. Bez commitu, pushe a nasazení. Neověřena celá nová kampaň, dlouhodobé vyvážení nových darů, lidská srozumitelnost, Safari ani mobilní zařízení.
