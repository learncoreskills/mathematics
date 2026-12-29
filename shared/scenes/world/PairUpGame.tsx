import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { PairUpGame as PairUpData } from "./types.js";

const CSS = `
.fg--w-pairup .pu-say{margin:0;font-size:1.2rem;font-weight:800;text-align:center}
.fg--w-pairup .pu-board{position:relative;width:min(94vw,360px);border-radius:18px;overflow:hidden;background:#dff0c8;border:3px solid var(--c1)}
.fg--w-pairup .pu-creek{position:absolute;left:0;right:0;background:#bfe3f5}
.fg--w-pairup .pu-lines{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.fg--w-pairup .pu-lines line{stroke:var(--ink);stroke-width:4;stroke-linecap:round}
.fg--w-pairup button.pu-item{position:absolute;width:48px;height:48px;margin:-24px 0 0 -24px;padding:0;border:3px solid transparent;border-radius:50%;background:transparent;line-height:1;cursor:pointer}
.fg--w-pairup button.pu-item[data-paired="true"]{background:#fff;border-color:var(--ink)}
.fg--w-pairup button.pu-item[aria-pressed="true"]{background:#ffe27a;border-color:var(--c1)}
.fg--w-pairup button.pu-item:disabled{cursor:default}
.fg--w-pairup .pu-big{font-size:2.3rem}
.fg--w-pairup .pu-mid{font-size:1.9rem}
.fg--w-pairup .pu-small{font-size:1.35rem}
.fg--w-pairup .pu-answers{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem}
.fg--w-pairup button.pu-answer{min-width:96px;min-height:64px;padding:.3rem .7rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-pairup button.pu-answer span{display:block;font-size:1.8rem;line-height:1.1}
.fg--w-pairup button.pu-answer:disabled{cursor:default;opacity:.45;box-shadow:none}
`;

type Side = "a" | "b";
interface Item {
  side: Side;
  i: number;
}

const ROW = 56;
const CREEK = 34;
const PAD = 6;

/** Pair Them Up: join one of each, then say which group has more or fewer, or that both have the same. */
export function PairUpGame({ scene, outcome, onAnswer }: SceneRendererProps<PairUpData>) {
  useGameStyles("w-pairup", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { a, b, words, skin, ui } = scene;
  const [pairs, setPairs] = useState<[number, number][]>([]);
  const [held, setHeld] = useState<Item | null>(null);
  const need = Math.min(a.spots.length, b.spots.length);
  const done = pairs.length === need;

  const rows = 1 + Math.max(...[...a.spots, ...b.spots].map((s) => s.row));
  const half = rows * ROW + PAD * 2;
  const x = (side: Side, i: number) => {
    const s = (side === "a" ? a : b).spots[i]!;
    return `${String((s.col + 0.5) * 20 + s.dx * 1.6)}%`;
  };
  const y = (side: Side, i: number) => {
    const s = (side === "a" ? a : b).spots[i]!;
    return (side === "a" ? 0 : half + CREEK) + PAD + (s.row + 0.5) * ROW + s.dy * 3;
  };
  const nameOf = (side: Side, i: number) => `${side === "a" ? words.one : words.two} ${String(i + 1)}`;
  const pairOf = (side: Side, i: number) => pairs.findIndex((p) => p[side === "a" ? 0 : 1] === i);

  const tap = (side: Side, i: number) => {
    const at = pairOf(side, i);
    if (at >= 0) {
      setPairs(pairs.filter((_, k) => k !== at));
      setHeld(null);
      return;
    }
    if (held === null || held.side === side) {
      setHeld(held?.side === side && held.i === i ? null : { side, i });
      return;
    }
    const pair: [number, number] = side === "a" ? [i, held.i] : [held.i, i];
    setPairs([...pairs, pair]);
    setHeld(null);
    announce(`${nameOf("a", pair[0])} + ${nameOf("b", pair[1])}: ${words.paired}`);
  };

  const items = (side: Side) => {
    const group = side === "a" ? a : b;
    return (
      <div role="group" aria-label={side === "a" ? words.groupA : words.groupB}>
        {group.spots.map((_, i) => {
          const paired = pairOf(side, i) >= 0;
          return (
            <button
              key={i}
              type="button"
              className={`pu-item pu-${group.size}`}
              style={{ left: x(side, i), top: y(side, i) }}
              aria-label={paired ? `${nameOf(side, i)}, ${words.paired}` : nameOf(side, i)}
              aria-pressed={held?.side === side && held.i === i}
              data-paired={paired}
              disabled={locked}
              onClick={() => tap(side, i)}
            >
              <span aria-hidden="true">{group.face}</span>
            </button>
          );
        })}
      </div>
    );
  };

  const answers = [
    { id: "a", face: a.face, label: words.groupA },
    { id: "b", face: b.face, label: words.groupB },
    { id: "same", face: "=", label: words.same },
  ];

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-pairup">
      <p className="pu-say">
        <span aria-hidden="true">{done ? "👇 " : `👆 ${a.face} ➖ ${b.face} `}</span>
        {done ? words.done : words.start}
      </p>
      <div className="pu-board" role="group" aria-label={words.meadow} style={{ height: half * 2 + CREEK }}>
        <div className="pu-creek" aria-hidden="true" style={{ top: half, height: CREEK }} />
        <svg className="pu-lines" aria-hidden="true">
          {pairs.map(([i, j]) => (
            <line key={`${String(i)}-${String(j)}`} x1={x("a", i)} y1={y("a", i)} x2={x("b", j)} y2={y("b", j)} />
          ))}
        </svg>
        {items("a")}
        {items("b")}
      </div>
      <div className="pu-answers" role="group" aria-label={words.answers}>
        {answers.map((o) => (
          <button key={o.id} type="button" className="pu-answer" aria-label={o.label} disabled={locked || !done} onClick={() => send(o.id)}>
            <span aria-hidden="true">{o.face}</span>
            {o.label}
          </button>
        ))}
      </div>
      {region}
    </GameShell>
  );
}
