import { useState, type KeyboardEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeCruise } from "../../world-games/gridcruise.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { GridCruiseGame as GridCruiseData } from "./types.js";

const CSS = `
.fg--w-gridcruise .hg-sea{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:2px;width:min(96vw,380px);margin:0 auto;padding:4px;border:4px solid var(--c1);border-radius:14px;background:var(--c1)}
.fg--w-gridcruise .hg-cell{aspect-ratio:1;display:grid;place-items:center;border-radius:4px;background:color-mix(in srgb,var(--c2) 25%,white);color:var(--ink);font-size:.95rem;font-weight:800;line-height:1}
.fg--w-gridcruise .hg-known{background:#fff}
.fg--w-gridcruise .hg-here{outline:3px solid var(--ink);outline-offset:-3px;background:var(--c2);font-size:1.2rem}
.fg--w-gridcruise .hg-helm{display:grid;grid-template-columns:repeat(3,56px);gap:.4rem;justify-content:center}
.fg--w-gridcruise .hg-keys{display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center;max-width:320px;margin:0 auto}
.fg--w-gridcruise button.hg-btn{min-width:52px;min-height:48px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.3rem;font-weight:900;cursor:pointer}
.fg--w-gridcruise button.hg-btn:disabled{opacity:.5;cursor:default}
.fg--w-gridcruise .hg-up{grid-column:2}
.fg--w-gridcruise .hg-left{grid-column:1}
.fg--w-gridcruise .hg-right{grid-column:3}
.fg--w-gridcruise .hg-down{grid-column:2}
.fg--w-gridcruise .hg-line{margin:0;text-align:center;font-size:1.5rem;font-weight:900;color:var(--ink)}
.fg--w-gridcruise .hg-actions{display:flex;justify-content:center;gap:.5rem}
`;

type Way = "up" | "left" | "right" | "down";

interface State {
  square: number;
  written: string;
}

const STEP: Record<Way, number> = { up: -10, left: -1, right: 1, down: 10 };
const ARROW: Record<Way, string> = { up: "⬆️", left: "⬅️", right: "➡️", down: "⬇️" };
const KEYS: Record<string, Way> = { ArrowUp: "up", ArrowLeft: "left", ArrowRight: "right", ArrowDown: "down" };
const SQUARES =Array.from({ length: 100 }, (_, i) => i + 1);
const rowOf = (n: number): number => Math.floor((n - 1) / 10);

/** Whether the boat can sail that way without leaving the chart. */
const open = (square: number, way: Way): boolean => {
  const next = square + STEP[way];
  return next >= 1 && next <= 100 && (way === "up" || way === "down" || rowOf(next) === rowOf(square));
};

/** Hundred Grid Cruise: steer the boat across the foggy hundred chart, then write the number where it stops. */
export function GridCruiseGame({ scene, outcome, onAnswer }: SceneRendererProps<GridCruiseData>) {
  useGameStyles("w-gridcruise", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { start, rows, showRow, arrived, words, skin, ui } = scene;
  const [history, setHistory] = useState<State[]>([{ square: start, written: "" }]);
  const now = history[history.length - 1]!;
  const moved = now.square !== start;

  const push = (next: State, spoken: string): void => {
    setHistory([...history, next]);
    announce(spoken);
  };

  const sail = (way: Way): void => {
    if (locked || !open(now.square, way)) return;
    push({ ...now, square: now.square + STEP[way] }, words[way]);
  };

  const onKeyDown = (e: KeyboardEvent): void => {
    const way = KEYS[e.key];
    if (way === undefined) return;
    e.preventDefault();
    sail(way);
  };

  /** The numbers not under fog: the two corners, the boat's first square and, for the youngest, its row. */
  const known = (n: number): boolean => n === 1 || n === 100 || n === start || (showRow && rowOf(n) === rowOf(start));

  const submit = (): void => {
    const cols = ((now.square - 1) % 10) - ((start - 1) % 10);
    send(judgeCruise(rows, start + 10 * rows, { rows: rowOf(now.square) - rowOf(start), cols, written: Number(now.written) }));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-gridcruise">
      <div onKeyDown={onKeyDown}>
        <div className="hg-sea" role="img" aria-label={`${words.grid} ${words.boat}: ${moved ? words.fog : start}${arrived ? `. ${words.arrived}` : ""}`}>
          {SQUARES.map((n) => (
            <span key={n} className={`hg-cell${known(n) ? " hg-known" : ""}${n === now.square ? " hg-here" : ""}`}>
              {n === now.square ? "⛵" : known(n) ? n : ""}
            </span>
          ))}
        </div>
        <p className="hg-line">
          {arrived ? "🏁" : "⚓"} {start}
        </p>
        <div className="hg-helm">
          {(["up", "left", "right", "down"] as const).map((way) => (
            <button key={way} type="button" className={`hg-btn hg-${way}`} aria-label={words[way]} disabled={locked || !open(now.square, way)} onClick={() => sail(way)}>
              {ARROW[way]}
            </button>
          ))}
        </div>
      </div>
      <p className="hg-line">
        {words.number}: {now.written === "" ? "?" : now.written}
      </p>
      <div className="hg-keys" role="group" aria-label={words.number}>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((d) => (
          <button
            key={d}
            type="button"
            className="hg-btn"
            aria-label={`${words.number} ${d}`}
            disabled={locked || now.written.length >= 3}
            onClick={() => push({ ...now, written: `${now.written}${d}` }, `${words.number} ${now.written}${d}`)}
          >
            {d}
          </button>
        ))}
        <button type="button" className="hg-btn" aria-label={words.erase} disabled={locked || now.written === ""} onClick={() => push({ ...now, written: now.written.slice(0, -1) }, words.erase)}>
          ⌫
        </button>
      </div>
      <div className="hg-actions">
        <button type="button" className="hg-btn" disabled={locked || history.length === 1} onClick={() => setHistory(history.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !moved || now.written === ""} onClick={submit}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
