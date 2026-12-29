import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { PensGame as PensData } from "./types.js";

const CSS = `
.fg--w-pens .pn-ends{display:flex;justify-content:space-between;gap:1rem;width:min(96vw,680px);align-self:center;font-weight:800;color:var(--ink)}
.fg--w-pens .pn-line{display:flex;flex-wrap:wrap;justify-content:center;gap:.7rem;margin:0;padding:0;list-style:none}
.fg--w-pens .pn-pen{display:flex;flex-direction:column;align-items:center;gap:.4rem;padding:.4rem;border-radius:16px;border:6px solid #8a5a2b;background:repeating-linear-gradient(90deg,#e9f6dc 0 26px,#dcefc9 26px 34px)}
.fg--w-pens .pn-name{margin:0;font-weight:800;color:var(--ink);background:#fff8e7;border-radius:999px;padding:0 .7rem}
.fg--w-pens .pn-field{display:grid;grid-auto-rows:48px}
.fg--w-pens button.pn-animal{width:48px;height:48px;padding:0;border:3px solid transparent;border-radius:50%;background:transparent;line-height:1;cursor:pointer}
.fg--w-pens button.pn-animal[aria-pressed="true"]{border-color:var(--c1);background:#fff}
.fg--w-pens .pn-bar{display:flex;align-items:center;gap:.4rem}
.fg--w-pens .pn-move,.fg--w-pens .pn-slot,.fg--w-pens .pn-tile{min-width:52px;min-height:52px;border-radius:12px;font:inherit;font-weight:800;font-size:1.3rem;color:var(--ink);background:#fff;border:3px solid #8a5a2b;cursor:pointer}
.fg--w-pens .pn-slot{min-width:72px;border-style:dashed;border-color:var(--c1);font-size:1.6rem}
.fg--w-pens .pn-slot[data-full="true"]{border-style:solid;background:#fff8e7}
.fg--w-pens .pn-shelf{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem}
.fg--w-pens .pn-tile[aria-pressed="true"]{background:var(--c2);border-color:var(--c1);transform:translateY(-4px)}
.fg--w-pens button:disabled{cursor:default;opacity:.4}
.fg--w-pens button.pn-animal:disabled,.fg--w-pens .pn-slot:disabled{opacity:1}
`;

/** Pen Counters: count each pen, hang a number tile on it, then slide the pens into a line by size. */
export function PensGame({ scene, outcome, onAnswer }: SceneRendererProps<PensData>) {
  useGameStyles("w-pens", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [order, setOrder] = useState<string[]>(() => scene.pens.map((p) => p.id));
  const [placed, setPlaced] = useState<Record<string, number>>({});
  const [held, setHeld] = useState<number | null>(null);
  const [counted, setCounted] = useState<string[]>([]);
  const { words } = scene;
  const penOf = (id: string): PensData["pens"][number] => scene.pens.find((p) => p.id === id)!;

  const touch = (key: string): void => setCounted((c) => (c.includes(key) ? c.filter((k) => k !== key) : [...c, key]));

  const hang = (id: string): void => {
    const next = { ...placed };
    if (held === null) delete next[id];
    else next[id] = held;
    setPlaced(next);
    setHeld(null);
    announce(`${words.sign} ${penOf(id).many}: ${next[id] ?? "?"}`);
  };

  const move = (at: number, by: -1 | 1): void => {
    const next = [...order];
    [next[at], next[at + by]] = [next[at + by]!, next[at]!];
    setOrder(next);
    announce(`${words.line}: ${next.map((id) => penOf(id).many).join(", ")}`);
  };

  const done = (): void => {
    const miscounted = scene.pens.find((p) => placed[p.id] !== p.cells.length);
    if (miscounted !== undefined) return send(`count-${miscounted.id}`);
    const sizes = order.map((id) => placed[id]!);
    const rising = sizes.every((v, i) => i === 0 || sizes[i - 1]! < v);
    const falling = sizes.every((v, i) => i === 0 || sizes[i - 1]! > v);
    if (scene.dir === "up" ? falling : rising) return send("reverse");
    if (scene.dir === "up" ? !rising : !falling) return send("order");
    send(order.map((id) => `${id}=${placed[id]!}`).join(","));
  };

  return (
    <GameShell skin={scene.skin} title={scene.ui["title"] ?? ""} outcome={outcome} ui={scene.ui} game="w-pens">
      <div className="pn-ends" aria-hidden="true">
        <span>⬅ {words.first}</span>
        <span>{words.last} ➡</span>
      </div>
      <ol className="pn-line" aria-label={words.line}>
        {order.map((id, at) => {
          const pen = penOf(id);
          const tile = placed[id];
          return (
            <li key={id} className="pn-pen">
              <p className="pn-name">{pen.many}</p>
              <div className="pn-field" role="group" aria-label={pen.many} style={{ gridTemplateColumns: `repeat(${scene.cols}, 48px)` }}>
                {pen.cells.map((cell) => {
                  const key = `${id}-${cell}`;
                  return (
                    <button
                      key={key}
                      type="button"
                      className="pn-animal"
                      disabled={locked}
                      aria-label={counted.includes(key) ? `${pen.one}, ${words.counted}` : pen.one}
                      aria-pressed={counted.includes(key)}
                      style={{ gridColumn: (cell % scene.cols) + 1, gridRow: Math.floor(cell / scene.cols) + 1, fontSize: pen.size }}
                      onClick={() => touch(key)}
                    >
                      <span aria-hidden="true">{pen.art}</span>
                    </button>
                  );
                })}
              </div>
              <div className="pn-bar">
                <button type="button" className="pn-move" disabled={locked || at === 0} aria-label={`${words.left} ${pen.many}`} onClick={() => move(at, -1)}>
                  ◀
                </button>
                <button type="button" className="pn-slot" data-full={tile !== undefined} disabled={locked} aria-label={tile === undefined ? `${words.sign} ${pen.many}` : `${words.sign} ${pen.many}: ${tile}`} onClick={() => hang(id)}>
                  {tile ?? "?"}
                </button>
                <button type="button" className="pn-move" disabled={locked || at === order.length - 1} aria-label={`${words.right} ${pen.many}`} onClick={() => move(at, 1)}>
                  ▶
                </button>
              </div>
            </li>
          );
        })}
      </ol>
      <div className="pn-shelf" role="group" aria-label={words.shelf}>
        {scene.tiles.map((t) => (
          <button key={t} type="button" className="pn-tile" disabled={locked || Object.values(placed).includes(t)} aria-label={`${words.tile} ${t}`} aria-pressed={held === t} onClick={() => setHeld(held === t ? null : t)}>
            {t}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || order.some((id) => placed[id] === undefined)} onClick={done}>
        {scene.ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
