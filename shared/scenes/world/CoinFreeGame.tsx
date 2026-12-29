import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CoinFreeGame as CoinFreeData, CoinFreePiece } from "./types.js";

const CSS = `
.fg--w-coinfree .cf-sky{min-height:150px;width:min(94vw,520px);display:grid;place-items:center;border-radius:24px;border:4px solid var(--c1);background:linear-gradient(#cfeeff,#fff)}
.fg--w-coinfree .cf-thing{display:grid;justify-items:center;gap:.1rem;padding:.5rem 1.2rem;border-radius:22px;background:#fff;border:3px solid var(--c2);color:var(--ink);font-weight:800;cursor:grab;animation:cf-float 2.4s ease-in-out infinite}
.fg--w-coinfree .cf-big{font-size:3.6rem;line-height:1.1}
.fg--w-coinfree .cf-place{font-size:.85rem;display:flex;align-items:center;gap:.3rem}
.fg--w-coinfree .cf-place span:first-child{font-size:1.8rem}
.fg--w-coinfree .cf-dots{display:flex;gap:.4rem;justify-content:center}
.fg--w-coinfree .cf-dot{width:12px;height:12px;border-radius:50%;border:2px solid var(--c1);background:#fff}
.fg--w-coinfree .cf-dot.cf-done{background:var(--c1)}
.fg--w-coinfree .cf-homes{display:grid;grid-template-columns:1fr 1fr;gap:.7rem;width:min(94vw,520px)}
.fg--w-coinfree .cf-home{display:flex;flex-direction:column;align-items:center;gap:.4rem;padding:.5rem;border-radius:22px;border:4px solid var(--c1);background:#fff4d6;min-height:170px}
.fg--w-coinfree .cf-home.cf-grass{background:#dcf5d0}
.fg--w-coinfree .cf-put{min-height:72px;width:100%;border-radius:16px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-coinfree .cf-put span{display:block;font-size:2.4rem;line-height:1.2}
.fg--w-coinfree .cf-put:disabled{opacity:.5}
.fg--w-coinfree .cf-inside{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem}
.fg--w-coinfree .cf-chip{min-width:52px;min-height:52px;padding:.1rem .3rem;border-radius:14px;border:2px solid var(--c2);background:#fff;font-size:1.7rem;cursor:pointer;animation:fg-pop .3s ease}
.fg--w-coinfree .cf-chip small{display:block;font-size:.9rem}
@keyframes cf-float{0%,100%{transform:translate(-10px,3px)}50%{transform:translate(10px,-5px)}}
@media (prefers-reduced-motion:reduce){.fg--w-coinfree .cf-thing{animation:none}}
`;

const title = (t: CoinFreePiece): string => (t.place === undefined ? t.name : `${t.name} ${t.place.name}`);

/** Coin or Free?: each thing that floats in goes in the basket (give a coin) or on the grass (free). */
export function CoinFreeGame({ scene, outcome, onAnswer }: SceneRendererProps<CoinFreeData>) {
  useGameStyles("w-coinfree", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { things, words, skin, ui } = scene;
  // Where each thing went, by position; a thing not yet placed is absent.
  const [placed, setPlaced] = useState<Record<number, "pay" | "free">>({});
  const next = things.findIndex((_, i) => placed[i] === undefined);
  const current = next < 0 ? undefined : things[next];

  const put = (where: "pay" | "free"): void => {
    if (locked || current === undefined) return;
    setPlaced({ ...placed, [next]: where });
    announce(`${title(current)}: ${where === "pay" ? words.basket : words.grass}`);
  };
  const takeBack = (i: number): void => {
    const rest = { ...placed };
    delete rest[i];
    setPlaced(rest);
  };

  const home = (where: "pay" | "free") => {
    const basket = where === "pay";
    return (
      <div
        className={`cf-home${basket ? "" : " cf-grass"}`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          put(where);
        }}
      >
        <button type="button" className="cf-put" disabled={locked || current === undefined} aria-label={basket ? words.basketSay : words.grassSay} onClick={() => put(where)}>
          <span aria-hidden="true">{basket ? "🧺🪙" : "🌿🤲"}</span>
          {basket ? words.basket : words.grass}
        </button>
        <div className="cf-inside" role="group" aria-label={basket ? words.basket : words.grass}>
          {things.map((t, i) =>
            placed[i] === where ? (
              <button key={t.id} type="button" className="cf-chip" disabled={locked} aria-label={`${words.back}: ${title(t)}`} onClick={() => takeBack(i)}>
                <span aria-hidden="true">
                  {t.emoji}
                  {t.place?.emoji}
                </span>
                {basket ? <small aria-hidden="true">🪙</small> : null}
              </button>
            ) : null,
          )}
        </div>
      </div>
    );
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-coinfree">
      <div className="cf-sky" role="group" aria-label={words.sky}>
        {current === undefined ? null : (
          <div className="cf-thing" key={current.id} draggable={!locked} onDragStart={(e) => e.dataTransfer.setData("text/plain", current.id)}>
            <span className="cf-big" aria-hidden="true">
              {current.emoji}
            </span>
            <span>{current.name}</span>
            {current.place === undefined ? null : (
              <span className="cf-place">
                <span aria-hidden="true">{current.place.emoji}</span>
                <span>{current.place.name}</span>
              </span>
            )}
          </div>
        )}
      </div>
      <div className="cf-dots" aria-hidden="true">
        {things.map((t, i) => (
          <span key={t.id} className={`cf-dot${placed[i] === undefined ? "" : " cf-done"}`} />
        ))}
      </div>
      <div className="cf-homes">
        {home("pay")}
        {home("free")}
      </div>
      <button type="button" className="fg-go" disabled={locked || current !== undefined} onClick={() => send(things.map((_, i) => placed[i]!).join(","))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
