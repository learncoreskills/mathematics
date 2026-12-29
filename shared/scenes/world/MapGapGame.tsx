import { useEffect, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { fill, walk, MAP_SIZE, type Card } from "../../world-games/mapgap.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { speak } from "./ToyRoomGame.js";
import type { MapGapGame as MapData } from "./types.js";

const CSS = `
.fg--w-map .mg-board{display:grid;grid-template-columns:repeat(5,minmax(48px,64px));gap:3px;padding:10px;border-radius:18px;background:#d9b77a;border:4px solid var(--c1)}
.fg--w-map .mg-sq{position:relative;aspect-ratio:1;min-height:48px;border:2px dashed #9a7b45;border-radius:10px;background:#fbefcb;display:grid;place-items:center;font-size:1.9rem;line-height:1}
.fg--w-map .mg-nose{position:absolute;inset:-5px;pointer-events:none;transition:transform .3s ease}
.fg--w-map .mg-nose::before{content:"";position:absolute;top:0;left:50%;margin-left:-11px;border:11px solid transparent;border-top:0;border-bottom:16px solid #d6336c}
.fg--w-map .mg-row{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;margin:0;padding:0;list-style:none}
.fg--w-map .mg-step,.fg--w-map .mg-card{min-width:76px;min-height:72px;padding:.3rem .6rem;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-weight:800;text-align:center}
.fg--w-map .mg-gap{border-style:dashed;background:#fff3bf}
.fg--w-map .mg-card{cursor:pointer}
.fg--w-map .mg-card[aria-pressed="true"]{background:#fff3bf;outline:4px solid var(--c2)}
.fg--w-map .mg-card:disabled{cursor:default;opacity:.6}
.fg--w-map .mg-arrow{display:block;font-size:1.7rem;line-height:1.1}
@media (prefers-reduced-motion:reduce){.fg--w-map .mg-nose{transition:none}}
`;

const ARROW: Record<Card, string> = { f1: "⬆", f2: "⬆⬆", f3: "⬆⬆⬆", left: "↶", right: "↷" };

/** Missing Map Step: pick the card that fills the gap in a friend's route, then watch Teddy walk it. */
export function MapGapGame({ scene, outcome, onAnswer }: SceneRendererProps<MapData>) {
  useGameStyles("w-map", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { start, heading, chest, route, gap, prints, cards, words, ui, ariaLabel } = scene;
  const [picked, setPicked] = useState<Card | undefined>(undefined);
  const [step, setStep] = useState(0);

  const ran = outcome !== "pending" && picked !== undefined;
  const walked = picked === undefined ? route.slice(0, gap) : fill(route, gap, picked);
  const { frames } = walk({ start, heading }, walked);
  const shown = ran ? Math.min(step, frames.length - 1) : 0;
  const frame = frames[shown]!;
  // The nose turns the short way round, so its angle counts on past a full turn.
  const angle = frames.slice(1, shown + 1).reduce((a, f, i) => a + (((f.heading - frames[i]!.heading + 5) % 4) - 1) * 90, heading * 90);
  // Footprints: the squares of the steps before the gap (easiest tier), then the squares Teddy has walked.
  const known = prints ? walk({ start, heading }, route.slice(0, gap)).frames : [];
  const trail = new Set([...known.slice(1), ...frames.slice(0, shown)].map((f) => f.at.join(",")));

  useEffect(() => speak(ariaLabel, words.lang), [ariaLabel, words.lang]);

  useEffect(() => {
    if (!ran || step >= frames.length - 1) return undefined;
    const timer = setTimeout(() => setStep(step + 1), 450);
    return () => clearTimeout(timer);
  }, [ran, step, frames.length]);

  const nameOf = (card: Card): string => cards.find((c) => c.id === card)?.name ?? card;
  const place = (x: number, y: number): string => `${words.row} ${String(y + 1)}, ${words.column} ${String(x + 1)}`;

  return (
    <GameShell skin={scene.skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-map">
      <div className="mg-board" role="group" aria-label={words.board}>
        {Array.from({ length: MAP_SIZE * MAP_SIZE }, (_, i) => {
          const x = i % MAP_SIZE;
          const y = Math.floor(i / MAP_SIZE);
          const teddy = frame.at[0] === x && frame.at[1] === y;
          const box = chest[0] === x && chest[1] === y;
          const print = !teddy && !box && trail.has(`${String(x)},${String(y)}`);
          const things = [
            teddy ? `${words.teddy} ${words.looks[frame.heading]!}` : "",
            box ? words.chest : "",
            print ? words.prints : "",
          ].filter((t) => t !== "");
          return (
            <div
              key={i}
              className="mg-sq"
              role={things.length > 0 ? "img" : undefined}
              aria-label={things.length > 0 ? `${things.join(", ")}, ${place(x, y)}` : undefined}
              data-thing={teddy ? "teddy" : box ? "chest" : print ? "print" : undefined}
            >
              {teddy ? (
                <>
                  <span aria-hidden="true">{box ? "🧸🎁" : "🧸"}</span>
                  <span className="mg-nose" style={{ transform: `rotate(${String(angle)}deg)` }} />
                </>
              ) : (
                <span aria-hidden="true">{box ? "🎁" : print ? "🐾" : ""}</span>
              )}
            </div>
          );
        })}
      </div>
      <ol className="mg-row" aria-label={words.route}>
        {route.map((card, i) => {
          const hole = i === gap;
          const show = hole ? picked : card;
          return (
            <li
              key={i}
              className={`mg-step${hole ? " mg-gap" : ""}`}
              aria-label={`${words.step} ${String(i + 1)}: ${show === undefined ? words.gap : nameOf(show)}`}
            >
              <span className="mg-arrow" aria-hidden="true">
                {show === undefined ? "❓" : ARROW[show]}
              </span>
              <span aria-hidden="true">{show === undefined ? "" : nameOf(show)}</span>
            </li>
          );
        })}
      </ol>
      <div className="mg-row" role="group" aria-label={words.cards}>
        {cards.map((c) => (
          <button
            key={c.id}
            type="button"
            className="mg-card"
            aria-label={c.name}
            aria-pressed={picked === c.id}
            disabled={locked}
            onClick={() => {
              setPicked(c.id);
              setStep(0);
              announce(c.name);
            }}
          >
            <span className="mg-arrow" aria-hidden="true">
              {ARROW[c.id]}
            </span>
            {c.name}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="fg-go"
        disabled={locked || picked === undefined}
        onClick={() => {
          if (picked === undefined) return;
          announce(words.walked);
          send(picked);
        }}
      >
        {words.walk}
      </button>
      {region}
    </GameShell>
  );
}
