import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { WindyGame as WindyData } from "./types.js";

const CSS = `
.fg--w-windy .wd-job{display:flex;align-items:center;gap:.6rem;justify-content:center;margin:0;padding:.3rem .8rem;border-radius:16px;background:#fff;border:3px solid var(--c2);color:var(--ink);font-weight:800;font-size:1.05rem;max-width:min(94vw,520px)}
.fg--w-windy .wd-job svg{width:64px;height:56px;flex:none}
.fg--w-windy .wd-lane{display:block;width:min(94vw,520px);min-height:60px;padding:0;border:4px solid var(--c1);border-radius:18px;background:color-mix(in srgb,var(--c1) 12%,white);cursor:pointer;overflow:hidden}
.fg--w-windy .wd-lane:disabled{cursor:default}
.fg--w-windy .wd-lane svg{display:block;width:100%;height:auto}
.fg--w-windy .wd-move{transition:transform 1.1s cubic-bezier(.2,.7,.3,1)}
.fg--w-windy .wd-trail{transition:opacity .4s .8s}
.fg--w-windy .wd-row{display:flex;gap:.7rem;flex-wrap:wrap;justify-content:center;align-items:center}
.fg--w-windy .wd-btn{min-width:56px;min-height:52px;padding:.3rem .9rem;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-weight:800;font-size:1.05rem;cursor:pointer}
.fg--w-windy .wd-btn:disabled{opacity:.45;cursor:default}
.fg--w-windy .wd-dot{display:flex;align-items:center;justify-content:center;width:44px;height:36px;border-radius:10px;border:2px dashed var(--c1);background:#fff}
.fg--w-windy .wd-dot svg{width:36px;height:30px}
@media (prefers-reduced-motion:reduce){.fg--w-windy .wd-move,.fg--w-windy .wd-trail{transition:none}}
`;

type Thing = WindyData["roofs"][number]["things"][number];

const SCALE = { 1: 0.75, 2: 1, 3: 1.3 } as const;
/** The line the things stand on inside a lane (board units). */
const FLOOR = 70;

/** A closed thing in a 48 x 40 box: nothing on it shows what it weighs. */
function Shape({ kind }: { kind: Thing["id"] }) {
  if (kind === "box")
    return (
      <g>
        <rect x="2" y="4" width="44" height="36" rx="3" fill="#c98b4b" stroke="#5b3710" strokeWidth="2" />
        <path d="M24 4V40" stroke="#f6e2b8" strokeWidth="7" />
      </g>
    );
  if (kind === "case")
    return (
      <g>
        <path d="M16 10V3H32V10" fill="none" stroke="#5a1a0d" strokeWidth="3" />
        <rect x="1" y="9" width="46" height="31" rx="6" fill="#c0442c" stroke="#5a1a0d" strokeWidth="2" />
        <path d="M11 9V40M37 9V40" stroke="#f3d5c8" strokeWidth="3" />
      </g>
    );
  if (kind === "drum")
    return (
      <g>
        <path d="M9 2H39C48 14 48 29 39 40H9C0 29 0 14 9 2Z" fill="#1565c0" stroke="#0a2f5c" strokeWidth="2" />
        <path d="M4 13H44M4 30H44" stroke="#cfd8dc" strokeWidth="3" />
      </g>
    );
  if (kind === "chest")
    return (
      <g>
        <path d="M2 18C2 -2 46 -2 46 18V40H2Z" fill="#f2b705" stroke="#6b4e00" strokeWidth="2" />
        <path d="M2 19H46" stroke="#6b4e00" strokeWidth="3" />
        <rect x="20" y="15" width="8" height="9" rx="2" fill="#6b4e00" />
      </g>
    );
  if (kind === "bin")
    return (
      <g>
        <path d="M7 11H41L37 40H11Z" fill="#9e9e9e" stroke="#37474f" strokeWidth="2" />
        <rect x="3" y="5" width="42" height="7" rx="3" fill="#757575" stroke="#37474f" strokeWidth="2" />
        <path d="M19 5V1H29V5M17 17L19 34M31 17L29 34" fill="none" stroke="#37474f" strokeWidth="2" />
      </g>
    );
  return (
    <g>
      <path d="M17 10 L13 2 L35 2 L31 10 C44 16 49 32 43 40 L5 40 C-1 32 4 16 17 10Z" fill="#2e7d32" stroke="#0f3d13" strokeWidth="2" />
      <path d="M15 10H33" stroke="#f6e2b8" strokeWidth="4" />
    </g>
  );
}

/** The job sign: a balloon (lift the lighter one) or a cover blowing away (hold it with the heavier one). */
function Job({ job }: { job: "lighter" | "heavier" }) {
  if (job === "lighter")
    return (
      <svg viewBox="0 0 64 56" aria-hidden="true">
        <ellipse cx="32" cy="18" rx="15" ry="17" fill="#e91e63" stroke="var(--ink)" strokeWidth="2" />
        <path d="M32 35C27 41 37 45 32 52" fill="none" stroke="var(--ink)" strokeWidth="2" />
        <path d="M8 30V10M3 15L8 9L13 15M56 30V10M51 15L56 9L61 15" fill="none" stroke="var(--ink)" strokeWidth="3" />
      </svg>
    );
  return (
    <svg viewBox="0 0 64 56" aria-hidden="true">
      <path d="M6 48C16 40 22 44 32 30C40 18 50 26 60 8L58 34C48 34 44 50 30 46C20 44 16 52 6 48Z" fill="#8d6e9f" stroke="var(--ink)" strokeWidth="2" />
      <path d="M4 14H22M2 24H16" stroke="var(--ink)" strokeWidth="3" />
      <path d="M2 53H62" stroke="var(--ink)" strokeWidth="3" />
    </svg>
  );
}

/** One strip of roof: the start line and chalk shape where the thing started, its trail, and the thing itself. */
function Lane({ thing, blown }: { thing: Thing; blown: boolean }) {
  const k = SCALE[thing.size];
  const x = blown ? thing.start + thing.slide : thing.start;
  return (
    <svg viewBox="0 0 360 78" aria-hidden="true">
      <path d={`M0 ${FLOOR + 1}H360`} stroke="var(--ink)" strokeWidth="3" />
      <path d={`M${thing.start} 4V${FLOOR + 8}`} stroke="var(--ink)" strokeWidth="4" />
      <rect x={thing.start - 24 * k} y={FLOOR - 40 * k} width={48 * k} height={40 * k} fill="none" stroke="var(--ink)" strokeWidth="2" strokeDasharray="5 4" />
      <path className="wd-trail" style={{ opacity: blown ? 1 : 0 }} d={`M${thing.start} ${FLOOR + 6}h${thing.slide}`} stroke="var(--c2)" strokeWidth="5" />
      <g className="wd-move" style={{ transform: `translate(${x}px, ${FLOOR}px)` }}>
        <g transform={`scale(${k}) translate(-24 -40)`}>
          <Shape kind={thing.id} />
        </g>
      </g>
    </svg>
  );
}

/** Windy Rooftop: start the wind on a roof, then tap the thing its job needs. Answer: the tapped things, `,`-joined. */
export function WindyGame({ scene, outcome, onAnswer }: SceneRendererProps<WindyData>) {
  useGameStyles("w-windy", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { roofs, words, skin, ui } = scene;
  const [taken, setTaken] = useState<Thing["id"][]>([]);
  // How many roofs have had their wind.
  const [blown, setBlown] = useState(0);

  const done = taken.length >= roofs.length;
  const at = Math.min(taken.length, roofs.length - 1);
  const roof = roofs[at]!;
  const windy = blown > at;

  const blow = (): void => {
    setBlown(at + 1);
    const [a, b] = roof.things as [Thing, Thing];
    const said = (t: Thing, o: Thing): string => `${t.name}: ${t.slide > o.slide ? words.far : words.little}`;
    announce(`${said(a, b)}. ${said(b, a)}.`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-windy">
      <p className="wd-job">
        <Job job={roof.job} />
        <span>{words[roof.job]}</span>
      </p>
      {roof.things.map((t) => (
        <button key={`${at}-${t.id}`} type="button" className="wd-lane" disabled={locked || done || !windy} aria-label={t.name} onClick={() => setTaken([...taken, t.id])}>
          <Lane thing={t} blown={windy} />
        </button>
      ))}
      <div className="wd-row">
        <button type="button" className="wd-btn" disabled={locked || windy} aria-label={words.wind} onClick={blow}>
          <span aria-hidden="true">🌬️ ▶</span>
        </button>
        <span className="wd-row" role="group" aria-label={words.roof}>
          {roofs.map((r, i) => (
            <span key={i} className="wd-dot" aria-hidden="true">
              {taken[i] !== undefined && (
                <svg viewBox="0 0 48 40">
                  <Shape kind={taken[i]} />
                </svg>
              )}
            </span>
          ))}
        </span>
      </div>
      <div className="wd-row">
        <button type="button" className="wd-btn" disabled={locked || taken.length === 0} onClick={() => setTaken(taken.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !done} onClick={() => send(taken.join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
