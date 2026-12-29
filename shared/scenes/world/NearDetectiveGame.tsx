import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeNear, type NearFix, type NearNote } from "../../world-games/neardetective.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { NearDetectiveGame as NearDetectiveData } from "./types.js";

const CSS = `
.fg--w-neardetective .nd-notes{display:flex;flex-wrap:wrap;gap:.7rem;justify-content:center}
.fg--w-neardetective .nd-note{display:flex;flex-direction:column;align-items:center;gap:.3rem;min-width:200px;padding:.7rem;border:4px solid var(--c1);border-radius:18px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-neardetective .nd-note[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 35%,white);border-color:var(--ink)}
.fg--w-neardetective .nd-note:disabled{cursor:default}
.fg--w-neardetective .nd-sum{font-size:1.7rem;font-weight:900}
.fg--w-neardetective .nd-row{display:flex;gap:3px;justify-content:center;min-height:18px}
.fg--w-neardetective .nd-tyre{width:16px;height:16px;box-sizing:border-box;border:5px solid var(--ink);border-radius:50%}
.fg--w-neardetective .nd-extra{border-color:var(--c1)}
.fg--w-neardetective .nd-gone{border:2px dashed var(--ink)}
.fg--w-neardetective .nd-pad{display:flex;flex-direction:column;align-items:center;gap:.3rem;font-weight:800;color:var(--ink)}
.fg--w-neardetective .nd-keys{display:flex;flex-wrap:wrap;gap:.35rem;justify-content:center;max-width:560px}
.fg--w-neardetective .nd-key{min-width:48px;height:48px;padding:0 .6rem;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-size:1.3rem;font-weight:900;cursor:pointer}
.fg--w-neardetective .nd-key[aria-pressed="true"]{background:var(--c2)}
.fg--w-neardetective .nd-key:disabled{opacity:.5;cursor:default}
.fg--w-neardetective .nd-line{margin:0;font-size:1.4rem;font-weight:900;text-align:center;color:var(--ink)}
.fg--w-neardetective .nd-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-neardetective .nd-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

const TOTALS = Array.from({ length: 20 }, (_, i) => i + 1);
const DOUBLES = Array.from({ length: 10 }, (_, i) => i + 1);
type Draft = Partial<NearFix>;

/** Two rows of `n` tyres, then one more tyre, or one tyre taken away. */
function Tyres({ n, more }: { n: number; more: boolean }) {
  return (
    <span aria-hidden="true">
      {[0, 1].map((row) => (
        <span key={row} className="nd-row">
          {Array.from({ length: n }, (_, i) => (
            <span key={i} className={`nd-tyre${!more && row === 1 && i === n - 1 ? " nd-gone" : ""}`} />
          ))}
          {more && row === 1 ? <span className="nd-tyre nd-extra" /> : more ? <span className="nd-tyre" style={{ visibility: "hidden" }} /> : null}
        </span>
      ))}
    </span>
  );
}

/** Near Double Detective: tap the note with the wrong total and fix it. */
export function NearDetectiveGame({ scene, outcome, onAnswer }: SceneRendererProps<NearDetectiveData>) {
  useGameStyles("w-neardetective", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { notes, picture, words, skin, ui } = scene;
  const [history, setHistory] = useState<Draft[]>([{}]);
  const draft = history[history.length - 1]!;
  const writeClue = notes[0]!.double === undefined;
  const ready = draft.note !== undefined && draft.total !== undefined && (!writeClue || (draft.double !== undefined && draft.more !== undefined));

  const set = (change: Draft, spoken: string): void => {
    setHistory([...history, { ...draft, ...change }]);
    announce(spoken);
  };
  const clue = (double: number | undefined, more: boolean | undefined): string =>
    (more === false ? words.less : more === true ? words.more : words.blank).replace("#", String(double ?? "?"));
  const name = (note: NearNote, i: number): string =>
    `${words.note} ${i + 1}: ${note.a} + ${note.b} = ${note.shown}${note.double === undefined ? "" : `, ${clue(note.double, note.more)}`}`;

  const fixed = draft.note === undefined ? undefined : notes[draft.note];
  const usedDouble = fixed?.double ?? draft.double;
  const usedMore = fixed?.more ?? draft.more;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-neardetective">
      <div className="nd-notes" role="group" aria-label={words.notes}>
        {notes.map((note, i) => (
          <button key={i} type="button" className="nd-note" aria-label={name(note, i)} aria-pressed={draft.note === i} disabled={locked} onClick={() => set({ note: i }, name(note, i))}>
            <span>
              🔍 {words.note} {i + 1}
            </span>
            <span className="nd-sum">
              {note.a} + {note.b} = {note.shown}
            </span>
            {note.double === undefined ? null : <span>{clue(note.double, note.more)}</span>}
            {picture && note.double !== undefined ? <Tyres n={note.double} more={note.more!} /> : null}
          </button>
        ))}
      </div>
      {writeClue && draft.note !== undefined ? (
        <>
          <p className="nd-line">{clue(draft.double, draft.more)}</p>
          <div className="nd-pad" role="group" aria-label={words.pickDouble}>
            <span aria-hidden="true">{words.pickDouble}</span>
            <div className="nd-keys">
              {DOUBLES.map((n) => (
                <button key={n} type="button" className="nd-key" aria-label={`${words.double} ${n}`} aria-pressed={draft.double === n} disabled={locked} onClick={() => set({ double: n }, `${words.double} ${n}`)}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="nd-pad" role="group" aria-label={words.pickStep}>
            <span aria-hidden="true">{words.pickStep}</span>
            <div className="nd-keys">
              {[true, false].map((more) => {
                const label = more ? words.oneMore : words.oneLess;
                return (
                  <button key={label} type="button" className="nd-key" aria-label={label} aria-pressed={draft.more === more} disabled={locked} onClick={() => set({ more }, label)}>
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </>
      ) : null}
      {draft.note !== undefined ? (
        <div className="nd-pad" role="group" aria-label={words.pickTotal}>
          <span aria-hidden="true">{words.pickTotal}</span>
          <div className="nd-keys">
            {TOTALS.map((n) => (
              <button key={n} type="button" className="nd-key" aria-label={`${words.total} ${n}`} aria-pressed={draft.total === n} disabled={locked} onClick={() => set({ total: n }, `${words.total} ${n}`)}>
                {n}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {outcome === "correct" && usedDouble !== undefined && draft.total !== undefined ? (
        <p className="nd-line">{`${clue(usedDouble, usedMore)}: ${usedDouble} + ${usedDouble} ${usedMore ? "+" : "−"} 1 = ${draft.total}`}</p>
      ) : null}
      <div className="nd-actions">
        <button type="button" className="nd-undo" disabled={locked || history.length === 1} onClick={() => setHistory(history.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !ready} onClick={() => send(judgeNear(notes, draft as NearFix))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
