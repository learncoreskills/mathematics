import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ZoomFlashGame as ZoomData } from "./types.js";

const CSS = `
.fg--w-zoomflash .zf{display:flex;flex-direction:column;align-items:center;gap:.6rem;width:100%;max-width:34rem;margin:0 auto;color:var(--ink);font-weight:900}
.fg--w-zoomflash .zf-road{display:flex;align-items:center;gap:.4rem;width:100%;box-sizing:border-box;padding:4px 10px;border-radius:999px;background:#fff;border:4px solid var(--c1)}
.fg--w-zoomflash .zf-lane{position:relative;flex:1;height:2.4rem;border-bottom:4px dashed var(--ink)}
.fg--w-zoomflash .zf-car{position:absolute;bottom:0;font-size:1.8rem;transform:scaleX(-1);transition:left .4s ease-out}
.fg--w-zoomflash .zf-card{display:flex;flex-direction:column;align-items:center;gap:.4rem;width:100%;box-sizing:border-box;padding:10px;background:#fff;border:5px solid var(--ink);border-radius:20px;box-shadow:0 5px 0 var(--c1);animation:zf-flash .3s ease-out}
.fg--w-zoomflash .zf-sum{margin:0;font-size:3rem;line-height:1.1}
.fg--w-zoomflash .zf-dots{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.8rem}
.fg--w-zoomflash .zf-group{display:grid;grid-template-columns:repeat(5,1.3rem);gap:4px}
.fg--w-zoomflash .zf-dot{display:grid;place-items:center;width:1.3rem;height:1.3rem;box-sizing:border-box;border-radius:50%;background:var(--c1);border:2px solid var(--ink)}
.fg--w-zoomflash .zf-gone{background:#fff;font-size:1rem;line-height:1}
.fg--w-zoomflash .zf-pad{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;max-width:23rem}
.fg--w-zoomflash .zf-btn{min-width:56px;min-height:56px;padding:4px 12px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.4rem;font-weight:900;cursor:pointer}
.fg--w-zoomflash .zf-btn:hover:enabled,.fg--w-zoomflash .zf-btn:focus-visible{background:var(--c2)}
.fg--w-zoomflash .zf-done{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;margin:0;padding:0;list-style:none}
.fg--w-zoomflash .zf-done li{padding:4px 10px;border:3px solid var(--ink);border-radius:12px;background:#fff;font-size:1.2rem}
@keyframes zf-flash{from{transform:scale(.6);opacity:0}to{transform:scale(1);opacity:1}}
@media (prefers-reduced-motion:reduce){.fg--w-zoomflash .zf-card{animation:none}.fg--w-zoomflash .zf-car{transition:none}}
`;

const dots = (count: number, crossed = 0) => (
  <span className="zf-group">
    {Array.from({ length: count }, (_, i) => (
      <span key={i} className={`zf-dot${i >= count - crossed ? " zf-gone" : ""}`}>
        {i >= count - crossed ? "✕" : ""}
      </span>
    ))}
  </span>
);

/** Zoom Flash: answer a lap of flash cards on the number pad; each answer drives the car further. No timer. */
export function ZoomFlashGame({ scene, outcome, onAnswer }: SceneRendererProps<ZoomData>) {
  useGameStyles("w-zoomflash", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [given, setGiven] = useState<number[]>([]);
  const [peeked, setPeeked] = useState(false);
  const { cards, pad, words, skin, ui } = scene;
  const card = cards[given.length];
  const sign = (add: boolean): string => (add ? "+" : "−");
  const spoken = (i: number): string => {
    const c = cards[i]!;
    return `${words.card} ${i + 1} ${words.of} ${cards.length}: ${c.a} ${c.add ? words.plus : words.minus} ${c.b}`;
  };
  const showDots = scene.dots === "shown" || peeked;
  const judged = outcome !== "pending";

  const answer = (n: number): void => {
    const next = [...given, n];
    setGiven(next);
    setPeeked(false);
    announce(next.length < cards.length ? spoken(next.length) : words.ready);
  };
  const undo = (): void => {
    setGiven(given.slice(0, -1));
    setPeeked(false);
    announce(spoken(given.length - 1));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-zoomflash">
      <div className="zf">
        <div className="zf-road" role="img" aria-label={`${words.laps}: ${given.length} ${words.of} ${cards.length}`}>
          <span className="zf-lane" aria-hidden="true">
            <span className="zf-car" style={{ left: `${(given.length / cards.length) * 88}%` }}>
              🏎️
            </span>
          </span>
          <span aria-hidden="true">🏁</span>
        </div>
        {card ? (
          <>
            <div className="zf-card" key={given.length} role="group" aria-label={spoken(given.length)}>
              <p className="zf-sum" aria-hidden="true">{`${card.a} ${sign(card.add)} ${card.b}`}</p>
              {showDots ? (
                <span className="zf-dots" aria-hidden="true">
                  {card.add ? (
                    <>
                      {dots(card.a)}
                      <span>+</span>
                      {dots(card.b)}
                    </>
                  ) : (
                    dots(card.a, card.b)
                  )}
                </span>
              ) : null}
              {scene.dots === "peek" && !peeked ? (
                <button type="button" className="zf-btn" disabled={locked} onClick={() => setPeeked(true)}>
                  {`👀 ${words.peek}`}
                </button>
              ) : null}
            </div>
            <div className="zf-pad" role="group" aria-label={words.pad}>
              {Array.from({ length: pad + 1 }, (_, n) => (
                <button key={n} type="button" className="zf-btn" aria-label={`${words.answer} ${n}`} disabled={locked} onClick={() => answer(n)}>
                  {n}
                </button>
              ))}
            </div>
          </>
        ) : (
          <p>{words.ready}</p>
        )}
        {given.length > 0 ? (
          <ul className="zf-done">
            {given.map((n, i) => {
              const c = cards[i]!;
              const ok = n === (c.add ? c.a + c.b : c.a - c.b);
              return (
                <li key={i}>
                  {`${c.a} ${sign(c.add)} ${c.b} = ${n}`}
                  {judged ? (
                    <span role="img" aria-label={ok ? words.right : words.again}>
                      {ok ? " ✔" : " ✖"}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        ) : null}
        <div className="zf-pad">
          {given.length > 0 && !locked ? (
            <button type="button" className="zf-btn" onClick={undo}>
              {ui["undo"]}
            </button>
          ) : null}
          {!card ? (
            <button type="button" className="zf-btn fg-go" disabled={locked} onClick={() => send(given.join(","))}>
              {ui["go"]}
            </button>
          ) : null}
        </div>
      </div>
      {region}
    </GameShell>
  );
}
