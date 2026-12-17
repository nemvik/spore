# LUMAVORA

**Změň své tělo. Změň způsob života. Sleduj, jak se tím mění svět.**

LUMAVORA je evoluční hra pro jednoho hráče v desktopovém prohlížeči. Začínáš jako buňka ve 2D pohledu shora. Mezi útesy poznáš hloubku a na souši se ti otevře plný 3D svět. Během šesti etap dovedeš svou linii až k samostatně žijící planetě. Genom určuje podobu organismu, pohyb, potravu, obranu i symbiózu. Zdědí ho i členové kmene, kteří založí osadu, postaví stroje a vydají se obnovit klima.

Hra běží lokálně bez účtu, backendu, placených API a runtime CDN. Grafika i zvuk vznikají procedurálně ze zdrojového kódu. Původ obsahu a licence knihoven uvádí [ASSET_CREDITS.md](ASSET_CREDITS.md).

**Další vývoj směrem ke Spore:** [aktuální brief](docs/spore/BRIEF.md), [tracker 17 bodů a jejich dokončení](docs/spore/ROADMAP.md) a [audit současné implementace](docs/2026-09-17-spore-similarity-audit.md). Nový směr pokračuje za terraformaci do vesmíru a dobrodružství; níže je popsaný dosavadní hratelný rozsah.

## Spuštění

Použij Node.js 22.12 nebo novější a pnpm 11.24.0, uvedený v `package.json`. Z kořene repozitáře:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Otevři lokální adresu vypsanou Vite, obvykle [http://127.0.0.1:5173](http://127.0.0.1:5173). Instalace závislostí potřebuje připojení k registru; běžné hraní po načtení lokálních souborů externí služby nepotřebuje. Zvuk začne po interakci s rozhraním.

Produkční statický build a jeho lokální náhled:

```sh
pnpm build
pnpm preview
```

Build vznikne v `dist/`. Hru servíruj přes HTTP; neotvírej `index.html` pomocí `file://`. Tyto příkazy nic nepublikují.

## První kroky v mikrosvětě

Mikrosvět sleduješ kolmo shora. Buňka plave v jedné rovině a **W** míří k hornímu okraji obrazovky. Uprostřed najdi popisek **Tvoje buňka**. Plav ke **zlatému kroužku** pomocí kláves zvýrazněných dole. S růstem buňky se pohled plynule oddaluje. K cíli mimo záběr tě navede šipka.

Až bude jídlo na dosah, podrž **mezerník**. Můžeš také kliknout na blízkou potravu, buňka k ní sama doplave a jednou se nají. Po dvou soustech tě průvodce dovede ke schránce (**T**) a do kolébky (**Tab**). Klávesu **T** můžeš stisknout už při dojídání. V editoru přidej zvýrazněnou část a potvrď generaci. Po celkem sedmi soustech můžeš do útesů severním odtokem (**G**).

Volba **Celé rozhraní** zobrazí mapu, statistiky a všechny akce. Tlačítkem **Průvodce** se vrátíš k jednomu kroku. Prohlížeč si volbu pamatuje. Průvodce pokračuje podle stavu uložené linie. V útesu najdeš u úkolu směr i potřebnou klávesu, na pobřeží tě značka dovede k sousedům. Klávesové zkratky fungují v obou režimech. **F1** otevře nápovědu.

## Z vody na souš

Na útesu se kamera nakloní. Když plaveš pomocí **WASD** ke značce, tvor se přizpůsobuje hloubce cíle. Stále ho ovlivňují proudy, překážky a zásoba kyslíku. Ručně můžeš kdykoli vystoupat přes **Q** nebo se ponořit přes **C**. V pauze lze asistenci vypnout a otáčet kamerou. Závod v proudech má vlastní ovládání. Na souši se otevře plný 3D pohled s volnou kamerou.

Po úspěšném průchodu branou se uloží nová etapa. Vír tě vezme do útesů a přes hladinu uvidíš první kroky svého tvora na břehu. Krátké záběry provázejí i založení kmene, přechod ke strojům a terraformaci, první město a první vzlet. Čas ve světě během záběru stojí. Tlačítko **Přeskočit**, **Esc**, **Enter** nebo **mezerník** tě ihned vrátí k ovládání. Při omezení pohybu uvidíš jen krátké prolnutí.

## Proudy předků

- **K** drž pro cestu k aktuálnímu cíli. Klávesu pusť nebo se pohni vlastním směrem a převezmeš řízení. **L** a **Shift + L** mění cíl, za posledním se značka skryje. Dostupné cíle se mění od útesu přes pobřeží až po obnovu planety, terénní průzkum a výpravy nad cizím povrchem. Samotné vedení nic neutrácí. Na cizí planetě vyber organismus kliknutím v krajině. **E** v dosahu zaplatí sken za 1 energii. Panel **Život a náklad** ukáže, u kolika přítomných druhů máš prozkoumaného jedince. Kliknutím na druh ve výčtu se k němu vrátíš.
- **Na útesu** vezmi kulturu pomocí **T**, klávesou **L** můžeš vybrat druhou oporu. Pod baldachýnem ukáže průvodce minerální krustu. Odstraň ji mezerníkem a zachyť uvolněnou řasu. Po výsadbě nech plachtovci prostor. Pokud hladový lovec hlídá nový porost, můžeš mu v dosahu nabídnout **B** vlastní sousto za 22 energie. Potřebuješ ještě 10 do rezervy. Hlad se lovci sníží až po skutečném jídle. Klávesou **L** zvolíš ústup bez placení.
- **Na pobřeží** dojdi k sousedovi a pozdrav ho přes **V**. Při odpovědi sleduj jeho gesto. Souhra v jantarovém úseku po správné odpovědi přidává rytmický bonus. Čas na reakci se v pauze neposouvá.
- **P** nabídne od druhého sousta závod deseti branami. Čas běží od průchodu první bránou. **K** v závodě natočí pohled na další bránu. Průlet středem poskytne silnější zrychlení. Dědictví tykadel zvětší střed, dědictví ostnů prodlouží jeho účinek. **P** jízdu opustí. Svět mezitím běží včetně spotřeby dechu. Prohlížeč uchová až 32 rekordů a nejvýše osm stop. Při dalším kole vidíš rozdíl mezičasů proti vlastnímu rekordu. **L** skryje nebo ukáže fialovou stopu. Při omezeném pohybu zůstanou jen mezičasy.
- **P** při vedení kmene a flotily zastaví čas pro plánování. Pravým klikem zadej povel a se **Shiftem** další do fronty. **Shift + klik** člena přidá nebo odebere. **R** mění sestavu pro další přesun. **L** jednorázově rozdělí práci volným jednotkám. **Z** odebere poslední čekající rozkaz vybraným jednotkám a zachová právě vykonávaný. **P** nechá čas znovu běžet.
- Podrž **U** nebo tlačítko **4×** při sběru, stavbě, přesunu nebo čekání na příjem z pramenů. Zrychlení končí při uvolnění, dalším povelu nebo nebezpečí. Lze zrychlit i cestu s už zaplaceným nákladem do regionu. Před dalším nákupem se obnoví běžná rychlost.
- Na planetě průvodce vybere další krok podle získaných druhů, nástrojů flotily a stavu půdy. **0–3** přepne na vlastní cíl. Vzorky, pozvání do školky i osídlení vždy potvrzuješ sám.
- **N** otevře mapu planety. Tažením ji posuň, kolečkem přibliž bod pod kurzorem. Klikni na místo, číslo města nebo jeho kartu pod mapou. Výběr cíle a vstup jsou dvě různé akce. K cestě přes moře potřebuješ člun a pobřežní cíl.
- **Na výpravě** přiveď tvora přes **K** ke každému ze tří stanovišť a změř je přes **E**. Pokud máš vlastní pramen a dost jantaru, průvodce nabídne polohu náměstí. **L** přepne návrh. Můžeš také dojít na vlastní místo. Polohu radnice uvidíš před založením za 60 jantaru.
- **P** ve vlastním městě mimo střet zastaví čas pro plánování. Zkontroluj návrh parcely a cenu, případně je změň v nabídce **Stavět**. Potvrzením se cena odečte okamžitě. Před akcí uvidíš, jak se změní výhled pokladny, jídla, práce a nálady. Dalším stiskem **P** spustíš čas. Nové hospodářství potřebuje počáteční převod 80 jantaru z domova. Při správném pořadí stačí na obydlí, pěstírnu, dílnu, čtyři obyvatele i první údržbu.
- **Na návštěvě cizího města** můžeš porovnat obchodní nabídku a minimální náklady na obřady. Po výběru obřadů drž **K** k místu setkání. Přečti si námitku a zvol odpověď. Každý pokus stojí 20 jantaru z domova. Na závěr potvrď převzetí na náměstí.
- **Po stabilizaci planety** tě **K** dovede do domácí dílny. Tam vyber návrh lodi a před stavbou zkontroluj cenu. Vzlétej pomocí **Q**, měřítko změň přes **R** a **V**. Držením **B** se vrátíš k majáku.
- **M** v lodi otevře hvězdnou mapu. Klikni na hvězdu nebo zvol cíl v seznamu. Mapa ukáže nejlevnější známou trasu podle spotřeby energie. Soustavy jsou na schématu od sebe odsazené pro čitelnost. Každý skok platíš zvlášť. Nový výběr cesty ani zrušení plánu nic nestojí. Cíl se přepočítá po každém skoku a platí do načtení hry.
- **Na cizí planetě** prozkoumej označený relikt nebo si vyber konkrétního živočicha či rostlinu. **K** tě přiblíží, **E** zaplatí sken. V soustavě 5 můžeš objevit zkratku a v soustavě 20 získat poznatky pro mladší společnost. Po přijetí Kořene jasu čeká v Srdci světla otisk tvé linie.
- **O** otevře fotoaparát. V éře kmene a strojů si předem vyber člena, vozidlo nebo skupinu pro detailní portrét. Tažením zvol záběr, kolečkem měň zvětšení, **Esc** vrátí původní pohled. Terénní album v nabídce má devět míst pro různé etapy a výpravy. Snímky lze stáhnout samostatně nebo společně v jednom JPEG. Jsou v IndexedDB tohoto prohlížeče odděleně od exportu hry. Při zablokovaném ukládání je stáhni ještě před zavřením stránky.

[Podněty od hráčů, návrh a ověření](docs/spore/ANCESTRAL-CURRENTS.md)

## Cesta linie

| Etapa | Prostředí a úkol |
| --- | --- |
| **Mikrosvět** | Najez se a použij objevenou část v nové generaci. Můžeš také rozdělit pastvu zahrady, zachytit kolonii ve víru a přenést soumrakovou kulturu do odtoku. |
| **Útesy a mělčiny** | Zajisti bezpečnou pastvu mezi korály, uvolni baldachýn a vyber horní či chráněnou boční oporu. Boční živá pastva částečně čistí hluboký přítok, horní vytváří výstupní proud. Otevřený filtr chrání před plynem za cenu rychlosti a energie; vzdušné tělo nese vlastní dech, ale nechrání kulturu. Výška, kryty a vztlak mění vhodnou trasu. Pro souš potřebuješ vzdušné komory a končetiny. |
| **Pobřeží a souš** | Přílivové sady, Jantarové terasy a Zahrada posledního deště. Hlídej vláhu a dokonči obnovu, potravní řetězec nebo symbiotickou migraci. |
| **Kmen** | Řiď potomky a zděděné symbionty, dopravuj potravu, stav chýše a dílny, vybav čtyři nástroje a sjednoť tři sousední osady. |
| **Stroje** | Sestav vlastní tanky a letouny, zajisti jantar a obnovou, bojem nebo diplomacií ovládni tři regiony. |
| **Terraformace** | Přímo řiď pracovní stroje, uprav teplotu a vláhu a založ tři skutečně živé potravní řetězce. Planeta musí udržet T3 i po vypnutí nástrojů. |

Nová chuť, poznané místo a skutečná změna ekologického vztahu přinášejí DNA jednou. Další jídlo udržuje tělo a partnery, ale nezvyšuje nekonečně evoluční rozpočet. V plném rozhraní ukazuje panel vpravo konkrétní další krok, tlačítko, směr a vzdálenost k cíli i podmínku dokončení. Zlatý kroužek na mapě označuje aktuální cíl. Deník nabízí příběh a alternativní postupy. U prvního porostu T nejprve prozkoumá místo, další T odebere kulturu a T u kořenového kruhu ji zasadí; běžné sousto ani samotná výsadba automaticky nedokončí návštěvu závojníka.

V mikrosvětě a útesu po vytvoření obyvatelného výstupu vyhledej severní proud označený na kompasu a použij **G**. Genom, symbionti a historie linie pokračují do další etapy. Úplný průchod všemi šesti etapami od normální Nové linie po planetární finále byl ověřen běžnými vstupy bez importu či zrychlení času: **15 min 59,35 s simulace**, pět generací, 92 jídel a žádný lov. Šlo o asistované hraní se znalostí pravidel, nikoli první lidský playtest. Návrhových 20–30 minut na etapu ani starších 45–90 minut tím není doloženo. [Aktuální report](BENCHMARK_REPORT.md) odděluje skutečný průchod, připravené scénáře a poslední izolované opravy. Historická v14 zůstává [reprodukovatelnou baseline](evidence/reef-body/v14-baseline/README.md); [srovnání v14–v15c](evidence/reef-body/REEF_COMPARISON.md) zachycuje dřívější útesové varianty.

Na souši u kolébky otevře **Tab → Upravit kostru** editor páteře, kloubových končetin, rukou, chodidel, úst a povrchu. Změny mají společný genom, cenu a schopnosti; oddělená **Zkouška** ukáže chůzi, skok, kousnutí a hlas či gesto před potvrzením. **Q** skáče a **V** komunikuje. Undo/redo zachová celou konstrukci; zrušení převodu ponechá starý genom. [Ovládání a kompatibilita](docs/body-editor/README.md#sp-002-konstrukce-suchozemského-tvora-genom-v2), [ověření SP-002](docs/spore/SP-002-REPORT.md).

Nové linie mají na souši také **Život druhu (SP-003)**: vlastní hnízdo a čtyři sousední druhy. **V** zahájí setkání, **1–4** odpovídá zpěvem, tancem, okouzlením nebo pózou; zvýrazněný projev ukazuje, co soused očekává. **B** přepíná na kousnutí, výpad, úder a plivnutí. Dostupnost vychází z úst, nohou, rukou, smyslů a toxinové žlázy skutečného těla. Kliknutí na obyvatele nebo řádek známého hnízda vybere cíl; prázdné hnízdo starý výběr zruší. Útok potřebuje výslovný výběr, mezerník v bojovém režimu používá stejná pravidla jako kousnutí. Vždy vidíš zdraví cíle a důvod nedostupné akce (tělo, energie, obnova, dosah, překážka). V přepne zpět na přátelství, Esc nejprve zruší výběr. Toxin X je plošný útok i na přátele a vyžaduje bojový režim. Hnízda a objevy jsou ve výsuvných přehledech; krátké Teď / Pomůže / Odemkne provází náborem i založením kmene.

**R** u přátelského obyvatele hnízda nabere skutečného člena smečky. Každé poprvé vyřešené hnízdo přidá inteligenci, 12 DNA a místo pro společníka (nejvýše tři); příběh lze dokončit přátelstvím, poražením obránců nebo smíšeně. Po třech výsledcích se vrať domů a stiskni **G**. Společníci následují s kolizemi, pomáhají při setkáních, jedí dostupnou potravu a mohou zahynout. Obránci před úderem označí místo zásahu kruhem: uhni během přípravy. Poškozený vztah lze u hnízda napravit darem za 25 energie; prázdné hnízdo tím získá nové obyvatele. Odměna za už vyřešený druh se neopakuje. Staré ekologické cesty zůstávají v deníku.

Přehled hnízd ukazuje současný vztah; značka **✓ Zapsáno** označuje již získanou inteligenci. Náborové tlačítko vysvětluje kapacitu, vzdálenost i překážky. Zelený kosočtverec označuje přátelského obyvatele, modrý člena vlastní smečky a oranžový trojúhelník nepřítele. Na souši se těla tvorů rozestupují i po načtení překrývající se pozice. Obránci a divocí lovci střídají přípravu útoku na hráče; celý obvod zásahu zůstává vidět. **Shift + pohyb** umožňuje ustoupit mimo jejich území.

Tato pravidla dostane **Nová linie**; dřívější uložené kampaně zachovají původní průběh. Historie vztahů pokračuje do kmene, ale aktivní smečka zůstane na pobřeží. Podrobnosti a meze ověření uvádí [report SP-003](docs/spore/SP-003-REPORT.md).

V nové útesové linii drž **Mezerník** nebo tlačítko krmení pro otevření filtru; puštěním jej zavřeš a získáš zpět rychlost. V kolébce použij **Tab** a v editoru porovnej dech, pohyb a spotřebu skutečně sestaveného těla. Starší uložené linie zůstávají na svých původních pravidlech; novou smyčku má nově založená linie.

V baldachýnu může jedlou vazbu spást vhodný orgán, nebo divoký štítojem přivedený detritem či minerály. Po otevření zachytíš stoupající mateřskou řasu. Novou pastvu musí skutečně ochutnat plachtovec v bezpečí; samotná výsadba ji nedokončí.

Ukazatel **Zásoba dechu** je procento kyslíku uloženého v těle. Text pod ním vysvětluje, zda se doplňuje nebo ubývá a proč. **Q** tě zvedá k hladině, kde doplníš dech; žábry pomáhají v čiré vodě, plyn průduchů dýchání zhoršuje. Dech doplňuje také kolébka při dostatku energie a zasazená útesová řasa. Při 0 % ztrácíš zdraví.

Na terase stromy oddělují krytou západní cestu od otevřené východní strany. Detrit přesměruje žrouty; nektar přiláká i původní zvonkonoše. Korunoplaz si pamatuje místo, kde osobně snědl maso, a vrací se k němu. Pozdější průvod může využít vodu a kryt, které jsi zachoval, nebo obejít vzniklé loviště.

Na souši existují tři řešení:

- **Obnova krajiny:** přenes kultury sadů a teras, odveď žrouty a umožni původním konzumentům první bezpečnou hostinu. Potom založ poslední kulturu u svatyně.
- **Obnova potravního řetězce:** cíleně reguluj přemnožené žrouty v obou nikách a přenes poslední kulturu. Nabídnutá potrava může zapojit i místního lovce.
- **Symbiotická migrace:** přenes kulturu do severního útočiště se dvěma sytými, loajálními partnery a rosným zásobníkem. Tato cesta chrání nový domov a ponechá zbytek krajiny suchu.

Každé řešení potřebuje také skutečný příchod divokého prachokřídlíka na novou pastvu. Výhra nastane automaticky, když jsou zároveň živé požadované opory nebo připravená symbiotická linie. Světlo poslední kultury ho přitahuje; po zasazení musí dojít k porostu a najíst se. Stín zastavuje vysychání, živé prameny hojí a zásobník se sytým recyklačním partnerem sdílí tvou vodu s blízkými nosiči. Sprint může průvod ztratit, čelist zblízka plaší a toxin poškodí i nosiče. Sytý recyklační partner uklidňuje nosiče i při příchodu k právě zasazenému domovu; skutečný zásah toxinovým pulzem je stále zažene. Maso pro lovce připrav před cestou: E položí celý nesený vzorek. Pokud nezůstal žádný divoký nosič, T u jižní matky s nesenou poslední kulturou probudí klidové spory.

Žrout může skutečným jídlem ukousnout živý oddenek z přeneseného kořene. Při dalším jídle dál než 8 m od místa okusu zasadí malý vodní výhonek. Potravou tak lze přemístit omezenou část vody; původní kořen zůstane oslabený. Lov nosiče ztratí nesenou tkáň a další okus může výhonek zničit. Malá opora pomáhá cestou, sama nenahrazuje obnovený pramen pro závěr.

Naučené vztahy a DNA zůstávají i po zničení porostu, ale voda vyžaduje živé kořeny nebo skutečně uvolněný mateřský zdroj s původními konzumenty. Noví hladoví žrouti mohou oporu znovu ohrozit. Opětovné zasazení domova potřebuje nový příchod spor; neudělí podruhé DNA.

Starší uložené linie si ponechávají původní pravidla včetně kvót a ceny reprodukce; jejich průběh se nepřepisuje.

Vysychání skutečně posouvá pobřeží, snižuje vláhu pramenů, dostupnost potravy a vitalitu rostlin. Obnovené prameny udrží zelené oázy. Úspěšný lov invazních druhů stabilizuje vodní režim; migrace vytvoří vlhkou svatyni, zatímco okolní krajina dále vysychá.

Po dokončení lze prohlédnout historii linie, pokračovat v sandboxu nebo začít novou linii s jiným seedem.

### Kmen, stroje a terraformace

Po pobřežním vítězství zvol **Založit kmen**. Potomci zdědí tělo a jídelníček; každý původní symbiont se stane samostatným členem. Vyber jednotky klikem nebo rámečkem a pravým klikem jim zadej přesun, sběr, stavbu či návštěvu souseda. Shift při kliknutí přidá nebo odebere člena výběru. Se Shiftem a pravým tlačítkem připojíš další rozkaz do fronty. Náhled stavby ukáže cenu a místo. Teprve kliknutím na přípustné místo stavbu zaplatíš. WASD posouvá kameru, pravý tah ji otáčí, kolečko přibližuje a **H** vrátí pohled domů. **Tab** zaměří výstroj, **T** používá schopnost zděděnou z pobřežního závěru.

Potravu je nutné dopravit do tábora. Chýše zvýší kapacitu až na 12 členů, dokončené dílny odemknou koš, oštěp, buben a měch. Se všemi třemi sousedy se lze spojit nebo je porazit. Tělo už nelze měnit a oštěp nedovolí filtrační linii získávat potravu lovem. Zánik posledního člena nabídne obnovu checkpointu.

Po sjednocení kmene otevři éru **Strojů**. Stejný editor skládá trup, kabinu, pohon a pracovní modul; velikost a výbava ovlivňují cenu, rychlost, odolnost a výkon skutečně vyrobeného stroje. Zaplať návrh jantarem, zabírej prameny a rozšiř flotilu nejvýše na osm strojů. Pozemní stroj zabírá prameny; letoun překoná skalní prstenec vysoké kotliny. U dílny můžeš vybraný stroj vyřadit, získat zpět 35 % ceny a uvolnit místo ve flotile; poslední živý stroj zůstává. Zděděná cesta určuje obnovu půdy, boj nebo zásobovanou diplomacii. Ovládání výběru a rozkazů navazuje na kmen.

Pro **terraformaci** udrž tři domácí regiony, aspoň dva prameny a funkční vozidlo. V kampani se sjednocením měst ještě připoj všechna soupeřova města. Aspoň jedno vlastní město musí mít obyvatele, zapnutá obydlí, pěstírnu a dílnu. Odehraj financovaný cyklus s produkcí, příjmem a bez hladu. Další cyklus musí podle předpovědi splnit totéž a skončit bez ztráty. Uzavři obchodní kontrakty, dokonči výpady i plavby a vrať se do domácí dílny.

Při obnově planety ovládej vybraný stroj klávesami **WASD**, **V** jej přepíná, **Mezerník** zapíná nástroj a **M** planetární přehled. Vrt doplňuje vláhu; rozsévač ochlazuje a rozptyluje vodu. Výroba dalších pracovních strojů a vyřazení s částečnou návratností jantaru jsou dostupné poblíž domovské dílny.

Katalog si pamatuje skutečně odebrané kultury, krmení, lov a symbiózu z dřívějších etap. Pouhé spatření druh nepřidá. Chybějící život lze obnovit ve školce a fyzicky nakrmit nebo odebrat přes **T**. Každá ze tří lokalit potřebuje dvě různé živé kultury, dva druhy býložravců a lovce. Kořeny vytvářejí potravu, býložravci ji spotřebovávají a živí lovce; hlad nebo ztráta kořenů ruší klimatickou oporu. Finále nastane, když se T3 udrží se všemi řetězci a vypnutými nástroji. Následuje historie linie a otevřený sandbox.

Uložené hry používají kořenovou verzi **3**; aktivní kmen, stroje a planeta mají vlastní řezy v2. Pozice verzí 1/2 zachovávají původní pravidla a do nové etapy vstupují pouze výslovnou volbou. Historický prázdný v1 náhled dovolí návrat na pobřeží nebo založení skutečného kmene; aktivní osadu nelze tímto návratem zahodit. Multiplayer je mimo rozsah.

Podrobné provedení a doložené meze jsou v [plánu rozšíření](docs/superpowers/plans/2026-09-15-lumavora-machine-era-roadmap.md) a [ověřovacím reportu](BENCHMARK_REPORT.md). Návrhová délka ani zábavnost nejsou odvozeny z počtu automatických testů.

## Ovládání

Následující tabulka platí pro první tři etapy; ovládání kmene, strojů a planety je popsané výše a v jejich nápovědě.

| Vstup | Akce |
| --- | --- |
| **WASD / šipky** | Pohyb organismu |
| **Q / C** | Ruční stoupání a klesání na útesu |
| **Shift** | Sprint se zvýšenou spotřebou energie |
| **Mezerník** | Krmení; s dravou čelistí také útok |
| **Levé tlačítko myši** | Vybrat konkrétní potravu či tvora pro mezerník; kliknutí do prázdna vrátí výběr nejbližšího cíle |
| **R** | Navázání vztahu s blízkým kompatibilním partnerem |
| **T** | Prozkoumání matky, převzetí kultury či běžného sousta, zasazení kultury u kořenového kruhu; vyživení zárodku po místním vyhynutí |
| **E** | Položení nesené potravy 2 m za tělem; světlý pupen ukazuje skutečné místo |
| **X** | Aktivní toxinový nebo sonarový pulz podle vybavení |
| **Tab** | Editor těla v blízkosti kolébky linie |
| **F6** | Přepnutí mezi světem a bočními panely; uvnitř panelů prochází Tab, mezerník nebo Enter rozbaluje |
| **G** | Přechod u proudu; na souši vysvětlení podmínek závěru, který nastane po jejich splnění |
| **J** | Deník, niky a druhy |
| **Esc** | Pauza |
| **F** | Celá obrazovka |
| **Pravé tlačítko myši + tažení** | Otáčení kamery na souši a při vypnuté asistenci na útesu, otáčení tvora v editoru |
| **Kolečko myši** | Přiblížení a oddálení |

Nedaleký mateřský porost má vlastní malý popisek ve světě. T se u něj objeví jako připravené až při skutečném dosahu; mimo něj může T vzít obyčejnou potravu. Neúspěšné sázení výslovně oznámí, že vzorek stále neseš. Vybraný cíl myší platí pro mezerník; samostatná řádka T ukazuje aktuální péči.

Boční panely sbalíš kliknutím na jejich záhlaví. Hlavní cíl ukazuje nejbližší krok; úplné podmínky buněčné a útesové fáze jsou pod **Podrobnosti**. Tvorové vedení zůstává viditelné. Pauza nabízí **Velikost textu** 100, 115 nebo 130 %. Velikost i sbalení panelů si prohlížeč pamatuje napříč liniemi a načtením hry.

Pauza zpřístupňuje nastavení kvality, citlivosti kamery, asistence v útesu, omezení pohybu, celkové hlasitosti, hudby, efektů a vypnutí zvuku. Hudba má původní melodii, akordový doprovod, bas a jemný rytmus; podle etapy mění tempo a aranžmá. Vzniká lokálně přes Web Audio a při pauze se zastaví. Primárním ovládáním je klávesnice a myš; responzivní rozhraní samo o sobě nedokládá podporu telefonu.

## Editor a první adaptace

V dílně tvora na kartě **Povrch** můžeš vyzkoušet kombinace odstínů, vzoru a povrchu tlačítkem **Promíchat barvy a vzor**. Stojí 0 DNA. Během prohlížení zůstanou madla skrytá a tažení otáčí pohledem. Volby **Zpět** a **Znovu** procházejí i změny vzhledu.

Začni sběrem řas či detritu, vrať se do centrální kolébky a stiskni **Tab**. Kliknutí na adaptaci v levé paletě přidá část do náhledu. Část vybereš přímo na 3D těle nebo jejím štítkem. Posuvníky mění délku a šířku těla, polohu části podél osy, úhel a velikost; symetrie přidává odpovídající protějšek. Část lze odstranit a úpravy vracet i opakovat pomocí Zpět/Znovu.

[Srovnání pěti těl a ověření](docs/body-editor/README.md).

**Vlastní silueta** nabízí sedm článků od ocasu k hlavě. Klikni přímo na povrch 3D těla nebo na číslo článku. Zlatý pás a číslo označí právě upravovanou oblast i během animace; pravým tažením model otočíš. Samostatně uprav jeho šířku, výšku a ohyb nahoru či dolů. Předvolby Hruška, Ploché a Oblouk jsou výchozí tvary pro další ruční úpravy; Původní obnoví základní profil. Orgány a oči sledují povrch, proporce ovlivňují hmotnost, spotřebu, pohyb a průchodnost. Funguje Zpět/Znovu, zrušení, potvrzení i export/import. Staré uložené linie zachovávají původní tělo, dokud je neupravíš.

Před potvrzením uvidíš výsledné parametry, dostupnou potravu, cenu a případné konstrukční chyby. **Naučená DNA tvoří rozpočet celého těla, který můžeš v kolébce volně přerozdělovat.** Odstranění části uvolní její místo v tomto rozpočtu, nepřidá nové poznání. Velikost a symetrie ovlivňují cenu i výkon. Barva, vzor a jméno jsou kosmetické.

Katalog obsahuje 21 adaptací v šesti oblastech. Filtr a dravá čelist se vzájemně vylučují; nektar vyžaduje sosnu. Těžší obrana mění obratnost, sprint stojí energii a souš vyžaduje vlastní oporu i dýchání. Editor nedovolí potvrdit neplatné tělo nebo odstranit obývané partnerské lůžko. Potvrzený genom se použije přímo ve hře a založí novou generaci i bod obnovy.

## Ekologie, symbióza a ukládání

Odběr potravy vyčerpává zdroje a úrodnost niky. Lov mění místní populace; péče, reprodukce a partnerství vracejí živiny. Úrodnost ovlivňuje vegetaci a obnovu zdrojů. V nových liniích se potomci rodí u skutečně snědené potravy, která musí uživit rodiče i nové tělo. Prázdná nika sama dalšího tvora nevytvoří. Místní ztrátu konzumenta potřebného pro obnovu lze napravit u mateřského porostu za skutečnou porci jídla.

Sytý lovec přestane vybírat kořist a plašit konzumenty. Silně hladovému zvířeti nemusí jediné sousto stačit; dokončovaný výpad zůstává nebezpečný. Jemné částice mezi nabídkou a tvorem zobrazují jeho skutečný příchod za tímto jídlem, nikoli zaručený úspěch. Jde o zjednodušenou herní simulaci, nikoli biologický model.

Partnerské lůžko umožní přijmout až dva symbionty. Světelný, štítový a recyklační partner poskytují odlišnou pomoc. Přijetí stojí energii, soužití zvyšuje její průběžnou spotřebu a partner si přináší svůj skutečný hlad. Sdílené jídlo jej nasytí jen tehdy, pokud patří do jídelníčku jeho druhu, uvedeného v HUD. Hladový partner přestane pomáhat a ztrácí loajalitu; zanedbaný partner odejde.

Jednotlivé linie mají vlastní uložené pozice v `localStorage` daného prohlížeče a lokální adresy. Správa uložených her umožňuje načtení a import/export JSON; nová linie nepřepisuje ostatní. Export je přenositelná záloha. Import kontroluje verzi, genom i strukturu světů a odmítá poškozené, neslučitelné nebo příliš velké soubory. Smrt nabídne obnovení poslední generace; tím se vrátí také odpovídající stav světa. Vymazání dat prohlížeče odstraní místní pozice, proto si důležité linie exportuj.

## Ověřování a struktura projektu

```sh
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm test:browser
pnpm test:interface
pnpm test:era
pnpm test:tribe
pnpm test:machines
pnpm test:machine-editor
pnpm test:body-editor
pnpm test:planet
pnpm test:fixtures
pnpm test:climate
pnpm test:soak
pnpm test:performance
```

Produkční kontrolu spusť po `pnpm build` při běžícím `pnpm preview`: `pnpm test:production`.

`pnpm test:interface` ověřuje sbalování panelů, klávesnici a zapamatování velikosti textu v izolovaném prohlížeči. Používá novou linii a připravené pozice napříč érami, včetně okna 1024 × 640 s textem 130 %. Spouští vlastní server na portu 5261; lze použít `LUMAVORA_URL`, `CHROME_PATH` a výstupní adresář `LUMAVORA_EVIDENCE`. Uchovává tři snímky a stručný výsledek v `evidence/interface-comfort/`, bez videa či trasování.

Nutné uložené testovací vstupy jsou verzované v `tests/fixtures/saves/`; jejich původ a SHA256 uvádí přiložený manifest. Čistý checkout nepotřebuje lokální archiv `evidence/`.

`pnpm test:tribe` ověřuje oba způsoby dokončení kmene přes běžné UI z připraveného pobřeží, rozestavěné save/load a skutečný nábor 12 členů. `pnpm test:era` ověřuje historický v1 náhled ze skutečných exportů, včetně jeho zmrazení a návratu na pobřeží. `pnpm test:feedback` ověřuje nové tvarování, questové kroky a dech (připravené situace, výchozí server 5181, vlastní adresa přes `LUMAVORA_URL`). `pnpm test:body-editor` vytvoří běžnými posuvníky pět výrazně odlišných těl se shodným filtrem a bičíkem, ověří přímý výběr, historii a save/load a uloží porovnání do `evidence/body-editor/browser/comparison.png` (výchozí server 5183). `pnpm test:editor` charakterizuje současný i historický editor organismu; `test:machine-editor` ověřuje skutečné úpravy a přesně zaplacený návrh stroje. `test:machines` projde všechny tři strategie, `test:planet` obnovu tří biomů, regresi klimatu, stabilní finále a save/reload. Jde o cílené připravené scénáře s DEV krokováním, nikoli úplný průchod kampaní. Rozšířené skripty používají `LUMAVORA_URL` (výchozí port 5180); nastav ji na adresu svého serveru. `pnpm test:planet-soak` přehrává uložený stabilní planetární sandbox nejméně 600 sekund skutečného času; vstup určuje `PLANET_SOAK_SOURCE`, výstup `PLANET_SOAK_OUTPUT`.

`pnpm test:browser` je nyní **zrychlená regrese starých pravidel kampaně**. Přes běžný import načte neupravený stav `createGame(481516, true)` v kroku 0; neověřuje novou kampaň spouštěnou tlačítkem Nová linie ani délku prvního hraní. Také připravené scénáře fixtures, climate a performance používají stará pravidla. Produkční smoke a soak začínají současnou novou linií, ale nenahrazují dokončený běžný průchod.

Volitelné `BROWSER_TEST_INITIAL_SAVE` umožňuje stejným skriptem dohrát skutečný historický počáteční export. Skript nejprve ověří jeho shodu po migraci, importuje původní soubor beze změny a zaznamená verzi i SHA256. Nastav také samostatné `BROWSER_TEST_OUTPUT`, aby historický vstup zůstal zachovaný.

Nové výstupy skriptů míří do `evidence/quality/regression/<název-skriptu>/`; historické adresáře měření se při výchozím spuštění nepřepisují. Přesné příkazy, alternativní výstupní adresáře a ověření přípravy bez GPU popisuje [regresní README](evidence/quality/regression/README.md). Důkazy současné kampaně hrané v reálném čase se vedou samostatně.

Browser skripty respektují `PLAYWRIGHT_BROWSERS_PATH`; jinak použijí existující lokální benchmark cache `/private/tmp/lumavora-browsers`, nebo standardní cache Playwrightu. Pro vlastní umístění použij stejnou proměnnou při instalaci Chromium i při testování. Soak sbírá nejméně 600 sekund skutečného aktivního hraní a trvá přibližně 11 minut. Výkon měř samostatně, bez dalších aktivních browser testů. Browser skripty ukládají jen vybrané snímky a malé výsledky; velký Playwright trace zapne výslovně `LUMAVORA_TRACE=1` (původní organismový soak používá `SOAK_TRACE=1`). Nepotřebné průběžné výstupy po ověření odstraň.

Pro browser testy ponech spuštěný lokální server z `pnpm dev`. Referenční seedy jsou **481516**, **20260913** a **8675309**. Shoda simulace se posuzuje při shodných vstupech a krocích; pixelová shoda mezi různými GPU se nepředpokládá. Cílené připravené scénáře jsou oddělené od průchodu novou hrou a nemají nahrazovat důkaz dosažitelné progrese.

Aktuální stav, provedená ověření, jejich prostředí a mezery patří do [BENCHMARK_REPORT.md](BENCHMARK_REPORT.md); screenshoty, trace a naměřené reporty do `evidence/`. Samotná existence testovacího příkazu neznamená, že už test úspěšně proběhl. Checkpoint pro pokračování práce je v [PROGRESS.md](PROGRESS.md).

- `src/game/`: společné typy, katalog adaptací, genom, seedovaný svět, simulace a validované ukládání.
- `src/render/`: procedurální organismus a druhy, prostředí, kamera a syntéza zvuku přes Web Audio.
- `src/ui/`: vzhled rozhraní a český UI katalog `copy.cs.ts`. Zprávy a chybové texty jsou v `src/game/content.ts` a `src/game/errors.cs.ts`.
- `tests/` a `scripts/`: pravidla, automatické scénáře a browser ověření.

Technický základ tvoří TypeScript, Vite a Three.js. Herní obsah se načítá ze stejného statického buildu; nejsou potřeba externí modely, textury, hudební soubory ani fontové služby.

## Regrese přepracovaného útesu

Z kořene repozitáře:

```sh
pnpm exec vitest run tests/reef-body.test.ts tests/reef-body-ui.test.ts tests/reef-body-presentation.test.ts tests/reef-evolution-loop.test.ts tests/reef-evolution-persistence.test.ts tests/reef-water-cache.test.ts --maxWorkers=1
pnpm exec vitest run --maxWorkers=1
pnpm build
node evidence/reef-body/measure-native.mjs
```

Poslední příkaz pouze přepočítá uchované UI exporty; sám hru nehraje. Přísnou kompatibilitu 118 uložených stavů lze znovu ověřit příkazem `node evidence/reef-body/audit-final-v15c.mjs /private/tmp/lumavora-v15c-corpus-repeat.json`. Přesné pokračování historické verze ověřuje `node evidence/reef-body/v14-baseline/verify-reproduction.mjs --compare-root . --output /private/tmp/lumavora-v14-replay-repeat.json`. Výstupní soubory těchto auditů musí být nové, aby se původní důkazy nepřepisovaly. [Finální ověření a rozsah](evidence/reef-body/v15c/verification.json).

### Kompaktní ovládání kmene

Výběr členů, jejich zdraví a vztahy se všemi sousedy zůstávají viditelné. Podrobnosti souseda, Výstroj, Stavby a Tábor se rozbalují podle potřeby. Ctrl+A vybere tlupu a H / Backspace vrátí kameru domů. Tab z mapy otevírá Výstroj. Kliknutí do světa nebo Esc zavře plovoucí nabídku. Další Esc zruší výběr. Pravý klik na mírumilovného cizího člena nabídne setkání; u nepřítele útočí. Alt + pravý klik na člena vždy nabízí smír. Jednorázové odměny nových spojenectví se liší: sady 20 jídla; terasa 8 jídla + léčení; severní kruh 8 jídla + vztahy; tůně 8 jídla + utišení hladu; čedič 8 jídla + oprava staveb. Staré uložené aliance nedostávají odměnu znovu.

Regrese ovládání: `LUMAVORA_URL=http://127.0.0.1:5241 node scripts/spore-controls-browser.mjs` (spuštěný produkční preview, nainstalovaný Chrome). Připravené scénáře se importují veřejným ovládáním; další průchod používá běžné klikání a čas hry.

### Orientace a ovládání napříč hrou

Hlavní nabídka nabízí pokračování v poslední platné uložené linii; čtyři knihovny jsou pod společným rozbalovacím ovladačem. F1 během hry otevře krátké ovládání aktuální etapy. V panelech Tab / Shift+Tab přesouvají fokus a Enter / mezerník ovládají vybrané tlačítko. Pauza, deník a nápověda drží fokus uvnitř dialogu; Esc funguje i z nastavení hlasitosti.

Ve strojové etapě zůstávají vidět vybrané stroje, zdraví, aktuální rozkaz a postup tří regionů. Prameny a výbava se otevírají podle potřeby. Ctrl+A / ⌘+A vybere flotilu, Esc nejprve zruší výběr. Tlačítka předem ukazují nevhodný nosič/modul, vzdálenost od dílny, cenu opravy i skutečnou vratku za vyřazení. Tab v kmenu otevře výstroj členů.

Vesmírný kokpit drží stav lodi, místo, R/V a případný boj odděleně od posuvných volitelných systémů. „Teď / Proč / Odemkne“ reaguje na první let, zakázku, nouzi, kolonii a cestu k jádru. Vzlet, změna měřítka a planetární odběr, školka či výsadba sdílejí podmínky s provedením akce; důvod odmítnutí i cena jsou vidět před kliknutím.

Regrese těchto změn: `LUMAVORA_URL=http://127.0.0.1:5241 node scripts/gameplay-polish-browser.mjs` (produkční preview, Chrome). Průchod zahrnuje nový začátek a připravené importy pro pozdější etapy. Používá běžné vstupy a čas hry; pouze regresi ztráty fokusu vyvolává výslovnou událostí `blur`, kterou headless prohlížeč při přepínání karet neposílá spolehlivě. Dočasné artefakty po běhu ukliď podle AGENTS.md.
