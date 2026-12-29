import { useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { SOLIDS, type Feel, type Solid } from "../../world-games/solidbag.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SolidBagGame as SolidBagData } from "./types.js";

const CSS = `
.fg--w-solidbag .sb-bag{position:relative;width:min(92vw,360px);aspect-ratio:1;border-radius:30% 30% 45% 45%;border:6px solid var(--c1);background:#3b2f4a;touch-action:none}
.fg--w-solidbag .sb-spot{position:absolute;width:84px;height:84px;transform:translate(-50%,-50%);border-radius:50%;border:3px dashed #f4ead2;background:transparent;color:#f4ead2;font:inherit;font-weight:800;font-size:.8rem;line-height:1.05;padding:2px;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer}
.fg--w-solidbag .sb-spot.sb-felt{border-style:solid;background:#fff;color:var(--ink)}
.fg--w-solidbag .sb-hand{position:absolute;pointer-events:none;font-size:2.4rem;transform:translate(-20%,-10%)}
.fg--w-solidbag .sb-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-solidbag .sb-btn{min-width:96px;min-height:56px;padding:.3rem .8rem;border-radius:14px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-weight:800;font-size:1.05rem;display:flex;flex-direction:column;align-items:center;justify-content:center;cursor:pointer}
.fg--w-solidbag .sb-btn[aria-pressed="true"]{background:var(--c2);box-shadow:inset 0 3px 6px rgba(0,0,0,.25)}
.fg--w-solidbag button:disabled{cursor:default}
`;

/** Where the five spots sit in the bag, in percent. */
const PLACES: [number, number][] = [
  [50, 18],
  [20, 43],
  [80, 43],
  [32, 77],
  [68, 77],
];
/** How close (in percent of the bag) the hand must be to feel a spot. */
const REACH = 15;

function FeelDrawing({ feel }: { feel: Feel }) {
  return (
    <svg viewBox="0 0 40 30" width="44" height="33" aria-hidden="true" fill="#e9b44c" stroke="#23384a" strokeWidth="2.5" strokeLinejoin="round">
      {feel === "square" && <rect x="8" y="3" width="24" height="24" />}
      {feel === "rect" && <rect x="3" y="7" width="34" height="16" />}
      {feel === "circle" && <circle cx="20" cy="15" r="12" />}
      {feel === "triangle" && <polygon points="20,3 34,27 6,27" />}
      {feel === "curve" && <path d="M4,26C6,0 34,0 36,26" fill="none" strokeWidth="5" />}
      {feel === "point" && <path d="M5,27L20,3L35,27" fill="none" strokeWidth="4" />}
    </svg>
  );
}

function SolidDrawing({ solid }: { solid: Solid }) {
  return (
    <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" fill="#bfe0ea" stroke="#23384a" strokeWidth="2" strokeLinejoin="round">
      {solid === "cube" && <path d="M6,13H28V35H6ZM6,13L13,5H35L28,13M35,5V27L28,35" />}
      {solid === "cuboid" && <path d="M2,18H30V33H2ZM2,18L10,10H38L30,18M38,10V25L30,33" />}
      {solid === "sphere" && (
        <>
          <circle cx="20" cy="20" r="16" />
          <path d="M4,20Q20,30 36,20" fill="none" />
        </>
      )}
      {solid === "cylinder" && <path d="M8,8V32A12,5 0 0 0 32,32V8A12,5 0 0 0 8,8A12,5 0 0 0 32,8" />}
      {solid === "cone" && <path d="M20,3L7,32A13,5 0 0 0 33,32Z" />}
      {solid === "pyramid" && <path d="M20,3L4,30L26,37L37,26ZM20,3L26,37" />}
    </svg>
  );
}

/** Feel the Mystery Bag: the hand finds flat faces, curves and points; the child names the solid or takes the named one. */
export function SolidBagGame({ scene, outcome, onAnswer }: SceneRendererProps<SolidBagData>) {
  useGameStyles("w-solidbag", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { bags, pictures, keep, names, feelNames, words, skin, ui } = scene;
  const finding = bags.length > 1;

  const [open, setOpen] = useState<number | null>(finding ? null : 0);
  const [felt, setFelt] = useState<string[]>([]);
  const [last, setLast] = useState<string | null>(null);
  const [hand, setHand] = useState<[number, number] | null>(null);
  const [chosen, setChosen] = useState<Solid | null>(null);

  const bag = open === null ? undefined : bags[open];

  const feelSpot = (i: number): void => {
    const feel = bag?.feels[i];
    if (locked || feel === undefined) return;
    const key = `${open}-${i}`;
    if (key === last) return;
    setLast(key);
    if (!felt.includes(key)) setFelt([...felt, key]);
    announce(feelNames[feel]);
  };

  const slide = (e: PointerEvent<HTMLDivElement>): void => {
    const box = e.currentTarget.getBoundingClientRect();
    if (locked || box.width === 0) return;
    const x = ((e.clientX - box.left) / box.width) * 100;
    const y = ((e.clientY - box.top) / box.height) * 100;
    setHand([x, y]);
    const i = PLACES.findIndex(([px, py]) => Math.hypot(px - x, py - y) < REACH);
    if (i >= 0) feelSpot(i);
  };

  const openBag = (i: number): void => {
    setOpen(i);
    setLast(null);
    setHand(null);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-solidbag">
      {finding && (
        <div className="sb-row" role="group" aria-label={words.bags}>
          {bags.map((_, i) => (
            <button key={i} type="button" className="sb-btn" aria-pressed={open === i} disabled={locked} onClick={() => openBag(i)}>
              <span aria-hidden="true">👝</span>
              {`${words.bag} ${i + 1}`}
            </button>
          ))}
        </div>
      )}
      <div className="sb-bag" role="group" aria-label={words.inside} onPointerMove={slide} onPointerDown={slide}>
        {bag !== undefined &&
          bag.feels.map((feel, i) => {
            const key = `${open}-${i}`;
            const shown = keep ? felt.includes(key) : last === key;
            const [x, y] = PLACES[i] ?? [50, 50];
            return (
              <button
                key={key}
                type="button"
                className={`sb-spot${shown ? " sb-felt" : ""}`}
                style={{ left: `${x}%`, top: `${y}%` }}
                aria-label={shown ? `${words.spot} ${i + 1}: ${feelNames[feel]}` : `${words.spot} ${i + 1}`}
                disabled={locked}
                onClick={() => feelSpot(i)}
              >
                {shown ? (
                  <>
                    <FeelDrawing feel={feel} />
                    <span>{feelNames[feel]}</span>
                  </>
                ) : (
                  <span aria-hidden="true">?</span>
                )}
              </button>
            );
          })}
        {hand !== null && !locked && (
          <span className="sb-hand" aria-hidden="true" style={{ left: `${hand[0]}%`, top: `${hand[1]}%` }}>
            ✋
          </span>
        )}
      </div>
      {!finding && (
        <div className="sb-row" role="group" aria-label={words.choose}>
          {SOLIDS.map((solid) => (
            <button
              key={solid}
              type="button"
              className="sb-btn"
              aria-label={names[solid]}
              aria-pressed={chosen === solid}
              disabled={locked}
              onClick={() => setChosen(chosen === solid ? null : solid)}
            >
              {pictures && <SolidDrawing solid={solid} />}
              <span>{names[solid]}</span>
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className="fg-go"
        disabled={locked || (finding ? bag === undefined : chosen === null)}
        onClick={() => {
          const answer = finding ? bag?.solid : chosen;
          if (answer) send(answer);
        }}
      >
        {finding ? words.take : ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
