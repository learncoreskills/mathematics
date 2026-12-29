import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CupMatchGame as CupData } from "./types.js";

const CSS = `
.fg--w-cupmatch .cm-row{display:flex;gap:.6rem;justify-content:center;align-items:flex-end;width:min(94vw,520px)}
.fg--w-cupmatch .cm-animal{flex:1;min-width:0;min-height:130px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:.2rem;padding:.3rem;border:3px solid var(--c2);border-radius:18px;background:#fff;cursor:pointer}
.fg--w-cupmatch .cm-face{line-height:1.1}
.fg--w-cupmatch .cm-slot{width:52px;height:60px;border:2px dashed var(--c1);border-radius:10px}
.fg--w-cupmatch .cm-slot svg{display:block;width:100%;height:100%}
.fg--w-cupmatch .cm-col{flex:1;min-width:0;display:flex;flex-direction:column;gap:.3rem;align-items:stretch}
.fg--w-cupmatch .cm-cup{padding:0;border:4px solid transparent;border-radius:18px;background:color-mix(in srgb,var(--c1) 10%,white);cursor:pointer}
.fg--w-cupmatch .cm-cup svg{display:block;width:100%;height:auto}
.fg--w-cupmatch .cm-cup[aria-pressed="true"]{border-color:var(--c1);box-shadow:0 0 0 3px var(--c2)}
.fg--w-cupmatch .cm-used svg{opacity:.35}
.fg--w-cupmatch .cm-water{transform-box:fill-box;transform-origin:bottom;transition:transform .8s ease-in-out}
.fg--w-cupmatch .cm-btn{min-width:56px;min-height:52px;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-weight:800;font-size:1.4rem;cursor:pointer}
.fg--w-cupmatch button:disabled{cursor:default}
.fg--w-cupmatch .cm-btn:disabled{opacity:.45}
@media (prefers-reduced-motion:reduce){.fg--w-cupmatch .cm-water{transition:none}}
`;

type Round = CupData["rounds"][number];
type Cup = Round["cups"][number];
type Animal = Round["animals"][number];

const PAINT: Record<Cup["id"], string> = { red: "#c62828", blue: "#1565c0", green: "#2e7d32", yellow: "#f2b705", purple: "#7b1fa2" };
const FACE: Record<Animal["id"], string> = { mouse: "🐭", frog: "🐸", dog: "🐶", goat: "🐐", elephant: "🐘", hippo: "🦛" };
const FACE_SIZE: Record<Animal["size"], string> = { 1: "1.6rem", 2: "2.8rem", 3: "4.4rem" };
const WATER = "#29b6f6";
/** The line the cups stand on (board units). */
const FLOOR = 112;

/** One cup, true to size; `wet` fills it to the brim. */
function Glass({ cup, wet }: { cup: Cup; wet: boolean }) {
  const l = 50 - cup.w / 2;
  const t = FLOOR - cup.h;
  return (
    <>
      <rect x={l} y={t} width={cup.w} height={cup.h} fill="#fff" />
      <rect className="cm-water" x={l} y={t} width={cup.w} height={cup.h} fill={WATER} style={{ transform: `scaleY(${wet ? 1 : 0})` }} />
      <path d={`M${l} ${t}V${FLOOR}H${l + cup.w}V${t}`} fill="none" stroke={PAINT[cup.id]} strokeWidth="6" strokeLinejoin="round" />
    </>
  );
}

/** Who Needs the Bigger Cup?: fill cups, then give one to each animal. Answer: each animal's cup colour, `,`-joined. */
export function CupMatchGame({ scene, outcome, onAnswer }: SceneRendererProps<CupData>) {
  useGameStyles("w-cupmatch", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { rounds, words, skin, ui } = scene;
  const empty = (): (number | null)[][] => rounds.map((r) => r.animals.map(() => null));
  const [given, setGiven] = useState(empty);
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState<number | null>(null);
  const [filled, setFilled] = useState<string[]>([]);

  const round = rounds[at]!;
  const mine = given[at]!;
  const served = mine.every((c) => c !== null);
  const last = at === rounds.length - 1;

  const fill = (cup: Cup): void => {
    setFilled([...filled, `${at}-${cup.id}`]);
    announce(`${cup.name}: ${words.full}. ${words.splashes}: ${cup.splashes}.`);
  };

  const tapAnimal = (i: number): void => {
    const animal = round.animals[i]!;
    const now = mine.map((c) => (held !== null && c === held ? null : c));
    if (held !== null) announce(`${animal.name} ${words.gets} ${round.cups[held]!.name}.`);
    else if (mine[i] === null) {
      announce(words.pickFirst);
      return;
    }
    now[i] = held;
    setGiven(given.map((g, r) => (r === at ? now : g)));
    setHeld(null);
  };

  const go = (to: number): void => {
    setAt(to);
    setHeld(null);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-cupmatch">
      <div className="cm-row" role="group" aria-label={words.animals}>
        {round.animals.map((a, i) => {
          const c = mine[i];
          const cup = c === null || c === undefined ? undefined : round.cups[c];
          return (
            <button key={`${at}-${a.id}`} type="button" className="cm-animal" disabled={locked} aria-label={a.name} onClick={() => tapAnimal(i)}>
              <span className="cm-face" aria-hidden="true" style={{ fontSize: FACE_SIZE[a.size] }}>
                {FACE[a.id]}
              </span>
              <span className="cm-slot" aria-hidden="true">
                {cup && (
                  <svg viewBox="0 0 100 118">
                    <Glass cup={cup} wet={filled.includes(`${at}-${cup.id}`)} />
                  </svg>
                )}
              </span>
            </button>
          );
        })}
      </div>
      <div className="cm-row" role="group" aria-label={words.cups}>
        {round.cups.map((cup, i) => {
          const wet = filled.includes(`${at}-${cup.id}`);
          return (
            <div key={`${at}-${cup.id}`} className="cm-col">
              <button
                type="button"
                className={mine.includes(i) ? "cm-cup cm-used" : "cm-cup"}
                disabled={locked}
                aria-pressed={held === i}
                aria-label={cup.name}
                onClick={() => {
                  setHeld(held === i ? null : i);
                  if (held !== i) announce(`${words.picked}: ${cup.name}.`);
                }}
              >
                <svg viewBox="0 0 100 200" aria-hidden="true">
                  <path d={`M4 ${FLOOR + 3}H96`} stroke="var(--ink)" strokeWidth="3" />
                  <Glass cup={cup} wet={wet} />
                  {wet &&
                    Array.from({ length: cup.splashes }, (_, d) => (
                      <path key={d} d={`M50 ${FLOOR + 8 + d * 8}q9 7 0 7q-9 0 0 -7Z`} fill={WATER} stroke={WATER} strokeWidth="1.5" />
                    ))}
                </svg>
              </button>
              <button type="button" className="cm-btn" disabled={locked || wet} aria-label={`${words.fill}: ${cup.name}`} onClick={() => fill(cup)}>
                <span aria-hidden="true">🚰</span>
              </button>
            </div>
          );
        })}
      </div>
      <div className="cm-row">
        <button
          type="button"
          className="cm-btn"
          disabled={locked || (at === 0 && mine.every((c) => c === null))}
          onClick={() => {
            // Empties this pair of hands; with nothing to empty, steps back to the earlier animals.
            if (mine.every((c) => c === null)) go(at - 1);
            else {
              setGiven(given.map((g, r) => (r === at ? g.map(() => null) : g)));
              setHeld(null);
            }
          }}
        >
          {ui["undo"]}
        </button>
        {last ? (
          <button type="button" className="fg-go" disabled={locked || !served} onClick={() => send(given.flatMap((g, r) => g.map((c) => rounds[r]!.cups[c!]!.id)).join(","))}>
            {ui["go"]}
          </button>
        ) : (
          <button type="button" className="cm-btn" disabled={locked || !served} aria-label={words.next} onClick={() => go(at + 1)}>
            <span aria-hidden="true">➡️</span>
          </button>
        )}
      </div>
      {region}
    </GameShell>
  );
}
