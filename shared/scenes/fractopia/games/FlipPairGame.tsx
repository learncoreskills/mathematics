import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { isUnit, judgePair, type FlipPicture } from "../../../fractopia-games/flipPair.js";
import { Frac, GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { FlipPairGame as Data } from "./types.js";

const CSS = `
.fg--flip-pair .fp-row{display:flex;flex-wrap:wrap;gap:.45rem;justify-content:center;width:100%}
.fg--flip-pair .fp-card{display:flex;align-items:center;justify-content:center;width:96px;height:96px;padding:4px;border:3px solid var(--ink);border-radius:16px;background:var(--c1);color:#fff;font:inherit;font-size:2rem;font-weight:800;cursor:pointer}
.fg--flip-pair .fp-card[data-kind="name"]{background:var(--ink)}
.fg--flip-pair .fp-card[data-up]{background:#fff;color:var(--ink)}
.fg--flip-pair .fp-card[data-up][data-word]{font-size:1.1rem}
.fg--flip-pair .fp-card[data-found]{border-color:#15803d;background:#dcfce7}
.fg--flip-pair .fp-card[data-miss]{border-color:#b91c1c;background:#fee2e2}
.fg--flip-pair .fp-card:disabled{cursor:default}
.fg--flip-pair .fp-card svg{display:block;width:100%;height:100%;pointer-events:none}
.fg--flip-pair .fp-part{fill:#fff;stroke:#3a2e57;stroke-width:3;stroke-linejoin:round}
.fg--flip-pair .fp-part[data-on]{fill:var(--c1)}
.fg--flip-pair .fp-say{margin:0;font-weight:800;text-align:center}
.fg--flip-pair .fp-answers{display:flex;flex-wrap:wrap;gap:.8rem;justify-content:center}
.fg--flip-pair .fp-star{display:flex;flex-direction:column;align-items:center;font-size:1.6rem}
.fg--flip-pair .fp-star svg{width:150px;height:150px}
.fg--flip-pair .fp-pad{display:flex;align-items:center;gap:.4rem;flex-wrap:wrap;justify-content:center}
.fg--flip-pair .fp-pad span{min-width:6.5em;font-weight:800}
.fg--flip-pair .fp-num{min-width:52px;min-height:52px;border:3px solid var(--ink);border-radius:12px;background:#fff;color:var(--ink);font:inherit;font-size:1.3rem;font-weight:800;cursor:pointer}
.fg--flip-pair .fp-num[aria-pressed="true"]{background:var(--c2);box-shadow:0 0 0 4px var(--c1)}
.fg--flip-pair .fp-preview{font-size:1.8rem;min-height:2.4em;display:flex;align-items:center}
`;

/** The picture of a card: a circle, a strip or a square cut into parts, some coloured. */
function Picture({ pic }: { pic: FlipPicture }) {
  const { shape, parts, on, cuts } = pic;
  const edges = [0, ...(cuts ?? Array.from({ length: parts - 1 }, (_, i) => (i + 1) / parts)), 1];
  const part = (i: number) => ({ className: "fp-part", "data-on": on.includes(i) ? true : undefined });
  const at = (f: number): string => `${(50 + 46 * Math.sin(f * 2 * Math.PI)).toFixed(2)} ${(50 - 46 * Math.cos(f * 2 * Math.PI)).toFixed(2)}`;
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      {Array.from({ length: parts }, (_, i) => {
        const [a, b] = [edges[i]!, edges[i + 1]!];
        if (shape === "circle") return <path key={i} {...part(i)} d={`M50 50 L${at(a)} A46 46 0 ${b - a > 0.5 ? 1 : 0} 1 ${at(b)} Z`} />;
        if (shape === "bar") return <rect key={i} {...part(i)} x={4 + 92 * a} y={28} width={92 * (b - a)} height={44} />;
        if (parts === 4) return <rect key={i} {...part(i)} x={6 + 44 * (i % 2)} y={6 + 44 * Math.floor(i / 2)} width={44} height={44} />;
        return <rect key={i} {...part(i)} x={6} y={6 + 88 * a} width={88} height={88 * (b - a)} />;
      })}
    </svg>
  );
}

/** Flip and Pair: turn a picture and a fraction, call "match" or not, then write the fraction of the picture left over. */
export function FlipPairGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("flip-pair", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, pics, cards, words } = scene;
  const [pic, setPic] = useState<number | null>(null);
  const [card, setCard] = useState<number | null>(null);
  /** Two different cards stay face up until the child turns the next one, so there is time to remember them. */
  const [seen, setSeen] = useState(false);
  const [found, setFound] = useState<number[]>([]);
  const [named, setNamed] = useState<number[]>([]);
  const [top, setTop] = useState<number | null>(null);
  const [bottom, setBottom] = useState<number | null>(null);

  const writing = named.length === cards.length;
  const asking = pic !== null && card !== null && !seen;
  const spare = pics.findIndex((p, i) => isUnit(p) && !found.includes(i));
  const nameOf = (d: number): string => (words ? (ui[`fpW${d}`] ?? "") : `1/${d}`);
  const describe = (p: FlipPicture): string => (ui[p.cuts ? "fpUneven" : "fpEven"] ?? "").replace("#p", String(p.parts)).replace("#s", String(p.on.length));

  const turn = (kind: "pic" | "name", i: number): void => {
    if (locked || asking || (kind === "pic" ? found : named).includes(i)) return;
    let [p, c] = [pic, card];
    if (seen) {
      [p, c] = [null, null];
      setSeen(false);
    }
    if (kind === "pic") {
      if (p !== null) return announce(ui["fpNeedName"] ?? "");
      setPic(i);
      setCard(c);
      announce(describe(pics[i]!));
    } else {
      if (c !== null) return announce(ui["fpNeedPicture"] ?? "");
      setCard(i);
      setPic(p);
      announce(nameOf(cards[i]!));
    }
  };

  const judge = (yes: boolean): void => {
    if (locked || !asking) return;
    const verdict = judgePair(pics[pic]!, cards[card]!, yes);
    if (verdict !== "right") return send(verdict);
    if (!yes) {
      setSeen(true);
      announce(ui["fpDifferent"] ?? "");
      return;
    }
    setFound([...found, pic]);
    setNamed([...named, card]);
    setPic(null);
    setCard(null);
    announce(named.length + 1 === cards.length ? (ui["fpWrite"] ?? "") : (ui["fpPair"] ?? ""));
  };

  const face = (kind: "pic" | "name", i: number) => {
    const done = (kind === "pic" ? found : named).includes(i);
    const up = done || (kind === "pic" ? pic === i : card === i);
    const miss = outcome === "wrong" && !done && up;
    const base = `${ui[kind === "pic" ? "fpPicture" : "fpFraction"]} ${i + 1}`;
    const shown = kind === "pic" ? describe(pics[i]!) : nameOf(cards[i]!);
    return (
      <button
        key={i}
        type="button"
        className="fp-card"
        data-kind={kind}
        data-up={up ? true : undefined}
        data-word={kind === "name" && words ? true : undefined}
        data-found={done ? true : undefined}
        data-miss={miss ? true : undefined}
        aria-label={up ? `${base}, ${shown}${done ? `, ${ui["fpPaired"]}` : ""}` : base}
        disabled={locked}
        onClick={() => turn(kind, i)}
      >
        {!up ? (
          <span aria-hidden="true">{kind === "pic" ? "🖼️" : "✏️"}</span>
        ) : kind === "pic" ? (
          <Picture pic={pics[i]!} />
        ) : words ? (
          <span>{shown}</span>
        ) : (
          <Frac n={1} d={cards[i]!} />
        )}
      </button>
    );
  };

  const pad = (label: string, value: number | null, set: (n: number) => void) => (
    <div className="fp-pad" role="group" aria-label={label}>
      <span aria-hidden="true">{label}</span>
      {[1, 2, 3, 4].map((n) => (
        <button key={n} type="button" className="fp-num" aria-label={`${label} ${n}`} aria-pressed={value === n} disabled={locked} onClick={() => set(n)}>
          {n}
        </button>
      ))}
    </div>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="flip-pair">
      {writing ? (
        <>
          <div className="fp-star" role="img" aria-label={`${ui["fpStar"]}, ${describe(pics[spare]!)}`}>
            <span aria-hidden="true">⭐</span>
            <Picture pic={pics[spare]!} />
          </div>
          <p className="fp-say">{ui["fpWrite"]}</p>
          <div className="fp-preview">
            <Frac n={top ?? "?"} d={bottom ?? "?"} />
          </div>
          {pad(ui["fpTop"] ?? "", top, setTop)}
          {pad(ui["fpBottom"] ?? "", bottom, setBottom)}
          <button type="button" className="fg-go" disabled={locked || top === null || bottom === null} onClick={() => send(`${top}/${bottom}`)}>
            {ui["go"]}
          </button>
        </>
      ) : (
        <>
          <div className="fp-row" role="group" aria-label={ui["fpPictures"]}>
            {pics.map((_, i) => face("pic", i))}
          </div>
          <div className="fp-row" role="group" aria-label={ui["fpFractions"]}>
            {cards.map((_, i) => face("name", i))}
          </div>
          <p className="fp-say">{asking ? ui["fpAsk"] : seen ? ui["fpDifferent"] : ui["fpTurn"]}</p>
          {asking && (
            <div className="fp-answers">
              <button type="button" className="fg-go" disabled={locked} onClick={() => judge(true)}>
                {ui["fpYes"]}
              </button>
              <button type="button" className="fg-go" disabled={locked} onClick={() => judge(false)}>
                {ui["fpNo"]}
              </button>
            </div>
          )}
        </>
      )}
      {region}
    </GameShell>
  );
}
