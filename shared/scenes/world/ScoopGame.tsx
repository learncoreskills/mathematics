import { useEffect, useRef, useState, type CSSProperties } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ScoopGame as ScoopData } from "./types.js";

const CSS = `
.fg--w-scoop .sc-line{margin:0;color:var(--ink);font-weight:800;text-align:center}
.fg--w-scoop .sc-heap{max-width:340px;margin:0 auto;text-align:center;font-size:1.3rem;line-height:1.05;letter-spacing:-.25em}
.fg--w-scoop .sc-sample{display:grid;justify-items:center;gap:.2rem;margin:0;color:var(--ink);font-weight:800}
.fg--w-scoop .sc-row{display:grid;grid-template-columns:repeat(5,auto);gap:2px;padding:.3rem .6rem;border:3px dashed var(--c1);border-radius:12px;background:#fff}
.fg--w-scoop .sc-lane{position:relative;width:336px;height:240px;margin:0 auto;border:5px solid var(--c1);border-radius:18px;background:#fff;box-sizing:content-box}
.fg--w-scoop .sc-car{position:absolute;width:48px;height:48px;display:grid;place-items:center;padding:0;border:0;background:transparent;line-height:1}
.fg--w-scoop button.sc-car{cursor:pointer}
.fg--w-scoop .sc-done{background:var(--c2);border-radius:50%}
.fg--w-scoop .sc-num{position:absolute;right:0;bottom:0;min-width:1.3rem;border-radius:999px;background:var(--ink);color:#fff;font-size:.9rem;font-weight:900;text-align:center}
.fg--w-scoop .sc-frames{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center}
.fg--w-scoop .sc-frame{display:grid;grid-template-columns:repeat(5,26px);grid-auto-rows:26px;border:2px solid var(--ink);background:#fff}
.fg--w-scoop .sc-slot{display:grid;place-items:center;border:1px solid var(--ink);font-size:1.05rem}
.fg--w-scoop .sc-judge{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center}
.fg--w-scoop .sc-btn{min-height:56px;min-width:96px;padding:.4rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;font-size:1.05rem;cursor:pointer}
`;

const COLS = 7;
const CELL = 48;
const CAR = "🏎️";

const place = (cell: number, dx: number, dy: number): CSSProperties => ({
  left: (cell % COLS) * CELL + dx,
  top: Math.floor(cell / COLS) * CELL + dy,
});

/** Grab about N: pour cars, stop when it looks like N, count them, then say whether the guess was close. */
export function ScoopGame({ scene, outcome, onAnswer }: SceneRendererProps<ScoopData>) {
  useGameStyles("w-scoop", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [phase, setPhase] = useState<"ready" | "pouring" | "count">("ready");
  const [cars, setCars] = useState(0);
  const [counted, setCounted] = useState<number[]>([]);
  const [missed, setMissed] = useState<"" | "few" | "many">("");
  const [tries, setTries] = useState(0);
  const timer = useRef(0);
  const tick = useRef(0);
  const { target, low, high, sample, clumps, spots, tickMs, size, words, skin, ui } = scene;
  const all = phase === "count" && counted.length === cars;

  useEffect(() => () => window.clearInterval(timer.current), []);

  const halt = (): void => {
    window.clearInterval(timer.current);
    setPhase("count");
  };

  const pour = (): void => {
    let poured = 0;
    setPhase("pouring");
    timer.current = window.setInterval(() => {
      poured = Math.min(spots.length, poured + (clumps[tick.current++ % clumps.length] ?? 1));
      setCars(poured);
      // A pour nobody stops ends when the lane is full.
      if (poured >= spots.length) halt();
    }, tickMs);
  };

  const judge = (said: "few" | "good" | "many"): void => {
    const truth = cars < low ? "few" : cars > high ? "many" : "good";
    if (said !== truth) send("judge");
    else if (truth === "good" || tries > 0) send(truth);
    // The first grab that misses, checked correctly, earns one more grab.
    else {
      setMissed(truth);
      announce(truth === "few" ? words.moreNext : words.lessNext);
    }
  };

  const again = (): void => {
    setTries(tries + 1);
    setMissed("");
    setCounted([]);
    setCars(0);
    setPhase("ready");
  };

  const car = (
    <span aria-hidden="true" style={{ fontSize: size }}>
      {CAR}
    </span>
  );
  const frames = Math.max(1, Math.ceil(counted.length / 10));

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-scoop">
      <p className="sc-line">
        {words.about} {target}
        {words.from} {low} {words.to} {high}
      </p>
      {sample > 0 ? (
        <figure className="sc-sample">
          <div className="sc-row" role="img" aria-label={`${words.sample} ${sample}`}>
            {Array.from({ length: sample }, (_, i) => (
              <span key={i} style={{ fontSize: size * 0.8 }} aria-hidden="true">
                {CAR}
              </span>
            ))}
          </div>
          <figcaption>
            {words.sample} {sample}
          </figcaption>
        </figure>
      ) : null}
      {phase === "count" ? null : (
        <div className="sc-heap" role="img" aria-label={words.heap}>
          {CAR.repeat(36)}
        </div>
      )}
      <div className="sc-lane" role="group" aria-label={words.lane} data-phase={phase}>
        {spots.slice(0, cars).map((s, i) => {
          if (phase !== "count")
            return (
              <span key={i} className="sc-car" style={place(s.cell, s.dx, s.dy)}>
                {car}
              </span>
            );
          const n = counted.indexOf(i) + 1;
          return (
            <button
              key={i}
              type="button"
              className={`sc-car${n > 0 ? " sc-done" : ""}`}
              style={place(s.cell, s.dx, s.dy)}
              disabled={locked || n > 0}
              aria-label={`${words.car} ${i + 1}`}
              onClick={() => {
                setCounted([...counted, i]);
                announce(String(counted.length + 1));
              }}
            >
              {car}
              {n > 0 ? (
                <span className="sc-num" aria-hidden="true">
                  {n}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
      {phase === "ready" ? (
        <button type="button" className="fg-go" disabled={locked} onClick={pour}>
          {words.pour}
        </button>
      ) : null}
      {phase === "pouring" ? (
        <button type="button" className="fg-go" disabled={locked || cars === 0} onClick={halt}>
          {words.stop}
        </button>
      ) : null}
      {phase === "count" ? (
        <>
          <p className="sc-line">{all ? `${words.counted}: ${counted.length}` : words.count}</p>
          <div className="sc-frames" role="img" aria-label={`${words.parked}: ${counted.length}`}>
            {Array.from({ length: frames }, (_, f) => (
              <div key={f} className="sc-frame">
                {Array.from({ length: 10 }, (_, i) => (
                  <span key={i} className="sc-slot" aria-hidden="true">
                    {f * 10 + i < counted.length ? CAR : ""}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </>
      ) : null}
      {all && missed === "" ? (
        <div className="sc-judge">
          <button type="button" className="sc-btn" disabled={locked} onClick={() => judge("few")}>
            {words.notEnough}
          </button>
          <button type="button" className="sc-btn" disabled={locked} onClick={() => judge("good")}>
            {words.about} {target}
          </button>
          <button type="button" className="sc-btn" disabled={locked} onClick={() => judge("many")}>
            {words.tooMany}
          </button>
        </div>
      ) : null}
      {missed !== "" ? (
        <>
          <p className="sc-line">{missed === "few" ? words.moreNext : words.lessNext}</p>
          <button type="button" className="fg-go" disabled={locked} onClick={again}>
            {words.again}
          </button>
        </>
      ) : null}
      {region}
    </GameShell>
  );
}
