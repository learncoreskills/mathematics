import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TensTwinGame as TensTwinData } from "./types.js";

const CSS = `
.fg--w-tenstwin .tt-panel{display:flex;flex-direction:column;align-items:center;gap:.5rem;width:min(94vw,540px);padding:.6rem;border-radius:20px;background:#fff;border:4px solid var(--c1);color:var(--ink)}
.fg--w-tenstwin .tt-line{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.4rem;font-size:1.6rem;font-weight:800;margin:0}
.fg--w-tenstwin .tt-blocks{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:.25rem}
.fg--w-tenstwin .tt-cube{width:48px;height:48px;padding:0;border:0;background:transparent;display:grid;place-items:end center;cursor:pointer}
.fg--w-tenstwin .tt-unit{display:block;width:22px;height:22px;border:2px solid var(--ink);border-radius:4px;background:var(--c1)}
.fg--w-tenstwin .tt-b{background:var(--c2)}
.fg--w-tenstwin .tt-rod{display:block;width:18px;height:100px;border:2px solid var(--ink);border-radius:4px;background:repeating-linear-gradient(to bottom,var(--c1) 0 8.6px,var(--ink) 8.6px 9.6px);animation:fg-pop .3s ease}
.fg--w-tenstwin .tt-rod.tt-b{background:repeating-linear-gradient(to bottom,var(--c2) 0 8.6px,var(--ink) 8.6px 9.6px)}
.fg--w-tenstwin .tt-sep{font-size:1.8rem;font-weight:800;align-self:center;margin:0 .3rem}
.fg--w-tenstwin .tt-box{min-width:68px;min-height:52px;font:inherit;border:3px dashed var(--c1);border-radius:12px;background:#fff;color:var(--ink);cursor:pointer}
.fg--w-tenstwin .tt-on{border-style:solid;background:color-mix(in srgb,var(--c2) 30%,white)}
.fg--w-tenstwin .tt-gap{min-width:68px;text-align:center;border:3px dashed var(--c1);border-radius:12px}
.fg--w-tenstwin .tt-rodbox{display:flex;justify-content:center;gap:.3rem;min-height:108px;min-width:220px;padding:.3rem;border-radius:12px;background:color-mix(in srgb,var(--c1) 12%,white)}
.fg--w-tenstwin .tt-btn{min-width:48px;min-height:48px;padding:.3rem .9rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-weight:800;font-size:1.1rem;cursor:pointer}
.fg--w-tenstwin .tt-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.35rem}
.fg--w-tenstwin button:disabled{opacity:.55;cursor:default}
`;

/** Turbo tens swap: swap cubes for ten-rods, write the little fact, build the missing number. */
export function TensTwinGame({ scene, outcome, onAnswer }: SceneRendererProps<TensTwinData>) {
  useGameStyles("w-tenstwin", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, sign, fact, parts, tens, words, skin, ui } = scene;
  const cubes = parts.reduce((sum, n) => sum + n, 0);
  const typed = mode === "build" ? 0 : 3;
  const [swapped, setSwapped] = useState<number[]>([]);
  const [boxes, setBoxes] = useState<string[]>(["", "", ""]);
  const [active, setActive] = useState(0);
  const [rods, setRods] = useState(0);

  const allSwapped = mode !== "swap" || swapped.length === cubes;
  const needsRods = mode !== "swap";
  const ready = allSwapped && boxes.slice(0, typed).every((v) => v !== "") && (!needsRods || rods > 0);
  const write = (value: string): void => setBoxes(boxes.map((v, i) => (i === active ? value : v)));
  const answer = (): string => [...boxes.slice(0, typed), ...(needsRods ? [String(rods * 10)] : [])].join("|");

  const box = (i: number) => (
    <button
      type="button"
      className={`tt-box${active === i ? " tt-on" : ""}`}
      aria-label={`${words.box} ${i + 1}: ${boxes[i] === "" ? words.empty : boxes[i]}`}
      aria-pressed={active === i}
      disabled={locked || !allSwapped}
      onClick={() => setActive(i)}
    >
      {boxes[i]}
    </button>
  );

  const block = (i: number) => {
    const second = i >= (parts[0] ?? 0) ? " tt-b" : "";
    const done = swapped.includes(i);
    return (
      <button
        key={i}
        type="button"
        className="tt-cube"
        aria-label={`${done ? words.rod : words.cube} ${i + 1}`}
        disabled={locked || mode !== "swap" || done}
        onClick={() => {
          setSwapped([...swapped, i]);
          announce(`${words.rod} ${i + 1}`);
        }}
      >
        <span className={`${done ? "tt-rod" : "tt-unit"}${second}`} aria-hidden="true" />
      </button>
    );
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tenstwin">
      {mode !== "twin" && (
        <div className="tt-panel" role="group" aria-label={words.little}>
          <p className="tt-line">
            {fact[0]} {sign} {fact[1]} = {fact[2]}
          </p>
          <div className="tt-blocks">
            {Array.from({ length: parts[0] ?? 0 }, (_, i) => block(i))}
            <span className="tt-sep" aria-hidden="true">
              {sign}
            </span>
            {Array.from({ length: parts[1] ?? 0 }, (_, i) => block((parts[0] ?? 0) + i))}
          </div>
        </div>
      )}
      <div className="tt-panel" role="group" aria-label={words.tens}>
        <p className="tt-line">
          {tens.map((n, i) => (
            <span key={i} className="tt-line">
              {i === 1 && <span>{sign}</span>}
              {i === 2 && <span>=</span>}
              {n !== 0 ? <span>{n}</span> : mode === "swap" ? box(i) : <span className="tt-gap" aria-label={words.gap} role="img">?</span>}
            </span>
          ))}
        </p>
        {mode === "twin" && (
          <p className="tt-line" role="group" aria-label={words.little}>
            {box(0)}
            <span>{sign}</span>
            {box(1)}
            <span>=</span>
            {box(2)}
          </p>
        )}
        {needsRods && (
          <>
            <div className="tt-rodbox" role="img" aria-label={`${words.rods}: ${rods}`}>
              {Array.from({ length: rods }, (_, i) => (
                <span key={i} className="tt-rod" />
              ))}
            </div>
            <div className="tt-row">
              <button type="button" className="tt-btn" disabled={locked || rods === 0} onClick={() => setRods(rods - 1)}>
                {words.takeRod}
              </button>
              <button type="button" className="tt-btn" disabled={locked || rods >= 10} onClick={() => setRods(rods + 1)}>
                {words.addRod}
              </button>
            </div>
          </>
        )}
      </div>
      {typed > 0 && (
        <div className="tt-row">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
            <button
              key={d}
              type="button"
              className="tt-btn"
              aria-label={`${words.key} ${d}`}
              disabled={locked || !allSwapped || (boxes[active] ?? "").length >= 3}
              onClick={() => write(`${boxes[active] ?? ""}${d}`)}
            >
              {d}
            </button>
          ))}
          <button type="button" className="tt-btn" aria-label={words.erase} disabled={locked || (boxes[active] ?? "") === ""} onClick={() => write("")}>
            ⌫
          </button>
        </div>
      )}
      <button type="button" className="fg-go" disabled={locked || !ready} onClick={() => send(answer())}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
