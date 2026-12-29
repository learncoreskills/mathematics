import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { PenAnimalData, SignsGame as SignsData } from "./types.js";

const CSS = `
.fg--w-signs .sg-hooks{display:flex;justify-content:center;gap:.8rem;flex-wrap:wrap}
.fg--w-signs .sg-hook{width:120px;min-height:104px;border-radius:14px;border:4px dashed var(--c1);background:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;font-size:2rem;color:var(--c1);padding:0}
.fg--w-signs button.sg-hook{border-style:solid;cursor:pointer;animation:fg-pop .3s ease}
.fg--w-signs .sg-pen{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:.3rem;width:min(96vw,640px);align-self:center;margin:0;padding:.6rem .4rem;list-style:none;border-radius:18px;border:6px solid #8a5a2b;background:repeating-linear-gradient(90deg,#e9f6dc 0 26px,#dcefc9 26px 34px)}
.fg--w-signs .sg-pen li{width:108px;height:128px}
.fg--w-signs .sg-shelf{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-signs .sg-sign{width:112px;min-height:100px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.2rem;padding:.3rem;border-radius:14px;border:4px solid #8a5a2b;background:#fff8e7;color:var(--ink);font:inherit;font-weight:800;font-size:.95rem;line-height:1.15;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-signs .sg-sign[aria-pressed="true"]{border-color:var(--c1);background:var(--c2)}
.fg--w-signs .sg-sign:disabled,.fg--w-signs button.sg-hook:disabled{cursor:default}
.fg--w-signs .sg-hung{display:flex;flex-direction:column;align-items:center;font:inherit;font-size:.95rem;line-height:1.15;color:var(--ink)}
.fg--w-signs svg{display:block}
`;

const FILL: Record<string, string> = { brown: "#a9713f", grey: "#aab1bb", pink: "#f49ab8", yellow: "#f7d046" };
const LINE = "#3b2f2a";

/** One survey animal, drawn with its colour, ears, coat, hat and scarf. */
function Animal({ a }: { a: PenAnimalData }) {
  const fill = FILL[a.colour] ?? "#999";
  return (
    <svg viewBox="0 0 100 120" width="100%" height="100%" aria-hidden="true" focusable="false">
      <g fill={fill} stroke={LINE} strokeWidth="3">
        {a.ears === "long" ? (
          <>
            <ellipse cx="24" cy="30" rx="9" ry="26" transform="rotate(-20 24 30)" />
            <ellipse cx="76" cy="30" rx="9" ry="26" transform="rotate(20 76 30)" />
          </>
        ) : (
          <>
            <circle cx="24" cy="32" r="13" />
            <circle cx="76" cy="32" r="13" />
          </>
        )}
        <ellipse cx="50" cy="94" rx="34" ry="23" />
        <circle cx="50" cy="52" r="29" />
      </g>
      {a.coat === "spots" && (
        <g fill="#3b2f2a" opacity=".7">
          <circle cx="30" cy="44" r="5" />
          <circle cx="67" cy="36" r="4" />
          <circle cx="30" cy="96" r="7" />
          <circle cx="68" cy="101" r="6" />
          <circle cx="54" cy="108" r="4" />
        </g>
      )}
      {a.coat === "stripes" && (
        <g stroke="#3b2f2a" strokeWidth="5" strokeLinecap="round" opacity=".7">
          <path d="M41 27L44 37M50 25V37M59 27L56 37M23 90L36 94M22 101L34 102M77 90L64 94M78 101L66 102" fill="none" />
        </g>
      )}
      <circle cx="40" cy="50" r="4.5" fill="#222" />
      <circle cx="60" cy="50" r="4.5" fill="#222" />
      <path d="M43 63Q50 70 57 63" stroke="#222" strokeWidth="3" fill="none" strokeLinecap="round" />
      {a.scarf && <path d="M25 72Q50 90 75 72L72 84Q60 90 56 90L60 110L46 108L47 91Q34 89 28 84Z" fill="#0f9d8a" stroke={LINE} strokeWidth="2.5" />}
      {a.hat && (
        <g fill="#5b3fc4" stroke={LINE} strokeWidth="2.5">
          <path d="M36 27L38 4H62L64 27Z" />
          <path d="M28 27H72" strokeWidth="7" stroke="#5b3fc4" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

/** The picture painted on one sign. */
function SignArt({ id }: { id: string }) {
  return (
    <svg viewBox="0 0 60 50" width="62" height="52" aria-hidden="true" focusable="false">
      {FILL[id] !== undefined && <path d="M14 10C24 0 36 12 46 8S60 24 50 34S36 50 24 44S2 42 6 28S6 18 14 10Z" fill={FILL[id]} stroke={LINE} strokeWidth="2" />}
      {id === "spots" && (
        <g fill={LINE}>
          <circle cx="15" cy="14" r="7" />
          <circle cx="42" cy="12" r="6" />
          <circle cx="29" cy="29" r="8" />
          <circle cx="11" cy="39" r="5" />
          <circle cx="47" cy="38" r="7" />
        </g>
      )}
      {id === "stripes" && <path d="M10 44L22 6M25 44L37 6M40 44L52 6" stroke={LINE} strokeWidth="7" strokeLinecap="round" />}
      {(id === "long" || id === "round") && (
        <g fill="#fff" stroke={LINE} strokeWidth="2.5">
          {id === "long" ? (
            <>
              <ellipse cx="19" cy="18" rx="6" ry="17" transform="rotate(-18 19 18)" />
              <ellipse cx="41" cy="18" rx="6" ry="17" transform="rotate(18 41 18)" />
            </>
          ) : (
            <>
              <circle cx="17" cy="22" r="10" />
              <circle cx="43" cy="22" r="10" />
            </>
          )}
          <circle cx="30" cy="34" r="14" />
        </g>
      )}
      {id === "hat" && (
        <g fill="#5b3fc4">
          <path d="M16 38L19 6H41L44 38Z" />
          <rect x="6" y="35" width="48" height="8" rx="4" />
        </g>
      )}
      {id === "scarf" && <path d="M5 10Q30 30 55 10L52 24Q42 30 37 30L42 48L26 46L27 31Q14 29 8 24Z" fill="#0f9d8a" stroke={LINE} strokeWidth="2" />}
    </svg>
  );
}

/** Sign Painter: hang the picture sign (or signs) that fits every animal in the pen. */
export function SignsGame({ scene, outcome, onAnswer }: SceneRendererProps<SignsData>) {
  useGameStyles("w-signs", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [hung, setHung] = useState<string[]>([]);
  const { need, words } = scene;
  const labelOf = (id: string): string => scene.signs.find((s) => s.id === id)?.label ?? id;

  const toggle = (id: string): void => {
    // A full set of hooks gives up its oldest sign for the new one.
    const next = hung.includes(id) ? hung.filter((h) => h !== id) : [...hung, id].slice(-need);
    setHung(next);
    announce(`${words.hooks}: ${next.map(labelOf).join(", ") || words.empty}`);
  };

  return (
    <GameShell skin={scene.skin} title={scene.ui["title"] ?? ""} outcome={outcome} ui={scene.ui} game="w-signs">
      <div className="sg-hooks" role="group" aria-label={words.hooks}>
        {Array.from({ length: need }, (_, i) => {
          const id = hung[i];
          return id === undefined ? (
            <span key={i} className="sg-hook" role="img" aria-label={words.empty}>
              ?
            </span>
          ) : (
            <button key={i} type="button" className="sg-hook" disabled={locked} aria-label={`${words.down} ${labelOf(id)}`} onClick={() => toggle(id)}>
              <span className="sg-hung">
                <SignArt id={id} />
                {labelOf(id)}
              </span>
            </button>
          );
        })}
      </div>
      <ul className="sg-pen" aria-label={words.pen}>
        {scene.animals.map((a) => (
          <li key={a.id} aria-label={a.name}>
            <Animal a={a} />
          </li>
        ))}
      </ul>
      <div className="sg-shelf" role="group" aria-label={words.shelf}>
        {scene.signs.map((s) => (
          <button key={s.id} type="button" className="sg-sign" disabled={locked} aria-label={s.label} aria-pressed={hung.includes(s.id)} onClick={() => toggle(s.id)}>
            <SignArt id={s.id} />
            <span>{s.label}</span>
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || hung.length < need} onClick={() => send([...hung].sort().join(","))}>
        {scene.ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
