import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { docks, spin, type Dock, type JoinShape, type Point } from "../../world-games/slidejoin.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SlideJoinGame as SlideJoinData } from "./types.js";

const COLOURS: [string, string][] = [["#4dd0c4", "#ffb74d"], ["#64b5f6", "#f48fb1"], ["#81c784", "#ba9be8"], ["#ffd54f", "#4fc3f7"]];
const ARROWS = ["→", "↘", "↓", "↙", "←", "↖", "↑", "↗"];
/** How far apart the two tiles wait before sliding (grid units). */
const APART = 1.2;

const CSS = `
.fg--w-slidejoin .sj-beach{width:min(94vw,390px);margin:0 auto;padding:10px;display:flex;flex-direction:column;align-items:center;gap:10px;border-radius:22px;background:linear-gradient(#bfe6fb,#e4f6fd 30%,#f6dfa4 30%,#eecb7c);color:#17212b;box-sizing:border-box}
.fg--w-slidejoin .sj-board{width:100%;height:300px;display:block}
.fg--w-slidejoin .sj-move{transition:transform .5s ease}
.fg--w-slidejoin .sj-move.sj-drag{transition:none}
.fg--w-slidejoin .sj-grab{cursor:grab;touch-action:none}
.fg--w-slidejoin .sj-row{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;min-height:56px}
.fg--w-slidejoin .sj-note{margin:0;min-height:24px;font-weight:800;text-align:center}
.fg--w-slidejoin .sj-btn{min-width:64px;min-height:56px;padding:4px 14px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;border:3px solid #17212b;border-radius:14px;background:#fff;color:#17212b;font:inherit;font-weight:800;font-size:18px;cursor:pointer}
.fg--w-slidejoin .sj-btn[aria-pressed="true"]{background:#fff3b0}
.fg--w-slidejoin button:focus-visible{outline:4px solid #17212b;outline-offset:2px}
@media (prefers-reduced-motion:reduce){.fg--w-slidejoin .sj-move{transition:none}}
`;

const points = (shape: readonly Point[]): string => shape.map((p) => p.join(",")).join(" ");
const shift = (shape: readonly Point[], x: number, y: number): Point[] => shape.map(([px, py]) => [px + x, py + y] as const);

function Icon({ shape }: { shape: JoinShape }) {
  const draw: Partial<Record<JoinShape, string>> = {
    square: "6,6 26,6 26,26 6,26",
    rectangle: "1,9 31,9 31,23 1,23",
    triangle: "16,4 30,28 2,28",
    hexagon: "2,16 9,4 23,4 30,16 23,28 9,28",
  };
  return (
    <svg width={32} height={32} viewBox="0 0 32 32" aria-hidden="true">
      {shape === "circle" ? <circle cx={16} cy={16} r={13} fill="#fff" stroke="#17212b" strokeWidth={3} /> : <polygon points={draw[shape]} fill="#fff" stroke="#17212b" strokeWidth={3} />}
    </svg>
  );
}

export function SlideJoinGame({ scene, outcome, onAnswer }: SceneRendererProps<SlideJoinData>) {
  useGameStyles("w-slidejoin", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { a, b, slide, names, icons, words, skin, ui } = scene;
  const [turn, setTurn] = useState(scene.turn);
  const [joined, setJoined] = useState<Dock>();
  const [drag, setDrag] = useState<Point>();
  const from = useRef<Point | undefined>(undefined);
  const svg = useRef<SVGSVGElement>(null);

  const naming = slide !== undefined;
  const tile = naming ? b : spin(b, 2 * turn);
  const all = docks(a, tile);
  const ways = naming ? all.filter((d) => Math.hypot(d.x - slide[0], d.y - slide[1]) < 1e-6) : all;

  // Where the moving tile waits: straight back from its place when there is one place, below the still tile otherwise.
  const bottom = Math.max(...a.map((p) => p[1]));
  let park: Point = [0, bottom + 2.2];
  if (naming) {
    const angle = (ways[0]!.dir * Math.PI) / 4;
    park = [slide[0] + APART * Math.cos(angle), slide[1] + APART * Math.sin(angle)];
  }

  // One view that holds every place the tile can be, so nothing jumps when it moves or turns.
  const everywhere: Point[] = [...a];
  for (const t of naming ? [0] : [0, 1, 2, 3]) {
    const other = naming ? b : spin(b, 2 * t);
    everywhere.push(...shift(other, park[0], park[1]));
    for (const d of naming ? ways : docks(a, other)) everywhere.push(...shift(other, d.x, d.y));
  }
  const xs = everywhere.map((p) => p[0]);
  const ys = everywhere.map((p) => p[1]);
  const view = [Math.min(...xs) - 0.2, Math.min(...ys) - 0.2, Math.max(...xs) - Math.min(...xs) + 0.4, Math.max(...ys) - Math.min(...ys) + 0.4];

  const join = (d: Dock): void => {
    setJoined(d);
    setDrag(undefined);
    announce(words.joined);
  };

  /** Pointer position in grid units. */
  const unit = (e: PointerEvent): Point => {
    const box = svg.current!.getBoundingClientRect();
    const scale = Math.min(box.width / view[2]!, box.height / view[3]!) || 1;
    return [e.clientX / scale, e.clientY / scale];
  };
  const down = (e: PointerEvent): void => {
    if (locked || joined) return;
    from.current = unit(e);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e: PointerEvent): void => {
    if (!from.current) return;
    const now = unit(e);
    setDrag([now[0] - from.current[0], now[1] - from.current[1]]);
  };
  const up = (): void => {
    from.current = undefined;
    if (drag) {
      const at: Point = [park[0] + drag[0], park[1] + drag[1]];
      const best = [...ways].sort((p, q) => Math.hypot(p.x - at[0], p.y - at[1]) - Math.hypot(q.x - at[0], q.y - at[1]))[0];
      if (best && Math.hypot(best.x - at[0], best.y - at[1]) < 1) join(best);
    }
    setDrag(undefined);
  };

  const where: Point = joined ? [joined.x, joined.y] : drag ? [park[0] + drag[0], park[1] + drag[1]] : park;
  const [still, moving] = COLOURS[scene.colour % COLOURS.length]!;

  // A square is a special rectangle, so that name is right for it too.
  const name = (id: JoinShape): void => send(id === "rectangle" && joined?.shape === "square" ? "square" : id);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-slidejoin">
      <div className="sj-beach">
        <svg ref={svg} className="sj-board" viewBox={view.join(" ")} role="img" aria-label={joined ? words.joined : words.board}>
          <polygon points={points(a)} fill={still} stroke="#17212b" strokeWidth={0.07} strokeLinejoin="round" />
          <g
            className={`sj-move sj-grab${drag ? " sj-drag" : ""}`}
            style={{ transform: `translate(${where[0]}px, ${where[1]}px)` }}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={up}
            onPointerCancel={up}
          >
            <polygon points={points(tile)} fill={moving} stroke="#17212b" strokeWidth={0.07} strokeLinejoin="round" />
          </g>
          {joined ? <polygon points={points(joined.outline)} fill="none" stroke="#17212b" strokeWidth={0.13} strokeLinejoin="round" /> : null}
        </svg>
        {naming ? (
          joined ? (
            <div className="sj-row" role="group" aria-label={words.names}>
              {names.map((n) => (
                <button key={n.id} type="button" className="sj-btn" disabled={locked} onClick={() => name(n.id)}>
                  {icons ? <Icon shape={n.id} /> : null}
                  {n.label}
                </button>
              ))}
            </div>
          ) : (
            <div className="sj-row">
              <button type="button" className="sj-btn" disabled={locked} onClick={() => join(ways[0]!)}>
                {ARROWS[(ways[0]!.dir + 4) % 8]} {words.together}
              </button>
            </div>
          )
        ) : (
          <>
            <div className="sj-row">
              <button
                type="button"
                className="sj-btn"
                disabled={locked}
                onClick={() => {
                  setTurn((turn + 1) % 4);
                  setJoined(undefined);
                }}
              >
                ↻ {words.turn}
              </button>
              {ways.map((d) => (
                <button key={d.dir} type="button" className="sj-btn" aria-label={words[`d${d.dir}` as "d0"]} aria-pressed={joined?.dir === d.dir} disabled={locked} onClick={() => join(d)}>
                  {ARROWS[d.dir]}
                </button>
              ))}
            </div>
            <p className="sj-note">{ways.length === 0 ? words.nofit : ""}</p>
            <button type="button" className="fg-go" disabled={locked || !joined} onClick={() => send(joined!.shape)}>
              {words.done}
            </button>
          </>
        )}
      </div>
      {region}
    </GameShell>
  );
}
