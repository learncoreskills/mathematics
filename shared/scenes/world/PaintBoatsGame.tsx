import { useState } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgePaint, type Mark, type Paint } from "../../world-games/colournth.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { PaintBoatsGame as PaintBoatsData } from "./types.js";

const CSS = `
.fg--w-paintboats .pb-cards{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
.fg--w-paintboats .pb-card{display:flex;align-items:center;gap:8px;min-height:56px;padding:4px 18px;border-radius:999px;border:4px solid #b9c6d0;background:#fff;color:var(--ink);font-size:1.5rem;font-weight:900}
.fg--w-paintboats button.pb-card{cursor:pointer}
.fg--w-paintboats button.pb-card[aria-pressed="true"]{border-color:var(--ink);background:#fff6c9}
.fg--w-paintboats .pb-creek{width:100%;padding:8px 4px 12px;border-radius:22px;background:linear-gradient(#e4f6ff,#a9dcf5);border:4px solid var(--c1)}
.fg--w-paintboats .pb-flag{display:flex;padding:0 6px;font-size:2.6rem;line-height:1}
.fg--w-paintboats .pb-flag--right{justify-content:flex-end}
.fg--w-paintboats .pb-line{display:flex;gap:2px;overflow-x:auto;padding:4px}
.fg--w-paintboats .pb-boat{flex:1 0 48px;max-width:84px;margin:0 auto;padding:0;border:0;border-radius:12px;background:transparent;cursor:pointer}
.fg--w-paintboats .pb-boat svg{display:block;width:100%;height:auto}
.fg--w-paintboats .pb-boat:disabled{cursor:default}
`;

const FILL: Record<Mark, string> = { "": "#fff", red: "#e0453a", blue: "#2f6fd6" };

/** The paint's own shape (a dot for red, a triangle for blue), so colour is never the only sign. */
function Sign({ paint }: { paint: Paint }) {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      {paint === "red" ? <circle cx="14" cy="14" r="12" fill={FILL.red} /> : <path d="M14 2 L27 26 L1 26 Z" fill={FILL.blue} />}
    </svg>
  );
}

function Boat({ mark }: { mark: Mark }) {
  return (
    <svg viewBox="0 0 60 70" aria-hidden="true">
      <path d="M30 4 L52 42 L8 42 Z" fill={FILL[mark]} stroke="#33424f" strokeWidth="3" strokeLinejoin="round" />
      <path d="M2 46 L58 46 L46 62 L14 62 Z" fill={FILL[mark]} stroke="#33424f" strokeWidth="3" strokeLinejoin="round" />
      {mark === "red" && <circle cx="30" cy="30" r="7" fill="#fff" />}
      {mark === "blue" && <path d="M30 22 L38 36 L22 36 Z" fill="#fff" />}
      <path d="M2 67 q7 -5 14 0 t14 0 t14 0 t14 0" fill="none" stroke="#2b7fb0" strokeWidth="3" />
    </svg>
  );
}

/** Paint the Boats: paint a place in the line, or a number of boats, then say Done. */
export function PaintBoatsGame({ scene, outcome, onAnswer }: SceneRendererProps<PaintBoatsData>) {
  useGameStyles("w-paintboats", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { count, flag, jobs, cards, words, skin, ui } = scene;
  const [marks, setMarks] = useState<Mark[]>(() => Array<Mark>(count).fill(""));
  const [paint, setPaint] = useState<Paint>("red");

  const tap = (at: number) => {
    const next: Mark = marks[at] === paint ? "" : paint;
    setMarks(marks.map((m, i) => (i === at ? next : m)));
    announce(`${words.boat} ${String(at + 1)}${next === "" ? "" : `, ${words[next]}`}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-paintboats">
      <div className="pb-cards">
        {jobs.map((job, i) =>
          jobs.length === 1 ? (
            <span key={job.paint} className="pb-card">
              <Sign paint={job.paint} />
              {cards[i]}
            </span>
          ) : (
            <button
              key={job.paint}
              type="button"
              className="pb-card"
              aria-label={`${job.paint === "red" ? words.redPot : words.bluePot}: ${cards[i]!}`}
              aria-pressed={paint === job.paint}
              disabled={locked}
              onClick={() => setPaint(job.paint)}
            >
              <Sign paint={job.paint} />
              {cards[i]}
            </button>
          ),
        )}
      </div>
      <div className="pb-creek">
        <div className={`pb-flag pb-flag--${flag}`} role="img" aria-label={words.flag}>
          <span aria-hidden="true">🚩</span>
        </div>
        <div className="pb-line" role="group" aria-label={words.line}>
          {marks.map((mark, i) => (
            <button
              key={i}
              type="button"
              className="pb-boat"
              data-mark={mark}
              aria-label={`${words.boat} ${String(i + 1)}${mark === "" ? "" : `, ${words[mark]}`}`}
              aria-pressed={mark !== ""}
              disabled={locked}
              onClick={() => tap(i)}
            >
              <Boat mark={mark} />
            </button>
          ))}
        </div>
      </div>
      <button type="button" className="fg-go" disabled={locked || marks.every((m) => m === "")} onClick={() => send(judgePaint(jobs, flag, marks))}>
        {ui["done"]}
      </button>
      {region}
    </GameShell>
  );
}
