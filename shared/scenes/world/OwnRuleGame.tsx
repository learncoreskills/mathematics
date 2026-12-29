import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeRule, type HungSign, type RuleKite } from "../../world-games/ownrule.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { OwnRuleGame as RuleData } from "./types.js";

const CSS = `
.fg--w-ownrule .or-hoops{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;width:min(96vw,640px)}
.fg--w-ownrule .or-hoop{flex:1 1 260px;display:flex;flex-direction:column;align-items:center;gap:.4rem;padding:.7rem;border:7px solid var(--c1);border-radius:48px;background:#fff;color:var(--ink)}
.fg--w-ownrule .or-hoop-1{border-style:dashed}
.fg--w-ownrule .or-sign{margin:0;min-width:8rem;min-height:40px;display:flex;align-items:center;justify-content:center;gap:.3rem;border:3px solid var(--ink);border-radius:8px;font-weight:900}
.fg--w-ownrule .or-row{display:flex;flex-wrap:wrap;gap:.3rem;justify-content:center;align-items:center;min-height:76px}
.fg--w-ownrule .or-kite{display:grid;place-items:center;min-width:62px;min-height:72px;padding:2px;border:3px solid var(--c1);border-radius:16px;background:#fff;cursor:pointer}
.fg--w-ownrule .or-kite[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 45%,white);transform:translateY(-5px)}
.fg--w-ownrule .or-btn{min-height:48px;padding:.3rem 1rem;display:inline-flex;align-items:center;gap:.4rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-ownrule .or-btn[aria-pressed="true"]{background:var(--c2);box-shadow:0 0 0 3px var(--ink)}
.fg--w-ownrule .or-btn:disabled,.fg--w-ownrule .or-kite:disabled{opacity:.55;cursor:default}
.fg--w-ownrule .or-tray{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;max-width:640px}
`;

const PAINT: Record<string, string> = { red: "#d62828", blue: "#1d6fd8", yellow: "#ffc933" };

const OUTLINES: Record<string, string> = {
  round: "M20 3C30 3 37 11 37 21S30 39 20 39S3 31 3 21S10 3 20 3Z",
  square: "M7 5H33Q36 5 36 8V35Q36 38 33 38H7Q4 38 4 35V8Q4 5 7 5Z",
  star: "M20 1L26 14L39 15L29 25L32 39L20 32L8 39L11 25L1 15L14 14Z",
};

function Kite({ k }: { k: RuleKite }) {
  const width = k.size === "small" ? 32 : 54;
  return (
    <svg width={width} height={width * 1.3} viewBox="0 0 40 52" aria-hidden="true">
      <path d="M20 37q-7 4 0 8t0 7" fill="none" stroke="#444" strokeWidth="1.5" />
      <path d={OUTLINES[k.shape]} fill={PAINT[k.colour]} stroke="#222" strokeWidth="1.5" />
      {k.flag ? (
        <>
          <path d="M20 21V2" stroke="#222" strokeWidth="2" />
          <path d="M20 2H36L32 7L36 12H20Z" fill="#fff" stroke="#222" strokeWidth="1.5" />
        </>
      ) : null}
    </svg>
  );
}

/** The picture on a sign card: a splash of paint, an outline, or a big and a small dot with one filled. */
function CardPicture({ id }: { id: string }) {
  const [trait, value] = id.split(":") as [string, string];
  return (
    <svg width="28" height="28" viewBox="0 0 40 40" aria-hidden="true">
      {trait === "colour" ? <path d="M6 20Q4 6 18 7Q34 2 35 17Q40 34 22 33Q7 38 6 20Z" fill={PAINT[value]} stroke="#222" strokeWidth="2" /> : null}
      {trait === "shape" ? <path d={OUTLINES[value]} fill="none" stroke="#222" strokeWidth="3" /> : null}
      {trait === "size" ? (
        <>
          <circle cx="14" cy="20" r="12" fill={value === "big" ? "#222" : "none"} stroke="#222" strokeWidth="2" />
          <circle cx="33" cy="26" r="6" fill={value === "small" ? "#222" : "none"} stroke="#222" strokeWidth="2" />
        </>
      ) : null}
    </svg>
  );
}

/** Make Your Own Rule: sort the kites into two hoops by one property, then hang the signs that say the rule. */
export function OwnRuleGame({ scene, outcome, onAnswer }: SceneRendererProps<RuleData>) {
  useGameStyles("w-ownrule", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [kiteHeld, setKiteHeld] = useState("");
  const [cardHeld, setCardHeld] = useState("");
  const [placed, setPlaced] = useState<Record<string, number>>({});
  const [signs, setSigns] = useState<HungSign[]>([
    { card: "", not: false },
    { card: "", not: false },
  ]);
  const { kites, cards, goal, negation, words, skin, ui } = scene;
  const waiting = kites.filter((k) => placed[k.id] === undefined);
  const ready = waiting.length === 0 && signs.every((s) => s.card !== "");

  const hoop = (h: number) => {
    const name = h === 0 ? words.hoop1 : words.hoop2;
    const sign = signs[h]!;
    const card = cards.find((c) => c.id === sign.card);
    const action = `${cardHeld === "" ? words.put : words.hang} ${name}`;
    return (
      <section className={`or-hoop or-hoop-${h}`} aria-label={name}>
        <p className="or-sign">
          {sign.not ? <span>{words.not}</span> : null}
          {card === undefined ? <span>?</span> : <CardPicture id={card.id} />}
          {card === undefined ? null : <span>{card.text}</span>}
        </p>
        {negation ? (
          <button
            type="button"
            className="or-btn"
            disabled={locked}
            aria-label={`${words.notName} ${name}`}
            aria-pressed={sign.not}
            onClick={() => setSigns(signs.map((s, i) => (i === h ? { ...s, not: !s.not } : s)))}
          >
            {words.not}
          </button>
        ) : null}
        <div className="or-row">
          {kites
            .filter((k) => placed[k.id] === h)
            .map((k) => (
              <button
                key={k.id}
                type="button"
                className="or-kite"
                disabled={locked}
                aria-label={`${words.back} ${k.name}`}
                onClick={() => {
                  const next = { ...placed };
                  delete next[k.id];
                  setPlaced(next);
                  announce(`${words.back} ${k.name}`);
                }}
              >
                <Kite k={k} />
              </button>
            ))}
        </div>
        <button
          type="button"
          className="or-btn"
          disabled={locked || (kiteHeld === "" && cardHeld === "")}
          onClick={() => {
            if (cardHeld !== "") setSigns(signs.map((s, i) => (i === h ? { ...s, card: cardHeld } : s)));
            else setPlaced({ ...placed, [kiteHeld]: h });
            setKiteHeld("");
            setCardHeld("");
            announce(action);
          }}
        >
          {action}
        </button>
      </section>
    );
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-ownrule">
      <div className="or-row" role="group" aria-label={words.shelf}>
        {waiting.map((k) => (
          <button
            key={k.id}
            type="button"
            className="or-kite"
            disabled={locked}
            aria-label={k.name}
            aria-pressed={kiteHeld === k.id}
            onClick={() => {
              setKiteHeld(kiteHeld === k.id ? "" : k.id);
              setCardHeld("");
            }}
          >
            <Kite k={k} />
          </button>
        ))}
      </div>
      <div className="or-hoops">
        {hoop(0)}
        {hoop(1)}
      </div>
      <div className="or-tray" role="group" aria-label={words.cards}>
        {cards.map((c) => (
          <button
            key={c.id}
            type="button"
            className="or-btn"
            disabled={locked}
            aria-label={c.text}
            aria-pressed={cardHeld === c.id}
            onClick={() => {
              setCardHeld(cardHeld === c.id ? "" : c.id);
              setKiteHeld("");
            }}
          >
            <CardPicture id={c.id} />
            {c.text}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="fg-go"
        disabled={locked || !ready}
        onClick={() => send(judgeRule(kites, cards.map((c) => c.id), goal, placed, [signs[0]!, signs[1]!]))}
      >
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
