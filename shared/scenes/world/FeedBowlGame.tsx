import { useRef, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FeedBowlGame as FeedBowlData } from "./types.js";

const CSS = `
.fg--w-feedbowl .fb-say{margin:0;max-width:360px;font-size:1.05rem;font-weight:800;text-align:center}
.fg--w-feedbowl .fb-top{display:flex;justify-content:center;align-items:center;gap:.6rem}
.fg--w-feedbowl .fb-face{font-size:3.6rem;line-height:1.1}
.fg--w-feedbowl .fb-bubble{display:flex;flex-wrap:wrap;justify-content:center;gap:.8rem;padding:.3rem .8rem;border:3px solid var(--c1);border-radius:20px;background:#fff;color:#222}
.fg--w-feedbowl .fb-want{display:flex;align-items:center;gap:.4rem;min-height:56px;font-size:2.4rem;font-weight:900}
.fg--w-feedbowl .fb-dots{display:grid;grid-template-columns:repeat(5,12px);gap:3px}
.fg--w-feedbowl .fb-dots i{width:12px;height:12px;border-radius:50%;background:#222}
.fg--w-feedbowl .fb-basket{width:min(94vw,340px);box-sizing:border-box;padding:.4rem;border:4px solid #6b4520;border-radius:12px 12px 60px 60px;background:#e8c48a;text-align:center}
.fg--w-feedbowl .fb-treats{display:grid;grid-template-columns:repeat(5,52px);grid-auto-rows:52px;justify-content:center;min-height:104px}
.fg--w-feedbowl .fb-lid{display:flex;align-items:center;justify-content:center;min-height:104px;border-radius:10px 10px 44px 44px;background:repeating-linear-gradient(45deg,#8a5a2b 0 12px,#a06d38 12px 24px);font-size:2.4rem}
.fg--w-feedbowl button.fb-treat{width:52px;height:52px;padding:0;border:0;background:transparent;font-size:2rem;cursor:pointer}
.fg--w-feedbowl .fb-treat span{display:inline-block;animation:fb-drop .35s ease-out}
.fg--w-feedbowl .fb-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-feedbowl button.fb-btn{min-width:96px;min-height:56px;padding:0 .8rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:#222;font-size:1.8rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-feedbowl button:disabled{cursor:default}
.fg--w-feedbowl button.fb-btn:disabled{opacity:.45;box-shadow:none}
@keyframes fb-drop{from{transform:translateY(-28px);opacity:.2}to{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){.fg--w-feedbowl .fb-treat span{animation:none}}
`;

/** Give Me Some: drop treats into the basket one at a time, and stop at the number the animal asked for. */
export function FeedBowlGame({ scene, outcome, onAnswer }: SceneRendererProps<FeedBowlData>) {
  useGameStyles("w-feedbowl", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { face, asks, dots, lid, cap, words, skin, ui } = scene;
  const [counts, setCounts] = useState<number[]>(() => asks.map(() => 0));
  const [peeking, setPeeking] = useState(false);
  const addRefs = useRef<(HTMLButtonElement | null)[]>([]);
  // The lid comes off once the animal is fed, so the child sees what they gave.
  const open = !lid || peeking || outcome === "correct";

  const change = (kind: number, by: 1 | -1) => {
    setCounts((now) => now.map((n, i) => (i === kind ? Math.max(0, Math.min(cap, n + by)) : n)));
    announce(by > 0 ? words.added : words.taken);
    // The tapped treat is gone, so keyboard focus moves to its drop button.
    if (by < 0 && open) addRefs.current[kind]?.focus();
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-feedbowl">
      <p className="fb-say">{words.say}</p>
      <div className="fb-top">
        <span className="fb-face" aria-hidden="true">
          {face}
          {outcome === "correct" && "💕"}
        </span>
        <div className="fb-bubble">
          {asks.map((ask, k) => (
            <span key={k} className="fb-want" role="img" aria-label={`${ask.words.want} ${String(ask.want)}`}>
              <span aria-hidden="true">{ask.want}</span>
              <span aria-hidden="true">{ask.emoji}</span>
              {dots && (
                <span className="fb-dots" aria-hidden="true">
                  {Array.from({ length: ask.want }, (_, i) => (
                    <i key={i} />
                  ))}
                </span>
              )}
            </span>
          ))}
        </div>
      </div>
      <div className="fb-row">
        {asks.map((ask, k) => (
          <button
            key={k}
            ref={(el) => {
              addRefs.current[k] = el;
            }}
            type="button"
            className="fb-btn"
            aria-label={ask.words.add}
            disabled={locked || (counts[k] ?? 0) >= cap}
            onClick={() => change(k, 1)}
          >
            <span aria-hidden="true">➕ {ask.emoji}</span>
          </button>
        ))}
      </div>
      <div className="fb-basket" role="group" aria-label={words.basket}>
        {open ? (
          asks.map((ask, k) => (
            <div key={k} className="fb-treats">
              {Array.from({ length: counts[k] ?? 0 }, (_, i) => (
                <button key={i} type="button" className="fb-treat" aria-label={`${ask.words.take} ${String(i + 1)}`} disabled={locked} onClick={() => change(k, -1)}>
                  <span aria-hidden="true">{ask.emoji}</span>
                </button>
              ))}
            </div>
          ))
        ) : (
          <div className="fb-lid" aria-hidden="true">
            🧺
          </div>
        )}
      </div>
      {lid && (
        <div className="fb-row">
          <button type="button" className="fb-btn" aria-label={peeking ? words.hide : words.peek} aria-pressed={peeking} disabled={locked} onClick={() => setPeeking((now) => !now)}>
            <span aria-hidden="true">{peeking ? "🙈" : "👀"}</span>
          </button>
        </div>
      )}
      <button type="button" className="fg-go" aria-label={words.check} disabled={locked || counts.every((n) => n === 0)} onClick={() => send(counts.join(","))}>
        <span aria-hidden="true">✅ </span>
        {words.check}
      </button>
      {region}
    </GameShell>
  );
}
