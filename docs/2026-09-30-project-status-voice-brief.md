# LUMAVORA — stav projektu a podklady pro voice chat

Stav k 30. září 2026. Vychází z aktuálního pracovního stromu, roadmapy, závěrečné kampaně a review z 28. září. Hodnocení zážitku níže je úsudek nad těmito důkazy, nikoli výsledek nového lidského playtestu.

## Hlavní sdělení

Máme funkčně ucelenou vývojovou verzi hry, která propojuje novou buňku s cestou až k jádru galaxie. Vlastní tělo, historie, města, loď a změněné světy tuto cestu skutečně přežijí. Největší zbývající nejistota se přesunula od „dokážeme to propojit?“ k „rozumí tomu hráč a chce to hrát dál?“.

Technický rozsah hlavního cíle je z velké části dokončený. Celý cíl ale není přijatý: lidské ověření ovládání, vizuálu, zvuku a dědictví stále čeká. Kapitán a dobrodružství byly 26. září výslovně odložené. Není potřeba je dodělat, abychom dokončili nynější cíl.

## Co dnes skutečně máme

| Oblast | Funkční výsledek |
| --- | --- |
| Buňka | Potrava, růst, objevy orgánů, přestavba těla a přechod do dalšího prostředí. Velikost a orgány mění možnosti potravy, pohybu i obrany. |
| Útes | Hloubka, dech, proudy, přenos živých kultur a ekologické vztahy. Nestačí umístit objekt: konzument musí skutečně přijít a jíst. |
| Tvor | Editor páteře, končetin, rukou, úst a povrchu; schopnosti vycházejí z těla. Hnízda, společenské i bojové akce, smečka, objevy a generace. |
| Kmen | Potomci vlastního druhu, fyzický sběr a doručení potravy, stavby a nástroje. Pět aktivních sousedů, kulturní výstroj, hudební setkání, domestikace a náčelník. |
| Civilizace | Vlastní tanky, letouny a čluny, trvalé lokality planety, města s obyvateli a ekonomikou, editor budov. Soupeřící státy, obrana a placená obnova armád. Sjednocení vojensky, obchodem nebo konverzí. |
| Terraformace | Změny klimatu a živé potravní řetězce. Funguje doma i na cizích světech; stabilita má záviset na živém systému, ne jen na zapnutém nástroji. |
| Vesmír | Vlastní loď, přímé řízení, povrch/orbita/soustava a cestování mezi soustavami. Skenování, skutečný biologický náklad, cizí biosféry, kolonie, výroba a obchod. |
| Otevřená vesmírná hra | Tři kontaktní říše, zakázky, dohody, výbava a doprovod, koupě soustavy, piráti, válka a obrana kolonií, ekologické události, relikty, červí díra a mladší společnost. |
| Jádro | Diplomatický i silový přístup. Kořen jasu má použitelný a uložený planetární účinek. Po získání odměny lze domů, znovu odletět a pokračovat. |
| Průřezové systémy | Lokální přenosné knihovny tvorů, budov, vozidel a lodí; save/import/export a checkpointy. Dědictví minulých rozhodnutí má měřitelné důsledky v dalších etapách. |

Hra zůstává singleplayer pro desktopový prohlížeč, postavený na TypeScriptu, Vite a Three.js. Herní provoz nepotřebuje účet, backend ani placené API. Grafika i zvuk vznikají procedurálně. Online katalog ani multiplayer nejsou podmínkou nynější roadmapy.

## Jaký je skutečný progres

Roadmapa eviduje 17 hlavních karet: **13 Hotovo, 2 K ověření, 1 Rozpracováno a 1 Odloženo**. Není poctivé převést to na procento hotové hry: karty nejsou stejně velké a zbývající kvalita může vyžadovat další změny.

- **A — vlastní tvor a život druhu:** funkčně dodané, včetně editoru, objevování, knihovny a buněčného začátku.
- **B — společnost a planeta:** funkčně dodané. Všechny tři civilizační cesty mají doložené dokončení.
- **C — úplný vesmírný okruh:** doložený vlastní lodí, skutečným životem, terraformací, kolonií, produkcí, prodejem a návratem.
- **D — otevřená galaxie a jádro:** funkčně dodané, včetně použité odměny a pokračování.
- **E — kapitán a dobrodružství:** odložené na samostatné rozhodnutí.

SP-007 čeká na lidské porozumění dědictví a vesmírné filozofii. SP-017 čeká na lidské přijetí prezentace, ovládání a zvuku. SP-005 zůstává rozpracované kvůli dobrodružstvím z odloženého E; potřebné knihovny pro A–D už existují.

Největší nový důkaz je souvislá kampaň z 27. září: běžná Nová linie → buňka → celý útes → vlastní tvor → pět kmenových aliancí → obchodní sjednocení → vesmír → jádro → použití odměny → návrat → další výprava → druhý návrat. Vojenská a konverzní civilizační větev byly samostatně odehrané ze stejného legitimně získaného rozdělovacího bodu.

Tuto kampaň řídila automatizace přes skutečné vstupy, s pomocí čtecí diagnostiky. Nešlo o nezkušeného člověka, který všechno odvodil z obrazu. Během průchodu se upravila nápověda a layout; konečný build následně prošel cílenými kontrolami a kompatibilitou uložené kampaně. Celá cesta se na posledním buildu znovu nehrála.

## Co se povedlo

**Návaznost etap je skutečná.** Vytvořený druh pokračuje do kmene a historie má další účinky. V nové kampani například spojenecký kmen zvýšil příjem o 20 %, obchodní civilizace snížila spotřebu terraformovacího nástroje o 20 % a vesmírné dědictví s dohodou zvýšilo cenu výrobku z 11 na 13. To je dobrý základ pro pocit „tohle je moje linie“.

**Výtvory mají praktické použití.** Editor není jen pro obrázek. Vlastní tělo používá schopnosti v terénu, zaplacené stroje pracují a létají, vlastní loď nese náklad. Přenosné knihovny umožňují zachovat výtvor mimo jednu kampaň.

**Ekologie dává hře vlastní charakter.** Organismy je potřeba skutečně získat, přepravit a udržet. Klima samo nevytvoří život. I odměna z jádra ukotví klima, ale nevytvoří za hráče biosféru. Tady vidím nejsilnější vlastní nápad vedle inspirace Spore.

**Technické ověřování má solidní základ.** Poslední zachovaný běh z 28. září má 4 641 úspěšných testů ve 206 souborech. Build a typecheck prošly, audit 58 exportů a checkpointů nezaznamenal chybu. Nezávislé review proběhlo ve třech oblastech a nalezené chyby byly opravené. Nejde o tvrzení, že hra už nemůže mít další chyby.

## Problémy a sebekritika

### 1. Počet funkcí předběhl ověření zážitku

Máme hodně technických důkazů a stále žádné přijetí sedmi připravených lidských scénářů. Automatizovaný hráč s diagnostikou umí pokračovat i tam, kde by člověk nevěděl, co dělat. Zelené testy proto nedokládají zábavnost, přirozené učení ani chuť založit další linii. To je největší dluh projektu i našeho dosavadního způsobu práce.

### 2. Tempo a opakování jsou konkrétní riziko

Obchodní kampaň obsahovala 445,5 sekundy skutečné domácí těžby na potřebný rozpočet, tedy přes sedm minut, a potom dvanáct dodávek po dvaceti kusech. Není tím prokázaná nuda; je tím ale prokázaný úsek, který potřebuje lidské posouzení. Vyšší cena, více dodávek nebo delší čekání samy nezaručují zajímavější rozhodování.

### 3. Pravidla občas potřebují vysvětlení dodatečně

Ostnatý hráč stál u zasazené pastvy a konzumenti se ho báli. Průvodce radil čekat, ale nevysvětlil jeho vlastní vliv. Teprve odstoupení umožnilo dokončení; následně se opravila rada. Podobně bylo potřeba objasnit boční sestup vedle proudu. Mechanika může být správná a přesto pro hráče působit jako rozbitá. Musíme lépe ukazovat příčinu a výsledek přímo ve světě.

### 4. Prezentace má styl, ale stále hodně textu

Při dnešním prohlédnutí zachovaných snímků tvora, města a jádra je vidět jednotná paleta a rozpoznatelné vlastní výtvory. Současně velké panely zabírají podstatnou část obrazu; město na ověřeném snímku působí řídce a mnoho pravidel se vysvětluje textem. Moje hodnocení: chceme víc živosti, výraznější reakce a více informací v terénu. To je další práce nad hráčským dojmem, nikoli důkaz chybějících herních systémů.

### 5. Otevřená galaxie má omezený obsahový rozsah

Generátor nyní obsahuje 32 soustav, jednu mapovanou planetu na soustavu a opakující se klimatické profily. Tři kontaktní říše mají definované role; oblast jádra přidává nebezpečnou mocnost. Existují různé aktivity a pokračování po cíli, ale nemáme doloženou dlouhodobou pestrost ani znovuhratelnost. „Otevřená“ dnes znamená možnost pokračovat v zachovaném světě; není to nekonečně generovaná galaxie.

### 6. Review našlo chyby i po velké zelené sadě

Plný registr 64 lokalit mohl zabránit vzniku prvních soupeřových měst a tím zablokovat civilizační postup. Opožděné dokončení importu mohlo přepnout jinou nově založenou kampaň. Nulová hlasitost neuměla umlčet již naplánované efekty. Opravilo se i přetékání tlačítek pauzy. Tyto opravy jsou úspěch review, zároveň připomínka, že běžná úspěšná cesta neodhalí všechny hranice a souběhy.

### 7. Výkon, kompatibilita a předání mají další meze

Krátké vzorky většiny scén vykázaly p95 kolem 16,7–16,8 ms, buňka 33,4 ms. Jsou to krátká měření na konkrétním hostu, nikoli garance 60 fps. Produkční JS má přibližně 1,85 MB, gzip 576 kB, a build upozorňuje na velký chunk. Safari, mobil a dlouhodobé chování konečné celé verze nejsou tímto doložené.

Aktuální rozsah je navíc z velké části v necommitnutém pracovním stromu: před tímto dokumentem 49 změněných sledovaných souborů a 231 nesledovaných položek. To je dluh předání a reprodukovatelnosti; současný stav repozitáře nelze zaměňovat za publikovanou verzi. README stále zdůrazňuje starší šestietapový konec a brief má historickou sekci nejbližší práce; pro dnešní stav má přednost tracker a poslední reporty.

## Co nás čeká a v jakém pořadí

**Schválený zbývající rozsah A–D:** lidské přijetí, vysvětlení dědictví, skutečný poslech a opravy problémů, které z toho vzejdou. Máme sedm konkrétních scénářů se vstupními savey; dohromady přibližně 40–75 minut. Prověřují první kontakt, útes, vlastního tvora, kmen, civilizaci, loď/živý svět a kolonii/jádro. Jejich dokončení uzavře technicky připravený výsledek až tehdy, když skutečně splní očekávání.

**Moje doporučené priority navíc:**

1. Začít nezkušeným hráčem v prvních deseti minutách a bez průběžného napovídání zapisovat, co pochopil a kde se zastavil.
2. Podle pozorování upravit nápovědu, kameru, ovládání a tempo. Zvlášť posoudit těžbu, opakované dodávky a okamžiky, kdy další cíl závisí na živém organismu.
3. Vizuálně a zvukově zvýraznit příčiny, reakce a změny měřítka. Ověřit poslechem, zda zvuky pomáhají a neunavují.
4. Připravit srozumitelné předání verze: sjednotit aktuální dokumentaci, bezpečně zachytit ověřený stav v Gitu a ověřit cílové prohlížeče. Commit, push a publikace mají navázat na výslovný pokyn.
5. Teprve poté rozhodovat o novém obsahovém rozsahu. Počet soustav nebo nový režim sám neřeší srozumitelnost existující hry.

**Odložená roadmapa E:** vystoupit z lodi jako kapitán vlastního druhu; výstroj a postup; nejméně tři autorské mise pro boj, sociální řešení a průzkum; editor postav, objektů, cílů, dialogů a událostí; přenos vlastních dobrodružství s potřebnými výtvory. Je to samostatné velké rozšíření, nikoli drobný poslední úkol.

## Kam tím míříme

Schválený směr je co největší podobnost se Spore v tvorbě výtvorů, návaznosti evoluce a růstu měřítka od buňky po galaxii. Naše vlastní ekologická část do toho přidává důsledky života, potravy a péče o svět.

Moje doporučení je soustředit další iteraci na tuto ambici: **hráč si vytvoří vlastní druh, jeho rozhodnutí pozná v další společnosti a nakonec tímto dědictvím mění živé světy.** Úspěch není jen dosažení jádra; je to chvíle, kdy hráč bez vysvětlování chápe, proč právě jeho druh a historie vedly k této říši, a chce zkusit jinou cestu.

## Témata pro voice chat v autě

- Které dvě nebo tři věci mají být hlavním důvodem, proč si někdo LUMAVORU zahraje: tvorba, život vlastního druhu, ekologie, nebo růst říše?
- Jak má působit prvních deset minut a jak poznáme, že hráč chce pokračovat?
- Jaké tempo chceme: krátkou ucelenou cestu, nebo delší sandbox? Kde už dnes čekání nahrazuje rozhodování?
- Kolik informací má zůstat v panelech a co musí být vidět přímo v terénu?
- Útes je obsah navíc oproti základnímu sledu z briefu. Má být povinný, kratší, nebo později volitelný? To by byla samostatná změna rozsahu.
- Kdy označíme A–D za přijaté a kdy má smysl otevřít kapitána a dobrodružství?

## Zdroje a dnešní ověření

- [Aktuální roadmapa](spore/ROADMAP.md), [brief a hranice cíle](spore/BRIEF.md).
- [Souvislá nová kampaň](spore/FINAL-CAMPAIGN-REPORT.md), [poslední nezávislé review](spore/FINAL-REVIEW-REPORT.md).
- [Sedm čekajících lidských scénářů](spore/A-D-HUMAN-ACCEPTANCE.md).
- [Zachovaný log 4 641 testů](../evidence/final-campaign/review/full-suite.log), [produkční build a velikost](../evidence/final-campaign/review/build-final.log), [audit 58 saveů](../evidence/final-campaign/review/save-audit.json).
- [Rozsah současné galaxie](../src/game/galaxy.ts), [kontaktní říše](../src/game/space-empires-content.ts).

Dnes znovu prošel `pnpm typecheck`. Ověřena existence a obsah posledních logů, zdrojové moduly, stav Gitu a shoda SHA256 aktivní kampaně s reportem (`7f357263…8ee8aa6`). Prohlédnuty tři zachované finální snímky tvora, města a jádra. Celá testová sada ani kampaň se pro tento souhrn znovu nespouštěly. Přidán pouze tento dokument; herní kód a aktivní save beze změny.
