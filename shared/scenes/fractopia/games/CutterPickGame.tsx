import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { cutterCode, pieceSizes } from "../../../fractopia-games/cutterPick.js";
import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { CutterPickGame as Data } from "./types.js";

const CSS = `
.fg--cutter-pick .cp-loaves,.fg--cutter-pick .cp-shelf{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;width:100%}
.fg--cutter-pick .cp-loaf,.fg--cutter-pick .cp-cutter{display:flex;flex-direction:column;align-items:center;gap:.2rem;min-height:56px;padding:.45rem;border:3px solid var(--ink);background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer}
.fg--cutter-pick .cp-loaf{width:min(100%,230px);border-radius:22px;border-style:dashed;background:var(--c2)}
.fg--cutter-pick .cp-loaf--stamped{border-style:solid}
.fg--cutter-pick .cp-cutter{width:min(46%,160px);border-radius:14px}
.fg--cutter-pick .cp-cutter[aria-pressed="true"]{background:var(--c2);box-shadow:0 0 0 4px var(--c1);transform:translateY(-3px)}
.fg--cutter-pick button:disabled{cursor:default}
.fg--cutter-pick svg{display:block;width:100%;height:auto}
.fg--cutter-pick .cp-dough{fill:#f6d08a}
.fg--cutter-pick .cp-square{fill:none;stroke:#a86b32;stroke-width:.6}
.fg--cutter-pick .cp-blade{stroke:#3a2e57;stroke-width:2.5;stroke-linecap:round}
.fg--cutter-pick .cp-edge{fill:none;stroke:#8a5520;stroke-width:3}
.fg--cutter-pick .cp-undo{min-height:52px;padding:.3rem 1.2rem;border:3px solid var(--ink);border-radius:999px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer}
.fg--cutter-pick .cp-undo:disabled{opacity:.45}
.fg--cutter-pick.fg--wrong .cp-loaves{animation:fg-shake .4s ease 3}
`;

/** The loaf, plain or with a cutter's blade lines on it. */
function Loaf({ cols, rows, cut }: { cols: number; rows: number; cut?: number[] | undefined }) {
  const squares = rows > 1;
  const w = squares ? 20 : 2;
  const h = squares ? 20 : 44;
  const all = Array.from({ length: cols * rows }, (_, i) => ({ i, x: (i % cols) * w, y: Math.floor(i / cols) * h }));
  return (
    <svg viewBox={`-3 -3 ${cols * w + 6} ${rows * h + 6}`} aria-hidden="true">
      <rect className="cp-dough" x="0" y="0" width={cols * w} height={rows * h} />
      {squares && all.map(({ i, x, y }) => <rect key={i} className="cp-square" x={x} y={y} width={w} height={h} />)}
      {cut !== undefined &&
        all.map(({ i, x, y }) => (
          <g key={i}>
            {i % cols < cols - 1 && cut[i] !== cut[i + 1] && <line className="cp-blade" x1={x + w} y1={y} x2={x + w} y2={y + h} />}
            {i + cols < cut.length && cut[i] !== cut[i + cols] && <line className="cp-blade" x1={x} y1={y + h} x2={x + w} y2={y + h} />}
          </g>
        ))}
      <rect className="cp-edge" x="0" y="0" width={cols * w} height={rows * h} rx="4" />
    </svg>
  );
}

/** Pick the Cutter: pick a cutter up, stamp a loaf with it, then check. */
export function CutterPickGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("cutter-pick", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, cols, rows, cutters, loaves } = scene;
  const [held, setHeld] = useState<number | null>(null);
  const [stamped, setStamped] = useState<(number | null)[]>(() => Array<number | null>(loaves).fill(null));

  const cutterName = (i: number): string => `${ui["cpCutter"]} ${i + 1}`;
  const full = stamped.every((c) => c !== null);
  const empty = stamped.every((c) => c === null);

  const stamp = (loaf: number) => {
    if (locked) return;
    if (held === null) {
      announce(ui["cpFirst"] ?? "");
      return;
    }
    // A cutter is one tool: stamping the other loaf with it takes it off this one.
    setStamped(stamped.map((c, i) => (i === loaf ? held : c === held ? null : c)));
    setHeld(null);
    announce(`${cutterName(held)}, ${ui["cpLoaf"]} ${loaf + 1}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="cutter-pick">
      <div className="cp-loaves">
        {stamped.map((c, loaf) => (
          <button
            key={loaf}
            type="button"
            className={`cp-loaf${c === null ? "" : " cp-loaf--stamped"}`}
            disabled={locked}
            aria-label={`${ui["cpLoaf"]} ${loaf + 1}, ${c === null ? ui["cpEmpty"] : cutterName(c)}`}
            onClick={() => stamp(loaf)}
          >
            <span aria-hidden="true">
              {ui["cpLoaf"]} {loaf + 1}
            </span>
            <Loaf cols={cols} rows={rows} cut={c === null ? undefined : cutters[c]} />
          </button>
        ))}
      </div>
      <p className="fg-hint">{ui["cpTip"]}</p>
      <div className="cp-shelf" role="group" aria-label={ui["cpShelf"]}>
        {cutters.map((cut, i) => (
          <button
            key={i}
            type="button"
            className="cp-cutter"
            disabled={locked}
            aria-pressed={held === i}
            aria-label={`${cutterName(i)}: ${ui[rows > 1 ? "cpSquares" : "cpLengths"]} ${pieceSizes(cut).join(", ")}`}
            onClick={() => setHeld(held === i ? null : i)}
          >
            <span aria-hidden="true">{i + 1}</span>
            <Loaf cols={cols} rows={rows} cut={cut} />
          </button>
        ))}
      </div>
      <button
        type="button"
        className="cp-undo"
        disabled={locked || empty}
        onClick={() => {
          setStamped(Array<number | null>(loaves).fill(null));
          setHeld(null);
        }}
      >
        {ui["cpUndo"]}
      </button>
      <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(stamped.map((c) => cutterCode(cutters[c!]!)).join("+"))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
