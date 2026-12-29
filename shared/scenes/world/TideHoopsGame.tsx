import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { HOOP_FIGURES, type HoopRope } from "../../world-games/tidehoops.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TideHoopsGame as TideHoopsData } from "./types.js";

const CSS = `
.fg--w-tidehoops .th-sea{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.5rem;width:min(94vw,560px);min-height:112px;padding:.6rem;border-radius:22px;border:4px solid var(--c1);background:repeating-linear-gradient(175deg,#d4f1f7,#d4f1f7 22px,#bfe7f1 22px,#bfe7f1 30px)}
.fg--w-tidehoops .th-shape{width:92px;height:92px;padding:0;border:0;border-radius:50%;background:transparent;cursor:grab;touch-action:none}
.fg--w-tidehoops .th-shape[aria-pressed="true"]{background:#fff;box-shadow:0 0 0 4px var(--c2)}
.fg--w-tidehoops .th-shape svg{display:block;width:100%;height:100%;pointer-events:none}
.fg--w-tidehoops .th-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;gap:.6rem}
.fg--w-tidehoops .th-hoop{display:flex;flex-direction:column;align-items:center;gap:.3rem;width:min(30vw,180px);min-width:104px;min-height:150px;padding:.4rem;border-radius:44px;border:12px dashed #e4572e;background:#fff}
.fg--w-tidehoops .th-name{width:100%;min-height:52px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-tidehoops .th-in{display:flex;flex-wrap:wrap;justify-content:center}
.fg--w-tidehoops .th-in .th-shape{width:58px;height:58px;cursor:pointer}
.fg--w-tidehoops button:disabled{cursor:default}
`;

const R = 52;

function Rope({ shape }: { shape: HoopRope }) {
  const figure = HOOP_FIGURES[shape.figure];
  const at = ([x, y]: [number, number]): string => `${(x * R * shape.size).toFixed(1)} ${(y * R * shape.size).toFixed(1)}`;
  const line = { fill: "none", stroke: "#8a3d0c", strokeWidth: 6, strokeLinecap: "round", strokeLinejoin: "round" } as const;
  const points = figure.points ?? [];
  const end = figure.bulge && points[0] ? ` Q ${at(figure.bulge)} ${at(points[0])} Z` : figure.gap ? "" : " Z";
  return (
    <svg viewBox="-64 -64 128 128" aria-hidden="true">
      <g transform={`rotate(${shape.turn})`}>
        {figure.round ? (
          <ellipse rx={figure.round[0] * R * shape.size} ry={figure.round[1] * R * shape.size} {...line} />
        ) : (
          <path d={`M ${points.map(at).join(" L ")}${end}`} {...line} />
        )}
      </g>
    </svg>
  );
}

/** Tilted Hoop Sort: float every turned rope shape into the hoop with its name (drag it, or tap it then tap a hoop). */
export function TideHoopsGame({ scene, outcome, onAnswer }: SceneRendererProps<TideHoopsData>) {
  useGameStyles("w-tidehoops", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [chosen, setChosen] = useState<string | null>(null);
  const [moving, setMoving] = useState<{ id: string; x: number; y: number } | null>(null);
  const start = useRef<{ id: string; x: number; y: number } | null>(null);
  const { shapes, hoops, words, skin, ui } = scene;
  const free = shapes.filter((s) => placed[s.id] === undefined);

  const put = (id: string, hoop: string): void => {
    setPlaced((now) => ({ ...now, [id]: hoop }));
    setChosen(null);
    announce(words.placed);
  };
  const takeOut = (id: string): void => {
    setPlaced((now) => Object.fromEntries(Object.entries(now).filter(([k]) => k !== id)));
    announce(words.removed);
  };
  const move = (e: PointerEvent): void => {
    const from = start.current;
    if (!from) return;
    const x = e.clientX - from.x;
    const y = e.clientY - from.y;
    if (moving || Math.hypot(x, y) > 8) setMoving({ id: from.id, x, y });
  };
  const drop = (e: PointerEvent<HTMLButtonElement>): void => {
    const from = start.current;
    start.current = null;
    if (!from || !moving) return;
    // The dragged shape must not hide the hoop under the finger.
    e.currentTarget.style.pointerEvents = "none";
    const under = document.elementFromPoint?.(e.clientX, e.clientY);
    e.currentTarget.style.pointerEvents = "";
    const hoop = under?.closest("[data-hoop]")?.getAttribute("data-hoop");
    setMoving(null);
    if (hoop) put(from.id, hoop);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tidehoops">
      <div className="th-sea" role="group" aria-label={words.pile}>
        {free.map((s) => (
          <button
            key={s.id}
            type="button"
            className="th-shape"
            aria-label={s.label}
            aria-pressed={chosen === s.id}
            disabled={locked}
            style={moving?.id === s.id ? { transform: `translate(${moving.x}px, ${moving.y}px)`, position: "relative", zIndex: 5 } : undefined}
            onPointerDown={(e) => {
              start.current = { id: s.id, x: e.clientX, y: e.clientY };
              e.currentTarget.setPointerCapture?.(e.pointerId);
            }}
            onPointerMove={move}
            onPointerUp={drop}
            onPointerCancel={() => {
              start.current = null;
              setMoving(null);
            }}
            onClick={() => {
              setChosen(chosen === s.id ? null : s.id);
              announce(words.chosen);
            }}
          >
            <Rope shape={s} />
          </button>
        ))}
      </div>
      <div className="th-row">
        {hoops.map((h) => (
          <div key={h.id} className="th-hoop" data-hoop={h.id}>
            <button type="button" className="th-name" aria-label={`${words.hoop} ${h.label}`} disabled={locked} onClick={() => chosen && put(chosen, h.id)}>
              {h.label}
            </button>
            <div className="th-in">
              {shapes
                .filter((s) => placed[s.id] === h.id)
                .map((s) => (
                  <button key={s.id} type="button" className="th-shape" aria-label={`${words.back} ${s.label}`} disabled={locked} onClick={() => takeOut(s.id)}>
                    <Rope shape={s} />
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
      <div className="th-row">
        <button type="button" className="fg-go" disabled={locked || free.length > 0} onClick={() => send(shapes.map((s) => `${s.id}=${placed[s.id] ?? ""}`).join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
