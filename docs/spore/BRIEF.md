# LUMAVORA — další vývoj směrem ke Spore

Směr přijatý 17. září 2026. Tento brief a [tracker](ROADMAP.md) navazují na [audit implementace a Spore](../2026-09-17-spore-similarity-audit.md). Popisují další vývoj; nejsou tvrzením, že níže uvedené funkce už existují.

## Cíl a platnost

**Co největší podobnost se Spore v tvorbě vlastních výtvorů, herních smyčkách, návaznosti evoluce a růstu měřítka od buňky po galaxii.** Terraformace se má stát součástí vesmírné hry, po které pokračují kolonizace, obchod, vztahy říší, průzkum a cesta k jádru galaxie.

**Změna rozsahu na přání uživatele 26. září 2026:** hlavní cíl končí milníkem D — dosažením jádra galaxie a získáním použitelné odměny. Ověření zahrnuje souvislou kampaň od nové buňky, použití a uložení odměny i bezpečný návrat a možnost další výpravy v existující galaxii. Kapitán, dobrodružství, jejich editor a přenos (milník E / SP-016 a příslušné části SP-005/SP-017) jsou volitelné budoucí pokračování mimo aktuální cíl; nezačínat je automaticky po D. Kritéria A–D, jejich vizuál, zvuk, ovládání, kompatibilita a závěrečné ověření zůstávají součástí hlavního cíle.

Tento směr má při dalším plánování přednost před omezením na tři etapy v [původním briefu](../../GAME_BRIEF.md) a před koncem u terraformace ve [starším návrhu rozšíření](../superpowers/specs/2026-09-15-lumavora-machine-era-design.md). Starší dokumenty zůstávají záznamem dosavadního zadání a implementace. Požadavky na funkční hru, vlastní obsah, lokální provoz a ověřování zůstávají použitelné.

Referencí je **vydané Spore**, následně rozšíření Galactic Adventures. Základní sled je buňka → tvor → kmen → civilizace → vesmír. Útesová fáze LUMAVORY je existující obsah navíc; její další rozšiřování má nižší prioritu. Případné zkrácení nebo volitelnost útesu se má řešit samostatným návrhem, nikoli odstraněním během jiné práce. [Přehled původní hry](https://www.spore.com/what/spore), [Galactic Adventures](https://www.spore.com/what/ga).

## Aktuální stav a směr · 4. října 2026

Implementace A–D má doloženou [souvislou kampaň od nové buňky k jádru a pokračování](FINAL-CAMPAIGN-REPORT.md), včetně alternativních civilizačních cest. Kmenová SP-008.A–F včetně náčelníka je hotová; přenosné knihovny tvorů, budov, vozidel a lodí jsou dokončené v rozsahu uvedeném v trackeru. SP-007 a SP-017 čekají na lidské přijetí; dobrodružné části SP-005/SP-017 a SP-016 zůstávají odložené.

Lidská zpětná vazba ze 4. října vedla k [nové hudbě, rozestupům, čitelnějšímu a koordinovanému boji](PLAYTEST-FEEDBACK-REPORT.md), potom ke [kompaktnímu ovládání tvora a kmene](COMPACT-CONTROLS-REPORT.md): výslovný cíl útoku, předem viditelné podmínky akcí, vedení prvním přátelstvím/náborem a kmenem, profily druhů a odlišné spojenecké dary. [Navazující úpravy celé hry](GAMEPLAY-POLISH-REPORT.md) doplnily kontextovou nápovědu, spolehlivou klávesnici a fokus, trvalý přehled strojů a lodi a společné podmínky tlačítek i provedení akcí. Automatické regrese těchto změn nenahrazují jejich nové lidské přijetí ani poslech.

**Korekce z 30. září zůstává v platnosti:** kratší a zajímavější buněčný začátek a čitelné dědictví evoluce. Pracovní hypotéza prvního lidského průchodu buňkou je 3–5 minut; automatický průchod ji nepotvrzuje. Buňka používá růst 2/4/7 a jednu smysluplnou přestavbu, její ekologie je dobrovolná. Útes ani další etapy se nezkracují plošně. Využíváme stávající historii: výslovná buněčná adaptace → útes, skutečná hnízda tvora → kmen, skutečné městské sjednocení → kombinovaná vesmírná filozofie. Detail změny, bezpečné staré savey a meze ověření uvádí [report](EVOLUTION-OPENING-REPORT.md). Rozsah A–D zůstává, E je odložené; aktuální stav jednotlivých karet vede ROADMAP.

## Historický výchozí stav · 17. září 2026

Výchozí revize měla šest propojených etap, editor se sedmi články těla a funkčními adaptacemi, ekologii a symbiózu, kmen se třemi sousedy, editor tanků a letounů, lokální terraformaci T0–T3, ukládání a sandbox. Tehdejší rozdíl mezi implementací a cílem zachovává [audit](../2026-09-17-spore-similarity-audit.md).

Největšími tehdejšími mezerami byly volnost stavby tvora, život druhů a smečky, města se soupeřícími státy, celoplanetární měřítko a kompletní vesmír. Platným principem zůstává rozšiřovat a znovu používat existující systémy. Nová obrazovka, popisek etapy nebo větší počet úkolů samy o sobě funkční výsledek nedokládají.

## Pořadí a podmínky milníků

| Milník | Hratelný výsledek, kterým jej přijmeme | Body trackeru |
| --- | --- | --- |
| **0 — spolehlivý výchozí stav** | Vysvětlené dvě testové odchylky z auditu a opakovatelná kontrola jejich příčiny. | [SP-001](ROADMAP.md#sp-001) |
| **A — vlastní tvor a život druhu** | Hráč postaví odlišné tělo, opustí hnízdo, objeví část, vrátí se do editoru, získá přítele do smečky a může postupovat sociálně i bojem. Buněčný začátek učí růst a přestavbu; vlastní výtvor lze použít v další linii. | SP-002 až SP-006, první výstupy SP-007 a SP-017 |
| **B — společnost a planeta** | Aktivní kmenoví sousedé, kulturní výstroj, městská ekonomika a soupeřící státy. Hráč může sjednotit planetu vojensky, obchodem nebo nábožensky; využije pevninu, moře i vzduch. Minulé volby mají konkrétní následky. | SP-007 až SP-010; budovy a vozidla v SP-005; SP-017 |
| **C — první úplný vesmírný okruh** | Vlastní loď odletí z domova do cizí soustavy, získá život, upraví planetu, založí kolonii, prodá její produkci a vrátí se. Stav cizího světa přežije odlet i načtení hry. | První ucelené výstupy SP-011 až SP-013; lodě v SP-005; SP-017 |
| **D — otevřená galaxie** | Rozšiřitelná galaxie, různé říše, obchod, diplomacie i války, vybavení, mise a události vytvářejí důvod pokračovat. Lze dosáhnout jádra a hrát dál. | Dokončení SP-011 až SP-015 a vesmírného dědictví SP-007; SP-017 |
| **E — volitelné pokračování: kapitán a dobrodružství** | Mimo aktuální cíl; případný další vývoj umožní vystoupit jako člen svého druhu, dokončit různé mise, rozvíjet kapitána a vytvořit přenositelnou vlastní misi. | Odložené SP-016 a části SP-005/SP-017 pro E |

Milník C ověřuje první úplnou smyčku; neuzavírá celý vesmírný rozsah. Splnění jednoho dílčího výstupu rovněž neznamená dokončení celé karty. Stav se vede pouze v trackeru, nikoli kopírováním procent sem.

## Nejbližší práce

[Technické ověření aktuálních úprav je dokončené](AD-TECHNICAL-CLOSURE-REPORT.md): 4 820 testů, typecheck/build, 51 nativních kontrol a 58 historických uložených kampaní. Nyní navazuje lidské přijetí A–D. Původní posloupnost SP-001 → editor SP-002 → život druhu SP-003 už je doložená; není novým implementačním úkolem.

1. Provést a zaznamenat [lidské přijetí](A-D-HUMAN-ACCEPTANCE.md): nejprve aktuální tvor → kmen, bezpečný výběr a podmínky akcí, první nábor/spojenectví, čitelnost při 1024×640 a nový poslech. Dále ověřit původ a účinek dědictví SP-007 i ostatní scénáře A–D. Zpětná vazba ze 4. října je skutečný lidský vstup; nové opravy zatím nemají lidský výsledek.
2. Podle doložených problémů provést omezené opravy a znovu ověřit dotčené scénáře. SP-007 a části SP-017 pro A–D přijmout až podle výsledků. Milník E nezačínat bez samostatného pokynu; společná kritéria zahrnující E se automaticky nezaškrtávají.

## Hranice a ověření

- **Tělo, model a schopnosti mají společný zdroj dat.** Knihovna musí umožnit, aby NPC používala stejné výtvory jako hráč. Tento princip zachovat i u budov, vozidel a lodí.
- **Planeta musí mít identitu a trvalý stav nezávislý na scéně.** Rozšíření původních tří fyzických světů a pobřežních etap musí zachovat ukládání i návraty. Samotné zvýšení čísla etapy nestačí.
- **Dosavadní kampaně musí zůstat načitatelné.** Změny formátu, migrace a přechody do nových pravidel budou výslovnou součástí příslušných plánů; výchozím podkladem jsou [verzované fixtures](../../tests/fixtures/saves/README.md).
- **Vizuál, animace, zvuk a čitelnost patří do každého milníku.** Hráč má rozumět tělu, vztahům a další možnosti z běžného hraní. Vedle automatických kontrol je potřeba průchod přes skutečné UI a po větších milnících také lidský playtest.
- **Měřit zážitek, ne pouze délku a počet testů.** Sledujeme chuť vracet se do editoru, odlišnost strategií, srozumitelnost dalšího cíle a důvod pokračovat. Čekání a vyšší ceny nenahrazují nové možnosti. Zatím nestanovujeme procento podobnosti ani termín dokončení.
- **Místní knihovna před online funkcemi.** Zůstává singleplayer bez povinného backendu či placených služeb. Sdílení souborů výtvorů patří do rozsahu; online katalog a multiplayer nejsou podmínkou těchto milníků. Spore samo osazuje samostatnou hru sdílenými výtvory řízenými AI. [Oficiální FAQ](https://www.spore.com/comm/faq2).

## Jak z briefu pokračovat

[ROADMAP.md](ROADMAP.md) obsahuje všech 17 přijatých bodů, jejich návaznosti, výchozí kód, zdroje a podmínky dokončení. Pro další práci se vybere jedno ID a připraví se konkrétní implementační plán podle [postupu v trackeru](ROADMAP.md#planovani). Tento brief určuje směr; tracker eviduje práci; implementační plány určují přesné změny a ověření.
