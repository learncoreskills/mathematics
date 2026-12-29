import { useId, useState, type ReactElement } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ShapeCartGame as ShapeCartData } from "./types.js";

const CSS = `
.fg--w-shapecart .sc-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;margin:0;padding:.6rem;list-style:none;width:min(94vw,560px);border-radius:20px;background:linear-gradient(#e6f6fb,#bfe4ef);border:4px solid var(--c1)}
.fg--w-shapecart .sc-item{display:grid;justify-items:center;gap:.2rem;width:118px;padding:.3rem;border-radius:14px;border:3px solid transparent}
.fg--w-shapecart .sc-now{border-color:var(--c1);background:#fff}
.fg--w-shapecart .sc-item svg{width:100px;height:100px}
.fg--w-shapecart .sc-tag{min-height:1.6rem;font-weight:800;color:var(--ink);text-align:center}
.fg--w-shapecart .sc-group{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;max-width:520px}
.fg--w-shapecart .sc-btn{min-width:110px;min-height:56px;padding:.4rem 1rem;border-radius:14px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.2rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-shapecart .sc-btn[aria-pressed="true"]{background:var(--c2)}
.fg--w-shapecart .sc-btn:disabled{opacity:.4;box-shadow:none}
.fg--w-shapecart .sc-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:.8rem}
.fg--w-shapecart .sc-undo{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

/** Light, middle and dark of each paint. */
const PAINTS: [string, string, string][] = [
  ["#ffd9a8", "#f4a259", "#c9742b"],
  ["#c9ecc0", "#7cc36b", "#4b9440"],
  ["#f9cadb", "#e97aa3", "#bc4d78"],
  ["#d8d0f7", "#9d8be0", "#6b58b5"],
];
const INK = "#23384a";

type Shape = ShapeCartData["shapes"][number];

const polygon = (sides: number, radius: number): string =>
  Array.from({ length: sides }, (_, i) => {
    const a = ((90 + 180 / sides + (i * 360) / sides) * Math.PI) / 180;
    return `${(60 + radius * Math.cos(a)).toFixed(1)},${(60 + radius * Math.sin(a)).toFixed(1)}`;
  }).join(" ");

function drawFlat(s: Shape, fill: string): ReactElement {
  if (s.shape === "circle") return <circle cx="60" cy="60" r="44" fill={fill} />;
  if (s.shape === "triangle") return <polygon points={["60,18 98,86 22,86", "34,20 100,88 20,88", "60,30 108,80 12,80"][s.form]} fill={fill} />;
  if (s.shape === "square") return <rect x="24" y="24" width="72" height="72" fill={fill} />;
  if (s.shape === "rectangle") {
    const [w, h] = [[92, 50], [100, 38], [88, 56]][s.form] ?? [92, 50];
    return <rect x={60 - w! / 2} y={60 - h! / 2} width={w} height={h} fill={fill} />;
  }
  return <polygon points={polygon(s.shape === "pentagon" ? 5 : 6, 48)} fill={fill} />;
}

function drawSolid(s: Shape, [light, mid, dark]: [string, string, string], shine: string): ReactElement {
  switch (s.shape) {
    case "sphere":
      return (
        <>
          <defs>
            <radialGradient id={shine} cx="35%" cy="30%" r="75%">
              <stop offset="0" stopColor="#fff" />
              <stop offset=".4" stopColor={mid} />
              <stop offset="1" stopColor={dark} />
            </radialGradient>
          </defs>
          <circle cx="60" cy="60" r="44" fill={`url(#${shine})`} />
          <path d="M16 60 A44 14 0 0 0 104 60" fill="none" />
          <path d="M16 60 A44 14 0 0 1 104 60" fill="none" strokeDasharray="5 6" />
        </>
      );
    case "cube":
    case "cuboid": {
      const [w, h] = s.shape === "cube" ? [56, 56] : ([[78, 36], [80, 32], [74, 38]][s.form] ?? [78, 36]);
      const d = 22;
      const x = 60 - (w! + d) / 2;
      const y = 60 - (h! + d) / 2 + d;
      return (
        <>
          <polygon points={`${x},${y} ${x + d},${y - d} ${x + w! + d},${y - d} ${x + w!},${y}`} fill={light} />
          <polygon points={`${x + w!},${y} ${x + w! + d},${y - d} ${x + w! + d},${y - d + h!} ${x + w!},${y + h!}`} fill={dark} />
          <rect x={x} y={y} width={w} height={h} fill={mid} />
        </>
      );
    }
    case "cylinder":
      return (
        <>
          <path d="M28 30 L28 90 A32 13 0 0 0 92 90 L92 30 Z" fill={mid} />
          <ellipse cx="60" cy="30" rx="32" ry="13" fill={light} />
        </>
      );
    case "cone":
      return (
        <>
          <path d="M60 14 L24 88 A36 14 0 0 0 96 88 Z" fill={mid} />
          <path d="M60 14 L68 101.6 A36 14 0 0 0 96 88 Z" fill={dark} />
          <path d="M24 88 A36 14 0 0 1 96 88" fill="none" strokeDasharray="5 6" />
        </>
      );
    default:
      return (
        <>
          <polygon points="56,14 16,88 78,100" fill={mid} />
          <polygon points="56,14 78,100 106,74" fill={dark} />
          <path d="M56 14 L44 64 L16 88 M44 64 L106 74" fill="none" strokeDasharray="5 6" />
        </>
      );
  }
}

/** Tide Treasures: for each shape tap Flat or Solid, then its name from that group. */
export function ShapeCartGame({ scene, outcome, onAnswer }: SceneRendererProps<ShapeCartData>) {
  useGameStyles("w-shapecart", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [named, setNamed] = useState<string[]>([]);
  const [group, setGroup] = useState<"flat" | "solid" | null>(null);
  const uid = useId().replace(/:/g, "");
  const { shapes, names, words, skin, ui } = scene;
  const done = named.length >= shapes.length;

  const wordOf = (part: string): string => {
    const [g, id] = part.split(".");
    return names[g === "solid" ? "solid" : "flat"].find((n) => n.id === id)?.word ?? "";
  };
  const undo = (): void => {
    if (group !== null) return setGroup(null);
    const last = named[named.length - 1];
    if (last === undefined) return;
    setNamed(named.slice(0, -1));
    setGroup(last.startsWith("solid.") ? "solid" : "flat");
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-shapecart">
      <ol className="sc-row" aria-label={words.row}>
        {shapes.map((s, i) => {
          const paint = PAINTS[s.paint] ?? PAINTS[0]!;
          const said = named[i];
          return (
            <li key={i} className={`sc-item${i === named.length ? " sc-now" : ""}`} aria-current={i === named.length ? "step" : undefined}>
              <svg viewBox="0 0 120 120" role="img" aria-label={`${words.shape} ${i + 1}`}>
                <g transform={`rotate(${s.turn} 60 60)`} stroke={INK} strokeWidth="3" strokeLinejoin="round">
                  {s.group === "flat" ? drawFlat(s, paint[1]) : drawSolid(s, paint, `sc${uid}-${i}`)}
                </g>
              </svg>
              <span className="sc-tag">{said === undefined ? `${i + 1}` : wordOf(said)}</span>
            </li>
          );
        })}
      </ol>
      <div className="sc-group" role="group" aria-label={words.kinds}>
        {(["flat", "solid"] as const).map((g) => (
          <button key={g} type="button" className="sc-btn" aria-pressed={group === g} disabled={locked || done} onClick={() => setGroup(g)}>
            {words[g]}
          </button>
        ))}
      </div>
      {group !== null && !done && (
        <div className="sc-group" role="group" aria-label={words.names}>
          {names[group].map((n) => (
            <button
              key={n.id}
              type="button"
              className="sc-btn"
              disabled={locked}
              onClick={() => {
                setNamed([...named, `${group}.${n.id}`]);
                setGroup(null);
                announce(n.word);
              }}
            >
              {n.word}
            </button>
          ))}
        </div>
      )}
      <div className="sc-actions">
        <button type="button" className="sc-undo" disabled={locked || (named.length === 0 && group === null)} onClick={undo}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !done} onClick={() => send(named.join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
