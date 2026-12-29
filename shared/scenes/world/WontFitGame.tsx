import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";
import { useState } from "react";

import { flipShape, shapeKey, turnShape, type Cell, type Shape } from "../../world-games/wontfit.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { WontFitGame as FitData } from "./types.js";

const CSS = `
.fg--w-wontfit .wf-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.6rem}
.fg--w-wontfit .wf-hole{display:flex;flex-direction:column;align-items:center;gap:.2rem;min-width:104px;padding:.4rem;border:4px solid var(--c1);border-radius:18px;background:#f3e3b8;color:#2b2112;font-weight:800;cursor:pointer}
.fg--w-wontfit .wf-hole:disabled{cursor:default}
.fg--w-wontfit .wf-grid{display:grid;grid-template-columns:repeat(4,1.4rem);grid-template-rows:repeat(4,1.4rem)}
.fg--w-wontfit .wf-small{grid-template-columns:repeat(4,.55rem);grid-template-rows:repeat(4,.55rem)}
.fg--w-wontfit .wf-dark{background:#4a3b28}
.fg--w-wontfit .wf-piece{background:var(--c2);border:2px solid var(--ink);box-sizing:border-box;border-radius:4px}
.fg--w-wontfit .wf-over{background:#f08c2e;border:2px solid #7a3d00;box-sizing:border-box}
.fg--w-wontfit .wf-out{background:#e0475b;border:2px dashed #6b0010;box-sizing:border-box}
.fg--w-wontfit .wf-hand{display:flex;flex-direction:column;align-items:center;gap:.2rem;padding:.5rem;border:4px dashed var(--c1);border-radius:18px;background:#fff;color:var(--ink);font-weight:800}
.fg--w-wontfit .wf-move{min-width:88px;min-height:56px;border:4px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-size:1.15rem;font-weight:800;cursor:pointer}
.fg--w-wontfit .wf-move:disabled{opacity:.45;cursor:default}
.fg--w-wontfit .wf-tried{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.4rem;color:var(--ink);font-weight:800}
.fg--w-wontfit .wf-try{display:flex;align-items:center;gap:.2rem;padding:.2rem .4rem;border-radius:10px;background:#fff}
.fg--w-wontfit .wf-say{min-height:1.6rem;margin:0;font-weight:800;color:var(--ink);text-align:center}
`;

const SIZE = 4;
const fill = (text: string, n: number): string => text.replace("%n", String(n));
const has = (shape: readonly Cell[], r: number, c: number): boolean => shape.some(([a, b]) => a === r && b === c);
/** Where a shape sits so that it is in the middle of its 4 by 4 box. */
const middle = (shape: readonly Cell[]): Cell => [
  Math.floor((SIZE - 1 - Math.max(...shape.map((c) => c[0]))) / 2),
  Math.floor((SIZE - 1 - Math.max(...shape.map((c) => c[1]))) / 2),
];
const moved = (shape: readonly Cell[], [dr, dc]: Cell): Shape => shape.map(([r, c]): Cell => [r + dr, c + dc]);

function Grid({ look, small }: { look: (r: number, c: number) => string; small?: boolean }) {
  return (
    <span className={`wf-grid${small ? " wf-small" : ""}`} aria-hidden="true">
      {Array.from({ length: SIZE * SIZE }, (_, i) => (
        <span key={i} className={look(Math.floor(i / SIZE), i % SIZE)} />
      ))}
    </span>
  );
}

interface Try {
  hole: number;
  shape: Shape;
}

export function WontFitGame({ scene, outcome, onAnswer }: SceneRendererProps<FitData>) {
  useGameStyles("w-wontfit", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { start, holes, first, turn, flip, words, skin, ui } = scene;
  const [shape, setShape] = useState<Shape>(start);
  const [tried, setTried] = useState<Try[]>([{ hole: first, shape: start }]);
  /** One repeat of a failed way is a gentle reminder; the next one is the answer "same". */
  const [reminded, setReminded] = useState(false);
  const [filled, setFilled] = useState<number>();
  const [said, setSaid] = useState("");
  const last = tried[tried.length - 1]!;

  const say = (text: string): void => {
    setSaid(text);
    announce(text);
  };

  const tryHole = (hole: number): void => {
    if (locked) return;
    const key = shapeKey(shape);
    if (key === shapeKey(holes[hole]!)) {
      setFilled(hole);
      say(words.yes);
      send(`${String(hole)}:${key}`);
    } else if (tried.some((t) => t.hole === hole && shapeKey(t.shape) === key)) {
      say(words.again);
      if (reminded) send("same");
      setReminded(true);
    } else {
      setTried([...tried, { hole, shape }]);
      say(words.no);
    }
  };

  const change = (next: Shape): void => {
    if (locked) return;
    setShape(next);
    setSaid("");
  };

  const look = (hole: number) => {
    const at = middle(holes[hole]!);
    const gap = moved(holes[hole]!, at);
    // The last try stays on its hole: the squares that stick out show why it did not fit.
    const room = (axis: 0 | 1): number => SIZE - 1 - Math.max(...last.shape.map((c) => c[axis]));
    const over = last.hole === hole && filled === undefined ? moved(last.shape, [Math.min(at[0], room(0)), Math.min(at[1], room(1))]) : [];
    return (r: number, c: number): string => {
      if (has(over, r, c)) return has(gap, r, c) ? "wf-over" : "wf-out";
      if (!has(gap, r, c)) return "";
      return filled === hole ? "wf-piece" : "wf-dark";
    };
  };

  const inHand = moved(shape, middle(shape));

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-wontfit">
      <div className="wf-row">
        {holes.map((_, i) => (
          <button key={i} type="button" className="wf-hole" aria-label={fill(words.hole, i + 1)} disabled={locked} onClick={() => tryHole(i)}>
            <Grid look={look(i)} />
            <span aria-hidden="true">{i + 1}</span>
          </button>
        ))}
      </div>
      <p className="wf-say">{said}</p>
      <div className="wf-row">
        <div className="wf-hand" role="img" aria-label={words.piece}>
          <span>{words.piece}</span>
          <Grid look={(r, c) => (filled === undefined && has(inHand, r, c) ? "wf-piece" : "")} />
        </div>
        {turn && (
          <button type="button" className="wf-move" aria-label={words.turn} disabled={locked} onClick={() => change(turnShape(shape))}>
            ↻ {words.turn}
          </button>
        )}
        {flip && (
          <button type="button" className="wf-move" aria-label={words.flip} disabled={locked} onClick={() => change(flipShape(shape))}>
            ⇋ {words.flip}
          </button>
        )}
      </div>
      <div className="wf-tried" role="group" aria-label={words.tried}>
        <span>{words.tried}</span>
        {tried.map((t, i) => (
          <span key={i} className="wf-try">
            <Grid small look={(r, c) => (has(t.shape, r, c) ? "wf-piece" : "")} />
            <span>{t.hole + 1} ✖</span>
          </span>
        ))}
      </div>
      {region}
    </GameShell>
  );
}
