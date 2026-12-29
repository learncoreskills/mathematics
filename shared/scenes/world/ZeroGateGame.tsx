import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ZeroGateGame as ZeroGateData } from "./types.js";

const CSS = `
.fg--w-zerogate .zg-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;min-height:72px}
.fg--w-zerogate button.zg-card{min-width:56px;height:68px;padding:0 .4rem;border:3px solid var(--c1);border-radius:12px;background:#fff;color:var(--ink);font-size:2.2rem;font-weight:800;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.2)}
.fg--w-zerogate button.zg-card[aria-pressed="true"]{background:#ffe27a;transform:translateY(-4px)}
.fg--w-zerogate button.zg-card:disabled{cursor:default}
.fg--w-zerogate .zg-places{display:grid;grid-template-columns:1fr 1fr;gap:.5rem;width:100%}
.fg--w-zerogate .zg-place{display:flex;flex-direction:column;align-items:center;gap:.4rem;padding:.4rem;border-radius:14px}
.fg--w-zerogate .zg-gate{border:5px solid #8d6a45;background:#f3dcb4}
.fg--w-zerogate .zg-reeds{border:5px dashed #4f7d46;background:#e4f2dc}
.fg--w-zerogate button.zg-drop{min-height:56px;width:100%;border:0;border-radius:10px;background:#fff;color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer}
.fg--w-zerogate button.zg-drop:disabled{cursor:default;opacity:.7}
.fg--w-zerogate .zg-pond{display:grid;grid-template-columns:repeat(4,60px);justify-content:center;gap:.4rem;padding:.6rem;border-radius:40px;background:#bfe3f5;width:min(94vw,340px)}
.fg--w-zerogate .zg-pad{display:flex;align-items:center;justify-content:center;width:60px;height:52px;border-radius:50%;background:#6fae5c;font-size:2.1rem;line-height:1}
.fg--w-zerogate .zg-say{margin:0;font-size:1.2rem;font-weight:800;text-align:center}
`;

const ANIMAL = { frog: "🐸", duck: "🦆" } as const;

type Place = "in" | "out";

/** Zero Gate: let only the number cards through the beaver's gate, then tap the number that tells how many animals. */
export function ZeroGateGame({ scene, outcome, onAnswer }: SceneRendererProps<ZeroGateData>) {
  useGameStyles("w-zerogate", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { cards, animal, pads, words, skin, ui } = scene;
  const [where, setWhere] = useState<Record<string, Place>>({});
  const [held, setHeld] = useState<string | null>(null);
  const [tag, setTag] = useState<string | null>(null);
  const sorted = cards.every((c) => where[c.id] !== undefined);
  const nameOf = (c: ZeroGateData["cards"][number]) => c.name ?? c.face;

  const drop = (place: Place) => {
    const card = cards.find((c) => c.id === held);
    if (card === undefined) return;
    setWhere({ ...where, [card.id]: place });
    setHeld(null);
    announce(`${words.card} ${nameOf(card)}: ${place === "in" ? words.gate : words.reeds}`);
  };

  const row = (place: Place | undefined) =>
    cards
      .filter((c) => where[c.id] === place)
      .map((c) => (
        <button
          key={c.id}
          type="button"
          className="zg-card"
          aria-label={`${words.card} ${nameOf(c)}`}
          aria-pressed={held === c.id}
          disabled={locked}
          onClick={() => setHeld(held === c.id ? null : c.id)}
        >
          {c.face}
        </button>
      ));

  const place = (p: Place) => (
    <div className={`zg-place ${p === "in" ? "zg-gate" : "zg-reeds"}`}>
      <button type="button" className="zg-drop" aria-label={p === "in" ? words.gate : words.reeds} disabled={locked || held === null} onClick={() => drop(p)}>
        <span aria-hidden="true">{p === "in" ? "🦫 ✅ " : "🌿 ❌ "}</span>
        {p === "in" ? words.gateShort : words.reedsShort}
      </button>
      <div className="zg-row">{row(p)}</div>
    </div>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-zerogate">
      <p className="zg-say">
        <span aria-hidden="true">👆 🃏 ➡️ 🦫 / 🌿 </span>
        {words.step1}
      </p>
      <div className="zg-row" role="group" aria-label={words.cardsLeft}>
        {row(undefined)}
      </div>
      <div className="zg-places">
        {place("in")}
        {place("out")}
      </div>
      <div className="zg-pond" role="img" aria-label={`${words.pond} ${pads.map((a) => (a === "" ? words.pad : words[a])).join(", ")}`}>
        {pads.map((a, i) => (
          <span key={i} className="zg-pad" aria-hidden="true">
            {a === "" ? "" : ANIMAL[a]}
          </span>
        ))}
      </div>
      {sorted ? (
        <>
          <p className="zg-say">
            <span aria-hidden="true">{ANIMAL[animal]} ❓ 👇 </span>
            {words.howMany} {words.step2}
          </p>
          <div className="zg-row" role="group" aria-label={words.howMany}>
            {cards.map((c) => (
              <button
                key={c.id}
                type="button"
                className="zg-card"
                aria-label={`${words.tag} ${nameOf(c)}`}
                aria-pressed={tag === c.id}
                disabled={locked}
                onClick={() => setTag(c.id)}
              >
                {c.face}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="fg-go"
            disabled={locked || tag === null}
            onClick={() => send(`${cards.map((c) => `${c.id}=${where[c.id]!}`).join(",")};${tag!}`)}
          >
            {ui["go"]}
          </button>
        </>
      ) : null}
      {region}
    </GameShell>
  );
}
