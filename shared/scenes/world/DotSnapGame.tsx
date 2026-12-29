import { useEffect, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { snapAnswer, type SnapCard } from "../../world-games/dotsnap.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { DotSnapGame as DotSnapData } from "./types.js";

const CSS = `
.fg--w-dotsnap .ds-table{display:flex;align-items:center;justify-content:center;gap:.6rem;width:min(94vw,540px)}
.fg--w-dotsnap .ds-card{position:relative;display:flex;align-items:center;justify-content:center;width:58%;aspect-ratio:3/2;border-radius:18px;border:5px solid var(--c1);background:#fff;box-shadow:0 6px 0 rgba(0,0,0,.2);animation:fg-pop .3s ease}
.fg--w-dotsnap .ds-old{width:36%;border-width:3px;opacity:.95;animation:none}
.fg--w-dotsnap .ds-back{background:repeating-linear-gradient(45deg,var(--c1),var(--c1) 10px,color-mix(in srgb,var(--c1) 70%,white) 10px,color-mix(in srgb,var(--c1) 70%,white) 20px);font-size:2.4rem}
.fg--w-dotsnap .ds-snapped{border-color:var(--c2);outline:6px solid var(--c2)}
.fg--w-dotsnap .ds-card svg{width:94%;height:94%}
.fg--w-dotsnap .ds-count{margin:0;font-weight:800;color:var(--ink)}
.fg--w-dotsnap .ds-pile{min-height:2.2rem;margin:0;font-size:1.8rem;letter-spacing:.2rem}
.fg--w-dotsnap .ds-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.8rem}
.fg--w-dotsnap .ds-btn{min-width:64px;min-height:56px;padding:.3rem 1.1rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-size:1.15rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-dotsnap .ds-snap{min-width:150px;min-height:84px;background:var(--c2);font-size:1.7rem}
.fg--w-dotsnap .ds-snap[aria-pressed="true"]{transform:translateY(4px);box-shadow:none;outline:4px solid var(--ink)}
.fg--w-dotsnap button:disabled{opacity:.45;cursor:default}
`;

/** How long a card of the top tier stays in view, in milliseconds. */
const GLANCE = 3000;

// Where the pips of a die sit, by face, in cells of a 3 by 3 grid.
const PIPS: number[][] = [[], [4], [2, 6], [2, 4, 6], [0, 2, 6, 8], [0, 2, 4, 6, 8]];

// The fingers go up in counting order: index, middle, ring, little, thumb.
const FINGERS = [
  { x: 24, y: 8, w: 12, h: 46 },
  { x: 38, y: 3, w: 12, h: 51 },
  { x: 52, y: 8, w: 12, h: 46 },
  { x: 66, y: 18, w: 11, h: 36 },
  { x: 4, y: 44, w: 24, h: 13 },
];

function Die({ n, x }: { n: number; x: number }) {
  return (
    <g transform={`translate(${x} 10)`}>
      <rect x="4" y="4" width="82" height="82" rx="14" fill="#fff" stroke="#24333d" strokeWidth="4" />
      {PIPS[n]!.map((cell) => (
        <circle key={cell} cx={23 + (cell % 3) * 22} cy={23 + Math.floor(cell / 3) * 22} r="8.5" fill="#24333d" />
      ))}
    </g>
  );
}

function Hand({ n, x, flip }: { n: number; x: number; flip: boolean }) {
  return (
    <g transform={flip ? `translate(${x + 90} 8) scale(-1 1)` : `translate(${x} 8)`} fill="#e7a977" stroke="#7a4a28" strokeWidth="2">
      {FINGERS.map((f, i) => {
        const up = i < n;
        const thumb = i === 4;
        // A folded finger is only a short knuckle.
        const box = up ? f : thumb ? { x: 22, y: 60, w: 14, h: 12 } : { x: f.x, y: 46, w: f.w, h: 12 };
        return <rect key={i} x={box.x} y={box.y} width={box.w} height={box.h} rx="6" />;
      })}
      <rect x="22" y="50" width="56" height="44" rx="18" />
    </g>
  );
}

function Frame({ n }: { n: number }) {
  const rows = n > 5 ? 2 : 1;
  const top = rows === 2 ? 26 : 45;
  return (
    <g>
      {Array.from({ length: rows * 5 }, (_, i) => (
        <g key={i} transform={`translate(${10 + (i % 5) * 36} ${top + Math.floor(i / 5) * 36})`}>
          <rect width="36" height="36" fill="#fff" stroke="#24333d" strokeWidth="3" />
          {i < n ? <circle cx="18" cy="18" r="12" fill="#c0392b" /> : null}
        </g>
      ))}
    </g>
  );
}

function CardArt({ card }: { card: SnapCard }) {
  const { kind, n, cells } = card;
  const two = n > 5;
  return (
    <svg viewBox="0 0 200 120" aria-hidden="true">
      {kind === "die" ? (
        two ? (
          <>
            <Die n={5} x={6} />
            <Die n={n - 5} x={104} />
          </>
        ) : (
          <Die n={n} x={55} />
        )
      ) : null}
      {kind === "hands" ? (
        two ? (
          <>
            <Hand n={5} x={8} flip={false} />
            <Hand n={n - 5} x={102} flip />
          </>
        ) : (
          <Hand n={n} x={55} flip={false} />
        )
      ) : null}
      {kind === "frame" ? <Frame n={n} /> : null}
      {kind === "pebbles" ? (
        <>
          <ellipse cx="100" cy="60" rx="92" ry="58" fill="#cdeccd" />
          {cells.map((cell) => (
            <ellipse key={cell} cx={56 + (cell % 3) * 44 + ((cell * 7) % 11) - 5} cy={24 + Math.floor(cell / 3) * 36 + ((cell * 5) % 9) - 4} rx="14" ry="12" fill="#4a5560" />
          ))}
        </>
      ) : null}
    </svg>
  );
}

/** Dot Snap: turn the cards one at a time and snap each one that shows as many as the card before. */
export function DotSnapGame({ scene, outcome, onAnswer }: SceneRendererProps<DotSnapData>) {
  useGameStyles("w-dotsnap", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [at, setAt] = useState(0);
  const [snapped, setSnapped] = useState<number[]>([]);
  const [covered, setCovered] = useState(false);
  const [looks, setLooks] = useState(0);
  const { cards, open, hide, words, skin, ui } = scene;
  const card = cards[at]!;
  const before = at > 0 ? cards[at - 1] : undefined;
  const last = at === cards.length - 1;
  const isSnapped = snapped.includes(at + 1);

  useEffect(() => {
    if (!hide) return undefined;
    const timer = window.setTimeout(() => setCovered(true), GLANCE);
    return () => window.clearTimeout(timer);
  }, [at, looks, hide]);

  const place = `${words.card} ${at + 1} / ${cards.length}`;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-dotsnap">
      <p className="ds-count">
        <span aria-hidden="true">🦦 </span>
        {place}
      </p>
      <div className="ds-table">
        {before === undefined ? null : open ? (
          <div className="ds-card ds-old" role="img" aria-label={`${words.before}: ${words[before.kind]}`}>
            <CardArt card={before} />
          </div>
        ) : (
          <div className="ds-card ds-old ds-back" role="img" aria-label={words.turned}>
            <span aria-hidden="true">🪷</span>
          </div>
        )}
        {covered ? (
          <div key={`c${at}`} className={`ds-card ds-back${isSnapped ? " ds-snapped" : ""}`} role="img" aria-label={words.covered}>
            <span aria-hidden="true">🪷</span>
          </div>
        ) : (
          <div key={at} className={`ds-card${isSnapped ? " ds-snapped" : ""}`} role="img" aria-label={`${place}: ${words[card.kind]}`}>
            <CardArt card={card} />
          </div>
        )}
      </div>
      <p className="ds-pile" role="img" aria-label={`${words.pile}: ${snapped.length}`}>
        {"⭐".repeat(snapped.length)}
      </p>
      <div className="ds-row">
        <button
          type="button"
          className="ds-btn ds-snap"
          aria-label={words.snap}
          aria-pressed={isSnapped}
          disabled={locked || at === 0}
          onClick={() => {
            setSnapped((list) => (list.includes(at + 1) ? list.filter((p) => p !== at + 1) : [...list, at + 1]));
            announce(words.snap);
          }}
        >
          <span aria-hidden="true">✋ </span>
          {words.snap}
        </button>
        {last ? (
          <button type="button" className="fg-go" disabled={locked} onClick={() => send(snapAnswer(snapped))}>
            {ui["done"]}
          </button>
        ) : (
          <button
            type="button"
            className="ds-btn"
            aria-label={words.next}
            disabled={locked}
            onClick={() => {
              setCovered(false);
              setAt(at + 1);
              announce(`${words.card} ${at + 2}`);
            }}
          >
            {words.next}
            <span aria-hidden="true"> ▶</span>
          </button>
        )}
      </div>
      <div className="ds-row">
        {hide ? (
          <button type="button" className="ds-btn" aria-label={words.look} disabled={locked || !covered}
            onClick={() => {
              setCovered(false);
              setLooks(looks + 1);
            }}
          >
            <span aria-hidden="true">👁️ </span>
            {words.look}
          </button>
        ) : null}
        <button
          type="button"
          className="ds-btn"
          aria-label={words.again}
          disabled={locked || at === 0}
          onClick={() => {
            setAt(0);
            setSnapped([]);
            setCovered(false);
            setLooks(looks + 1);
          }}
        >
          <span aria-hidden="true">↺ </span>
          {words.again}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
