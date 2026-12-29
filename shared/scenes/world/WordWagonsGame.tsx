import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { WordWagonsGame as WordWagonsData } from "./types.js";

const CSS = `
.fg--w-wordwagons .ww-train{display:flex;flex-wrap:wrap;gap:1rem;justify-content:center;list-style:none;margin:0;padding:0;width:100%}
.fg--w-wordwagons .ww-wagon{width:min(94vw,300px);display:grid;gap:.4rem;padding:.6rem .6rem 0;border-radius:18px;background:#fff;border:4px solid var(--c1);animation:fg-pop .3s ease}
.fg--w-wordwagons .ww-tags{display:flex;gap:.5rem;justify-content:center;flex-wrap:wrap;min-height:52px}
.fg--w-wordwagons .ww-tag{min-height:48px;min-width:84px;padding:.2rem .9rem;border-radius:12px;border:3px solid var(--c1);background:color-mix(in srgb,var(--c2) 40%,white);color:var(--ink);font-size:1.3rem;font-weight:800;cursor:grab;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-wordwagons .ww-tag[aria-pressed="true"]{outline:4px solid var(--ink);transform:translateY(-4px)}
.fg--w-wordwagons .ww-bed{display:grid;grid-template-columns:1fr 1fr;gap:.4rem;border-bottom:10px solid var(--c1)}
.fg--w-wordwagons .ww-slot{display:flex;flex-direction:column;align-items:center;gap:.3rem}
.fg--w-wordwagons .ww-thing{width:100%;min-height:110px;padding:0;border:3px dashed var(--c1);border-radius:14px;background:#fff;cursor:pointer}
.fg--w-wordwagons .ww-thing svg{display:block;width:100%;height:110px}
.fg--w-wordwagons .ww-placed{display:flex;flex-direction:column;gap:.3rem;min-height:104px}
.fg--w-wordwagons .ww-wheels{display:flex;justify-content:space-around;margin-bottom:-14px}
.fg--w-wordwagons .ww-wheels span{width:26px;height:26px;border-radius:50%;background:var(--ink);border:6px solid var(--c2)}
`;

/** Reads a word aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

type Thing = WordWagonsData["wagons"][number]["things"][number];

/** A thing standing on the wagon floor (y = 96); its drawn size and length are the ones in the data. */
function Picture({ thing }: { thing: Thing }) {
  const { kind, size, length, water } = thing;
  const stroke = { stroke: "#333", strokeWidth: 3 };
  if (kind === "ribbon" || kind === "log") {
    const x = 50 - length / 2;
    return (
      <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
        {kind === "ribbon" ? (
          <rect x={x} y={86} width={length} height={9} fill="#e0457b" {...stroke} />
        ) : (
          <>
            <rect x={x} y={66} width={length} height={30} rx={8} fill="#a0672f" {...stroke} />
            <ellipse cx={x + length - 7} cy={81} rx={6} ry={13} fill="#e8c38c" {...stroke} />
          </>
        )}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false">
      <g transform={`translate(50 96) scale(${size}) translate(-50 -96)`}>
        {kind === "crate" && (
          <>
            <rect x={14} y={24} width={72} height={72} fill="#d9a35b" {...stroke} />
            <path d="M14 24 L86 96 M86 24 L14 96" fill="none" {...stroke} />
          </>
        )}
        {kind === "balloon" && (
          <>
            <path d="M50 68 q-10 12 0 28" fill="none" {...stroke} />
            <ellipse cx={50} cy={36} rx={30} ry={33} fill="#ef4444" {...stroke} />
            <ellipse cx={40} cy={24} rx={7} ry={10} fill="#fff" opacity={0.6} />
          </>
        )}
        {kind === "rock" && <path d="M14 96 L18 58 L36 34 L66 30 L84 54 L88 96 Z" fill="#8b929c" {...stroke} />}
        {kind === "bucket" && (
          <>
            <path d="M20 34 Q50 -2 80 34" fill="none" {...stroke} />
            <path d="M18 34 L28 96 H72 L82 34 Z" fill="#eef2f7" {...stroke} />
            {water && <path d="M19 38 L28 95 H72 L81 38 Z" fill="#3b9ae1" />}
          </>
        )}
      </g>
    </svg>
  );
}

/** Word wagons: drag (or tap) each word tag onto the thing it describes on its own wagon, then send. */
export function WordWagonsGame({ scene, outcome, onAnswer }: SceneRendererProps<WordWagonsData>) {
  useGameStyles("w-wordwagons", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { wagons, words, skin, ui } = scene;
  // One entry per tag, in wagon order: the side it sits on, or -1 while it waits.
  const starts = wagons.map((_, w) => wagons.slice(0, w).reduce((n, x) => n + x.tags.length, 0));
  const total = wagons.reduce((n, x) => n + x.tags.length, 0);
  const [sides, setSides] = useState<number[]>(() => Array.from({ length: total }, () => -1));
  const [held, setHeld] = useState<number | null>(null);

  const wagonOf = (tag: number): number => starts.reduce((found, start, w) => (tag >= start ? w : found), 0);
  const place = (tag: number, side: number) => {
    setSides(sides.map((s, i) => (i === tag ? side : s)));
    setHeld(null);
  };
  const hold = (tag: number, text: string) => {
    setHeld(tag);
    speak(text, words.lang);
    announce(text);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-wordwagons">
      <ol className="ww-train" aria-label={words.tags}>
        {wagons.map((wagon, w) => {
          const tagButton = (t: number, text: string) => (
            <button
              key={t}
              type="button"
              className="ww-tag"
              disabled={locked}
              draggable={!locked}
              aria-pressed={held === starts[w]! + t}
              aria-label={`${text}, ${words.wagon} ${w + 1}`}
              onClick={() => hold(starts[w]! + t, text)}
              onDragStart={(e) => {
                e.dataTransfer?.setData("text/plain", String(starts[w]! + t));
                setHeld(starts[w]! + t);
              }}
            >
              {text}
            </button>
          );
          const drop = (side: number) => {
            // A word stays on its own wagon.
            if (!locked && held !== null && wagonOf(held) === w) place(held, side);
          };
          return (
            <li key={w} className="ww-wagon" aria-label={`${words.wagon} ${w + 1}`}>
              <div className="ww-tags">{wagon.tags.map((tag, t) => (sides[starts[w]! + t] === -1 ? tagButton(t, tag.text) : null))}</div>
              <div className="ww-bed">
                {wagon.things.map((thing, side) => (
                  <div key={side} className="ww-slot">
                    <button
                      type="button"
                      className="ww-thing"
                      disabled={locked}
                      aria-label={[`${words.wagon} ${w + 1}`, side === 0 ? words.left : words.right, thing.name, ...thing.facts].join(", ")}
                      onClick={() => drop(side)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        drop(side);
                      }}
                    >
                      <Picture thing={thing} />
                    </button>
                    <div className="ww-placed">{wagon.tags.map((tag, t) => (sides[starts[w]! + t] === side ? tagButton(t, tag.text) : null))}</div>
                  </div>
                ))}
              </div>
              <div className="ww-wheels" aria-hidden="true">
                <span />
                <span />
              </div>
            </li>
          );
        })}
      </ol>
      <button type="button" className="fg-go" disabled={locked || sides.includes(-1)} onClick={() => send(sides.join("-"))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
