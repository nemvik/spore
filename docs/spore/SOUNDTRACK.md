# Paměť přílivu · hudba LUMAVORY

**Začni notou v hlavní nabídce, nebo rovnou založ linii.** Samotné otevření stránky nic nepřehrává. V pauze jde zvlášť stáhnout **Hudbu a prostředí** nebo **Efekty a hlasy**. Celková hlasitost a vypínač jsou společné. Vypnutý zvuk nic neblokuje; veškeré pokyny a výsledky zůstávají dostupné obrazem.

## Co poslouchat

Čtyři tóny D–A–G–E se během cesty vracejí v jiné poloze a barvě. Každá kapitola má osm osmitaktových frází ve čtyřčtvrťovém taktu. Tempo se mění se světem, ne při každém zásahu. Dílna uvolní místo hlasu tvora, nebezpečí přidá rytmus a nový objev nebo přílet krátce promění doprovod. Další aranžmá naváže bez restartu taktu.

| Scéna | Tempo | Zkus |
| --- | ---: | --- |
| Buňka | 74 | Zaber do vody, sněz první sousto a porovnej ho s růstem po druhém. |
| Útes | 81 | Ponoř se pod hladinu. Vnímej proud, pulz a varování před nedostatkem kyslíku. |
| Pobřeží | 89 | Vyskoč, dopadni, navazuj kontakt. Porovnej odpověď a odmítnutí. |
| Kmen | 98 | Vyber družinu, zadej povel a poslechni si nástroje sousedů. |
| Stroje | 108 | Střídej přesuny, stavbu a obranu. |
| Planeta a vesmír | 66 | Drž B za letu. Slyšíš zapnutí navádění a skutečný návrat, nikoli automatické přistání. |

## Provedení

- `music-score.ts` a `music-voices.ts`: původní partitura, čtrnáct barev syntézy, prostor, vibrato a individuální průběhy nástrojů. Žádné zvukové soubory ani požadavky na server.
- `sound-direction.ts` sleduje výsledky kroků hry. `sfx.ts` skládá 30 druhů efektů do krátkých 24kHz vzorků, mezi použitími drží nejvýše 12 z nich. Nejvýše pět efektů současně, s rezervou pro zásadní události. Hlasy tvorů a hudební úlohy mají vlastní cestu, aby zůstaly čitelné.
- `audio.ts` a `sound-room.ts`: jeden zvukový čas, 440 ms plánování dopředu, dva proudy šumu reagující na pohyb, dva krátké stereo odrazy a vlastní impuls dozvuku. Při důležitém signálu podkres na okamžik ustoupí. Měkké omezení špiček; bez trvalé normalizace.
- Při přechodu mezi etapami spouští `passage.ts` zvuky podle pohybu kamery. Při vynoření uslyšíš příboj, kapky vody a první kroky na souši. Přeskočením záběru zrušíš zbývající zvukové události. Krátké prolnutí při omezeném pohybu je bez těchto efektů.
- Pauza zastaví čas i plánovač. Běžný přechod mezi světy nechá předchozí prostor doznít, načtení jiné pozice ho zahodí. Hudba se neukládá do pozice ani nečerpá z generátoru náhodných čísel hry.

## Opakovatelná kontrola

Po instalaci závislostí a Chromia pro Playwright:

```sh
pnpm build
pnpm exec vitest run tests/{sound-direction,music-score,sfx,creature-audio,tribe-five-music,tribe-music-persistence,tribe-music-presentation,tribe-music,foraging,cell-growth,space}.test.ts --testTimeout=60000 --maxWorkers=2 --minWorkers=1
node scripts/audio-mix.mjs
node scripts/sonic-browser.mjs
```

- TypeScript a Vite prošly, zbývá upozornění Vite na velikost balíku. **184 cílených testů v 11 souborech**, ne celá sada kampaně.
- Chromium, stereo Web Audio, všechny hlasitosti na maximu: při 12 s souběhu zahlcených efektů a hlasů špička **0,499** z 1, nejvýše 15 oscilátorů a 5 efektů. Při 75 s klidu špička **0,194**, nejvýše 10 oscilátorů. V obou případech po vypnutí nulový signál na konci, žádný běžící interval, oscilátor ani jednorázový efekt.
- Produkční test měří vzorky na odbočce z výstupu: úvodní motiv, plavání a krmení, dílnu s vypnutými efekty, kliknutí bez hudby, úplné ticho při vypnutí a návrat k majáku z připravené letové pozice. Skrytí karty simuluje přes signál viditelnosti dokumentu, nikoli přepnutím fyzického okna.
- Volitelně `SONIC_PREVIEW=ukazka.f32 node scripts/audio-mix.mjs` vyrenderuje 44 s sterea (float32 LE, 44,1 kHz). Jde o zhuštěný průřez skutečným zvukovým enginem se zadaným pořadím událostí, nikoli průchod celé hry. Pro krátké nahrávky přímo z produkčního běhu použij `SONIC_CAPTURE=1 node scripts/sonic-browser.mjs`; vzorkovací frekvence je v `probe.json`.
- Měření nehodnotí vkus ani skutečné reproduktory. Před sloučením ještě poslech na sluchátkách i mono reproduktoru, návrat po uspání a Safari na zařízení.
