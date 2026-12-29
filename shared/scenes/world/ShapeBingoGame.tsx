import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ShapeBingoGame as BingoData } from "./types.js";

const CSS = `
.fg--w-shapebingo .sb-caller{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.5rem;padding:.4rem 1rem;border-radius:999px;background:#fff;border:4px solid var(--c2)}
.fg--w-shapebingo .sb-call{margin:0;font-size:1.6rem;font-weight:900;color:var(--ink)}
.fg--w-shapebingo .sb-hear{min-width:48px;min-height:48px;border:3px solid var(--c1);border-radius:999px;background:#fff;cursor:pointer;font-size:1.2rem}
.fg--w-shapebingo .sb-how{margin:0;font-weight:800;color:var(--ink);text-align:center}
.fg--w-shapebingo .sb-card{display:grid;gap:6px;width:min(94vw,360px);padding:8px;border-radius:18px;background:var(--c1)}
.fg--w-shapebingo .sb-cell{position:relative;aspect-ratio:1;min-width:48px;min-height:48px;padding:2px;border:4px solid transparent;border-radius:12px;background:#fff;cursor:pointer}
.fg--w-shapebingo .sb-cell:focus-visible{outline:4px solid var(--ink)}
.fg--w-shapebingo .sb-cell svg{display:block;width:100%;height:100%}
.fg--w-shapebingo .sb-mark{position:absolute;inset:6%;border-radius:50%;border:6px solid var(--c2);background:color-mix(in srgb,var(--c2) 30%,transparent);pointer-events:none}
.fg--w-shapebingo .sb-free{border:4px dashed var(--c2)}
.fg--w-shapebingo .sb-free svg{box-sizing:border-box;padding:10px 10px 0 0}
.fg--w-shapebingo .sb-star{position:absolute;top:0;right:0;font-size:.8rem;line-height:1;pointer-events:none}
.fg--w-shapebingo .sb-line{border-color:var(--ink);background:#fff6c2}
.fg--w-shapebingo .sb-now{outline:5px dashed var(--ink)}
.fg--w-shapebingo .sb-names{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-shapebingo .sb-name{display:flex;gap:.2rem}
.fg--w-shapebingo .sb-name .fg-go{margin:0}
`;

const COLOURS = ["#e5484d", "#2f7fd8", "#f2a007", "#2e9e5b", "#8e4ec6"];
const NAMES = ["circle", "triangle", "square"] as const;
type Cell = BingoData["cells"][number];

function Shape({ cell }: { cell: Cell }) {
  const paint = { fill: COLOURS[cell.colour], stroke: "#1f2933", strokeWidth: 3, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true">
      <g transform={`scale(${cell.scale}) rotate(${cell.angle})`}>
        {cell.points.length > 0 ? <polygon points={cell.points.map((p) => p.join(",")).join(" ")} {...paint} /> : <ellipse rx={cell.rx} ry={cell.ry} {...paint} />}
      </g>
    </svg>
  );
}

/** Reads a name aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/**
 * Shape Bingo: stamp every square holding the called shape, call by call, then name the shapes of the finished line.
 * A wrong card or a wrong name ends the turn and sends the slip.
 */
export function ShapeBingoGame({ scene, outcome, onAnswer }: SceneRendererProps<BingoData>) {
  useGameStyles("w-shapebingo", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { size, cells, free, line, calls, words, skin, ui } = scene;
  const [done, setDone] = useState<number[][]>([]);
  const [marks, setMarks] = useState<number[]>([]);
  const [said, setSaid] = useState<string[]>([]);
  const call = calls[done.length];
  const shouting = call === undefined;
  const stamped = new Set([free, ...done.flat(), ...marks]);

  const toggle = (i: number): void => {
    if (locked || shouting || i === free || done.flat().includes(i)) return;
    setMarks(marks.includes(i) ? marks.filter((m) => m !== i) : [...marks, i]);
  };

  const check = (): void => {
    if (locked || shouting) return;
    const extra = marks.find((i) => cells[i]!.kind !== call);
    if (extra !== undefined) return send(`extra_${cells[extra]!.kind}`);
    if (cells.some((c, i) => c.kind === call && i !== free && !marks.includes(i))) return send("missed");
    setDone([...done, [...marks].sort((a, b) => a - b)]);
    setMarks([]);
    if (done.length + 1 === calls.length) announce(words.bingo);
  };

  const name = (kind: (typeof NAMES)[number]): void => {
    if (locked || said.length >= line.length) return;
    const real = cells[line[said.length]!]!.kind;
    if (kind !== real) return send(`named_${real}`);
    const next = [...said, kind];
    setSaid(next);
    announce(words[`n.${kind}`]);
    if (next.length === line.length) send(`${done.map((s) => s.join(".")).join("/")}|${next.join(".")}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-shapebingo">
      <div className="sb-caller" role="group" aria-label={words.caller}>
        <p className="sb-call">{shouting ? words.bingo : `📣 ${words[`n.${call}`]}`}</p>
        {!shouting && (
          <button type="button" className="sb-hear" aria-label={words.hear} onClick={() => speak(words[`n.${call}`], words.lang)}>
            🔊
          </button>
        )}
      </div>
      <p className="sb-how">{shouting ? words.say : words.how}</p>
      <div className="sb-card" role="group" aria-label={words.card} style={{ gridTemplateColumns: `repeat(${size},1fr)` }}>
        {cells.map((cell, i) => {
          const inLine = shouting && line.includes(i);
          const now = inLine && line[said.length] === i;
          const label = [words[`d.${cell.kind}`], i === free ? words.free : stamped.has(i) ? words.stamped : ""].filter((s) => s !== "").join(", ");
          return (
            <button
              key={cell.id}
              type="button"
              className={`sb-cell${i === free ? " sb-free" : ""}${inLine ? " sb-line" : ""}${now ? " sb-now" : ""}`}
              aria-label={`${label} (${i + 1})`}
              aria-pressed={stamped.has(i)}
              disabled={locked || shouting || i === free}
              onClick={() => toggle(i)}
            >
              <Shape cell={cell} />
              {stamped.has(i) && i !== free && !inLine && <span className="sb-mark" />}
              {i === free && (
                <span className="sb-star" aria-hidden="true">
                  ⭐
                </span>
              )}
            </button>
          );
        })}
      </div>
      {shouting ? (
        <div className="sb-names" role="group" aria-label={words.names}>
          {NAMES.map((kind) => (
            <span key={kind} className="sb-name">
              <button type="button" className="fg-go" disabled={locked} onClick={() => name(kind)}>
                {words[`n.${kind}`]}
              </button>
              <button type="button" className="sb-hear" aria-label={`${words.hear}, ${words[`n.${kind}`]}`} onClick={() => speak(words[`n.${kind}`], words.lang)}>
                🔊
              </button>
            </span>
          ))}
        </div>
      ) : (
        <button type="button" className="fg-go" disabled={locked} onClick={check}>
          {words.check}
        </button>
      )}
      {region}
    </GameShell>
  );
}
