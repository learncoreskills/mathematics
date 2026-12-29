import { useEffect, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { StillSameGame as StillSameData } from "./types.js";

const CSS = `
.fg--w-stillsame .ss-pond{width:min(88vw,330px);border:5px solid var(--c1);border-radius:24px;overflow:hidden;background:#9fd8ee}
.fg--w-stillsame .ss-water{position:relative;width:100%;aspect-ratio:1}
.fg--w-stillsame .ss-duck{position:absolute;transform:translate(-50%,-50%);font-size:1.6rem;line-height:1;transition:left 1s ease,top 1s ease,opacity .2s linear 1.4s}
.fg--w-stillsame .ss-gone{opacity:0}
.fg--w-stillsame .ss-zone{display:flex;align-items:center;gap:.5rem;min-height:46px;padding:.2rem .7rem;border-top:3px dashed #fff;color:#10351d;font-weight:800}
.fg--w-stillsame .ss-grass{background:#bfe8b4}
.fg--w-stillsame .ss-zone i{font-style:normal;font-size:1.6rem;animation:ss-in .4s ease 1.5s both}
.fg--w-stillsame .ss-shapes,.fg--w-stillsame .ss-verdicts{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-stillsame button.ss-shape,.fg--w-stillsame button.ss-verdict{display:flex;flex-direction:column;align-items:center;min-width:84px;min-height:64px;padding:.3rem .6rem;border:3px solid var(--c1);border-radius:18px;background:var(--c2);color:var(--ink);font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-stillsame button.ss-verdict{min-width:130px;font-size:1.15rem}
.fg--w-stillsame .ss-shape svg{width:34px;height:34px;fill:currentColor}
.fg--w-stillsame .ss-verdict svg{width:84px;height:36px;fill:currentColor}
.fg--w-stillsame button:disabled{opacity:.45;cursor:default}
.fg--w-stillsame button.ss-chosen{background:#ffe27a;opacity:1}
@keyframes ss-in{from{opacity:0;transform:translateY(-12px)}to{opacity:1;transform:none}}
`;

type Shape = "rows" | "ring" | "bunch" | "spread";
type Spot = [x: number, y: number];

const SHAPES = ["ring", "bunch", "spread"] as const;
const VERDICTS = ["same", "different"] as const;
/** The answers wait until the ducks have moved and any duck has walked out or swum in. */
const SETTLE_MS = 2000;

/** Where duck `i` of `n` sits, in percent of the square of water. */
function spot(shape: Shape, i: number, n: number): Spot {
  if (shape === "rows") return [14 + 18 * (i % 5), 14 + 18 * Math.floor(i / 5)];
  if (shape === "ring") {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2;
    return [50 + 41 * Math.cos(a), 50 + 41 * Math.sin(a)];
  }
  if (shape === "bunch") {
    const r = 6.5 * Math.sqrt(i + 0.4);
    return [50 + r * Math.cos(i * 2.4), 50 + r * Math.sin(i * 2.4)];
  }
  // Spread: far-apart places of a 5 by 5 grid, each a little off its line.
  const cell = (i * 7 + 2) % 25;
  return [10 + 20 * (cell % 5) + ((i * 5) % 7) - 3, 10 + 20 * Math.floor(cell / 5) + ((i * 3) % 7) - 3];
}

const ICONS: Record<(typeof SHAPES)[number], Spot[]> = {
  ring: [[20, 6], [32, 13], [32, 27], [20, 34], [8, 27], [8, 13]],
  bunch: [[16, 16], [24, 16], [20, 23], [12, 23], [28, 23], [20, 10]],
  spread: [[5, 6], [34, 4], [19, 19], [4, 34], [35, 33], [35, 18]],
};

/** Two little groups side by side: matching for "same", one dot more for "different". */
const PAIRS: Record<(typeof VERDICTS)[number], Spot[]> = {
  same: [[10, 10], [22, 10], [16, 24], [62, 10], [74, 10], [68, 24]],
  different: [[10, 10], [22, 10], [16, 24], [62, 10], [74, 10], [62, 24], [74, 24]],
};

const Dots = ({ box, spots }: { box: string; spots: Spot[] }) => (
  <svg viewBox={box} aria-hidden="true">
    {spots.map(([x, y], i) => (
      <circle key={i} cx={x} cy={y} r={4.5} />
    ))}
  </svg>
);

const ducks = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Still the Same?: move the ducks into a new shape, then say whether there are still as many. */
export function StillSameGame({ scene, outcome, onAnswer }: SceneRendererProps<StillSameData>) {
  useGameStyles("w-stillsame", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [shape, setShape] = useState<Shape>("rows");
  const [settled, setSettled] = useState(false);
  const [chosen, setChosen] = useState<string | null>(null);
  const { start, out, came, words, skin, ui } = scene;
  const moved = shape !== "rows";

  useEffect(() => {
    if (!moved) return undefined;
    const timer = window.setTimeout(() => setSettled(true), SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [moved]);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-stillsame">
      <div className="ss-pond">
        <div className="ss-water" role="img" aria-label={words.pond}>
          {ducks(start).map((i) => {
            const [x, y] = spot(shape, i, start);
            const leaves = moved && i >= start - out;
            return (
              <span key={i} className={leaves ? "ss-duck ss-gone" : "ss-duck"} style={{ left: `${String(x)}%`, top: `${String(y)}%` }} aria-hidden="true">
                🦆
              </span>
            );
          })}
        </div>
        <div className="ss-zone" role="group" aria-label={`${words.came}: ${String(moved ? came : 0)}`}>
          <span>
            <span aria-hidden="true">➡️ </span>
            {words.came}
          </span>
          {moved ? ducks(came).map((i) => <i key={i} aria-hidden="true">🦆</i>) : null}
        </div>
        <div className="ss-zone ss-grass" role="group" aria-label={`${words.grass}: ${String(moved ? out : 0)}`}>
          <span>
            <span aria-hidden="true">🌿 </span>
            {words.grass}
          </span>
          {moved ? ducks(out).map((i) => <i key={i} aria-hidden="true">🦆</i>) : null}
        </div>
      </div>
      <div className="ss-shapes" role="group" aria-label={words.shapes}>
        {SHAPES.map((name) => (
          <button
            key={name}
            type="button"
            className={shape === name ? "ss-shape ss-chosen" : "ss-shape"}
            aria-label={words[name]}
            aria-pressed={shape === name}
            disabled={locked || moved}
            onClick={() => {
              setShape(name);
              announce(`${words.came}: ${String(came)}. ${words.grass}: ${String(out)}.`);
            }}
          >
            <Dots box="0 0 40 40" spots={ICONS[name]} />
            {words[name]}
          </button>
        ))}
      </div>
      <div className="ss-verdicts" role="group" aria-label={words.verdict}>
        {VERDICTS.map((verdict) => (
          <button
            key={verdict}
            type="button"
            className={chosen === verdict ? "ss-verdict ss-chosen" : "ss-verdict"}
            aria-label={words[verdict]}
            disabled={locked || !settled}
            onClick={() => {
              setChosen(verdict);
              send(verdict);
            }}
          >
            <Dots box="0 0 84 34" spots={PAIRS[verdict]} />
            {words[verdict]}
          </button>
        ))}
      </div>
      {region}
    </GameShell>
  );
}
