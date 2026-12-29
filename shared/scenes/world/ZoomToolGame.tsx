import { useState, type ReactNode } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ZoomToolGame as ZoomData } from "./types.js";

const CSS = `
.fg--w-zoomtool .zm-dots{display:flex;gap:.5rem;justify-content:center}
.fg--w-zoomtool .zm-dot{width:44px;height:44px;border:3px dashed var(--c1);border-radius:50%;overflow:hidden;background:#fff}
.fg--w-zoomtool .zm-dot svg{display:block;width:100%;height:100%}
.fg--w-zoomtool .zm-dot[data-on="true"]{border-style:solid;box-shadow:0 0 0 4px var(--c2)}
.fg--w-zoomtool .zm-job{display:flex;flex-direction:column;align-items:center;gap:.2rem;padding:.6rem 1rem;border:3px solid var(--c2);border-radius:20px;background:#fff;color:var(--ink);width:min(92vw,420px);text-align:center}
.fg--w-zoomtool .zm-job svg{width:150px;height:130px}
.fg--w-zoomtool .zm-job p{margin:0;font-weight:800;font-size:1.15rem}
.fg--w-zoomtool .zm-lenses{display:flex;flex-wrap:wrap;gap:1.1rem;justify-content:center;width:min(94vw,480px)}
.fg--w-zoomtool .zm-lens{position:relative;width:132px;height:132px;padding:0;border:8px solid var(--c1);border-radius:50%;background:#fff;cursor:pointer}
.fg--w-zoomtool .zm-lens svg{display:block;width:100%;height:100%;border-radius:50%;overflow:hidden}
.fg--w-zoomtool .zm-lens::after{content:"";position:absolute;right:-12px;bottom:-6px;width:14px;height:38px;border-radius:8px;background:var(--c1);transform:rotate(-45deg);pointer-events:none}
.fg--w-zoomtool .zm-lens[aria-pressed="true"]{border-color:var(--c2);box-shadow:0 0 0 5px var(--ink)}
.fg--w-zoomtool .zm-row{display:flex;gap:.6rem;justify-content:center;flex-wrap:wrap}
.fg--w-zoomtool .zm-btn{min-width:56px;min-height:52px;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-weight:800;font-size:1.3rem;cursor:pointer}
.fg--w-zoomtool button:disabled{cursor:default}
.fg--w-zoomtool .zm-btn:disabled{opacity:.45}
`;

type Job = ZoomData["jobs"][number];
type Tool = ZoomData["lenses"][number]["id"];

const INK = "#263238";
const WATER = "#29b6f6";
const RED = "#d32f2f";
const EMOJI: Record<Job["thing"], string> = { fish: "🐟", boat: "⛵", bucket: "🪣", soup: "🍲", crate: "📦" };

const line = (x1: number, y1: number, x2: number, y2: number, width = 2, stroke = INK, key?: string | number) => (
  <line key={key} x1={x1} y1={y1} x2={x2} y2={y2} stroke={stroke} strokeWidth={width} strokeLinecap="round" />
);

const num = (x: number, y: number, size: number, value: string) => (
  <text x={x} y={y} fontSize={size} fontWeight="bold" textAnchor="middle" fill={INK}>
    {value}
  </text>
);

/** The close-up of each tool's markings, much bigger than the lens so only a part shows. */
const CLOSE: Record<Tool, ReactNode> = {
  ruler: (
    <>
      <rect width="100" height="100" fill="#eceff1" />
      <rect x="-5" y="28" width="110" height="56" fill="#ffd54f" stroke={INK} strokeWidth="2" />
      {Array.from({ length: 13 }, (_, i) => line(2 + i * 8, 28, 2 + i * 8, i % 5 === 1 ? 56 : 42, 2.5, INK, i))}
      {num(10, 74, 16, "1")}
      {num(50, 74, 16, "2")}
      {num(90, 74, 16, "3")}
    </>
  ),
  scale: (
    <>
      <rect width="100" height="100" fill="#b0bec5" />
      <circle cx="50" cy="62" r="56" fill="#fff" stroke={INK} strokeWidth="3" />
      {Array.from({ length: 11 }, (_, i) => {
        const a = Math.PI * (1.1 + i * 0.08);
        const r = i % 5 === 0 ? 34 : 40;
        return line(50 + r * Math.cos(a), 62 + r * Math.sin(a), 50 + 48 * Math.cos(a), 62 + 48 * Math.sin(a), 2.5, INK, i);
      })}
      {line(50, 62, 70, 27, 4, RED)}
      <circle cx="50" cy="62" r="6" fill={RED} />
      {num(50, 90, 18, "kg")}
    </>
  ),
  jug: (
    <>
      <rect width="100" height="100" fill="#eceff1" />
      <path d="M14 -5Q6 50 14 105H105V-5Z" fill="#fff" />
      <path d="M11 50Q30 44 50 50T105 50V105H14Q10 80 11 50Z" fill={WATER} />
      <path d="M14 -5Q6 50 14 105" fill="none" stroke="#546e7a" strokeWidth="5" />
      {[18, 36, 54, 72, 90].map((y, i) => line(14, y, i % 2 === 0 ? 52 : 36, y, 3, INK, y))}
      {num(70, 23, 17, "2 L")}
      {num(70, 60, 17, "1 L")}
    </>
  ),
  thermometer: (
    <>
      <rect width="100" height="100" fill="#cfd8dc" />
      <rect x="42" y="-10" width="30" height="100" rx="15" fill="#fff" stroke={INK} strokeWidth="3" />
      <rect x="51" y="42" width="12" height="50" fill={RED} />
      <circle cx="57" cy="92" r="21" fill={RED} stroke={INK} strokeWidth="3" />
      {Array.from({ length: 8 }, (_, i) => line(i % 2 === 0 ? 20 : 28, 8 + i * 9, 38, 8 + i * 9, 2.5, INK, i))}
    </>
  ),
  clock: (
    <>
      <rect width="100" height="100" fill="#8d6e63" />
      <circle cx="50" cy="66" r="62" fill="#fffde7" stroke={INK} strokeWidth="4" />
      {num(50, 22, 15, "12")}
      {num(78, 32, 15, "1")}
      {num(22, 32, 15, "11")}
      {num(94, 54, 15, "2")}
      {line(50, 68, 50, 30, 5)}
      {line(50, 68, 74, 56, 8)}
      <circle cx="50" cy="68" r="6" fill={INK} />
    </>
  ),
};

/** The whole tool, seen after zooming out. */
const WHOLE: Record<Tool, ReactNode> = {
  ruler: (
    <>
      <rect x="8" y="40" width="84" height="20" rx="2" fill="#ffd54f" stroke={INK} strokeWidth="2" />
      {Array.from({ length: 13 }, (_, i) => line(14 + i * 6, 40, 14 + i * 6, i % 4 === 0 ? 51 : 47, 1.5, INK, i))}
    </>
  ),
  scale: (
    <>
      <path d="M24 20H76L68 30H32Z" fill="#b0bec5" stroke={INK} strokeWidth="2" />
      <rect x="28" y="32" width="44" height="52" rx="12" fill="#90a4ae" stroke={INK} strokeWidth="2" />
      <circle cx="50" cy="58" r="17" fill="#fff" stroke={INK} strokeWidth="2" />
      {line(50, 58, 59, 48, 3, RED)}
    </>
  ),
  jug: (
    <>
      <path d="M70 32Q94 36 70 66" fill="none" stroke="#546e7a" strokeWidth="6" />
      <path d="M30 54H70V82H30Z" fill={WATER} />
      <path d="M20 18L30 24V82H70V22H30" fill="none" stroke="#546e7a" strokeWidth="4" strokeLinejoin="round" />
      {[36, 48, 60, 72].map((y) => line(30, y, 42, y, 2, INK, y))}
    </>
  ),
  thermometer: (
    <>
      <rect x="43" y="10" width="14" height="66" rx="7" fill="#fff" stroke={INK} strokeWidth="2.5" />
      <rect x="47" y="44" width="6" height="34" fill={RED} />
      <circle cx="50" cy="80" r="11" fill={RED} stroke={INK} strokeWidth="2.5" />
      {[20, 30, 40, 50, 60].map((y) => line(32, y, 40, y, 2, INK, y))}
    </>
  ),
  clock: (
    <>
      <circle cx="30" cy="24" r="10" fill="#8d6e63" />
      <circle cx="70" cy="24" r="10" fill="#8d6e63" />
      {line(32, 76, 24, 88, 5)}
      {line(68, 76, 76, 88, 5)}
      <circle cx="50" cy="52" r="32" fill="#fffde7" stroke={INK} strokeWidth="4" />
      {line(50, 52, 50, 30, 3)}
      {line(50, 52, 66, 52, 5)}
    </>
  ),
};

/** The harbour thing with a drawing of what we want to know about it. */
function Cue({ job }: { job: Job }) {
  const arrowDown = (x: number) => <path key={x} d={`M${x - 6} 92H${x + 6}V108H${x + 14}L${x} 126L${x - 14} 108H${x - 6}Z`} fill="#6d4c41" />;
  return (
    <svg viewBox="0 0 150 130" aria-hidden="true">
      <text x="75" y="82" fontSize="62" textAnchor="middle">
        {EMOJI[job.thing]}
      </text>
      {job.attr === "length" && <path d="M16 110H134M30 98L14 110L30 122M120 98L136 110L120 122" fill="none" stroke="#e65100" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />}
      {job.attr === "weight" && [40, 110].map(arrowDown)}
      {job.attr === "capacity" &&
        [50, 75, 100].map((x, i) => <path key={x} d={`M${x} ${i === 1 ? 2 : 10}q10 14 0 18q-10 -4 0 -18Z`} fill={WATER} stroke="#0277bd" strokeWidth="2" />)}
      {job.attr === "temperature" && (
        <>
          {[55, 75, 95].map((x) => (
            <path key={x} d={`M${x} 26q-8 -6 0 -12t0 -12`} fill="none" stroke={RED} strokeWidth="4" strokeLinecap="round" />
          ))}
          <text x="24" y="116" fontSize="30" textAnchor="middle">
            🔥
          </text>
          <text x="126" y="116" fontSize="30" textAnchor="middle">
            ❄️
          </text>
        </>
      )}
      {job.attr === "time" && (
        <text x="124" y="40" fontSize="36" textAnchor="middle">
          ⏳
        </text>
      )}
      <text x="22" y="34" fontSize="34" fontWeight="bold" textAnchor="middle" fill={INK}>
        ?
      </text>
    </svg>
  );
}

/** Zoom Detective: for each job, tap the magnifier showing the tool that can do it. Answer: the tool ids, `,`-joined. */
export function ZoomToolGame({ scene, outcome, onAnswer }: SceneRendererProps<ZoomData>) {
  useGameStyles("w-zoomtool", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { jobs, lenses, zoomOut, words, skin, ui } = scene;
  const [given, setGiven] = useState<(Tool | null)[]>(() => jobs.map(() => null));
  const [at, setAt] = useState(0);
  const [out, setOut] = useState(false);

  const job = jobs[at]!;
  const mine = given[at] ?? null;
  const last = at === jobs.length - 1;
  const view = out ? WHOLE : CLOSE;

  const choose = (lens: ZoomData["lenses"][number]): void => {
    setGiven(given.map((g, i) => (i === at ? lens.id : g)));
    announce(`${words.picked}: ${out ? lens.name : lens.look}.`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-zoomtool">
      <div className="zm-dots" role="img" aria-label={`${words.job} ${at + 1} / ${jobs.length}`}>
        {given.map((g, i) => (
          <span key={i} className="zm-dot" data-on={i === at}>
            {g !== null && (
              <svg viewBox="0 0 100 100" aria-hidden="true">
                {CLOSE[g]}
              </svg>
            )}
          </span>
        ))}
      </div>
      <div className="zm-job">
        <Cue job={job} />
        <p>{job.text}</p>
      </div>
      <div className="zm-lenses" role="group" aria-label={words.tools}>
        {lenses.map((lens) => (
          <button key={lens.id} type="button" className="zm-lens" disabled={locked} aria-pressed={mine === lens.id} aria-label={out ? lens.name : lens.look} onClick={() => choose(lens)}>
            <svg viewBox="0 0 100 100" aria-hidden="true">
              {out && <rect width="100" height="100" fill="#fff" />}
              {view[lens.id]}
            </svg>
          </button>
        ))}
      </div>
      <div className="zm-row">
        {zoomOut && (
          <button type="button" className="zm-btn" disabled={locked} aria-pressed={out} aria-label={words.zoom} onClick={() => setOut(!out)}>
            <span aria-hidden="true">{out ? "🔍➕" : "🔍➖"}</span>
          </button>
        )}
        <button
          type="button"
          className="zm-btn"
          disabled={locked || (at === 0 && mine === null)}
          onClick={() => {
            // Clears this job's choice; with nothing to clear, steps back to the earlier job.
            if (mine === null) setAt(at - 1);
            else setGiven(given.map((g, i) => (i === at ? null : g)));
          }}
        >
          {ui["undo"]}
        </button>
        {last ? (
          <button type="button" className="fg-go" disabled={locked || given.some((g) => g === null)} onClick={() => send(given.join(","))}>
            {ui["go"]}
          </button>
        ) : (
          <button type="button" className="zm-btn" disabled={locked || mine === null} aria-label={words.next} onClick={() => setAt(at + 1)}>
            <span aria-hidden="true">➡️</span>
          </button>
        )}
      </div>
      {region}
    </GameShell>
  );
}
