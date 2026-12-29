import { useState, type ReactNode } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ParcelParadeGame as ParadeData } from "./types.js";

const CSS = `
.fg--w-parade .pp-station{position:relative;width:min(94vw,500px);border-radius:20px;background:color-mix(in srgb,var(--c1) 12%,white);border:4px solid var(--c1);box-sizing:border-box}
.fg--w-parade .pp-balance{aspect-ratio:400/220}
.fg--w-parade .pp-balance>svg{position:absolute;inset:0;width:100%;height:100%}
.fg--w-parade .pp-beam{transform-origin:200px 170px;transition:transform .5s ease}
.fg--w-parade .pp-balance button{position:absolute;transform:translateX(-50%);width:22%;transition:bottom .5s ease}
.fg--w-parade .pp-bench{display:flex;flex-direction:column;gap:8px;padding:8px}
.fg--w-parade .pp-track{display:flex;align-items:center;gap:6px}
.fg--w-parade .pp-track button{width:76px;flex:none}
.fg--w-parade .pp-run{flex:1;height:64px;display:flex;align-items:center;border-left:5px solid var(--ink)}
.fg--w-parade .pp-ribbon{height:22px;border-radius:0 6px 6px 0;border:2px solid #222;border-left:0;box-sizing:border-box;transition:width .5s ease}
.fg--w-parade .pp-sink{display:flex;justify-content:space-around;padding:8px}
.fg--w-parade .pp-pour{display:flex;flex-direction:column;align-items:center;gap:6px;width:40%}
.fg--w-parade .pp-pour button{width:96px}
.fg--w-parade .pp-pour>svg{width:80px;height:140px}
.fg--w-parade .pp-slot{display:flex;align-items:flex-end;justify-content:center;min-width:48px;min-height:64px;padding:2px;border:3px dashed var(--c1);border-radius:12px;background:#fff;cursor:pointer;box-sizing:border-box}
.fg--w-parade .pp-item{display:flex;align-items:flex-end;justify-content:center;width:86px;min-height:80px;padding:4px;border:3px solid var(--c1);border-radius:12px;background:#fff;cursor:pointer;box-sizing:border-box}
.fg--w-parade button[aria-pressed="true"]{border-style:solid;border-color:var(--ink);box-shadow:0 0 0 4px var(--c2)}
.fg--w-parade .pp-item svg,.fg--w-parade .pp-slot svg{display:block;height:auto;pointer-events:none}
.fg--w-parade .pp-quay{display:flex;gap:8px;flex-wrap:wrap;justify-content:center;align-items:flex-end;min-height:92px}
.fg--w-parade .pp-line{display:flex;gap:4px;align-items:flex-end;justify-content:center;width:min(96vw,500px);padding:6px 2px;border-bottom:12px solid #8d6e63;box-sizing:border-box}
.fg--w-parade .pp-line button{flex:1;max-width:76px;min-width:48px;min-height:72px}
.fg--w-parade .pp-place{flex:1;max-width:76px;display:flex;flex-direction:column;align-items:center;gap:2px}
.fg--w-parade .pp-place button{width:100%}
.fg--w-parade .pp-mark{min-height:1.4em;font-size:1.2rem}
.fg--w-parade .pp-end{flex:none;width:34px;align-self:center;text-align:center}
.fg--w-parade .pp-end svg{width:100%}
.fg--w-parade button:disabled{cursor:default;opacity:.7}
@media (prefers-reduced-motion:reduce){.fg--w-parade .pp-beam,.fg--w-parade .pp-balance button,.fg--w-parade .pp-ribbon{transition:none}}
`;

const FILL = { red: "#d7263d", blue: "#1565c0", green: "#2e7d32", yellow: "#f2b705", purple: "#7b1fa2" } as const;
/** A shape per colour, so colour is never the only clue. */
const MARK = { red: "●", blue: "▲", green: "■", yellow: "★", purple: "♥" } as const;
const WIDTH = { 1: "62%", 2: "80%", 3: "100%" } as const;
/** Balance board units. */
const PIVOT_X = 200;
const PIVOT_Y = 170;
const HALF = 130;
const TILT = 13;

type Thing = ParadeData["things"][number];
type Attr = ParadeData["attr"];

/** A closed parcel, a rolled ribbon or a closed jug: nothing on it shows its weight, length or capacity. */
function Closed({ attr, thing }: { attr: Attr; thing: Thing }) {
  const fill = FILL[thing.id];
  return (
    <svg viewBox="0 0 60 56" style={{ width: WIDTH[thing.size] }} aria-hidden="true">
      {attr === "weight" ? (
        <rect x="3" y="6" width="54" height="48" rx="5" fill={fill} stroke="#222" strokeWidth="2.5" />
      ) : attr === "length" ? (
        <>
          <circle cx="30" cy="29" r="25" fill={fill} stroke="#222" strokeWidth="2.5" />
          <circle cx="30" cy="29" r="19" fill="none" stroke="#fff" strokeWidth="1.5" />
        </>
      ) : (
        <>
          <path d="M18 3H38V12C50 18 52 24 52 34V50Q52 54 48 54H8Q4 54 4 50V34C4 24 6 18 18 12Z" fill={fill} stroke="#222" strokeWidth="2.5" />
          <path d="M50 22Q62 26 52 40" fill="none" stroke="#222" strokeWidth="4" />
        </>
      )}
      <circle cx="29" cy="32" r="12" fill="#fff" />
      <text x="29" y="38" textAnchor="middle" fontSize="17" fill="#222">
        {MARK[thing.id]}
      </text>
    </svg>
  );
}

/** The picture at an end of the line: the small or the big amount of this attribute. */
function End({ attr, big }: { attr: Attr; big: boolean }) {
  if (attr === "weight") return <span style={{ fontSize: "1.7rem" }}>{big ? "🪨" : "🪶"}</span>;
  if (attr === "length")
    return (
      <svg viewBox="0 0 34 20">
        <rect x="1" y="6" width={big ? 32 : 9} height="8" rx="2" fill="var(--ink)" />
      </svg>
    );
  return (
    <svg viewBox="0 0 34 44">
      <path d="M5 3L8 41H26L29 3" fill="none" stroke="var(--ink)" strokeWidth="3" />
      <path d={big ? "M7 10H27L26 40H8Z" : "M8 33H26L25 40H9Z"} fill="#2196f3" />
    </svg>
  );
}

/** Parcel Parade: test two things at a time, then line them all up (or find the middle one). */
export function ParcelParadeGame({ scene, outcome, onAnswer }: SceneRendererProps<ParadeData>) {
  useGameStyles("w-parade", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { attr, task, things, words, skin, ui } = scene;
  // Where each thing is: `t0`/`t1` on the two test places, `s0`.. in the line; not listed = on the quay.
  const [at, setAt] = useState<Record<string, string>>({});
  const [held, setHeld] = useState<string>();

  const inPlace = (place: string, where: Record<string, string> = at): Thing | undefined => things.find((t) => where[t.id] === place);
  const sides = (where: Record<string, string>): [Thing | undefined, Thing | undefined] => [inPlace("t0", where), inPlace("t1", where)];
  const describe = (where: Record<string, string>): string => {
    const pair = sides(where);
    return pair
      .map((t, i) => {
        if (t === undefined) return "";
        const other = pair[1 - i];
        return other === undefined ? `${t.name}.` : `${t.name}: ${t.v > other.v ? words.more : words.less}.`;
      })
      .filter(Boolean)
      .join(" ");
  };

  const move = (next: Record<string, string>): void => {
    setAt(next);
    setHeld(undefined);
    const tested = sides(next).some((t, i) => t !== undefined && t !== sides(at)[i]);
    if (tested) announce(describe(next));
  };

  /** A tap on a place: put the held thing there (swapping with what stands there), or pick up what stands there. */
  const tap = (place: string | undefined, there: Thing | undefined): void => {
    if (held === undefined || held === there?.id) {
      setHeld(held === undefined ? there?.id : undefined);
      return;
    }
    const from = at[held];
    if (place === undefined && from === undefined) {
      setHeld(there?.id);
      return;
    }
    const next = { ...at };
    if (place === undefined) delete next[held];
    else next[held] = place;
    if (there !== undefined) {
      if (from === undefined) delete next[there.id];
      else next[there.id] = from;
    }
    move(next);
  };

  const slot = (place: string, label: string, className = "pp-slot", style?: Record<string, string>): ReactNode => {
    const thing = inPlace(place);
    return (
      <button
        key={place}
        type="button"
        className={className}
        style={style}
        disabled={locked}
        aria-pressed={thing !== undefined && held === thing.id}
        aria-label={thing === undefined ? label : `${label}: ${thing.name}`}
        onClick={() => tap(place, thing)}
      >
        {thing === undefined ? null : <Closed attr={attr} thing={thing} />}
      </button>
    );
  };

  const [left, right] = sides(at);
  const angle = Math.sign((right?.v ?? 0) - (left?.v ?? 0)) * TILT;
  const rad = (angle * Math.PI) / 180;
  const pan = (side: number): Record<string, string> => {
    const way = side === 0 ? -1 : 1;
    const x = PIVOT_X + way * HALF * Math.cos(rad);
    const y = PIVOT_Y + way * HALF * Math.sin(rad) - 6;
    return { left: `${x / 4}%`, bottom: `${((220 - y) / 220) * 100}%` };
  };

  const spots = things.map((_, i) => i);
  const middle = (things.length - 1) / 2;
  const full = task === "middle" ? inPlace(`s${middle}`) !== undefined : spots.every((i) => inPlace(`s${i}`) !== undefined);
  const go = (): void => {
    if (!full) return;
    send(task === "middle" ? inPlace(`s${middle}`)!.id : spots.map((i) => inPlace(`s${i}`)!.id).join(","));
  };
  const testLabel = (side: number): string => `${words.test} ${side + 1}`;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-parade">
      <div className={`pp-station ${attr === "weight" ? "pp-balance" : attr === "length" ? "pp-bench" : "pp-sink"}`} role="group" aria-label={`${words.station}. ${describe(at)}`}>
        {attr === "weight" ? (
          <>
            <svg viewBox="0 0 400 220" aria-hidden="true">
              <path d="M200 172 L170 212 H230 Z" fill="var(--c2)" stroke="var(--ink)" strokeWidth="3" />
              <g className="pp-beam" style={{ transform: `rotate(${angle}deg)` }}>
                <rect x={PIVOT_X - HALF - 46} y={PIVOT_Y - 6} width={(HALF + 46) * 2} height="12" rx="6" fill="#a9713d" stroke="#4e2f12" strokeWidth="3" />
              </g>
              <circle cx={PIVOT_X} cy={PIVOT_Y} r="6" fill="var(--ink)" />
            </svg>
            {[0, 1].map((side) => slot(`t${side}`, testLabel(side), "pp-slot", pan(side)))}
          </>
        ) : attr === "length" ? (
          [left, right].map((t, side) => (
            <div key={side} className="pp-track">
              {slot(`t${side}`, testLabel(side))}
              <span className="pp-run" aria-hidden="true">
                <span className="pp-ribbon" style={{ width: `${(t?.v ?? 0) * 10}%`, background: t === undefined ? "transparent" : FILL[t.id], borderWidth: t === undefined ? 0 : undefined }} />
              </span>
            </div>
          ))
        ) : (
          [left, right].map((t, side) => (
            <div key={side} className="pp-pour">
              {slot(`t${side}`, testLabel(side))}
              <svg viewBox="0 0 80 140" aria-hidden="true">
                {t === undefined ? null : <rect x="14" y={132 - t.v * 13} width="52" height={t.v * 13} fill="#2196f3" />}
                <path d="M12 6V134H68V6" fill="none" stroke="var(--ink)" strokeWidth="4" />
              </svg>
            </div>
          ))
        )}
      </div>
      <div className="pp-quay" role="group" aria-label={words.quay}>
        {things
          .filter((t) => at[t.id] === undefined)
          .map((t) => (
            <button key={t.id} type="button" className="pp-item" disabled={locked} aria-pressed={held === t.id} aria-label={t.name} onClick={() => tap(undefined, t)}>
              <Closed attr={attr} thing={t} />
            </button>
          ))}
      </div>
      <div className="pp-line" role="group" aria-label={`${words.line}: ${words.first} → ${words.last}`}>
        <span className="pp-end" aria-hidden="true">
          <End attr={attr} big={scene.dir === "desc"} />
        </span>
        {spots.map((i) => {
          const starred = task === "middle" && i === middle;
          return (
            <span key={i} className="pp-place">
              <span className="pp-mark" aria-hidden="true">
                {starred ? "⭐" : ""}
              </span>
              {slot(`s${i}`, `${words.spot} ${i + 1}${starred ? ` ${words.star}` : ""}`)}
            </span>
          );
        })}
        <span className="pp-end" aria-hidden="true">
          <End attr={attr} big={scene.dir === "asc"} />
        </span>
      </div>
      <button type="button" className="fg-go" disabled={locked || !full} onClick={go}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
