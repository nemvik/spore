# Opravy po lidském herním testu · 4. října 2026

Uživatel označil průchod za víceméně funkční a popsal čtyři problémy: bzučivou hudbu, překrývající se tvory, nejasné vztahy/nábor a nečitelné souběžné útoky blokující postup. Zmínka o smečce odpovídá zejména tvorové fázi; upřesněn byl také přehled skutečného kmene. Následující ověření je automatizovaná regrese, nikoli nové lidské přijetí.

## Výsledek

- **Hudba:** čtyři nekonečné sinusové tóny nahrazuje původní osmitaktová melodie s odpovědí, rozloženými akordy, basem a jemným rytmem. Šest etap mění tóninu, tempo a rytmický doprovod. Vše vzniká lokálně přes Web Audio, bez nových závislostí a stažených nahrávek. Konečné noty se odpojují, krátké plánování nepřehrává zmeškané noty po uspání. Nastavení „Hudba“ zachovává původní uloženou hodnotu `ambience`. Pauza, samostatné efekty a vypnutí zvuku zůstávají funkční.
- **Rozestupy na souši:** volná poloha při zakládání tvorové fáze, při tvorbě obyvatel hnízda a při doplnění populace. Průběžné oddělování napraví i překryvy ze starší uložené tvorové fáze. Respektuje překážky, velikost těla a připravovaný útok/setkání; nepřesouvá hráče. Historické simulace bez života druhu a vodní etapy zachovávají dosavadní pravidla a přesné regresní otisky.
- **Férovost:** obránci hnízd a divocí lovci sdílejí jednu přípravu/útok na hráče s následnou pauzou. Obránci hlídají místní území; ústup za jeho hranici ruší i připravený útok. Staré souběžné přípravy se při hraní bezpečně normalizují. Síla vlastního těla a anatomická dostupnost akcí zůstávají.
- **Čitelnost souboje:** pevný obvod skutečného místa zásahu, postupná výplň, spojnice k útočníkovi a přípravná/úderná póza. Vlastní kousnutí, úder, výpad a plivnutí mají odlišné efekty a zvuky; ztráta zdraví vytváří krátkou odezvu. Omezení pohybu zachovává výstrahy. Hlášky jsou mimo střed souboje.
- **Vztahy a nábor:** známá hnízda ukazují současný postoj a číslo vztahu, historický výsledek jen jako „✓ Zapsáno“. Tlačítko R vysvětluje přátelství, kapacitu, dosah, překážku i již přijatého člena. Volně žijící tvor není nabízen jako člen smečky, ale jeho původní společenské setkání V zůstává možné. Kmen odděluje spojenecké sousedy od náboru vlastních potomků.

## Ověření

- Produkční build a typecheck prošly; známé upozornění na velikost hlavního JS chunku zůstává.
- Celá sada Vitest: **210 souborů, 4 703 testů, vše prošlo** (`--maxWorkers=2 --testTimeout=30000`, 259,81 s).
- Nové jednotkové regrese pokrývají shluk pěti tvorů, vznik/populaci, koordinaci útoků, ústup, pokračování uloženého boje, současné vztahy, podmínky náboru, konečnou hudbu a renderovací efekty. Původních 18 × 600 kroků přesných simulačních otisků prošlo bez přepisování očekávání.
- [Browser regrese](../../scripts/playtest-feedback-browser.mjs): připravené savey importované běžným UI, skutečné klávesy/kliknutí a běžné RAF, bez zápisu živého stavu nebo řízení herních hodin. Přátelství → nábor → následování; ovladače při 1024×640 a 1280×640; hudební noty/pauza/hlasitost; pět překrývajících se tvorů → rozestupy → sprintový ústup; úder/plivnutí a export/import. **5 skupin kontrol, 0 browser chyb.** Při kritickém scénáři nejvýše jeden aktivní útok na hráče, zdraví **115 → 97,72** po souboji a ústupu; nejmenší vzdálenost středů sledovaných tvorů přibližně **1,5 m**. Jde o konkrétní připravený scénář, nikoli záruku přežití bez reakce v každé situaci.
- Pasivní kontrola hudby zaznamenala 23 konečných not a 14 různých frekvencí za krátký úsek. Je to důkaz melodického plánování a životnosti zdrojů, nikoli poslechové hodnocení.
- Samostatná browser kontrola kousnutí a výpadu potvrdila viditelný stav akce a skutečný úbytek zdraví cíle. Spolu s hlavním během byly ověřeny všechny čtyři druhy útoku. Finální snímky výstrahy, zásahu, projektilu a obou doplňkových akcí byly prohlédnuty.
- Existující audio/browser regrese: **6 kontrol, 0 chyb** — vypnuté efekty, odpojení dohraného zvuku, ztlumení již naplánovaného zvuku během pauzy, hlavní hlasitost, mute a sedm ovladačů pauzy při malé šířce. Ovladač nyní izoluje efekty vypnutím hudby a čeká na dokončení konkrétního efektu.
- Skutečný kmenový save, běžný import a výběr člena při 1024×640: přehled **1 přátelský / 3 neutrální / 1 nepřátelský** soused, aktuální vztah 30 a vysvětlení náboru za 12 jídla. Tři kontroly a vizuální prohlídka prošly bez browser chyb či překryvu panelu a povelů.
- Skillový klient `develop-web-game` odehrál krátký pohyb a krmení nové linie. Použita dočasná kopie klienta s jedinou změnou: výběr instalovaného Chrome. Snímek byl prohlédnut.
- Offline audit **58 uložených exportů**, etapy 0–5: přesný parse/serialize a obnova checkpointu na kopiích, **0 chyb**. Původní aktivní kampaň zůstává SHA256 `7f357263d7c2666ce0bb545c6313eee3bbb46df2ace92b106efe084f68ee8aa6`.
- Nezávislé čtení herní simulace i renderovací integrace neodhalilo zbývající blokující nález. Kontrola zachovala úmyslné společenské setkání s divokým příslušníkem známého druhu.

Mezikroky browser ovladače odhalily jeho vlastní chybné předpoklady: chybějící čekání na první herní tick a překreslení UI, čtení okamžité hodnoty místo naplánované frekvence Web Audio, neexistující diagnostickou větev `journey` a porovnání vztahu před dopadem projektilu se stavem po dopadu. Ovladač byl opraven; neúspěšné pokusy se nevydávají za zelené. Vizuální kontrola vedla ke skutečné opravě překryvu panelu/mapy a hlášek/souboje.

## Předání a meze

Spustit `pnpm build` a `pnpm preview --port 5234`, případně obnovit již běžící lokální náhled. Hudba má vlastní posuvník v pauze. Není vyžadovaná nová kampaň pro opravy existující tvorové fáze. Nový lidský poslech, subjektivní tempo a zábavnost zůstávají na opětovném vyzkoušení. Celá A–D kampaň se pro tuto změnu znovu nehrála.

Artefakty tohoto běhu jsou pouze v `evidence/playtest-20261004/`; aktivní kampaň a nesouvisející pracovní soubory jsou zachované. Úklid odstranil 15 vlastních dočasných souborů (4 275 596 B), včetně generovaných saveů, starých selhání ovladače a duplicitních snímků. Záznam je v `cleanup-manifest.json`; zbývá přibližně 3,4 MiB výsledků a finálních snímků. Trace adresář neexistuje, žádná videa ani trace nevznikla. Po úklidu je volných 20 GiB. Finální diff-check prošel. Bez commitu, pushnutí nebo publikace.
