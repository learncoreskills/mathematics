import { useState, type CSSProperties } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { chantId, chantOf, COLUMNS, hopSlip, slipId } from "../../world-games/hopchant.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { HopChantGame as HopChantData } from "./types.js";

const CSS = `
.fg--w-hopchant .hc-chant{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px;margin:0;font-weight:800;color:var(--ink)}
.fg--w-hopchant .hc-said{min-width:40px;padding:4px 8px;border-radius:999px;background:#fff;box-shadow:0 0 0 2px var(--c1);text-align:center}
.fg--w-hopchant .hc-creek{display:grid;justify-content:center;gap:8px;padding:10px;border-radius:18px;background:linear-gradient(#bfe6fb,#8fd0f2)}
.fg--w-hopchant .hc-pad{display:flex;flex-direction:column;align-items:center;justify-content:center;width:64px;height:56px;padding:0;border:3px solid #2f7d43;border-radius:50%;background:#a9e29a;color:#12351d;font-family:inherit;font-weight:800;font-size:20px;line-height:1;cursor:pointer}
.fg--w-hopchant .hc-pad[aria-disabled="true"]{cursor:default;opacity:.65}
.fg--w-hopchant .hc-pad.hc-landed{opacity:1;background:#ffe27a;border-color:#a87a00}
.fg--w-hopchant .hc-pad.hc-here{opacity:1;background:#fff;border-color:var(--c1);box-shadow:0 0 0 3px var(--c1)}
.fg--w-hopchant .hc-pad:focus-visible,.fg--w-hopchant .hc-num:focus-visible{outline:4px solid var(--c1);outline-offset:3px}
.fg--w-hopchant .hc-rows{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px;border-radius:18px;background:linear-gradient(#bfe6fb,#8fd0f2)}
.fg--w-hopchant .hc-row{display:flex;align-items:center;gap:3px}
.fg--w-hopchant .hc-row .hc-pad{width:72px;height:48px;margin-left:4px}
.fg--w-hopchant .hc-dot{width:14px;height:14px;border:2px solid #2f7d43;border-radius:50%;background:#a9e29a}
.fg--w-hopchant .hc-dot:nth-child(5){margin-right:8px}
.fg--w-hopchant .hc-dot.hc-passed{border-color:#a87a00;background:#ffe27a}
.fg--w-hopchant .hc-frog{font-size:22px;line-height:1}
.fg--w-hopchant .hc-nums{display:flex;flex-wrap:wrap;justify-content:center;gap:12px}
.fg--w-hopchant .hc-num{min-width:72px;min-height:56px;border:3px solid #2f7d43;border-radius:40% 40% 50% 50%;background:#d8f5cf;color:#12351d;font-family:inherit;font-weight:800;font-size:24px;line-height:1;cursor:pointer}
.fg--w-hopchant .hc-line{margin:0;text-align:center;font-weight:700;color:var(--ink)}
`;

export function HopChantGame({ scene, outcome, onAnswer }: SceneRendererProps<HopChantData>) {
  useGameStyles("w-hopchant", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, step, start, hops, given, choices, words, skin, ui } = scene;
  const [made, setMade] = useState(0);
  // Tier 2: the frog has reached the next pad and waits for its number.
  const [naming, setNaming] = useState(false);
  const chant = chantOf(start, step, hops);
  const from = start + made * step;
  const here = naming ? from + step : from;
  // The last tier does not tell the hop size: `given` holds two numbers to work it out from.
  const said = [...given, ...chant.slice(0, made)];
  const finished = made === hops;

  const say = (n: number): void => {
    announce(`${words.number} ${String(n)}`);
    if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
    const line = new window.SpeechSynthesisUtterance(String(n));
    line.lang = words.lang;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(line);
  };

  const land = (): void => {
    const next = made + 1;
    setNaming(false);
    setMade(next);
    say(from + step);
    if (next === hops) send(chantId(chant));
  };

  const tapPad = (n: number): void => {
    if (locked || finished || naming || n <= from) return;
    const slip = hopSlip(from, n, step);
    if (slip !== undefined) send(slipId(slip));
    else if (mode !== "tap") {
      setNaming(true);
      announce(words.ask);
    } else land();
  };

  const tapNumber = (n: number): void => {
    if (locked || finished) return;
    const slip = hopSlip(from, n, step);
    if (slip !== undefined) send(slipId(slip));
    else land();
  };

  const columns = COLUMNS[step] ?? 4;
  // Whole rows, from the frog's row to a few pads past the landing pad.
  const first = Math.floor(from / columns) * columns;
  const last = Math.floor((from + step + 3) / columns) * columns + columns - 1;
  const pads = Array.from({ length: last - first + 1 }, (_, i) => first + i);

  const pad = (n: number) => {
    const landed = said.includes(n);
    const shown = mode === "tap" || landed;
    const name = n === here ? `${words.frog}${shown ? ` ${String(n)}` : ""}` : shown ? `${words.pad} ${String(n)}` : n > from ? `${words.ahead} ${String(n - from)}` : `${words.behind} ${String(from - n)}`;
    return (
      <button
        key={n}
        type="button"
        className={`hc-pad${n === here ? " hc-here" : landed ? " hc-landed" : ""}`}
        aria-label={name}
        aria-disabled={locked || finished || naming || n <= from}
        onClick={() => tapPad(n)}
      >
        {n === here && (
          <span className="hc-frog" aria-hidden="true">
            🐸
          </span>
        )}
        {shown && <span aria-hidden="true">{n}</span>}
      </button>
    );
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-hopchant">
      <p className="hc-chant" role="group" aria-label={words.chant}>
        <span aria-hidden="true">🎵</span>
        {said.map((n) => (
          <span key={n} className="hc-said">
            {n}
          </span>
        ))}
        {!finished && <span className="hc-said">?</span>}
      </p>
      {step === 10 ? (
        // The whole track to 100 as ten rows of ten pads: a hop is a row, and only the end of a row is tapped.
        <div className="hc-rows" role="group" aria-label={words.track}>
          {here === 0 && (
            <span className="hc-frog" role="img" aria-label={`${words.frog} 0`}>
              🐸
            </span>
          )}
          {Array.from({ length: 10 }, (_, row) => (
            <div key={row} className="hc-row">
              {Array.from({ length: 9 }, (_, i) => (
                <span key={i} className={`hc-dot${row * 10 + i < here ? " hc-passed" : ""}`} aria-hidden="true" />
              ))}
              {pad((row + 1) * 10)}
            </div>
          ))}
        </div>
      ) : (
        <div className="hc-creek" role="group" aria-label={words.track} style={{ gridTemplateColumns: `repeat(${String(columns)},64px)` } as CSSProperties}>
          {pads.map(pad)}
        </div>
      )}
      {!finished && naming && (
        <>
          <p className="hc-line">{words.ask}</p>
          <div className="hc-nums" role="group" aria-label={words.numbers}>
            {(choices[made] ?? []).map((n) => (
              <button key={n} type="button" className="hc-num" aria-label={`${words.number} ${String(n)}`} disabled={locked} onClick={() => tapNumber(n)}>
                {n}
              </button>
            ))}
          </div>
        </>
      )}
      <p className="hc-line">
        {words.hopsLeft} {hops - made}
      </p>
      {region}
    </GameShell>
  );
}
