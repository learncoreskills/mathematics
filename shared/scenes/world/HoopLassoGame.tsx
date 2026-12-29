import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeLasso, LASSO_COLS, LASSO_ROWS, LASSO_SIZE, tokenName, type Spot } from "../../world-games/hooplasso.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { HoopLassoGame as LassoData, LassoHoop, LassoToken } from "./types.js";

const CSS = `
.fg--w-hooplasso .hl-lawn{position:relative;width:min(94vw,480px);aspect-ratio:${LASSO_COLS}/${LASSO_ROWS};margin:8px auto;border-radius:18px;background:#e4f3d8;outline:6px solid var(--c1)}
.fg--w-hooplasso .hl-hoop{position:absolute;box-sizing:border-box;padding:0;border-radius:28%;cursor:grab;touch-action:none}
.fg--w-hooplasso .hl-hoop0{border:5px solid #222;background:rgba(34,34,34,.07)}
.fg--w-hooplasso .hl-hoop1{border:5px dashed #7b1fa2;background:rgba(123,31,162,.1)}
.fg--w-hooplasso .hl-hoop[aria-pressed="true"]{z-index:1;box-shadow:0 0 0 4px #fff,0 6px 14px rgba(0,0,0,.35)}
.fg--w-hooplasso .hl-token{position:absolute;z-index:2;display:grid;place-items:center;pointer-events:none}
.fg--w-hooplasso .hl-bar{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;margin-top:.4rem}
.fg--w-hooplasso .hl-btn{display:inline-flex;align-items:center;justify-content:center;gap:.4rem;min-height:48px;min-width:48px;padding:.3rem .8rem;border-radius:999px;background:#fff;color:var(--ink);font-weight:800;border:3px solid var(--c1);cursor:pointer}
.fg--w-hooplasso .hl-sign0{border:4px solid #222}
.fg--w-hooplasso .hl-sign1{border:4px dashed #7b1fa2}
.fg--w-hooplasso .hl-sign0[aria-pressed="true"],.fg--w-hooplasso .hl-sign1[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 45%,white)}
.fg--w-hooplasso .hl-btn:disabled{opacity:.5;cursor:default}
`;

const PAINT: Record<string, string> = { red: "#d62828", blue: "#1d6fd8", yellow: "#ffc933" };

const OUTLINES: Record<string, string> = {
  round: "M20 3C30 3 37 10 37 20S30 37 20 37S3 30 3 20S10 3 20 3Z",
  square: "M5 5H35V35H5Z",
  triangle: "M20 3L38 36H2Z",
};

const STRIPES = "M-4 16L16 -4M-4 30L30 -4M4 36L36 4M10 44L44 10M24 44L44 24";

function Token({ t }: { t: LassoToken }) {
  const clip = `hl-clip-${t.id}`;
  const width = t.size === "small" ? "48%" : "76%";
  return (
    <svg width={width} height={width} viewBox="0 0 40 40" aria-hidden="true">
      <path d={OUTLINES[t.shape]} fill={PAINT[t.colour]} />
      {t.stripes === "striped" ? (
        <>
          <clipPath id={clip}>
            <path d={OUTLINES[t.shape]} />
          </clipPath>
          <path d={STRIPES} clipPath={`url(#${clip})`} stroke="#fff" strokeWidth="5" />
        </>
      ) : null}
      <path d={OUTLINES[t.shape]} fill="none" stroke="#222" strokeWidth="2" />
    </svg>
  );
}

/** The sign's picture: paint, an outline, stripes or two sizes; crossed out for "not". */
function SignPicture({ h }: { h: LassoHoop }) {
  return (
    <svg width="32" height="32" viewBox="0 0 40 40" aria-hidden="true">
      {h.trait === "colour" ? <path d="M6 20Q4 6 18 7Q34 2 35 17Q40 34 22 33Q7 38 6 20Z" fill={PAINT[h.value]} stroke="#222" strokeWidth="2" /> : null}
      {h.trait === "shape" ? <path d={OUTLINES[h.value]} fill="none" stroke="#222" strokeWidth="3" /> : null}
      {h.trait === "stripes" ? (
        <>
          <circle cx="20" cy="20" r="17" fill="none" stroke="#222" strokeWidth="2" />
          <path d="M5 26L26 5M9 33L33 9M15 36L36 15" stroke="#222" strokeWidth="3" />
        </>
      ) : null}
      {h.trait === "size" ? (
        <>
          <circle cx="15" cy="20" r="14" fill={h.value === "big" ? "#222" : "none"} stroke="#222" strokeWidth="2" />
          <circle cx="34" cy="28" r="5" fill={h.value === "small" ? "#222" : "none"} stroke="#222" strokeWidth="2" />
        </>
      ) : null}
      {h.not ? <path d="M3 3L37 37M37 3L3 37" stroke="#222" strokeWidth="4" /> : null}
    </svg>
  );
}

const clampSpot = (x: number, y: number): Spot => [Math.max(0, Math.min(LASSO_COLS - LASSO_SIZE, x)), Math.max(0, Math.min(LASSO_ROWS - LASSO_SIZE, y))];

const STEPS = { left: [-1, 0, "⬅"], up: [0, -1, "⬆"], down: [0, 1, "⬇"], right: [1, 0, "➡"] } as const;
const KEYS: Record<string, keyof typeof STEPS> = { ArrowLeft: "left", ArrowUp: "up", ArrowDown: "down", ArrowRight: "right" };

/** Hoop Lasso: move two hoops until each holds exactly the tokens that fit its sign. */
export function HoopLassoGame({ scene, outcome, onAnswer }: SceneRendererProps<LassoData>) {
  useGameStyles("w-hooplasso", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { tokens, hoops, sized, words, skin, ui } = scene;
  const [chosen, setChosen] = useState(0);
  const [moves, setMoves] = useState<Spot[][]>([]);
  const [drag, setDrag] = useState<{ i: number; x: number; y: number; from: Spot; to: Spot } | null>(null);
  const lawn = useRef<HTMLDivElement>(null);
  const at: Spot[] = moves.at(-1) ?? hoops.map((h) => h.start);

  const move = (i: number, to: Spot) => {
    const from = at[i]!;
    if (locked || (from[0] === to[0] && from[1] === to[1])) return;
    setMoves([...moves, at.map((s, n) => (n === i ? to : s))]);
    announce(`${words["hoop"]}: ${hoops[i]!.sign}. ${words["row"]} ${to[1] + 1}, ${words["col"]} ${to[0] + 1}`);
  };
  const step = (i: number, way: keyof typeof STEPS) => move(i, clampSpot(at[i]![0] + STEPS[way][0], at[i]![1] + STEPS[way][1]));

  const dragged = (e: PointerEvent, d: NonNullable<typeof drag>): Spot => {
    const box = lawn.current!.getBoundingClientRect();
    if (!box.width || !box.height) return d.from;
    return clampSpot(d.from[0] + Math.round(((e.clientX - d.x) / box.width) * LASSO_COLS), d.from[1] + Math.round(((e.clientY - d.y) / box.height) * LASSO_ROWS));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-hooplasso">
      <div ref={lawn} className="hl-lawn" role="group" aria-label={words["lawn"]}>
        {hoops.map((h, i) => {
          const spot = drag?.i === i ? drag.to : at[i]!;
          return (
            <button
              key={i}
              type="button"
              className={`hl-hoop hl-hoop${i}`}
              disabled={locked}
              aria-pressed={chosen === i}
              aria-label={`${words["hoop"]}: ${h.sign}`}
              style={{ left: `${(spot[0] / LASSO_COLS) * 100}%`, top: `${(spot[1] / LASSO_ROWS) * 100}%`, width: `${(LASSO_SIZE / LASSO_COLS) * 100}%`, height: `${(LASSO_SIZE / LASSO_ROWS) * 100}%` }}
              onClick={() => setChosen(i)}
              onKeyDown={(e: KeyboardEvent) => {
                const way = KEYS[e.key];
                if (!way) return;
                e.preventDefault();
                setChosen(i);
                step(i, way);
              }}
              onPointerDown={(e) => {
                if (locked) return;
                if ("setPointerCapture" in e.currentTarget) e.currentTarget.setPointerCapture(e.pointerId);
                setChosen(i);
                setDrag({ i, x: e.clientX, y: e.clientY, from: at[i]!, to: at[i]! });
              }}
              onPointerMove={(e) => {
                if (drag?.i === i) setDrag({ ...drag, to: dragged(e, drag) });
              }}
              onPointerUp={(e) => {
                if (drag?.i !== i) return;
                move(i, dragged(e, drag));
                setDrag(null);
              }}
              onPointerCancel={() => setDrag(null)}
            />
          );
        })}
        {tokens.map((t) => (
          <div
            key={t.id}
            className="hl-token"
            role="img"
            aria-label={`${tokenName(words, t, sized)}, ${words["row"]} ${t.row + 1}, ${words["col"]} ${t.col + 1}`}
            style={{ left: `${(t.col / LASSO_COLS) * 100}%`, top: `${(t.row / LASSO_ROWS) * 100}%`, width: `${100 / LASSO_COLS}%`, height: `${100 / LASSO_ROWS}%` }}
          >
            <Token t={t} />
          </div>
        ))}
      </div>
      <div className="hl-bar">
        {hoops.map((h, i) => (
          <button key={i} type="button" className={`hl-btn hl-sign${i}`} disabled={locked} aria-pressed={chosen === i} aria-label={`${words["choose"]}: ${h.sign}`} onClick={() => setChosen(i)}>
            <SignPicture h={h} />
            <span>{h.sign}</span>
          </button>
        ))}
      </div>
      <div className="hl-bar">
        {(Object.keys(STEPS) as (keyof typeof STEPS)[]).map((way) => {
          const next = clampSpot(at[chosen]![0] + STEPS[way][0], at[chosen]![1] + STEPS[way][1]);
          return (
            <button key={way} type="button" className="hl-btn" aria-label={words[way]} disabled={locked || (next[0] === at[chosen]![0] && next[1] === at[chosen]![1])} onClick={() => step(chosen, way)}>
              {STEPS[way][2]}
            </button>
          );
        })}
      </div>
      <div className="hl-bar">
        <button type="button" className="hl-btn" disabled={locked || moves.length === 0} onClick={() => setMoves(moves.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || moves.length === 0} onClick={() => send(judgeLasso(tokens, hoops, at))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
