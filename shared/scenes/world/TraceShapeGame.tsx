import { useEffect, useId, useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import type { HuntShape } from "../../world-games/streethunt.js";
import type { TracePoint } from "../../world-games/traceshape.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { Card, Thing } from "./StreetHuntGame.js";
import type { TraceShapeGame as TraceShapeData } from "./types.js";

const CSS = `
.fg--w-traceshape .ts-shore{width:min(94vw,390px);margin:0 auto;padding:10px;border-radius:22px;background:linear-gradient(#bfe6fb,#e9f6fd 62%,#f6e2b0 62%);color:#17212b;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:8px}
.fg--w-traceshape .ts-board{width:min(100%,320px);aspect-ratio:1;touch-action:none;cursor:crosshair;background:#fff;border:3px solid #17212b;border-radius:18px;user-select:none}
.fg--w-traceshape .ts-pencil{min-width:64px;min-height:56px;border:3px solid #17212b;border-radius:16px;background:var(--c2);font-size:28px;cursor:pointer}
.fg--w-traceshape .ts-pick{margin:0;font-weight:800;font-size:20px;text-align:center}
.fg--w-traceshape .ts-album{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}
.fg--w-traceshape .ts-card{display:flex;flex-direction:column;align-items:center;min-width:104px;min-height:96px;padding:6px;border:3px solid #17212b;border-radius:14px;background:#fff;color:#17212b;font:inherit;font-weight:800;font-size:17px;cursor:pointer}
.fg--w-traceshape .ts-card>svg{width:58px;height:58px;pointer-events:none}
.fg--w-traceshape .ts-card:disabled{cursor:default;opacity:.7}
.fg--w-traceshape button:focus-visible{outline:4px solid #17212b;outline-offset:2px}
`;

/** How near a finger must pass to catch a dot, in drawing units. */
const REACH = 9;

const path = (part: TracePoint[]): string => `M${part.map((p) => p.join(" ")).join("L")}`;

function Icon({ shape }: { shape: HuntShape }) {
  if (shape !== "oval") return <Card shape={shape} />;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <ellipse cx={50} cy={50} rx={40} ry={24} fill="#94a3b8" stroke="#17212b" strokeWidth={2.5} />
    </svg>
  );
}

export function TraceShapeGame({ scene, outcome, onAnswer }: SceneRendererProps<TraceShapeData>) {
  useGameStyles("w-traceshape", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { art, angle, stretch, solid, colour, name, parts, cards, words, skin, ui } = scene;
  const shade = `ts-shade-${useId().replace(/\W/g, "")}`;
  const floor = Math.max(...parts.flatMap((part) => part.map((p) => p[1])));
  const [lit, setLit] = useState<boolean[]>(() => parts.map(() => false));
  const last = useRef<TracePoint | null>(null);
  const traced = lit.every(Boolean);

  const light = (found: number[]): void => {
    if (locked || found.length === 0) return;
    // From the newest dots, so two finger moves between two renders lose none.
    setLit((now) => (found.every((i) => now[i]) ? now : now.map((on, i) => on || found.includes(i))));
  };

  useEffect(() => {
    if (traced) announce(words.pick);
  }, [traced, announce, words.pick]);

  const at = (e: PointerEvent<SVGSVGElement>): TracePoint => {
    const box = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - box.left) / (box.width || 1)) * 112 - 6, ((e.clientY - box.top) / (box.height || 1)) * 112 - 6];
  };

  /** Catches every dot along the stretch from the last finger position, so a quick swipe misses none. */
  const sweep = (to: TracePoint): void => {
    const from = last.current ?? to;
    last.current = to;
    const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / 3));
    const found = parts.flatMap((part, i) => {
      const [x, y] = part[0]!;
      for (let s = 0; s <= steps; s++) {
        if (Math.hypot(from[0] + ((to[0] - from[0]) * s) / steps - x, from[1] + ((to[1] - from[1]) * s) / steps - y) <= REACH) return [i];
      }
      return [];
    });
    light(found);
  };

  /** The pencil draws one more part, for keys and for fingers that prefer tapping. */
  const step = (): void => {
    const first = lit.indexOf(false);
    if (first < 0) return;
    light(lit.some(Boolean) ? [first] : [0, 1]);
  };

  const lift = (): void => {
    last.current = null;
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-traceshape">
      <div className="ts-shore" role="group" aria-label={words.stage}>
        <svg
          className="ts-board"
          viewBox="-6 -6 112 112"
          role="img"
          aria-label={name}
          data-traced={traced}
          onPointerDown={(e) => {
            last.current = null;
            sweep(at(e));
          }}
          onPointerMove={(e) => {
            if (last.current !== null) sweep(at(e));
          }}
          onPointerUp={lift}
          onPointerCancel={lift}
          onPointerLeave={lift}
        >
          {solid ? <ellipse cx={50} cy={floor} rx={34} ry={6} fill="#000" opacity={0.18} /> : null}
          <g transform={`rotate(${angle} 50 50) translate(50 50) scale(${stretch[0]} ${stretch[1]}) translate(-50 -50)`}>
            <svg x={0} y={0} width={100} height={100} viewBox="0 0 100 100" overflow="visible">
              <Thing item={{ art, angle: 0, colour }} />
            </svg>
          </g>
          {solid ? (
            <>
              <linearGradient id={shade}>
                <stop offset="0.45" stopColor="#000" stopOpacity={0} />
                <stop offset="1" stopColor="#000" stopOpacity={0.35} />
              </linearGradient>
              <path d={`${path(parts.flat())}Z`} fill={`url(#${shade})`} />
            </>
          ) : null}
          {/* A solid loses its line once traced, so no flat outline is left to be named. */}
          {parts.map((part, i) =>
            !(solid && traced) && lit[i] && lit[(i + 1) % parts.length] ? (
              <g key={`line${i}`} fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d={path(part)} stroke="#17212b" strokeWidth={5} />
                <path d={path(part)} stroke="#ffe34d" strokeWidth={3} />
              </g>
            ) : null,
          )}
          {traced
            ? null
            : parts.map((part, i) => <circle key={`dot${i}`} cx={part[0]![0]} cy={part[0]![1]} r={lit[i] ? 3.4 : 2.6} fill={lit[i] ? "#ffe34d" : "#fff"} stroke="#17212b" strokeWidth={1.4} />)}
        </svg>
        {traced ? (
          <>
            <p className="ts-pick">{words.pick}</p>
            <div className="ts-album">
              {cards.map((card) => (
                <button key={card.id} type="button" className="ts-card fg-go" aria-label={card.label} disabled={locked} onClick={() => send(card.id)}>
                  <Icon shape={card.id} />
                  <span>{card.label}</span>
                </button>
              ))}
            </div>
          </>
        ) : (
          <button type="button" className="ts-pencil" aria-label={words.pencil} disabled={locked} onClick={step}>
            <span aria-hidden="true">✏️</span>
          </button>
        )}
      </div>
      {region}
    </GameShell>
  );
}
