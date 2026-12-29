import { useRef, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FactFishGame as FactFishData } from "./types.js";

const CSS = `
.fg--w-factfish .ff-how{margin:0;font-weight:700;color:var(--ink);text-align:center}
.fg--w-factfish .ff-line{width:4px;height:34px;margin:0 auto;background:var(--ink);transform-origin:top;animation:ff-drop .5s ease-out}
.fg--w-factfish .ff-hook{box-sizing:border-box;margin:0 auto;min-width:220px;width:max-content;max-width:100%;padding:10px 16px;border-radius:14px;border:4px solid var(--c2);background:#fff;color:#1d1208;text-align:center;font-size:2.2rem;font-weight:900}
.fg--w-factfish .ff-bubbles{display:flex;justify-content:center;align-items:center;gap:10px;min-height:22px;font-size:1.3rem}
.fg--w-factfish .ff-group{display:flex;gap:4px}
.fg--w-factfish .ff-bubble{box-sizing:border-box;width:20px;height:20px;border-radius:50%;border:3px solid var(--c1);background:var(--c1);display:flex;align-items:center;justify-content:center;font-size:18px;line-height:1}
.fg--w-factfish .ff-bubble--popped{background:#fff;border-style:dashed;color:#1d1208}
.fg--w-factfish .ff-pond{box-sizing:border-box;width:min(96vw,340px);display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:10px auto 0;padding:12px;border-radius:40px;background:#8fd3ee}
.fg--w-factfish .ff-fish{position:relative;min-height:64px;margin-right:14px;padding:0;border:3px solid #7a3b00;border-radius:50%;background:#ffb347;color:#1d1208;font-size:1.9rem;font-weight:900;cursor:pointer;animation:ff-swim 2.4s ease-in-out infinite alternate}
.fg--w-factfish .ff-fish::after{content:"";position:absolute;right:-16px;top:50%;margin-top:-14px;border:14px solid transparent;border-right:16px solid #7a3b00;border-left:0}
.fg--w-factfish .ff-fish:disabled{cursor:default}
.fg--w-factfish .ff-bucket{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;min-height:40px;margin:10px 0 0;padding:0;list-style:none}
.fg--w-factfish .ff-catch{padding:6px 10px;border-radius:0 0 18px 18px;border:3px solid var(--c1);background:#fff;color:#1d1208;font-weight:800;animation:ff-up .4s ease-out}
@keyframes ff-drop{from{transform:scaleY(0)}}
@keyframes ff-swim{to{transform:translateX(6px)}}
@keyframes ff-up{from{transform:translateY(-24px);opacity:0}}
@media (prefers-reduced-motion:reduce){.fg--w-factfish .ff-line,.fg--w-factfish .ff-fish,.fg--w-factfish .ff-catch{animation:none}}
`;

/** The number that makes the fact true in its hidden place. */
function hiddenNumber({ sign, hide, shown }: FactFishData["casts"][number]): number {
  const [p = 0, q = 0] = shown;
  // A hidden part of a sum is total minus part; a hidden start of a take-away is the two shown numbers together.
  if (sign === "+") return hide === 2 ? p + q : q - p;
  return hide === 0 ? p + q : p - q;
}

/** Fact Fishing: a hook shows a fact and the child catches the fish wearing the missing number, three facts to a trip. */
export function FactFishGame({ scene, outcome, onAnswer }: SceneRendererProps<FactFishData>) {
  useGameStyles("w-factfish", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { casts, words, skin, ui } = scene;
  const [caught, setCaught] = useState<number[]>([]);
  const [missed, setMissed] = useState(false);
  const pond = useRef<HTMLDivElement>(null);

  // After the last catch, or a wrong one, the hook keeps showing that fact.
  const at = Math.min(caught.length, casts.length - 1);
  const cast = casts[at]!;

  /** The fact as text, with `fill` in place of the hidden number. */
  const sentence = (i: number, fill: string): string => {
    const c = casts[i]!;
    const parts = c.shown.map(String);
    parts.splice(c.hide, 0, fill);
    const [a = "", b = "", r = ""] = parts;
    return `${a} ${c.sign} ${b} = ${r}`;
  };

  const catchFish = (n: number): void => {
    if (locked || missed || caught.length >= casts.length) return;
    if (n !== hiddenNumber(cast)) {
      setMissed(true);
      send(`${String(at)}:${String(n)}`);
      return;
    }
    const next = [...caught, n];
    setCaught(next);
    const line = `${words.caught} ${sentence(at, String(n))}.`;
    if (next.length === casts.length) {
      announce(line);
      send(next.join(" "));
      return;
    }
    announce(`${line} ${words.fact}: ${sentence(next.length, words.what)}`);
    pond.current?.focus();
  };

  const [first, second] = cast.bubbles;
  const group = (count: number, popped: number) => (
    <span className="ff-group">
      {Array.from({ length: count }, (_, i) => (
        <span key={i} className={`ff-bubble${i >= count - popped ? " ff-bubble--popped" : ""}`}>
          {i >= count - popped ? "×" : ""}
        </span>
      ))}
    </span>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-factfish">
      <p className="ff-how">{words.how}</p>
      <div>
        <div key={at} className="ff-line" aria-hidden="true" />
        <div className="ff-hook" role="group" aria-label={`${words.fact}: ${sentence(at, words.what)}`}>
          <div aria-hidden="true">{sentence(at, "?")}</div>
          {first !== undefined && second !== undefined ? (
            <div className="ff-bubbles" aria-hidden="true">
              {cast.sign === "+" ? (
                <>
                  {group(first, 0)}
                  <span>+</span>
                  {group(second, 0)}
                </>
              ) : (
                group(first, second)
              )}
            </div>
          ) : null}
        </div>
      </div>
      <div className="ff-pond" role="group" aria-label={words.pond} tabIndex={-1} ref={pond}>
        {cast.pond.map((n) => (
          <button
            key={`${String(at)}-${String(n)}`}
            type="button"
            className="ff-fish"
            aria-label={`${words.fish} ${String(n)}`}
            disabled={locked}
            onClick={(event) => {
              // The second tap of a double tap would land on the next fact's pond.
              if (event.detail <= 1) catchFish(n);
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <ul className="ff-bucket" aria-label={words.bucket}>
        {caught.map((n, i) => (
          <li key={i} className="ff-catch">
            {sentence(i, String(n))}
          </li>
        ))}
      </ul>
      {region}
    </GameShell>
  );
}
