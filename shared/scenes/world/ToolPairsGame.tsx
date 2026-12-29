import { useState, type ReactElement } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeToolPair, TOOL_FOR, type ToolAttr, type ToolId, type ToolThing } from "../../world-games/toolpairs.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ToolPairsGame as ToolPairsData } from "./types.js";

const CSS = `
.fg--w-toolpairs .tp-quay{width:min(94vw,390px);margin:0 auto 10px;padding:10px 6px;border-radius:22px;background:linear-gradient(#bfe6fb,#e4f6fd 45%,#c99a63 45%,#b98a55);box-sizing:border-box}
.fg--w-toolpairs .tp-row{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:8px 0}
.fg--w-toolpairs .tp-card{display:flex;flex-direction:column;align-items:center;justify-content:center;flex:0 0 calc(25% - 5px);min-height:112px;padding:3px;border:3px solid #17212b;border-radius:14px;background:var(--c1);color:#fff;font:inherit;font-weight:800;font-size:13px;line-height:1.15;overflow-wrap:anywhere;cursor:pointer}
.fg--w-toolpairs .tp-card[data-kind="tool"]{flex-basis:calc(33% - 5px);max-width:112px;background:var(--c2)}
.fg--w-toolpairs .tp-card[data-up]{background:#fff;color:#17212b}
.fg--w-toolpairs .tp-card[data-found]{border-color:#15803d;background:#dcfce7}
.fg--w-toolpairs .tp-card[data-miss]{border-color:#b91c1c;background:#fee2e2}
.fg--w-toolpairs .tp-card svg{display:block;width:100%;max-width:86px;height:auto;pointer-events:none}
.fg--w-toolpairs .tp-back{font-size:36px;line-height:1}
.fg--w-toolpairs .tp-card:focus-visible{outline:3px solid var(--ink)}
.fg--w-toolpairs .tp-judge{display:flex;flex-direction:column;align-items:center;gap:6px;min-height:92px}
.fg--w-toolpairs .tp-judge p{margin:0;font-weight:800;font-size:18px;text-align:center}
.fg--w-toolpairs .tp-answers{display:flex;gap:14px}
.fg--w-toolpairs .tp-answers button{min-width:110px;min-height:56px}
`;

const INK = "#17212b";
const line = { stroke: INK, strokeWidth: 3, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** A harbour thing, drawn in a 100 by 60 box. */
const THING_ART: Record<ToolThing, ReactElement> = {
  fish: (
    <g {...line}>
      <path d="M12 30C28 6 58 8 74 30C58 52 28 54 12 30Z" fill="#f59e0b" />
      <path d="M72 30L92 14V46Z" fill="#f59e0b" />
      <circle cx="28" cy="25" r="3" fill={INK} />
    </g>
  ),
  rope: (
    <g fill="none" strokeLinecap="round">
      <path d="M10 34C25 12 35 54 50 32S76 14 90 32" stroke={INK} strokeWidth="11" />
      <path d="M10 34C25 12 35 54 50 32S76 14 90 32" stroke="#d9a441" strokeWidth="6" />
      <circle cx="10" cy="34" r="6" fill="#d9a441" stroke={INK} strokeWidth="3" />
      <circle cx="90" cy="32" r="6" fill="#d9a441" stroke={INK} strokeWidth="3" />
    </g>
  ),
  oar: (
    <g {...line}>
      <rect x="6" y="26" width="62" height="8" rx="4" fill="#c98a4b" />
      <path d="M66 24C76 14 94 18 94 30S76 46 66 36Z" fill="#dc2626" />
    </g>
  ),
  crate: (
    <g {...line}>
      <rect x="24" y="6" width="52" height="50" rx="3" fill="#c98a4b" />
      <path d="M24 19H76M24 43H76M28 43L72 19" fill="none" />
    </g>
  ),
  anchor: (
    <g fill="none" stroke="#475569" strokeWidth="7" strokeLinecap="round">
      <circle cx="50" cy="9" r="6" strokeWidth="5" />
      <path d="M50 16V54M36 24H64M22 34C24 50 38 55 50 54S76 50 78 34" />
    </g>
  ),
  bucket: (
    <g {...line}>
      <path d="M30 18C30 -2 70 -2 70 18" fill="none" />
      <path d="M26 18H74L68 56H32Z" fill="#38bdf8" />
      <path d="M28 30H72" />
    </g>
  ),
  bottle: (
    <g {...line}>
      <path d="M43 4H57V16C68 22 68 26 68 32V52Q68 56 62 56H38Q32 56 32 52V32C32 26 32 22 43 16Z" fill="#86efac" />
      <rect x="32" y="32" width="36" height="12" fill="#fff" />
    </g>
  ),
  pot: (
    <g {...line}>
      <path d="M24 20H76V48Q76 56 66 56H34Q24 56 24 48Z" fill="#a78bfa" />
      <path d="M24 28H12M76 28H88M20 20H80M44 20V13H56V20" fill="none" />
    </g>
  ),
};

/** Flat things are drawn lower when weighed, so that they rest on the hand. */
const WEIGHT_DROP: Partial<Record<ToolThing, number>> = { fish: 16, oar: 22 };

/** The sign under (or over) a thing that says what is being asked, without words. */
function JobPicture({ attr, thing }: { attr: ToolAttr; thing: ToolThing }): ReactElement {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" data-attr={attr} data-thing={thing}>
      <g transform={attr === "holds" ? "translate(5 40)" : `translate(0 ${(attr === "weight" ? WEIGHT_DROP[thing] : undefined) ?? 4})`}>
        <g transform={attr === "holds" ? "scale(0.9 1)" : undefined}>{THING_ART[thing]}</g>
      </g>
      {attr === "length" && (
        <g {...line} strokeWidth={5} fill="none">
          <path d="M8 82H92M8 70V94M92 70V94M20 74L10 82L20 90M80 74L90 82L80 90" />
        </g>
      )}
      {attr === "weight" && (
        <g {...line}>
          {/* an open hand holding the thing up, with arrows pulling down */}
          <path d="M14 70Q22 66 32 70H68Q78 62 84 66Q76 82 62 82H30L14 84Z" fill="#f2c29b" />
          <path d="M34 85V97M28 91L34 97L40 91M66 85V97M60 91L66 97L72 91" fill="none" strokeWidth={4} />
        </g>
      )}
      {attr === "holds" && (
        <g stroke="#0369a1" strokeWidth="3" fill="#38bdf8">
          <path d="M44 0H56V26H65L50 40L35 26H44Z" />
          <circle cx="24" cy="24" r="5" />
          <circle cx="76" cy="24" r="5" />
        </g>
      )}
      {attr === "heat" && (
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M28 66C40 78 44 84 40 91C36 99 20 99 17 91C14 83 22 80 22 74C26 76 27 79 28 80C31 76 30 71 28 66Z" fill="#f97316" stroke={INK} strokeWidth="3" />
          <path d="M72 68V96M60 75L84 89M60 89L84 75" fill="none" stroke="#1d4ed8" strokeWidth="5" />
          <path d="M55 66L45 98" stroke={INK} strokeWidth="3" />
        </g>
      )}
    </svg>
  );
}

const TOOL_ART: Record<ToolId, ReactElement> = {
  ruler: (
    <g {...line}>
      <rect x="4" y="36" width="92" height="28" rx="3" fill="#fde047" />
      <path d="M14 36V52M24 36V46M34 36V52M44 36V46M54 36V52M64 36V46M74 36V52M84 36V46" />
    </g>
  ),
  scale: (
    <g {...line}>
      <path d="M50 24V82M18 30H82M30 88H70" fill="none" strokeWidth={6} />
      <path d="M18 30L6 58M18 30L30 58M82 30L70 58M82 30L94 58" fill="none" />
      <path d="M4 58H32Q30 72 18 72T4 58ZM68 58H96Q94 72 82 72T68 58Z" fill="#94a3b8" />
      <circle cx="50" cy="24" r="6" fill="#94a3b8" />
    </g>
  ),
  jug: (
    <g {...line}>
      <path d="M22 14H70L66 88Q66 92 60 92H32Q26 92 26 88Z" fill="#fff" />
      <path d="M25 50H68L66 88Q66 92 60 92H32Q26 92 26 88Z" fill="#38bdf8" />
      <path d="M70 26Q92 26 90 46T68 66M22 14L14 10M50 34H68M56 46H68M50 58H67M56 70H66" fill="none" />
    </g>
  ),
  thermometer: (
    <g {...line}>
      <path d="M40 16Q40 6 50 6T60 16V62Q70 68 70 78Q70 94 50 94T30 78Q30 68 40 62Z" fill="#fff" />
      <circle cx="50" cy="78" r="12" fill="#dc2626" />
      <path d="M50 74V38" stroke="#dc2626" strokeWidth={7} />
      <path d="M62 22H72M62 34H68M62 46H72" />
    </g>
  ),
  clock: (
    <g {...line}>
      <circle cx="50" cy="50" r="42" fill="#fff" />
      <path d="M50 50V22M50 50L70 60" strokeWidth={6} />
      <path d="M50 12V18M88 50H82M50 88V82M12 50H18" />
    </g>
  ),
};

/** Reads a card aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const said = new window.SpeechSynthesisUtterance(text);
  said.lang = lang;
  said.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(said);
}

export function ToolPairsGame({ scene, outcome, onAnswer }: SceneRendererProps<ToolPairsData>) {
  useGameStyles("w-toolpairs", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { jobs, tools, open, words, captions, things, names, skin, ui } = scene;
  const [job, setJob] = useState<number | undefined>(undefined);
  const [tool, setTool] = useState<number | undefined>(undefined);
  /** A pair turned down stays face up until the next turn, so there is time to remember it. */
  const [seen, setSeen] = useState(false);
  const [found, setFound] = useState<number[]>([]);

  const toolFound = (i: number): boolean => found.some((j) => TOOL_FOR[jobs[j]!.attr] === tools[i]);
  const describe = (i: number): string => `${things[jobs[i]!.thing]}, ${captions[jobs[i]!.attr]}`;
  const asking = !open && job !== undefined && tool !== undefined && !seen;

  const claim = (j: number, t: number, yes: boolean): void => {
    const verdict = judgeToolPair(jobs[j]!.attr, tools[t]!, yes);
    if (verdict !== "right") {
      setJob(j);
      setTool(t);
      return send(verdict);
    }
    if (!yes) {
      setSeen(true);
      announce(words.different);
      return;
    }
    const now = [...found, j];
    setFound(now);
    setJob(undefined);
    setTool(undefined);
    announce(words.pair);
    if (now.length === jobs.length) send("right");
  };

  const turn = (kind: "job" | "tool", i: number): void => {
    if (locked || asking) return;
    if (kind === "job" ? found.includes(i) : toolFound(i)) return;
    const [j, t] = seen ? [undefined, undefined] : [job, tool];
    if (seen) setSeen(false);
    if (kind === "job") {
      // With the tools face up the child may change their mind about which question to work on.
      if (!open && j !== undefined) return announce(words.needTool);
      setJob(i);
      setTool(t);
      speak(describe(i), words.lang);
      announce(describe(i));
      return;
    }
    if (open) {
      if (j === undefined) return announce(words.needJob);
      return claim(j, i, true);
    }
    if (t !== undefined) return announce(words.needJob);
    setTool(i);
    setJob(j);
    speak(names[tools[i]!], words.lang);
    announce(names[tools[i]!]);
  };

  const card = (kind: "job" | "tool", i: number) => {
    const done = kind === "job" ? found.includes(i) : toolFound(i);
    const up = done || (kind === "tool" && open) || (kind === "job" ? job === i : tool === i);
    const miss = outcome === "wrong" && !done && (kind === "job" ? job === i : tool === i);
    const base = `${kind === "job" ? words.job : words.tool} ${i + 1}`;
    const shown = kind === "job" ? describe(i) : names[tools[i]!];
    return (
      <button
        key={`${kind}${i}`}
        type="button"
        className="tp-card"
        data-kind={kind}
        data-up={up ? true : undefined}
        data-found={done ? true : undefined}
        data-miss={miss ? true : undefined}
        aria-label={up ? `${base}, ${shown}${done ? `, ${words.found}` : ""}${miss ? `, ${words.miss}` : ""}` : base}
        disabled={locked}
        onClick={() => turn(kind, i)}
      >
        {!up ? (
          <span className="tp-back" aria-hidden="true">{kind === "job" ? "❓" : "🧰"}</span>
        ) : kind === "job" ? (
          <>
            <JobPicture attr={jobs[i]!.attr} thing={jobs[i]!.thing} />
            <span>{captions[jobs[i]!.attr]}</span>
          </>
        ) : (
          <>
            <svg viewBox="0 0 100 100" aria-hidden="true">{TOOL_ART[tools[i]!]}</svg>
            <span>{shown}</span>
          </>
        )}
      </button>
    );
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-toolpairs">
      <div className="tp-quay">
        <div className="tp-row" role="group" aria-label={words.jobs}>
          {jobs.map((_, i) => card("job", i))}
        </div>
        <div className="tp-row" role="group" aria-label={words.tools}>
          {tools.map((_, i) => card("tool", i))}
        </div>
      </div>
      <div className="tp-judge">
        {asking ? (
          <>
            <p>{words.ask}</p>
            <div className="tp-answers" role="group" aria-label={words.judge}>
              <button type="button" className="fg-go" aria-label={words.yes} disabled={locked} onClick={() => claim(job, tool, true)}>
                ✓ {words.yes}
              </button>
              <button type="button" className="fg-go" aria-label={words.no} disabled={locked} onClick={() => claim(job, tool, false)}>
                ✗ {words.no}
              </button>
            </div>
          </>
        ) : (
          <p>{seen ? words.different : open ? words.firstOpen : words.first}</p>
        )}
      </div>
      {region}
    </GameShell>
  );
}
