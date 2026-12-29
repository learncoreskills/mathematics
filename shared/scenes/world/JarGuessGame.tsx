import { useEffect, useRef, useState, type CSSProperties } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { JarGuessGame as JarData } from "./types.js";

const CSS = `
.fg--w-jar .jg-jars{display:flex;flex-wrap:wrap;gap:1rem;justify-content:center;align-items:flex-end}
.fg--w-jar .jg-fig{margin:0;display:grid;justify-items:center;gap:.3rem;color:var(--ink);font-weight:800}
.fg--w-jar .jg-jar{position:relative;width:312px;height:208px;border:5px solid var(--c1);border-top-width:12px;border-radius:14px 14px 30px 30px;background:#fff;box-sizing:content-box}
.fg--w-jar .jg-ref{height:104px;border-style:dashed}
.fg--w-jar .jg-cell{position:absolute;width:48px;height:48px;display:grid;place-items:center;padding:0;border:0;background:transparent}
.fg--w-jar button.jg-cell{cursor:pointer}
.fg--w-jar .jg-dot{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,var(--c2),var(--c1));border:2px solid var(--ink);color:#fff;font-weight:900;font-size:1.05rem}
.fg--w-jar .jg-done .jg-dot{background:var(--ink)}
.fg--w-jar .jg-lid{position:absolute;inset:0;display:grid;place-items:center;font-size:4rem;border-radius:0 0 24px 24px;background:repeating-linear-gradient(45deg,color-mix(in srgb,var(--c1) 22%,white) 0 18px,#fff 18px 36px)}
.fg--w-jar .jg-track{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;border-bottom:6px solid var(--c1);padding:0 .5rem .6rem}
.fg--w-jar .jg-mark,.fg--w-jar .jg-look{min-height:52px;min-width:64px;padding:.3rem 1rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-jar .jg-mark[aria-pressed="true"]{background:var(--c2)}
.fg--w-jar .jg-line{margin:0;color:var(--ink);font-weight:800;text-align:center}
`;

/** How long the jar stays open: long enough to see the pile, too short to count a big one. */
const FLASH_MS = 2000;
const COLS = 6;
const CELL = 52;

const place = (cell: number, dx: number, dy: number): CSSProperties => ({
  left: (cell % COLS) * CELL + 2 + dx,
  bottom: Math.floor(cell / COLS) * CELL + 2 + dy,
});

/** Guess the jar: look, guess "about how many", then count every pellet to check. */
export function JarGuessGame({ scene, outcome, onAnswer }: SceneRendererProps<JarData>) {
  useGameStyles("w-jar", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [looks, setLooks] = useState(0);
  const [open, setOpen] = useState(false);
  const [guess, setGuess] = useState("");
  const [counting, setCounting] = useState(false);
  const [counted, setCounted] = useState<number[]>([]);
  const timer = useRef(0);
  const { pellets, choices, reference, words, skin, ui } = scene;
  const all = counted.length === pellets.length;
  const mine = choices.find((c) => c.id === guess)?.label ?? "";

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const look = (): void => {
    window.clearTimeout(timer.current);
    setLooks(looks + 1);
    setOpen(true);
    timer.current = window.setTimeout(() => setOpen(false), FLASH_MS);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-jar">
      <div className="jg-jars">
        {reference > 0 ? (
          <figure className="jg-fig">
            <div className="jg-jar jg-ref" role="img" aria-label={`${words.sample} ${reference}`}>
              {Array.from({ length: reference }, (_, i) => (
                <span key={i} className="jg-cell" style={place(i, 0, 0)}>
                  <span className="jg-dot" />
                </span>
              ))}
            </div>
            <figcaption>
              {words.sample} {reference}
            </figcaption>
          </figure>
        ) : null}
        <figure className="jg-fig">
          <div className="jg-jar" role="group" aria-label={open || counting ? words.jar : words.closed}>
            {counting
              ? pellets.map((p, i) => {
                  const n = counted.indexOf(i) + 1;
                  return (
                    <button
                      key={i}
                      type="button"
                      className={`jg-cell${n > 0 ? " jg-done" : ""}`}
                      style={place(p.cell, p.dx, p.dy)}
                      disabled={locked || n > 0}
                      aria-label={`${words.pellet} ${i + 1}`}
                      onClick={() => {
                        setCounted([...counted, i]);
                        announce(String(counted.length + 1));
                      }}
                    >
                      <span className="jg-dot" aria-hidden="true">
                        {n > 0 ? n : ""}
                      </span>
                    </button>
                  );
                })
              : open
                ? pellets.map((p, i) => (
                    <span key={i} className="jg-cell" style={place(p.cell, p.dx, p.dy)} aria-hidden="true">
                      <span className="jg-dot" />
                    </span>
                  ))
                : (
                    <span className="jg-lid" aria-hidden="true">
                      ❓
                    </span>
                  )}
          </div>
        </figure>
      </div>
      {counting ? (
        <>
          <p className="jg-line">
            {words.mine}: {mine}
          </p>
          <p className="jg-line">
            {words.counted}: {counted.length}
          </p>
          <button type="button" className="fg-go" disabled={locked || !all} onClick={() => send(guess)}>
            {ui["go"]}
          </button>
        </>
      ) : (
        <>
          {/* One look, and one more if the child blinked. */}
          <button type="button" className="jg-look" disabled={locked || open || looks >= 2} onClick={look}>
            {"👀 "}
            {looks === 0 ? words.look : words.again}
          </button>
          <div className="jg-track" role="group" aria-label={words.guess}>
            {choices.map((c) => (
              <button
                key={c.id}
                type="button"
                className="jg-mark"
                disabled={locked || looks === 0}
                aria-pressed={guess === c.id}
                aria-label={c.label}
                onClick={() => {
                  window.clearTimeout(timer.current);
                  setOpen(false);
                  setGuess(c.id);
                  announce(c.label);
                }}
              >
                {guess === c.id ? "🚩 " : ""}
                {c.label}
              </button>
            ))}
          </div>
          <button type="button" className="fg-go" disabled={locked || guess === ""} onClick={() => setCounting(true)}>
            {words.lock}
          </button>
        </>
      )}
      {region}
    </GameShell>
  );
}
