import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { StartLineGame as StartLineData, StartLineStrip } from "./types.js";

const CSS = `
.fg--w-startline .sl-board{width:min(94vw,560px);display:flex;flex-direction:column;gap:.7rem;padding:.6rem;border-radius:20px;background:#fff;border:4px solid var(--c1)}
.fg--w-startline .sl-row{display:flex;flex-direction:column;gap:.35rem}
.fg--w-startline .sl-name{margin:0;font-weight:800;color:var(--ink)}
.fg--w-startline .sl-track{position:relative;height:56px;border-radius:12px;background:color-mix(in srgb,var(--c1) 12%,white)}
.fg--w-startline .sl-line{position:absolute;top:-4px;bottom:-4px;border-left:4px dashed var(--ink)}
.fg--w-startline .sl-bar{position:absolute;top:0;height:56px;display:flex;align-items:center;cursor:grab;touch-action:none;transition:left .15s ease}
.fg--w-startline .sl-bar svg{display:block;width:100%;overflow:visible}
.fg--w-startline .sl-ok{position:absolute;right:.4rem;top:50%;transform:translateY(-50%);font-size:1.6rem;font-weight:900;color:#1b7f3b}
.fg--w-startline .sl-tools{display:flex;gap:.6rem;justify-content:center;flex-wrap:wrap}
.fg--w-startline .sl-btn{min-width:56px;min-height:48px;padding:.3rem .9rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;font-size:1.1rem;cursor:pointer}
.fg--w-startline .sl-answers{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-startline .sl-answer{display:flex;align-items:center;gap:.5rem;min-height:60px}
.fg--w-startline .sl-answer svg{width:44px;height:32px}
.fg--w-startline .sl-btn:disabled{opacity:.5;cursor:default}
.fg--w-startline .sl-note{min-height:1.4em;margin:0;font-weight:800;color:var(--ink);text-align:center}
`;

const LOOK: Record<StartLineStrip["thing"], { color: string; height: number }> = {
  redRibbon: { color: "#d7263d", height: 14 },
  blueRibbon: { color: "#1565c0", height: 14 },
  yellowRope: { color: "#e0a100", height: 12 },
  greenPlank: { color: "#2e7d32", height: 32 },
  bluePipe: { color: "#1565c0", height: 26 },
};

/** The thing itself; both ends are cut square so they can be compared. Wavy while curled. */
function Thing({ thing, wavy }: { thing: StartLineStrip["thing"]; wavy: boolean }) {
  const { color, height } = LOOK[thing];
  if (wavy) {
    return (
      <svg height={44} viewBox="0 0 100 44" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 22 Q6.25 -4 12.5 22 T25 22 T37.5 22 T50 22 T62.5 22 T75 22 T87.5 22 T100 22" fill="none" stroke={color} strokeWidth={height * 0.6} vectorEffect="non-scaling-stroke" />
      </svg>
    );
  }
  return (
    <svg height={height} viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
      <rect width="100" height={height} fill={color} />
      {thing === "yellowRope" ? <path d={`M0 ${height / 2}H100`} stroke="#7a5200" strokeWidth="3" strokeDasharray="4 3" /> : null}
      {thing === "greenPlank" ? <path d={`M0 ${height / 3}H100M0 ${(2 * height) / 3}H100`} stroke="#14501a" strokeWidth="1.5" /> : null}
      {thing === "bluePipe" ? <rect y={height * 0.18} width="100" height={height * 0.18} fill="#90caf9" /> : null}
    </svg>
  );
}

/** Start Line: slide two crooked things until their ends line up, then tap the longer or shorter one. */
export function StartLineGame({ scene, outcome, onAnswer }: SceneRendererProps<StartLineData>) {
  useGameStyles("w-startline", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { rows, track, line, tick, choices, words, skin, ui } = scene;
  const [at, setAt] = useState<number[]>(() => rows.map((r) => r.start));
  const [straight, setStraight] = useState<boolean[]>(() => rows.map((r) => r.curl === undefined));
  const [note, setNote] = useState("");
  const drag = useRef<{ row: number; x: number; start: number; step: number } | undefined>(undefined);

  const span = (i: number): number => (straight[i] ? rows[i]!.len : rows[i]!.curl!);
  const where = (i: number, start: number, length: number): string =>
    `${rows[i]!.name}, ${words.from} ${start - line}, ${words.to} ${start - line + length}`;

  const move = (i: number, to: number): void => {
    const start = Math.max(0, Math.min(track - span(i), to));
    if (start === at[i]) return;
    setAt((prev) => prev.map((s, j) => (j === i ? start : s)));
    setNote("");
    announce(where(i, start, span(i)));
  };

  const pull = (i: number): void => {
    const start = Math.min(at[i]!, track - rows[i]!.len);
    setStraight((prev) => prev.map((s, j) => (j === i ? true : s)));
    setAt((prev) => prev.map((s, j) => (j === i ? start : s)));
    setNote("");
    announce(where(i, start, rows[i]!.len));
  };

  // Lined up at either end is a fair comparison; a wavy thing has to be straight first.
  const lined = straight.every(Boolean) && (at[0] === at[1] || at[0]! + rows[0]!.len === at[1]! + rows[1]!.len);

  const answer = (id: string): void => {
    if (!lined) {
      const text = straight.every(Boolean) ? words.first : words.curled;
      setNote(text);
      announce(text);
      return;
    }
    send(id);
  };

  const down = (i: number) => (e: PointerEvent<HTMLDivElement>) => {
    if (locked) return;
    const width = e.currentTarget.parentElement?.getBoundingClientRect().width ?? 0;
    if (width <= 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    drag.current = { row: i, x: e.clientX, start: at[i]!, step: width / track };
  };
  const drift = (e: PointerEvent<HTMLDivElement>): void => {
    const d = drag.current;
    if (d !== undefined && !locked) move(d.row, d.start + Math.round((e.clientX - d.x) / d.step));
  };
  const up = (): void => {
    drag.current = undefined;
  };
  const percent = (steps: number): string => `${(steps / track) * 100}%`;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-startline">
      <div className="sl-board">
        {rows.map((r, i) => (
          <div key={r.id} className="sl-row">
            <p className="sl-name">{r.name}</p>
            <div className="sl-track">
              <span className="sl-line" style={{ left: percent(line) }} aria-hidden="true" />
              <div
                className="sl-bar"
                role="img"
                aria-label={where(i, at[i]!, span(i))}
                style={{ left: percent(at[i]!), width: percent(span(i)) }}
                onPointerDown={down(i)}
                onPointerMove={drift}
                onPointerUp={up}
                onPointerCancel={up}
              >
                <Thing thing={r.thing} wavy={!straight[i]} />
              </div>
              {tick && at[i] === line ? (
                <span className="sl-ok" role="img" aria-label={words.flag}>
                  ✓
                </span>
              ) : null}
            </div>
            <div className="sl-tools">
              <button type="button" className="sl-btn" disabled={locked} aria-label={`${words.left} ${r.name}`} onClick={() => move(i, at[i]! - 1)}>
                ◀
              </button>
              <button type="button" className="sl-btn" disabled={locked} aria-label={`${words.right} ${r.name}`} onClick={() => move(i, at[i]! + 1)}>
                ▶
              </button>
              {straight[i] ? null : (
                <button type="button" className="sl-btn" disabled={locked} aria-label={`${words.pull} ${r.name}`} onClick={() => pull(i)}>
                  {"↔ "}
                  {words.pull}
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
      <p className="sl-note" role="status">
        {note}
      </p>
      <div className="sl-answers" role="group" aria-label={words.answers}>
        {choices.map((c, i) => (
          <button key={c.id} type="button" className="sl-btn sl-answer" disabled={locked} aria-label={c.label} onClick={() => answer(c.id)}>
            {rows[i] !== undefined ? (
              <svg viewBox="0 0 44 32" aria-hidden="true">
                <rect x="2" y={16 - LOOK[rows[i]!.thing].height / 2} width="40" height={LOOK[rows[i]!.thing].height} fill={LOOK[rows[i]!.thing].color} />
              </svg>
            ) : (
              <span aria-hidden="true">🟰</span>
            )}
            <span>{c.label}</span>
          </button>
        ))}
      </div>
      {region}
    </GameShell>
  );
}
