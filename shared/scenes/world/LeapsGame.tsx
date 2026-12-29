import { useState, type DragEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeLeap } from "../../world-games/leaps.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { LeapsGame as LeapsData } from "./types.js";

const CSS = `
.fg--w-leaps .lp-track{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;gap:.3rem;max-width:460px;margin:0 auto;padding:.6rem;border-radius:18px;border-bottom:8px solid #fff;background:#8a4b1f}
.fg--w-leaps .lp-start{display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:64px;height:68px;border:3px solid var(--c2);border-radius:12px;background:#fff;color:#1d2330;font-size:1.5rem;font-weight:900}
.fg--w-leaps .lp-arc{display:flex;align-items:center;justify-content:center;min-width:72px;height:60px;border:4px dashed #fff;border-bottom:0;border-radius:60px 60px 0 0;color:#fff;font-size:1.3rem;font-weight:900}
.fg--w-leaps .lp-small{min-width:56px;height:44px}
.fg--w-leaps .lp-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.35rem;max-width:460px;margin:0 auto;color:var(--ink);font-weight:900}
.fg--w-leaps .lp-row>span{min-width:100%;text-align:center}
.fg--w-leaps button.lp-btn{min-width:48px;min-height:48px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.2rem;font-weight:900;cursor:pointer}
.fg--w-leaps button.lp-box{min-width:68px;height:68px;font-size:1.5rem}
.fg--w-leaps button.lp-btn[aria-pressed="true"]{background:var(--c2);outline:3px solid var(--ink)}
.fg--w-leaps button.lp-btn:disabled{opacity:.5;cursor:default}
`;

type Hop = "big" | "small";
type Box = "land1" | "land2";
interface State {
  dir: Record<Hop, 0 | 1 | -1>;
  size: Record<Hop, number>;
  values: Record<Box, string>;
  at: Box;
}

const EMPTY: State = { dir: { big: 0, small: 0 }, size: { big: 0, small: 0 }, values: { land1: "", land2: "" }, at: "land1" };
const SIZES: Record<Hop, number[]> = { big: [10, 20, 30, 40, 50, 60, 70, 80, 90], small: [1, 2, 3, 4, 5, 6, 7, 8, 9] };

/** Cheetah Leaps: build the second number from a big hop and a small hop, and write where each one lands. */
export function LeapsGame({ scene, outcome, onAnswer }: SceneRendererProps<LeapsData>) {
  useGameStyles("w-leaps", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { a, b, sub, exact, words, skin, ui } = scene;
  const [history, setHistory] = useState<State[]>([EMPTY]);
  const now = history[history.length - 1]!;
  const { dir, size, values, at } = now;

  const push = (next: State, spoken: string): void => {
    setHistory([...history, next]);
    announce(spoken);
  };
  const turn = (hop: Hop, to: 1 | -1): void => push({ ...now, dir: { ...dir, [hop]: to } }, `${words[hop]} ${to > 0 ? words.forward : words.back}`);
  const choose = (hop: Hop, n: number): void => push({ ...now, size: { ...size, [hop]: n } }, `${words[hop]} ${n}`);
  const type = (digit: number): void => {
    // A full box starts again, so a child can retype it without erasing first.
    const written = `${values[at].length >= 2 ? "" : values[at]}${digit}`;
    push({ ...now, values: { ...values, [at]: written }, at: written.length >= 2 ? "land2" : at }, `${words[at]} ${written}`);
  };
  const erase = (): void => {
    const slot: Box = values[at] === "" ? "land1" : at;
    push({ ...now, values: { ...values, [slot]: values[slot].slice(0, -1) }, at: slot }, words.erase);
  };
  const drop = (hop: Hop) => (e: DragEvent) => {
    e.preventDefault();
    const [from, n] = e.dataTransfer.getData("text/plain").split(":");
    if (!locked && from === hop) choose(hop, Number(n));
  };

  const arrow = (hop: Hop): string => `${dir[hop] > 0 ? "+" : dir[hop] < 0 ? "−" : ""}${size[hop] || "?"}`;
  const arc = (hop: Hop) => (
    <span className={`lp-arc${hop === "small" ? " lp-small" : ""}`} onDragOver={(e) => e.preventDefault()} onDrop={drop(hop)}>
      {arrow(hop)}
    </span>
  );
  const box = (slot: Box) => (
    <button
      type="button"
      className="lp-btn lp-box"
      aria-label={`${words[slot]}: ${values[slot] || words.empty}`}
      aria-pressed={at === slot}
      disabled={locked}
      onClick={() => push({ ...now, at: slot }, words[slot])}
    >
      {values[slot] || "?"}
    </button>
  );
  const complete = dir.big !== 0 && dir.small !== 0 && size.big > 0 && size.small > 0 && values.land1 !== "" && values.land2 !== "";

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-leaps">
      <div className="lp-row" aria-hidden="true">
        {a} {sub ? "−" : "+"} {b}
      </div>
      <div className="lp-track" role="group" aria-label={`${words.track}: ${words.start} ${a}, ${words.big} ${arrow("big")}, ${words.small} ${arrow("small")}`}>
        <span className="lp-start">
          <span aria-hidden="true">🐆</span>
          {a}
        </span>
        {arc("big")}
        {box("land1")}
        {arc("small")}
        {box("land2")}
        <span aria-hidden="true">🏁</span>
      </div>
      {(["big", "small"] as const).map((hop) => (
        <div key={hop} className="lp-row" role="group" aria-label={words[hop]}>
          <span aria-hidden="true">{words[hop]}</span>
          {([1, -1] as const).map((to) => (
            <button
              key={to}
              type="button"
              className="lp-btn"
              aria-label={`${words[hop]} ${to > 0 ? words.forward : words.back}`}
              aria-pressed={dir[hop] === to}
              disabled={locked}
              onClick={() => turn(hop, to)}
            >
              {to > 0 ? `${words.forward} ➡` : `⬅ ${words.back}`}
            </button>
          ))}
          {SIZES[hop].map((n) => (
            <button
              key={n}
              type="button"
              className="lp-btn"
              aria-label={`${words[hop]} ${n}`}
              aria-pressed={size[hop] === n}
              disabled={locked}
              draggable={!locked}
              onDragStart={(e) => e.dataTransfer.setData("text/plain", `${hop}:${n}`)}
              onClick={() => choose(hop, n)}
            >
              {n}
            </button>
          ))}
        </div>
      ))}
      <div className="lp-row" role="group" aria-label={words.keys}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
          <button key={d} type="button" className="lp-btn" aria-label={`${words.digit} ${d}`} disabled={locked} onClick={() => type(d)}>
            {d}
          </button>
        ))}
        <button type="button" className="lp-btn" aria-label={words.erase} disabled={locked || (values.land1 === "" && values.land2 === "")} onClick={erase}>
          ⌫
        </button>
      </div>
      <div className="lp-row">
        <button type="button" className="lp-btn" disabled={locked || history.length === 1} onClick={() => setHistory(history.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button
          type="button"
          className="fg-go"
          disabled={locked || !complete}
          onClick={() =>
            send(judgeLeap({ a, b, sub, exact },{ big: dir.big * size.big, small: dir.small * size.small, mid: Number(values.land1), end: Number(values.land2) }))
          }
        >
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
