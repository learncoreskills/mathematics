import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeHopSplit, nextTen } from "../../world-games/hopsplit.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { HopSplitGame as HopSplitData } from "./types.js";

const CSS = `
.fg--w-hopsplit .hs-path{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px;max-width:420px;margin:0 auto;padding:.6rem;border-radius:18px;background:#4a4f5c}
.fg--w-hopsplit .hs-sq{display:flex;flex-direction:column;align-items:center;justify-content:center;width:30px;height:30px;border:3px solid #fff;border-radius:6px;color:#fff;font-weight:900}
.fg--w-hopsplit .hs-named{width:auto;min-width:68px;height:68px;padding:0 4px;background:#fff;color:#1d2330;border-color:var(--c2);font-size:1.5rem}
.fg--w-hopsplit .hs-big{min-width:86px;height:86px;background:#ffd34d;border-color:#b8860b}
.fg--w-hopsplit .hs-arc{padding:.1rem .6rem;border:3px dashed #fff;border-radius:999px;color:#fff;font-size:1.2rem;font-weight:900}
.fg--w-hopsplit .hs-sum{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.4rem;color:var(--ink);font-size:1.5rem;font-weight:900}
.fg--w-hopsplit .hs-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;max-width:340px;margin:0 auto}
.fg--w-hopsplit button.hs-btn{min-width:52px;min-height:48px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.3rem;font-weight:900;cursor:pointer}
.fg--w-hopsplit button.hs-btn[aria-pressed="true"]{background:var(--c2);outline:3px solid var(--ink)}
.fg--w-hopsplit button.hs-btn:disabled{opacity:.5;cursor:default}
`;

type Slot = "ten" | "first" | "second" | "total";
type Values = Record<Slot, string>;
interface State {
  values: Values;
  at: number;
}

const LENGTH: Record<Slot, number> = { ten: 2, first: 1, second: 1, total: 2 };
/** The word that names each box. */
const NAME = { ten: "ten", first: "hop1", second: "hop2", total: "total" } as const;

/** Turbo Hopscotch: split the number being added so hop 1 stops on the next ten, then write where hop 2 ends. */
export function HopSplitGame({ scene, outcome, onAnswer }: SceneRendererProps<HopSplitData>) {
  useGameStyles("w-hopsplit", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { a, b, findTen, squares, words, skin, ui } = scene;
  const slots: Slot[] = findTen ? ["ten", "first", "second", "total"] : ["first", "second", "total"];
  const [history, setHistory] = useState<State[]>([{ values: { ten: "", first: "", second: "", total: "" }, at: 0 }]);
  const now = history[history.length - 1]!;
  const { values, at } = now;
  const ten = findTen ? values.ten || "?" : String(nextTen(a));

  const push = (next: State, spoken: string): void => {
    setHistory([...history, next]);
    announce(spoken);
  };
  const type = (digit: number): void => {
    const slot = slots[at]!;
    // A full box starts again, so a child can retype it without erasing first.
    const written = `${values[slot].length >= LENGTH[slot] ? "" : values[slot]}${digit}`;
    const next = written.length >= LENGTH[slot] ? Math.min(at + 1, slots.length - 1) : at;
    push({ values: { ...values, [slot]: written }, at: next }, `${words[NAME[slot]]} ${written}`);
  };
  const erase = (): void => {
    const back = values[slots[at]!] === "" ? Math.max(0, at - 1) : at;
    const slot = slots[back]!;
    push({ values: { ...values, [slot]: values[slot].slice(0, -1) }, at: back }, words.erase);
  };

  const box = (slot: Slot) => (
    <button
      type="button"
      className="hs-btn"
      aria-label={`${words[NAME[slot]]}: ${values[slot] || words.empty}`}
      aria-pressed={slots[at] === slot}
      disabled={locked}
      onClick={() => push({ values, at: slots.indexOf(slot) }, words[NAME[slot]])}
    >
      {values[slot] || "?"}
    </button>
  );
  const small = squares ? Array.from({ length: nextTen(a) - a - 1 }, (_, i) => <span key={`s${i}`} className="hs-sq" />) : null;
  const complete = slots.every((slot) => values[slot] !== "");

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-hopsplit">
      <div className="hs-path" role="img" aria-label={`${words.path}: ${words.start} ${a}, ${words.big} ${ten}, ${words.end} ${values.total || "?"}`}>
        <span className="hs-sq hs-named">
          <span>🦘</span>
          {a}
        </span>
        <span className="hs-arc">+{values.first || "?"}</span>
        {small}
        <span className="hs-sq hs-named hs-big">
          <span>⭐</span>
          {ten}
        </span>
        <span className="hs-arc">+{values.second || "?"}</span>
        {/* More squares than any second hop needs, so the drawing never shows where it ends. */}
        {squares && Array.from({ length: 9 }, (_, i) => <span key={`e${i}`} className="hs-sq" />)}
        <span className="hs-sq hs-named">
          <span>🏁</span>
          {values.total || "?"}
        </span>
      </div>
      <div className="hs-sum" role="group" aria-label={words.slots}>
        {findTen && (
          <>
            <span aria-hidden="true">⭐</span>
            {box("ten")}
          </>
        )}
        <span>
          {a} + {b} = {a} +
        </span>
        {box("first")}
        <span>+</span>
        {box("second")}
        <span>=</span>
        {box("total")}
      </div>
      <div className="hs-row" role="group" aria-label={words.keys}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
          <button key={d} type="button" className="hs-btn" aria-label={`${words.digit} ${d}`} disabled={locked} onClick={() => type(d)}>
            {d}
          </button>
        ))}
        <button type="button" className="hs-btn" aria-label={words.erase} disabled={locked || slots.every((slot) => values[slot] === "")} onClick={erase}>
          ⌫
        </button>
      </div>
      <div className="hs-row">
        <button type="button" className="hs-btn" disabled={locked || history.length === 1} onClick={() => setHistory(history.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button
          type="button"
          className="fg-go"
          disabled={locked || !complete}
          onClick={() =>
            send(judgeHopSplit({ a, b, findTen }, { ten: Number(values.ten), first: Number(values.first), second: Number(values.second), total: Number(values.total) }))
          }
        >
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
