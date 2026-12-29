import { useState } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { HelperColor, HelperThing, HelperThingKey } from "../../world-games/helperstick.js";
import type { HelperStickGame as HelperData } from "./types.js";

const CSS = `
.fg--w-helperstick .hs-row{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center}
.fg--w-helperstick .hs-btn{display:inline-flex;align-items:center;gap:.4rem;min-width:96px;min-height:52px;padding:.3rem .9rem;border:4px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-helperstick .hs-btn[aria-pressed="true"]{box-shadow:0 0 0 4px var(--ink)}
.fg--w-helperstick .hs-btn:disabled{opacity:.6;cursor:default}
.fg--w-helperstick .hs-swatch{display:inline-block;width:14px;height:28px;border-radius:50%;border:3px solid var(--ink)}
.fg--w-helperstick .hs-view{position:relative;width:min(94vw,560px);height:170px;border-radius:18px;border:4px solid var(--c1);background:#eef6fb;overflow:hidden}
.fg--w-helperstick .hs-floor{position:absolute;left:0;right:0;bottom:0;height:22px;background:#a89f91}
.fg--w-helperstick .hs-thing{position:absolute;bottom:22px;height:70px}
.fg--w-helperstick .hs-end{position:absolute;top:10px;bottom:22px;border-left:3px dashed #455a64}
.fg--w-helperstick .hs-stick{position:absolute;top:34px;height:16px;box-sizing:border-box;border:2px solid #212121}
.fg--w-helperstick .hs-q{margin:0;font-weight:900;color:var(--ink);text-align:center}
`;

const HEX: Record<HelperColor, string> = { red: "#c62828", blue: "#1565c0", green: "#2e7d32", yellow: "#f9a825" };

/** A thing seen side-on, drawn from its very left end to its very right end. */
const ART: Record<HelperThingKey, string> = {
  bench: "M0 8h100v10H0zM0 34h100v10H0zM0 8h4v62H0zM96 8h4v62h-4z",
  table: "M0 20h100v12H0zM0 32h5v38H0zM95 32h5v38h-5z",
  ladder: "M0 30h100v7H0zM0 60h100v7H0zM0 30h3v37H0zM16 37h3v23h-3zM32 37h3v23h-3zM48 37h3v23h-3zM65 37h3v23h-3zM81 37h3v23h-3zM97 30h3v37h-3z",
  fence: "M0 24h100v7H0zM0 50h100v7H0zM0 10h5v60H0zM19 10h5v60h-5zM38 10h5v60h-5zM57 10h5v60h-5zM76 10h5v60h-5zM95 10h5v60h-5z",
};

/** Pick a Helper: carry a stick between two things never seen together, then say which is longer and why. */
export function HelperStickGame({ scene, outcome, onAnswer }: SceneRendererProps<HelperData>) {
  useGameStyles("w-helperstick", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { things, sticks, same, words, skin, ui } = scene;
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState<HelperColor | null>(null);
  const [which, setWhich] = useState<HelperThingKey | "same" | null>(null);
  const [proof, setProof] = useState<HelperColor | null>(null);

  const thing = things[at] ?? things[0]!;
  const stick = sticks.find((s) => s.id === held);

  const look = (t: HelperThing, color: HelperColor | null): string => {
    const s = sticks.find((x) => x.id === color);
    const where = `${t.name}, ${t.place}.`;
    if (!s) return `${where} ${words.empty}`;
    const seen = t.size === s.size ? words.level : t.size > s.size ? words.past : words.before;
    return `${where} ${s.name}: ${seen}`;
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-helperstick">
      <div className="hs-row" role="group" aria-label={words.places}>
        {things.map((t, i) => (
          <button
            key={t.id}
            type="button"
            className="hs-btn"
            aria-pressed={at === i}
            aria-label={`${t.name}, ${t.place}`}
            onClick={() => {
              setAt(i);
              announce(look(t, held));
            }}
          >
            {t.name}, {t.place}
          </button>
        ))}
      </div>
      <div className="hs-view" role="img" aria-label={look(thing, held)}>
        <span className="hs-floor" />
        <svg
          className="hs-thing"
          style={{ left: `${thing.left}%`, width: `${thing.size}%` }}
          viewBox="0 0 100 70"
          preserveAspectRatio="none"
          aria-hidden="true"
          fill="#8d5524"
        >
          <path d={ART[thing.id]} />
        </svg>
        <span className="hs-end" style={{ left: `${thing.left}%` }} />
        <span className="hs-end" style={{ left: `calc(${thing.left + thing.size}% - 3px)` }} />
        {stick ? (
          <span className="hs-stick" style={{ left: `${thing.left}%`, width: `${stick.size}%`, background: HEX[stick.id] }} />
        ) : null}
      </div>
      <div className="hs-row" role="group" aria-label={words.rack}>
        {sticks.map((s) => (
          <button
            key={s.id}
            type="button"
            className="hs-btn"
            aria-pressed={held === s.id}
            aria-label={s.name}
            onClick={() => {
              setHeld(s.id);
              announce(look(thing, s.id));
            }}
          >
            {/* A bundle, not a length: the stick shows its size only when it is held against a thing. */}
            <span className="hs-swatch" style={{ background: HEX[s.id] }} aria-hidden="true" />
            {s.name}
          </button>
        ))}
      </div>
      <p className="hs-q">{words.question}</p>
      <div className="hs-row" role="group" aria-label={words.question}>
        {[...things, ...(same ? [{ id: "same" as const, name: words.same }] : [])].map((t) => (
          <button
            key={t.id}
            type="button"
            className="hs-btn"
            disabled={locked}
            aria-pressed={which === t.id}
            aria-label={t.id === "same" ? words.same : `${words.answer}: ${t.name}`}
            onClick={() => setWhich(t.id)}
          >
            {t.name}
          </button>
        ))}
      </div>
      <p className="hs-q">{words.proofq}</p>
      <div className="hs-row" role="group" aria-label={words.proofq}>
        {sticks.map((s) => (
          <button
            key={s.id}
            type="button"
            className="hs-btn"
            disabled={locked}
            aria-pressed={proof === s.id}
            aria-label={`${words.proof}: ${s.name}`}
            onClick={() => setProof(s.id)}
          >
            <span className="hs-swatch" style={{ background: HEX[s.id] }} aria-hidden="true" />
            {s.name}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="fg-go"
        disabled={locked || which === null || proof === null}
        onClick={() => send(`${which}:${proof}`)}
      >
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
