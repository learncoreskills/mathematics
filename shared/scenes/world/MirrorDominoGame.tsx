import { useState, type ReactNode } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeMirror } from "../../world-games/mirrordomino.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { MirrorDominoGame as MirrorDominoData } from "./types.js";

const CSS = `
.fg--w-mirrordomino .md-row{display:flex;flex-direction:column;align-items:center;gap:.2rem;font-weight:900;color:var(--ink)}
.fg--w-mirrordomino .md-line{display:flex;align-items:center;justify-content:center;gap:.5rem;flex-wrap:wrap;font-size:1.8rem}
.fg--w-mirrordomino .md-step{margin:0;max-width:520px;text-align:center;font-size:1.25rem}
.fg--w-mirrordomino .md-tile{display:flex;align-items:stretch;border:4px solid var(--ink);border-radius:18px;background:#fff;overflow:hidden}
.fg--w-mirrordomino .md-half{width:112px;min-height:104px;display:flex;flex-wrap:wrap;align-content:center;justify-content:center;gap:2px;padding:.3rem;font-size:2rem}
.fg--w-mirrordomino .md-mirror{display:grid;place-items:center;width:30px;background:var(--c1);color:#fff;font-size:1.6rem}
.fg--w-mirrordomino .md-pip{width:46px;text-align:center}
.fg--w-mirrordomino .md-blank{background:color-mix(in srgb,var(--c2) 25%,white)}
.fg--w-mirrordomino .md-whole{min-width:72px;height:64px;display:grid;place-items:center;border:4px dashed var(--c1);border-radius:14px;background:#fff}
.fg--w-mirrordomino .md-pad{display:flex;flex-direction:column;align-items:center;gap:.3rem;font-weight:800}
.fg--w-mirrordomino .md-keys{display:flex;flex-wrap:wrap;gap:.35rem;justify-content:center;max-width:560px}
.fg--w-mirrordomino .md-key{min-width:48px;height:48px;border:3px solid var(--c1);border-radius:50%;background:#fff;color:var(--ink);font-size:1.3rem;font-weight:900;cursor:pointer}
.fg--w-mirrordomino .md-key[aria-pressed="true"]{background:var(--c2)}
.fg--w-mirrordomino .md-key:disabled{opacity:.5;cursor:default}
.fg--w-mirrordomino .md-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-mirrordomino .md-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

const TYRE = "🛞";
type Dials = [number | undefined, number | undefined];

/** Mirror Dominoes: dial the missing numbers of a domino whose two halves match. */
export function MirrorDominoGame({ scene, outcome, onAnswer }: SceneRendererProps<MirrorDominoData>) {
  useGameStyles("w-mirrordomino", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, kind, given, words, skin, ui } = scene;
  const [history, setHistory] = useState<Dials[]>([[undefined, undefined]]);
  const [x, y] = history[history.length - 1]!;
  const double = kind === "double";

  const half = (value: number | undefined, tyres?: "draw" | "count") => (
    <span className={`md-half${value === undefined ? " md-blank" : ""}`}>
      {value === undefined ? (
        "?"
      ) : tyres === "count" ? (
        // The mirror half says how many tyres were put there without drawing them, so they cannot be counted up.
        <span role="img" aria-label={`${value} ${words.tyres}`}>
          {value} {TYRE}
        </span>
      ) : tyres === "draw" ? (
        <span role="img" aria-label={`${value} ${words.tyres}`} style={{ display: "contents" }}>
          {Array.from({ length: value }, (_, i) => (
            <span key={i} className="md-pip" aria-hidden="true">
              {TYRE}
            </span>
          ))}
        </span>
      ) : (
        value
      )}
    </span>
  );

  const tile = (name: string, left: ReactNode, right: ReactNode, whole: number | undefined) => (
    <div className="md-row" role="group" aria-label={name}>
      <div className="md-line">
        <div className="md-tile">
          {left}
          <span className="md-mirror">+</span>
          {right}
        </div>
        <span>=</span>
        <span className="md-whole">{whole ?? "?"}</span>
      </div>
    </div>
  );

  let board: ReactNode;
  let pads: { label: string; max: number }[];
  if (mode === "chain") {
    // The top whole is each half of the bottom domino, so one dial fills all three places.
    const middle = x;
    const top = double ? given : y;
    board = (
      <>
        {tile(words.top, half(top), half(top), middle)}
        <span aria-hidden="true">⬇️</span>
        {tile(words.bottom, half(middle), half(middle), double ? y : given)}
      </>
    );
    pads = double
      ? [{ label: words.topWhole, max: 20 }, { label: words.bottomWhole, max: 20 }]
      : [{ label: words.bottomHalf, max: 10 }, { label: words.topHalf, max: 10 }];
  } else {
    board = double
      ? tile(words.domino, half(given, mode === "pips" ? "draw" : undefined), half(x, mode === "pips" ? "count" : undefined), y)
      : tile(words.domino, half(x), half(y), given);
    pads = double
      ? [{ label: words.mirror, max: 10 }, { label: words.whole, max: 20 }]
      : [{ label: words.left, max: 10 }, { label: words.right, max: 10 }];
  }

  // Two linked dominoes are solved one step at a time: the second instruction and dial wait for the first answer.
  const nextStep = double ? words.nextDouble : words.nextHalf;
  const secondOpen = mode !== "chain" || x !== undefined;

  const dial = (slot: 0 | 1, n: number, label: string): void => {
    const next: Dials = [x, y];
    next[slot] = n;
    setHistory([...history, next]);
    announce(mode === "chain" && slot === 0 ? `${label} ${n}. ${nextStep}` : `${label} ${n}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-mirrordomino">
      {board}
      {outcome === "correct" ? (
        <p className="md-line">
          {double
            ? `${words.double} ${given} = ${2 * given}${mode === "chain" ? `, ${words.double} ${2 * given} = ${4 * given}` : ""}`
            : `${words.halfOf} ${given} = ${given / 2}${mode === "chain" ? `, ${words.halfOf} ${given / 2} = ${given / 4}` : ""}`}
        </p>
      ) : null}
      {mode === "chain" && secondOpen ? <p className="md-line md-step">{nextStep}</p> : null}
      {pads.slice(0, secondOpen ? 2 : 1).map(({ label, max }, slot) => (
        <div key={label} className="md-pad" role="group" aria-label={label}>
          <span aria-hidden="true">{label}</span>
          <div className="md-keys">
            {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
              <button
                key={n}
                type="button"
                className="md-key"
                aria-label={`${label} ${n}`}
                aria-pressed={(slot === 0 ? x : y) === n}
                disabled={locked}
                onClick={() => dial(slot === 0 ? 0 : 1, n, label)}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="md-actions">
        <button type="button" className="md-undo" disabled={locked || history.length === 1} onClick={() => setHistory(history.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button
          type="button"
          className="fg-go"
          disabled={locked || x === undefined || y === undefined}
          onClick={() => send(judgeMirror(mode, kind, given, x!, y!))}
        >
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
