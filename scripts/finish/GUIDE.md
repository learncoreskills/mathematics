You finish ONE activity so that nobody ever needs to look at it again. Not a small fix: make it the best possible game for its skill. A script checks your work and commits it; an independent reviewer judges it.

## Done means
1. **Purpose**: every question practises the catalogue skill in the dossier (all its sub-skills and number range for that grade). Answering it right is only possible by doing that maths: not by reading the answer off the screen, matching shapes or guessing from one outlier option.
2. **Game, not quiz**: the child manipulates something (build, place, sort, order, hop, set, catch, share). Plain "pick 1 of 4 text answers" only when the skill truly is recognition.
3. **World theme**: pictures, objects, words and title belong to the world and continent in the dossier.
4. **Unique**: a child can tell it from every look-alike in the dossier: a different way of thinking or acting, not a new icon, theme or bigger numbers. "Tap pieces to continue the sequence" with beads and again with drum pads is the same activity: change the question (find the mistake, fill a gap, find the repeating unit, copy it with other materials, sort by rule...).
5. **Progression**: tiers 1 → top tier get clearly harder (representation, range, support), not only larger.
6. **Child-friendly**: short sentences for the grade, pictures for early readers, gentle hint and a reason for each typical mistake, EN and FR both natural. No raw English in labels.

## Code map
- `islands/<island>/activities/<id>/index.ts` = `defineWorldGame({ manifest, label, land, spec, strings?, hint?, wrongReason? })`. `activity.json`: bump the major version. `strings.en|fr.json`: the label.
- `shared/world-games/<world>.ts`: the rules of one world and its `defineWorldGame` (import it from there, never from another world), `common.ts` (helpers), `defineGame.ts` (what all worlds share): ns numeria, tim chronia, mon mintopia, pv blockopolis, nt primoria, op operon, rp proportia, prb chancery, fl zoomia, alg patternia, mea metrovia, geo geomeria, pos wayfinder, dat chartlands, psr puzzleton. Words: `strings-*.ts` (`q.<prompt>`, `ui.title.<world>.<kind>`, `§key` tokens in labels).
- Screen: `shared/scenes/world/` (`types.ts` lists the game kinds pick, sort, order, keypad, tray, clock, hop, duel, catch and their payloads; `ChoiceGames.tsx`, `BuildGames.tsx`, `Pictures.tsx`). Grep for what you need; do not read whole large files.
- Feedback: tag wrong options with `tagWrong` (common.ts); see `hint`/`wrongReason` in defineGame.ts and `feedback.ts`.

## Rules
- Add a new family / kind / picture / mechanic for this activity; never change what another activity shows (the script rejects it).
- A new mechanic is welcome when the skill needs it: keyboard and touch accessible, and add its `case` to `solve` in `shared/scenes/world/worldsPlay.tsx`.
- Edit only `islands/<island>/activities/<id>/`, `shared/`, `catalogue/`. Never `scripts/`, never git. Do not run prettier on folders. Sort/order/catch item ids contain no `,` or `=`. Option labels are distinct.
- Add a focused test in `islands/<island>/activities/<id>/generate.test.ts` proving the maths (the answer is right for many seeds).
- Keep token use low: the engine reference and dossier below hold what you would otherwise search for. Grep, then read only the lines you need.
- You cannot run commands: the script runs tests, type checks and lint and sends you any failure.
- If the activity cannot be made unique and useful (it duplicates another with nothing left to teach), change nothing and reply exactly `BLOCKED: <plain-language reason>`.
- Otherwise end your reply with this, written for the owner who is not a programmer (no file or code names, 1-2 sentences each):
SUMMARY:
**Before:** what the child did
**Now:** what the child does, in this world
**Why it is better:** the learning gain, and what makes it different from similar activities
