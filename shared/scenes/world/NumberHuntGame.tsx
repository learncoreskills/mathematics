import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { NumberHuntGame as NumberHuntData } from "./types.js";

const CSS = `
.fg--w-numberhunt .nh-sign{display:flex;align-items:center;justify-content:center;gap:.6rem;min-width:140px;min-height:84px;padding:.5rem 1rem;border:5px solid #8d6a45;border-radius:16px;background:#f3dcb4;color:var(--ink)}
.fg--w-numberhunt .nh-num{font-size:2.6rem;font-weight:800;line-height:1}
.fg--w-numberhunt .nh-frames{display:flex;flex-direction:column;gap:4px}
.fg--w-numberhunt .nh-frame{display:grid;grid-template-columns:repeat(5,11px);gap:1px;padding:2px;background:#57708a;border-radius:4px}
.fg--w-numberhunt .nh-cell{display:flex;align-items:center;justify-content:center;width:11px;height:12px;background:#fff}
.fg--w-numberhunt .nh-dot{width:9px;height:9px;border-radius:50%;background:#1d3557}
.fg--w-numberhunt .nh-creek{display:grid;grid-template-columns:repeat(4,minmax(0,78px));justify-content:center;gap:.4rem;width:100%;padding:.6rem .3rem;border-radius:28px;background:#bfe3f5}
.fg--w-numberhunt .nh-spot{display:flex;align-items:center;justify-content:center;height:76px}
.fg--w-numberhunt .nh-thing{font-size:2.2rem}
.fg--w-numberhunt button.nh-card,.fg--w-numberhunt button.nh-leaf{display:flex;align-items:center;justify-content:center;width:100%;height:72px;padding:0;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);cursor:pointer}
.fg--w-numberhunt button.nh-card[aria-pressed="true"]{background:#ffe27a;border:5px double #7a4b00;box-shadow:0 0 0 3px #ffe27a}
.fg--w-numberhunt button.nh-leaf{border:0;border-radius:50%;background:#6fae5c;font-size:2.4rem}
.fg--w-numberhunt button.nh-card:disabled,.fg--w-numberhunt button.nh-leaf:disabled{cursor:default}
.fg--w-numberhunt .nh-say{margin:0;font-size:1.15rem;font-weight:800;text-align:center}
`;

const CELLS = Array.from({ length: 10 }, (_, i) => i);

/** One or two ten-frames holding `n` dots, filled along the rows or two by two. */
function Frames({ n, fill }: { n: number; fill: "rows" | "pairs" }) {
  const order = (cell: number): number => (fill === "rows" ? cell : (cell % 5) * 2 + Math.floor(cell / 5));
  return (
    <span className="nh-frames" aria-hidden="true">
      {(n > 10 ? [10, n - 10] : [n]).map((held, f) => (
        <span key={f} className="nh-frame">
          {CELLS.map((cell) => (
            <span key={cell} className="nh-cell">
              {order(cell) < held ? <span className="nh-dot" /> : null}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

/** Number Hunt: catch every card in the creek that has the same number as the sign. */
export function NumberHuntGame({ scene, outcome, onAnswer }: SceneRendererProps<NumberHuntData>) {
  useGameStyles("w-numberhunt", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { direction, target, cards, creek, words, skin, ui } = scene;
  const [lifted, setLifted] = useState<number[]>([]);
  const [caught, setCaught] = useState<number[]>([]);
  const hidden = cards.filter((c, i) => c.covered && !lifted.includes(i)).length;

  const nameOf = (i: number): string =>
    direction === "dots" ? `${words.card} ${String(i + 1)}: ${String(cards[i]!.n)}` : `${words.card} ${String(i + 1)}, ${words.dots}: ${String(cards[i]!.n)}`;

  const spot = (i: number) => {
    const card = cards[i]!;
    if (card.covered && !lifted.includes(i)) {
      return (
        <button
          type="button"
          className="nh-leaf"
          aria-label={`${words.leaf} ${String(i + 1)}`}
          disabled={locked}
          onClick={() => {
            setLifted([...lifted, i]);
            announce(nameOf(i));
          }}
        >
          <span aria-hidden="true">🍃</span>
        </button>
      );
    }
    const on = caught.includes(i);
    return (
      <button
        type="button"
        className="nh-card"
        style={{ transform: `rotate(${String(card.tilt)}deg)` }}
        aria-label={nameOf(i)}
        aria-pressed={on}
        disabled={locked}
        onClick={() => setCaught(on ? caught.filter((c) => c !== i) : [...caught, i])}
      >
        {direction === "dots" ? (
          <span className="nh-num" aria-hidden="true">
            {card.n}
          </span>
        ) : (
          <Frames n={card.n} fill={card.fill} />
        )}
      </button>
    );
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-numberhunt">
      <div className="nh-sign" role="img" aria-label={direction === "dots" ? `${words.sign}, ${words.dots}: ${String(target)}` : `${words.sign}: ${String(target)}`}>
        <span aria-hidden="true">🦦</span>
        {direction === "dots" ? (
          <Frames n={target} fill="rows" />
        ) : (
          <span className="nh-num" aria-hidden="true">
            {target}
          </span>
        )}
      </div>
      <p className="nh-say">
        <span aria-hidden="true">{hidden > 0 ? "👆 🍃 " : "👆 🔎 "}</span>
        {hidden > 0 ? words.peek : words.all}
      </p>
      <div className="nh-creek" role="group" aria-label={words.creek}>
        {creek.map((s, k) => (
          <div key={k} className="nh-spot">
            {typeof s === "number" ? (
              spot(s)
            ) : (
              <span className="nh-thing" aria-hidden="true">
                {s}
              </span>
            )}
          </div>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || hidden > 0 || caught.length === 0} onClick={() => send([...caught].sort((a, b) => a - b).join("+"))}>
        {words.check}
      </button>
      {region}
    </GameShell>
  );
}
