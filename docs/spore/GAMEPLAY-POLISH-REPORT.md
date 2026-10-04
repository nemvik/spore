# Game-wide usability pass — 2026-10-04

Follow-up to the compact Spore-inspired creature/tribe controls. The request was to keep improving the whole game. This pass addresses concrete navigation, input and action-feedback problems across existing stages; it does not add a new era or change the save format.

## Player-facing changes

- **Return to play:** the main menu offers one-click continuation of the most recent valid local lineage. Creation libraries are grouped in a native disclosure, and the menu remains usable at 1024×640 with all four libraries expanded.
- **Contextual help:** F1 explains the actual current stage, including travel, cities, the atlas and space. Short practical controls precede the detailed reference. Tribal Tab opens equipment directly.
- **Reliable keyboard input:** focused buttons and disclosures retain normal Tab, Enter and Space behavior. Space on the planet map button no longer also toggles the climate tool. Modal dialogs trap focus, close with Escape even from a range input and return focus to the invoking action. Holding Escape cannot immediately resume a newly paused game.
- **Stable live panels:** machine and planet HUD updates preserve focus, scroll and expanded disclosures. Duplicate action buttons retain the exact focused DOM node. A lost pointer-up during focus loss no longer freezes the HUD.
- **Machines:** fleet selection, health, current orders and all three region summaries remain visible. Optional details are folded away. The guide states what to do, why and what it unlocks. Repair, retirement and region/spring orders show the same requirements and costs checked by execution. Ctrl/Cmd+A selects the fleet; Escape clears selection before pausing.
- **Planet restoration:** tool, nursery, specimen, introduction, removal and retirement controls expose their real requirements in advance. Automatic specimen collection selects a usable unknown specimen; explicit selection never silently changes targets. Unsupported custom species are excluded from the catalog path instead of dereferencing a nonexistent taxon.
- **Space:** health, energy, cargo, location, scale navigation and the next useful step remain visible while optional systems scroll. Combat exposes the opponent and retreat controls. Flight help opens without displacing navigation. Launch and scale buttons share exact execution checks for altitude, beacon distance, energy, transit and wreck state.

The existing stack, public action entry points, historical saves and successful action costs remain in place. No dependency or lockfile change, migration, commit, push or deployment was performed.

## Verification

- `pnpm build`: TypeScript and production build passed, 277 modules. Vite still reports the existing large-main-chunk warning (about 1.92 MB minified / 601 KB gzip).
- Targeted engine/presentation regression run: **9 files / 140 tests passed** with one worker. New permanent coverage includes machine quotes/presentation, planet and flight availability, and space guidance.
- Production browser regression: **11/11 scenario groups passed**, no page or console errors. `LUMAVORA_URL=http://127.0.0.1:5241 node scripts/gameplay-polish-browser.mjs`.
- Browser checks cover a fresh opening, latest-save continuation, modal focus/repeated Escape, stage help, tribal equipment, paid machine repair and orders, persistent focus/disclosures, planet map keyboard activation, launch/orbit/landing, advanced flight scrolling and a real combat retreat. Layouts were inspected at 1280×800 and 1024×640.
- The supplied `develop-web-game` client also completed a production fresh-start/input smoke test. A temporary copy used the repository Playwright dependency and installed Chrome/Metal; no game logic was altered. Its screenshot was inspected.
- Independent review covered the engine gates, save compatibility and input integration. Findings about equipment help, stale held-pointer state, focus restoration and repeated Escape were fixed and covered by the final browser replay.

- Whole suite: `pnpm exec vitest run --maxWorkers=1 --testTimeout=30000` completed **219 files / 4,820 tests** in 564.87 s: 217 files / 4,816 tests passed, with four presentation-label failures. Three exposed a shortened machine equipment label; the explicit construction/region-power labels were restored. One asserted raw adjacent cargo text that is now separated by emphasis markup; the regression now checks the real count/capacity inside persistent vitals telemetry before the scrolling tools. Both affected complete files and neighboring presentation/guidance coverage passed afterward: **5 files / 94 tests**. No engine assertion was removed or relaxed. A second complete whole-suite run was not performed after these text/assertion corrections.

## Evidence and limits

The browser harness creates detached, validated fixtures, imports through the public save UI and then uses ordinary input and RAF time. Machine resources/progression and damaged health, home positioning, and the creature scene are explicitly prepared; later space scenes use historical fixtures. No live game-state setter, local-storage injection or manual time advancement is used. The single exception to native input is a dispatched OS `blur` event for the held-pointer regression because headless tab switching did not reliably emit it. This is not a fresh end-to-end campaign or a human assessment of game balance/fun.

Final evidence is isolated in `evidence/gameplay-polish-20261004/`. The active campaign is not used as a mutable test fixture; expected SHA-256: `7f357263d7c2666ce0bb545c6313eee3bbb46df2ace92b106efe084f68ee8aa6`.

Final production replay after the label correction passed 11/11 with zero errors. The active campaign hash matched again after verification. Cleanup removed 5,976,195 bytes of this pass's temporary fixtures, duplicate/failure screenshots, copied skill client and raw logs; the manifest records each path. Seven inspected milestone images and compact results remain, about 1.64 MB total. No `.playwright-mcp/traces/` directory exists. Final free disk space: 19 GiB. The temporary development server was stopped; the existing production preview remains available.

Safari, mobile, long soak/performance campaigns and every legacy city/travel branch were not exercised in the browser during this pass. F1 content for those branches follows their existing handlers. The local production preview remains on port 5241; reload it to see the new build. No manual migration is required.
