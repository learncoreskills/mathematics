import { useState, type JSX, type KeyboardEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GRASS, judgeRain, type RainArt, type RainSolid } from "../../world-games/solidrain.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SolidRainGame as SolidRainData } from "./types.js";

const CSS = `
.fg--w-solidrain .sr-sign{display:flex;align-items:center;justify-content:center;gap:.6rem;align-self:center;padding:.3rem 1rem;border:4px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-weight:900;font-size:1.25rem}
.fg--w-solidrain .sr-sky{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.4rem;width:min(94vw,420px);align-self:center}
.fg--w-solidrain .sr-place{min-height:150px;display:flex;flex-direction:column;align-items:center;justify-content:space-between;gap:.2rem;padding:.3rem;border:3px solid var(--c1);border-radius:16px;background:#eaf6ff;color:var(--ink);font:inherit;font-weight:800;font-size:.9rem;line-height:1.15;cursor:pointer}
.fg--w-solidrain .sr-place[aria-pressed="true"]{background:var(--c2);box-shadow:inset 0 0 0 3px var(--c1)}
.fg--w-solidrain .sr-fall{display:flex;flex-direction:column;align-items:center;animation:sr-fall .5s ease-out}
.fg--w-solidrain .sr-basket{font-size:2rem;min-height:2.4rem}
.fg--w-solidrain .sr-grass{align-self:center;min-width:200px;min-height:56px;border-radius:14px;border:3px solid #2f7a3b;background:#dff3d8;color:var(--ink);font:inherit;font-weight:800;cursor:pointer}
.fg--w-solidrain .sr-grass[aria-pressed="true"]{box-shadow:inset 0 0 0 4px #2f7a3b}
.fg--w-solidrain .sr-got{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;margin:0;padding:0;list-style:none}
.fg--w-solidrain .sr-got li{min-width:64px;min-height:64px;display:grid;place-items:center;border:2px dashed var(--c1);border-radius:12px;background:#fff;color:var(--ink);font-weight:800}
.fg--w-solidrain .sr-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-solidrain button:disabled{cursor:default}
@keyframes sr-fall{from{transform:translateY(-40px);opacity:0}to{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.fg--w-solidrain .sr-fall{animation:none}}
`;

const INK = { fill: "none", stroke: "#23384a", strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round" } as const;

/** A box seen from the front, the top and the right side. `w` and `h` are the front, `d` the depth. */
function Box({ w, h, d, fill }: { w: number; h: number; d: number; fill: string }) {
  const x = (60 - w - d) / 2;
  const y = (60 - h - d) / 2 + d;
  return (
    <g {...INK}>
      <path d={`M${x},${y}h${w}v${h}h${-w}z`} fill={fill} />
      <path d={`M${x},${y}l${d},${-d}h${w}l${-d},${d}z`} fill={fill} />
      <path d={`M${x + w},${y}l${d},${-d}v${h}l${-d},${d}z`} fill={fill} />
      <path d={`M${x + w},${y}l${d},${-d}v${h}l${-d},${d}z`} fill="#000" fillOpacity=".18" />
    </g>
  );
}

function Ball({ fill }: { fill: string }) {
  return (
    <>
      <circle cx="30" cy="30" r="23" fill={fill} stroke="#23384a" strokeWidth="2" />
      <path d="M12,30Q14,14 30,11" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" />
    </>
  );
}

/** A standing cylinder of half-width `r`, from `top` down to y = 50. */
function Can({ r, top, fill }: { r: number; top: number; fill: string }) {
  return (
    <g {...INK}>
      <path d={`M${30 - r},${top}V50A${r},6 0 0 0 ${30 + r},50V${top}`} fill={fill} />
      <ellipse cx="30" cy={top} rx={r} ry="6" fill={fill} />
      <ellipse cx="30" cy={top} rx={r} ry="6" fill="#fff" fillOpacity=".45" />
    </g>
  );
}

const CONE = "M30,5L11,48A19,7 0 0 0 49,48Z";

const ART: Record<RainArt, () => JSX.Element> = {
  dice: () => (
    <>
      <Box w={30} h={30} d={12} fill="#fff" />
      {[[16, 27], [24, 36], [32, 45], [32, 27], [16, 45]].map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="3" fill="#23384a" />
      ))}
    </>
  ),
  present: () => (
    <>
      <Box w={30} h={30} d={12} fill="#f47a9c" />
      <path {...INK} stroke="#fff3a8" strokeWidth="5" d="M24,21V51M9,36H39" />
      <path {...INK} d="M30,13Q20,2 22,13Q30,17 30,13Q40,2 38,13Q32,17 30,13" fill="#fff3a8" />
    </>
  ),
  block: () => (
    <>
      <Box w={30} h={30} d={12} fill="#7cc4f0" />
      <path {...INK} strokeWidth="3" d="M16,45L24,27L32,45M19,39H29" />
    </>
  ),
  crate: () => (
    <>
      <Box w={30} h={30} d={12} fill="#d9a35f" />
      <path {...INK} d="M9,29H39M9,44H39M9,44L39,29" />
    </>
  ),
  brick: () => (
    <>
      <Box w={40} h={18} d={11} fill="#d4644a" />
      <path {...INK} d="M16,23l4,-4M28,23l4,-4M40,23l4,-4" />
    </>
  ),
  cereal: () => (
    <>
      <Box w={26} h={42} d={9} fill="#ffcf4d" />
      <path {...INK} fill="#fff" d="M16,37a9,5 0 0 0 18,0z" />
    </>
  ),
  book: () => (
    <>
      <Box w={34} h={42} d={6} fill="#5fb37a" />
      <path {...INK} d="M16,9V51M22,20H38M22,27H34" />
    </>
  ),
  shoebox: () => (
    <>
      <Box w={38} h={20} d={13} fill="#b79ae0" />
      <path {...INK} d="M5,30H43L56,17" />
    </>
  ),
  ball: () => (
    <>
      <Ball fill="#f4f4f4" />
      <path {...INK} fill="#23384a" d="M30,22l8,6l-3,9h-10l-3,-9zM30,22V8M38,28l13,-5M35,37l8,12M25,37l-8,12M22,28L9,23" />
    </>
  ),
  orange: () => (
    <>
      <Ball fill="#ff9a2e" />
      <path {...INK} fill="#4caf50" d="M30,8Q38,1 45,9Q37,14 30,8" />
      <path {...INK} d="M24,36h.1M34,42h.1M40,32h.1M30,28h.1" />
    </>
  ),
  marble: () => (
    <>
      <Ball fill="#3fb6c9" />
      <path {...INK} stroke="#fff" strokeWidth="4" d="M14,40C28,18 34,50 48,24" />
    </>
  ),
  snowball: () => (
    <>
      <Ball fill="#dcecff" />
      <path {...INK} strokeWidth="3" d="M22,34h.1M34,24h.1M38,40h.1M28,45h.1M43,31h.1" />
    </>
  ),
  can: () => (
    <>
      <Can r={17} top={12} fill="#c9d3dd" />
      <path {...INK} fill="#e8553a" d="M13,22Q30,31 47,22V40Q30,49 13,40Z" />
    </>
  ),
  drum: () => (
    <>
      <Can r={22} top={18} fill="#4a90e2" />
      <path {...INK} stroke="#fff" d="M8,24L16,54L24,29L30,55L37,29L45,54L52,24" />
    </>
  ),
  candle: () => (
    <>
      <Can r={10} top={19} fill="#fff0b8" />
      <path {...INK} d="M30,19V14" />
      <path {...INK} fill="#ff9a2e" d="M30,2Q38,11 30,14Q22,11 30,2" />
    </>
  ),
  log: () => (
    <g {...INK}>
      <path d="M13,17H46A7,13 0 0 1 46,43H13A7,13 0 0 1 13,17Z" fill="#a8713f" />
      <ellipse cx="46" cy="30" rx="7" ry="13" fill="#f0cf98" />
      <ellipse cx="46" cy="30" rx="3" ry="6" />
      <path d="M14,25H32M20,35H36" />
    </g>
  ),
  partyhat: () => (
    <>
      <path {...INK} fill="#b56ae0" d={CONE} />
      <path {...INK} stroke="#fff3a8" strokeWidth="4" d="M23,24L38,28M17,37L43,45" />
      <circle cx="30" cy="6" r="5" fill="#fff3a8" stroke="#23384a" strokeWidth="2" />
    </>
  ),
  marker: () => (
    <>
      <path {...INK} fill="#ff7a1a" d={CONE} />
      <path {...INK} fill="#fff" d="M23,21Q30,25 37,21L42,32Q30,39 18,32Z" />
    </>
  ),
  carrot: () => (
    <g {...INK}>
      <path d="M11,17L30,57L49,17" fill="#ff8c32" />
      <ellipse cx="30" cy="17" rx="19" ry="7" fill="#ffab5e" />
      <path d="M30,16Q18,3 16,6M30,16V2M30,16Q42,3 44,6" stroke="#2f8a3b" strokeWidth="4" />
      <path d="M20,29h9M34,39h7" />
    </g>
  ),
  turret: () => (
    <>
      <path {...INK} fill="#a9543a" d={CONE} />
      <path {...INK} d="M22,23Q30,27 38,23M16,36Q30,42 44,36" />
      <path {...INK} fill="#ffd23f" d="M30,5V1L40,4L30,7" />
    </>
  ),
};

/** The bare solid on the sign of tier 1. */
function SignShape({ solid }: { solid: RainSolid }) {
  return (
    <>
      {solid === "cube" && <Box w={30} h={30} d={12} fill="#bfe0ea" />}
      {solid === "cuboid" && <Box w={38} h={20} d={13} fill="#bfe0ea" />}
      {solid === "sphere" && <Ball fill="#8fc7d8" />}
      {solid === "cylinder" && <Can r={17} top={12} fill="#bfe0ea" />}
      {solid === "cone" && <path {...INK} fill="#bfe0ea" d={CONE} />}
    </>
  );
}

function Thing({ art, tilt, size = 76 }: { art: RainArt; tilt: number; size?: number }) {
  const Draw = ART[art];
  return (
    <svg viewBox="0 0 60 60" width={size} height={size} aria-hidden="true" data-art={art} style={{ transform: `rotate(${tilt}deg)`, maxWidth: "100%" }}>
      <Draw />
    </svg>
  );
}

/** Geomeria Shower: slide the basket under the thing shaped like the sign's solid, then let the shower fall. */
export function SolidRainGame({ scene, outcome, onAnswer }: SceneRendererProps<SolidRainData>) {
  useGameStyles("w-solidrain", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { showers, picture, grass, words, skin, ui } = scene;

  const [fallen, setFallen] = useState<number[]>([]);
  const [basket, setBasket] = useState<number | null>(null);

  const now = showers[fallen.length];
  const counter = `${words.shower} ${Math.min(fallen.length + 1, showers.length)}/${showers.length}`;

  const move = (to: number): void => {
    if (!locked) setBasket(to);
  };

  const onKey = (e: KeyboardEvent<HTMLDivElement>): void => {
    const step = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
    if (step === 0 || locked || now === undefined) return;
    e.preventDefault();
    const to = Math.min(now.items.length - 1, Math.max(0, basket === null || basket === GRASS ? (step > 0 ? 0 : 2) : basket + step));
    setBasket(to);
    announce(`${words.basket}: ${words.place} ${to + 1}, ${now.items[to]?.name ?? ""}`);
  };

  const drop = (): void => {
    if (locked || basket === null) return;
    const got = now?.items[basket]?.name ?? words.nothing;
    setFallen([...fallen, basket]);
    setBasket(null);
    announce(`${words.caught}: ${got}`);
  };

  const undo = (): void => {
    if (locked) return;
    setBasket(fallen.at(-1) ?? null);
    setFallen(fallen.slice(0, -1));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-solidrain">
      {now !== undefined && (
        <>
          <p className="fg-hint">{counter}</p>
          <div className="sr-sign">
            {picture && (
              <svg viewBox="0 0 60 60" width="56" height="56" aria-hidden="true">
                <SignShape solid={now.target} />
              </svg>
            )}
            <span>
              {words.sign}: {now.sign}
            </span>
          </div>
          <div className="sr-sky" role="group" aria-label={words.sky} onKeyDown={onKey}>
            {now.items.map((item, i) => (
              <button
                key={item.id}
                type="button"
                className="sr-place"
                aria-label={`${words.place} ${i + 1}: ${item.name}`}
                aria-pressed={basket === i}
                disabled={locked}
                onClick={() => move(i)}
              >
                <span className="sr-fall">
                  <Thing art={item.art} tilt={item.tilt} />
                  <span>{item.name}</span>
                </span>
                <span className="sr-basket" aria-hidden="true">
                  {basket === i ? "🧺" : ""}
                </span>
              </button>
            ))}
          </div>
          {grass && (
            <button type="button" className="sr-grass" aria-pressed={basket === GRASS} disabled={locked} onClick={() => move(GRASS)}>
              <span aria-hidden="true">{basket === GRASS ? "🧺 " : "🌱 "}</span>
              {words.grassName}
            </button>
          )}
        </>
      )}
      {fallen.length > 0 && (
        <ul className="sr-got" aria-label={words.caught}>
          {fallen.map((at, w) => {
            const item = showers[w]?.items[at];
            return (
              <li key={w} aria-label={item?.name ?? words.nothing}>
                {item === undefined ? "–" : <Thing art={item.art} tilt={item.tilt} size={52} />}
              </li>
            );
          })}
        </ul>
      )}
      <div className="sr-row">
        {fallen.length > 0 && (
          <button type="button" className="fg-go" disabled={locked} onClick={undo}>
            {ui["undo"]}
          </button>
        )}
        {now !== undefined ? (
          <button type="button" className="fg-go" disabled={locked || basket === null} onClick={drop}>
            {words.drop}
          </button>
        ) : (
          <button type="button" className="fg-go" disabled={locked} onClick={() => send(judgeRain(showers, fallen))}>
            {ui["done"]}
          </button>
        )}
      </div>
      {region}
    </GameShell>
  );
}
