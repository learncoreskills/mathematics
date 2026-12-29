import { useEffect, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import type { FlashGroup } from "../../world-games/fireflyflash.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FireflyFlashGame as FireflyFlashData } from "./types.js";

const CSS = `
.fg--w-fireflyflash .ff-night{display:flex;align-items:center;justify-content:center;gap:4%;width:min(92vw,440px);height:190px;padding:.6rem;border-radius:22px;background:linear-gradient(#14234a,#1d4a55);border:5px solid var(--c1)}
.fg--w-fireflyflash .ff-night svg{width:46%;height:100%;animation:fg-pop .15s ease}
.fg--w-fireflyflash .ff-sleep{font-size:3rem;opacity:.55}
.fg--w-fireflyflash .ff-look{display:flex;align-items:center;gap:.5rem;min-width:170px;min-height:64px;justify-content:center;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:var(--c2);color:var(--ink);font-size:1.15rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-fireflyflash .ff-look span{font-size:2rem}
.fg--w-fireflyflash .ff-pads{display:grid;grid-template-columns:repeat(5,minmax(52px,72px));justify-content:center;gap:.5rem}
.fg--w-fireflyflash .ff-pad{min-height:58px;border:3px solid #1f6b3a;border-radius:50% 50% 46% 46%;background:#bfe8b4;color:#10351d;font-size:1.6rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 #1f6b3a}
.fg--w-fireflyflash .ff-chosen{background:#ffe27a}
.fg--w-fireflyflash button:disabled{opacity:.5;cursor:default}
.fg--w-fireflyflash .ff-chosen:disabled{opacity:1}
`;

// The fingers in counting order: index, middle, ring, little, thumb.
const FINGERS = [
  { x: 24, y: 8, w: 12, h: 46 },
  { x: 38, y: 3, w: 12, h: 51 },
  { x: 52, y: 8, w: 12, h: 46 },
  { x: 66, y: 18, w: 11, h: 36 },
  { x: 4, y: 44, w: 24, h: 13 },
];

export function GroupArt({ group }: { group: FlashGroup }) {
  const { kind, cells } = group;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      {kind === "hand" ? (
        <g fill="#f2bd8c" stroke="#7a4a28" strokeWidth="2">
          {FINGERS.map((f, i) => {
            // A folded finger is only a short knuckle.
            const box = cells.includes(i) ? f : i === 4 ? { x: 22, y: 60, w: 14, h: 12 } : { x: f.x, y: 46, w: f.w, h: 12 };
            return <rect key={i} x={box.x} y={box.y} width={box.w} height={box.h} rx="6" />;
          })}
          <rect x="22" y="50" width="56" height="44" rx="18" />
        </g>
      ) : null}
      {kind === "die" ? (
        <>
          <rect x="6" y="6" width="88" height="88" rx="16" fill="#fff" />
          {cells.map((cell) => (
            <circle key={cell} cx={26 + (cell % 3) * 24} cy={26 + Math.floor(cell / 3) * 24} r="9" fill="#24333d" />
          ))}
        </>
      ) : null}
      {kind === "fireflies"
        ? cells.map((cell) => {
            const x = 20 + (cell % 3) * 30;
            const y = 20 + Math.floor(cell / 3) * 30;
            return (
              <g key={cell}>
                <circle cx={x} cy={y} r="13" fill="#ffe45c" opacity=".3" />
                <circle cx={x} cy={y} r="8.5" fill="#ffe45c" />
              </g>
            );
          })
        : null}
    </svg>
  );
}

/** Firefly Flash: light the lantern, see the picture for a moment, tap the lily pad with that number. */
export function FireflyFlashGame({ scene, outcome, onAnswer }: SceneRendererProps<FireflyFlashData>) {
  useGameStyles("w-fireflyflash", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [looks, setLooks] = useState(0);
  const [showing, setShowing] = useState(false);
  const [chosen, setChosen] = useState<string>();
  const { groups, ms, words, skin, ui } = scene;
  // Once answered, the picture stays lit so the child can see what was there.
  const lit = showing || outcome !== "pending";
  const pads = Array.from({ length: groups.length > 1 ? 10 : 5 }, (_, i) => String(i + 1));

  useEffect(() => {
    if (!showing) return undefined;
    const timer = window.setTimeout(() => setShowing(false), ms);
    return () => window.clearTimeout(timer);
  }, [showing, ms]);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-fireflyflash">
      <div className="ff-night" role="img" aria-label={lit ? words.shining : words.dark}>
        {lit ? (
          groups.map((group, i) => <GroupArt key={i} group={group} />)
        ) : (
          <span className="ff-sleep" aria-hidden="true">
            🌙
          </span>
        )}
      </div>
      <button
        type="button"
        className="ff-look"
        aria-label={looks === 0 ? words.look : words.again}
        disabled={locked || showing}
        onClick={() => {
          setShowing(true);
          setLooks(looks + 1);
          announce(words.shining);
        }}
      >
        <span aria-hidden="true">🏮</span>
        {looks === 0 ? words.look : words.again}
      </button>
      <div className="ff-pads" role="group" aria-label={words.pads}>
        {pads.map((pad) => (
          <button
            key={pad}
            type="button"
            className={`ff-pad${chosen === pad ? " ff-chosen" : ""}`}
            aria-label={pad}
            disabled={locked || looks === 0}
            onClick={() => {
              setShowing(false);
              setChosen(pad);
              send(pad);
            }}
          >
            {chosen === pad ? <span aria-hidden="true">🐸</span> : null}
            {pad}
          </button>
        ))}
      </div>
      {region}
    </GameShell>
  );
}
