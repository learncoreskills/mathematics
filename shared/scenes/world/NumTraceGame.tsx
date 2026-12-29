import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { COLS, GLYPHS, ROWS, joined, judgeTrace, traceId, type Glyph } from "../../world-games/numtrace.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { NumTraceGame as NumTraceData } from "./types.js";

/** One stone's square, in pixels. */
const CELL = 52;

const CSS = `
.fg--w-numtrace .nm-pond{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.fg--w-numtrace .nm-frame{display:grid;grid-template-columns:repeat(5,30px);grid-template-rows:repeat(2,30px);gap:2px;padding:3px;border-radius:8px;background:#57708a}
.fg--w-numtrace .nm-cell{display:flex;align-items:center;justify-content:center;background:#e8f7ff;font-size:21px;line-height:1}
.fg--w-numtrace .nm-boxes{display:flex;justify-content:center;gap:8px}
.fg--w-numtrace .nm-box{position:relative;width:${COLS * CELL}px;height:${ROWS * CELL}px;border-radius:18px;background:#bfe3f5;box-shadow:0 0 0 2px #57708a;touch-action:none;user-select:none}
.fg--w-numtrace .nm-box svg{position:absolute;inset:0;pointer-events:none;z-index:1}
.fg--w-numtrace .nm-grid{display:grid;grid-template-columns:repeat(${COLS},${CELL}px);grid-auto-rows:${CELL}px}
.fg--w-numtrace button.nm-stone{width:48px;height:48px;margin:2px;padding:0;border-radius:50%;border:3px solid #6b7280;background:#f1f5f9;color:#17212b;font-size:1.3rem;font-weight:900;cursor:pointer}
.fg--w-numtrace button.nm-stone[data-inked="true"]{background:var(--c2);border-color:#17212b}
.fg--w-numtrace button.nm-stone[data-start="true"]{background:#c9efb4;border-color:#14562a}
.fg--w-numtrace button.nm-stone:disabled{cursor:default}
.fg--w-numtrace .nm-tools{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
`;

const centre = (s: number): [number, number] => [(s % COLS) * CELL + CELL / 2, Math.floor(s / COLS) * CELL + CELL / 2];

/** The pencil lines of a list of stones: a jump to a stone further away lifts the pencil. */
function runs(stones: readonly number[]): number[][] {
  const out: number[][] = [];
  stones.forEach((s, i) => {
    if (i > 0 && joined(stones[i - 1]!, s)) out[out.length - 1]!.push(s);
    else out.push([s]);
  });
  return out;
}

const points = (stones: readonly number[]): string => stones.map((s) => centre(s).join(",")).join(" ");

/** The model numeral: a grey shape, with an arrow on every step when the way to draw it is shown. */
function Model({ glyph, arrows, label }: { glyph: Glyph; arrows: boolean; label: string }) {
  return (
    <g role="img" aria-label={label}>
      {glyph.map((stroke, i) => (
        <polyline key={i} points={points(stroke)} fill="none" stroke="#475569" strokeOpacity={0.35} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {arrows
        ? glyph.flatMap((stroke, i) =>
            stroke.slice(1).map((to, j) => {
              const [ax, ay] = centre(stroke[j]!);
              const [bx, by] = centre(to);
              const turn = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
              return <path key={`${i}-${j}`} d="M-7 -8L8 0L-7 8Z" fill="#14562a" stroke="#fff" strokeWidth={1.5} transform={`translate(${(ax + bx) / 2} ${(ay + by) / 2}) rotate(${turn})`} />;
            }),
          )
        : null}
    </g>
  );
}

export function NumTraceGame({ scene, outcome, onAnswer }: SceneRendererProps<NumTraceData>) {
  useGameStyles("w-numtrace", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { number, mode, boxes, words, skin, ui } = scene;
  const [steps, setSteps] = useState<{ box: number; stone: number }[]>([]);
  const drawing = useRef<number | null>(null);
  const inBox = (box: number): number[] => steps.filter((s) => s.box === box).map((s) => s.stone);
  const digits = [...String(number)].map(Number);
  const wrong = outcome === "wrong";

  const nameOf = (box: number, stone: number): string =>
    `${boxes > 1 ? `${words.box} ${box + 1}, ` : ""}${words.row} ${Math.floor(stone / COLS) + 1}, ${words.column} ${(stone % COLS) + 1}`;

  const step = (box: number, stone: number): void => {
    if (locked) return;
    setSteps((now) => {
      const last = now.filter((s) => s.box === box).at(-1);
      return last?.stone === stone ? now : [...now, { box, stone }];
    });
    announce(nameOf(box, stone));
  };

  /** A finger sliding over a box steps on every stone whose middle it passes. */
  const slide = (box: number, e: PointerEvent<HTMLDivElement>): void => {
    if (drawing.current !== box) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0) return;
    const x = ((e.clientX - rect.left) / rect.width) * COLS;
    const y = ((e.clientY - rect.top) / rect.height) * ROWS;
    const c = Math.floor(x);
    const r = Math.floor(y);
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS || Math.hypot(x - c - 0.5, y - r - 0.5) > 0.36) return;
    step(box, r * COLS + c);
  };

  const lift = (): void => {
    drawing.current = null;
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-numtrace">
      <div className="nm-pond" role="group" aria-label={words.pond}>
        {Array.from({ length: number > 10 ? 2 : 1 }, (_, f) => (
          <div key={f} className="nm-frame">
            {Array.from({ length: 10 }, (_, i) => (
              <span key={i} className="nm-cell">
                {f * 10 + i < number ? (
                  <span role="img" aria-label={words.fish}>
                    🐟
                  </span>
                ) : null}
              </span>
            ))}
          </div>
        ))}
      </div>
      <div className="nm-boxes">
        {Array.from({ length: boxes }, (_, box) => {
          const digit = digits[box];
          const glyph = digit === undefined ? undefined : GLYPHS[digit]![0]!;
          // The shape is there from the start on the first two tiers, and is shown with arrows after a wrong try.
          const shown = glyph !== undefined && (mode !== "count" || wrong);
          const arrows = mode === "trace" || wrong;
          const inked = inBox(box);
          return (
            <div
              key={box}
              className="nm-box"
              role="group"
              aria-label={boxes > 1 ? `${words.box} ${box + 1}` : words.box}
              onPointerDown={() => {
                drawing.current = box;
              }}
              onPointerMove={(e) => slide(box, e)}
              onPointerUp={lift}
              onPointerCancel={lift}
              onPointerLeave={lift}
            >
              <div className="nm-grid">
                {Array.from({ length: COLS * ROWS }, (_, stone) => {
                  const start = arrows && shown ? glyph.findIndex((s) => s[0] === stone) : -1;
                  const mark = start < 0 ? "" : start === 0 ? "★" : String(start + 1);
                  return (
                    <button
                      key={stone}
                      type="button"
                      className="nm-stone"
                      aria-label={start === 0 ? `${nameOf(box, stone)}, ${words.star}` : nameOf(box, stone)}
                      data-inked={inked.includes(stone)}
                      data-start={start >= 0}
                      disabled={locked}
                      onPointerDown={() => step(box, stone)}
                      onClick={() => step(box, stone)}
                    >
                      <span aria-hidden="true">{mark}</span>
                    </button>
                  );
                })}
              </div>
              <svg width={COLS * CELL} height={ROWS * CELL} viewBox={`0 0 ${COLS * CELL} ${ROWS * CELL}`}>
                {shown ? <Model glyph={glyph} arrows={arrows} label={words.model} /> : null}
                <g aria-hidden="true" data-ink={inked.join("-")}>
                  {runs(inked).map((run, i) => (
                    <polyline key={i} points={points(run.length > 1 ? run : [run[0]!, run[0]!])} fill="none" stroke="#1d4ed8" strokeOpacity={0.8} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
                  ))}
                </g>
              </svg>
            </div>
          );
        })}
      </div>
      <div className="nm-tools">
        <button type="button" className="fg-go" disabled={locked || steps.length === 0} onClick={() => setSteps((now) => now.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || steps.length === 0} onClick={() => setSteps([])}>
          {ui["reset"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || steps.length === 0} onClick={() => send(traceId(judgeTrace(number, Array.from({ length: boxes }, (_, b) => inBox(b)), mode !== "count"), number))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
