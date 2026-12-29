import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { PAN, WHOLE, boxAnswer, slicePoints, type BoxShape, type Point, type SliceName } from "../../../fractopia-games/pizzaBox.js";
import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { PizzaBoxGame as Data } from "./types.js";

const CSS = `
.fg--pizza-box .pb-friends{display:flex;gap:.6rem;justify-content:center;margin:0;font-size:2.2rem;line-height:1}
.fg--pizza-box .pb-box{width:min(78vw,260px);padding:8px;border:5px solid #a86b32;border-radius:18px;background:#f2d3a4}
.fg--pizza-box .pb-box--pan{width:min(86vw,330px)}
.fg--pizza-box svg{display:block;width:100%;height:auto;pointer-events:none}
.fg--pizza-box .pb-empty{fill:#fff8ea;stroke:#8a5520;stroke-width:3;stroke-dasharray:7 7}
.fg--pizza-box .pb-slice{fill:#ffd36b;stroke:#b8612a;stroke-width:4;stroke-linejoin:round}
.fg--pizza-box .pb-num{font:900 20px sans-serif;fill:#3a2e57;text-anchor:middle;dominant-baseline:central}
.fg--pizza-box .pb-tip{min-height:2.6em;margin:0;text-align:center;font-weight:800}
.fg--pizza-box .pb-row{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;align-items:center}
.fg--pizza-box .pb-loose{width:118px;min-height:96px;padding:4px;border:3px solid var(--c1);border-radius:16px;background:#fff;cursor:grab;touch-action:none;position:relative}
.fg--pizza-box .pb-loose.pb-drag{z-index:5;cursor:grabbing}
.fg--pizza-box .pb-btn{min-width:56px;min-height:52px;padding:.3rem 1.1rem;border:3px solid var(--ink);border-radius:999px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer}
.fg--pizza-box .pb-btn[aria-pressed="true"]{background:var(--ink);color:#fff}
.fg--pizza-box button:disabled{opacity:.45;cursor:default}
`;

const points = (list: Point[]): string => list.map((p) => p.map((v) => v.toFixed(2)).join(",")).join(" ");

/** A loose slice, drawn at the same scale as every other loose slice. */
function Loose({ shape, units, turn }: { shape: BoxShape; units: number; turn: number }) {
  const a = shape === "round" ? (turn * Math.PI) / 180 : 0;
  const turned = slicePoints(shape, 0, units).map(([x, y]): Point => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)]);
  const mid = (values: number[]): number => (Math.min(...values) + Math.max(...values)) / 2;
  const [w, h] = shape === "round" ? [190, 190] : [130, 110];
  return (
    <svg viewBox={`${mid(turned.map((p) => p[0])) - w / 2} ${mid(turned.map((p) => p[1])) - h / 2} ${w} ${h}`} aria-hidden="true">
      <polygon className="pb-slice" points={points(turned)} />
    </svg>
  );
}

/** The box with the slices put in so far, each one numbered. */
function Box({ shape, slices }: { shape: BoxShape; slices: number[] }) {
  return (
    <svg viewBox={shape === "round" ? "-95 -95 190 190" : "-124 -54 248 108"} aria-hidden="true">
      {shape === "round" ? (
        <circle className="pb-empty" r="90" />
      ) : (
        <rect className="pb-empty" x={-PAN.width / 2} y={-PAN.height / 2} width={PAN.width} height={PAN.height} />
      )}
      {slices.map((units, i) => {
        const start = slices.slice(0, i).reduce((a, b) => a + b, 0);
        const a = (((start + units / 2) * (360 / WHOLE) - 90) * Math.PI) / 180;
        const x = shape === "round" ? 56 * Math.cos(a) : -PAN.width / 2 + ((start + units / 2) * PAN.width) / WHOLE;
        const y = shape === "round" ? 56 * Math.sin(a) : 0;
        return (
          <g key={i}>
            <polygon className="pb-slice" points={points(slicePoints(shape, start, units))} />
            <text className="pb-num" x={x} y={y}>
              {i + 1}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

const FRIENDS = ["🐰", "🐻", "🦊", "🐸"];

/** Fill the Pizza Box: tap or drag loose slices into the box until it is full, name one slice, then check. */
export function PizzaBoxGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("pizza-box", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, friends, shape, sizes, turns } = scene;
  const [slices, setSlices] = useState<number[]>([]);
  const [name, setName] = useState<SliceName | null>(null);
  const [tooBig, setTooBig] = useState(false);
  const [drag, setDrag] = useState<{ i: number; x: number; y: number; dx: number; dy: number } | null>(null);
  const dragged = useRef(false);
  const room = WHOLE - slices.reduce((a, b) => a + b, 0);
  const full = room === 0;
  const letter = (i: number): string => String.fromCharCode(65 + i);
  const tip = full ? ui["pzFull"] : sizes.every((s) => s > room) ? ui["pzStuck"] : tooBig ? ui["pzTooBig"] : ui["pzPut"];

  const put = (units: number) => {
    if (locked || full) return;
    if (units > room) {
      setTooBig(true);
      announce(ui["pzTooBig"] ?? "");
      return;
    }
    setTooBig(false);
    setSlices([...slices, units]);
    announce(`${ui["pzInBox"]} ${slices.length + 1}.${units === room ? ` ${ui["pzFull"]}` : ""}`);
  };

  const takeOut = () => {
    if (locked || slices.length === 0) return;
    setTooBig(false);
    setName(null);
    setSlices(slices.slice(0, -1));
    announce(`${ui["pzInBox"]} ${slices.length - 1}.`);
  };

  const up = (e: PointerEvent<HTMLButtonElement>, units: number) => {
    if (drag === null) return;
    setDrag(null);
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
    dragged.current = true;
    // The dragged slice ignores the pointer, so the box under the finger is found.
    e.currentTarget.style.pointerEvents = "none";
    const target = document.elementFromPoint?.(e.clientX, e.clientY)?.closest("[data-pizza-box]");
    e.currentTarget.style.pointerEvents = "";
    const own = e.currentTarget.closest(".fg");
    if (target != null && own !== null && own.contains(target)) put(units);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="pizza-box">
      <p className="pb-friends" role="img" aria-label={`${ui["pzFriends"]} ${friends}`}>
        {FRIENDS.slice(0, friends).map((face) => (
          <span key={face}>{face}</span>
        ))}
      </p>
      <div className={`pb-box pb-box--${shape}`} data-pizza-box="" role="img" aria-label={`${ui["pzInBox"]} ${slices.length}`}>
        <Box shape={shape} slices={slices} />
      </div>
      <p className="pb-tip">{tip}</p>
      <div className="pb-row">
        {sizes.map((units, i) => (
          <button
            key={units}
            type="button"
            className={`pb-loose${drag?.i === i ? " pb-drag" : ""}`}
            style={drag?.i === i ? { transform: `translate(${drag.dx}px,${drag.dy}px)` } : undefined}
            aria-label={`${ui["slice"]} ${letter(i)}`}
            disabled={locked || full}
            onPointerDown={(e) => {
              dragged.current = false;
              e.currentTarget.setPointerCapture?.(e.pointerId);
              setDrag({ i, x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
            }}
            onPointerMove={(e) => {
              if (drag !== null) setDrag({ ...drag, dx: e.clientX - drag.x, dy: e.clientY - drag.y });
            }}
            onPointerUp={(e) => up(e, units)}
            onPointerCancel={() => setDrag(null)}
            onClick={() => {
              if (dragged.current) dragged.current = false;
              else put(units);
            }}
          >
            <Loose shape={shape} units={units} turn={turns[i] ?? 0} />
          </button>
        ))}
      </div>
      <button type="button" className="pb-btn" disabled={locked || slices.length === 0} onClick={takeOut}>
        {ui["pzTakeOut"]}
      </button>
      <div className="pb-row" role="group" aria-label={ui["pzName"]}>
        <span>{ui["pzName"]}</span>
        {(["h", "q"] as const).map((n) => (
          <button key={n} type="button" className="pb-btn" aria-pressed={name === n} disabled={locked || !full} onClick={() => setName(n)}>
            {n === "h" ? ui["pzHalf"] : ui["pzQuarter"]}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="fg-go"
        disabled={locked || !full || name === null}
        onClick={() => {
          if (name !== null) send(boxAnswer(slices, name));
        }}
      >
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
