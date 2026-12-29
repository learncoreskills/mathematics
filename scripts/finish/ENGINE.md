## Engine reference (use this instead of reading the engine files)

**Generator** `shared/world-games/<mechanic>.ts`: `roll(rng, { lv, tier }) => Ask`, lv 0..6 = K..G6.
`Ask = { game, payload, correctId, options: {id,label}[], prompt /* key: q.<prompt> */, vars, rule?, title?, misconception?: Record<wrongId, tag> }`
common.ts: `pick(rng,list)`, `ri(rng,lo,hi)`, `byTier(tier,a,b,c)`, `pickAsk(rng,correct,wrong[],prompt,vars,picture?)`, `keypadAsk(rng,answer,prompt,vars,expr,cfg)`, `sortRound(items,bins,binOf,prompt,vars)`, `catchRound(rng,target,items,good[],prompt,vars)`, `tagWrong(ask,[[value,tag]])`; `shuffle` from `@learncoreskills/activity-kit`.
Text in labels/payload: `§key` is translated; `⟦w:123⟧` number in words; `⟦say:3:15⟧` spoken time.

**Activity** `index.ts`: `defineWorldGame({ manifest, label, land, spec, strings?: { en, fr }, hint?: (q, attempts) => key })`. Game strings live in the activity's `strings.en|fr.json` (spread them into `strings`): `q.<prompt>`, `ui.title.<title>`, `reason.<tag>`, `hint.1..3`, your own words.

**New mechanic** (own files; never read a whole world file, grep for the line):
1. `shared/world-games/<name>.ts` with the generator (example: `echo.ts`).
2. In the world generator (`patternia.ts` etc.): import it, add `| { world: "<w>"; family: "<name>" }` to its Spec type and one `case "<name>": return <roll>(rng, l);`.
3. `shared/scenes/world/types.ts`: add `"<name>"` to `WorldGameKind`, an `interface XGame extends GameBase { game: "<name>"; ... }` and add it to the `WorldGameScene` union.
4. `shared/scenes/world/<Name>Game.tsx`, plus its `case` in `WorldGameScene.tsx`:
```tsx
export function XGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("w-x", CSS); // css scoped under .fg--w-x; colours var(--c1) var(--c2) var(--ink)
  const { announce, region } = useAnnounce(); // from @learncoreskills/activity-ui
  const { locked, send } = useSubmit(outcome, onAnswer); // send(string equal to correctId)
  return <GameShell skin={scene.skin} title={scene.ui["title"] ?? ""} outcome={outcome} ui={scene.ui} game="w-x">...{region}</GameShell>;
} // imports: GameShell, useGameStyles, useSubmit from "../fractopia/games/GameShell.js"
```
Ready-made words: `ui.go`, `ui.undo`. Buttons: real `<button>` with aria-label, 48px or more, check button class `fg-go`.
5. `shared/scenes/world/worldsPlay.tsx`: add `case "<name>":` to `solve` (click by button name).
Existing kinds: pick, sort, order, keypad, tray, clock, hop, duel, catch, beads (thread next items), echo (play next sounds).
