import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import type { Edge, Emblem, Money } from "../../world-games/coinShop.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CoinShopGame as CoinShopData } from "./types.js";

const CSS = `
.fg--w-coinshop .ms-dots{display:flex;gap:.4rem}
.fg--w-coinshop .ms-dot{width:14px;height:14px;border-radius:50%;border:3px solid var(--c1);background:#fff}
.fg--w-coinshop .ms-dot-on{background:var(--c1)}
.fg--w-coinshop .ms-stall{display:flex;gap:1rem;align-items:center;justify-content:center;flex-wrap:wrap;width:min(94vw,520px);padding:.6rem;border-radius:20px;background:#fff;border:4px solid var(--c1);animation:fg-pop .3s ease}
.fg--w-coinshop .ms-toy{font-size:4rem;line-height:1}
.fg--w-coinshop .ms-tag{display:grid;place-items:center;min-width:130px;min-height:100px;padding:.4rem .7rem;border-radius:14px;background:#fff6dc;border:3px dashed var(--c2)}
.fg--w-coinshop .ms-hand{display:flex;gap:.5rem;align-items:center;justify-content:center;width:min(94vw,520px);min-height:100px;border-radius:14px;background:#f1d8ad;border-bottom:8px solid #b9854a;font-size:2.6rem}
.fg--w-coinshop .ms-purse{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;align-items:center;width:min(94vw,520px);padding:.7rem;border-radius:18px 18px 40px 40px;background:color-mix(in srgb,var(--c2) 22%,white);border:4px solid var(--c2)}
.fg--w-coinshop .ms-piece{display:grid;place-items:center;min-width:92px;min-height:92px;padding:2px;border-radius:16px;border:3px solid transparent;background:transparent;cursor:pointer}
.fg--w-coinshop .ms-piece:hover:not(:disabled),.fg--w-coinshop .ms-piece:focus-visible{border-color:var(--c1);background:#fff}
.fg--w-coinshop .ms-piece:disabled{cursor:default}
`;

const INK: Record<string, [fill: string, line: string]> = {
  copper: ["#e59a6b", "#7a3512"],
  silver: ["#dfe5ec", "#48566a"],
  gold: ["#ffd84a", "#7d5b00"],
  green: ["#a9dcae", "#1f6b35"],
  blue: ["#b5d5f7", "#1b4f87"],
  pink: ["#f8c3da", "#96275a"],
  grey: ["#d9d9d9", "#444444"],
};

/** The drawings, centred on 0,0 and about 24 wide. */
function Drawing({ emblem, fill }: { emblem: Emblem; fill: string }) {
  if (emblem === "star") return <path d="M0-13L3.5-4.5 12.5-4 5.6 2 8 11 0 6-8 11-5.600 2-12.500-4-3.500-4.500Z" fill={fill} />;
  if (emblem === "leaf")
    return (
      <g fill={fill}>
        <path d="M0-13C11-7 11 5 0 9C-11 5-11-7 0-13Z" />
        <path d="M-1.5 8h3v6h-3z" />
      </g>
    );
  if (emblem === "moon") return <path d="M4-12A13 13 0 1 0 4 12A16 16 0 0 1 4-12Z" fill={fill} />;
  return (
    <g fill={fill}>
      <path d="M-13 0C-7-10 4-9 8 0C4 9-7 10-13 0Z" />
      <path d="M6 0L14-8V8Z" />
      <circle cx="-7" cy="-2" r="1.8" fill="#fff" />
    </g>
  );
}

const outline = (edge: Edge, r: number, fill: string, line: string) =>
  edge === "hex" ? (
    <polygon points={[0, 60, 120, 180, 240, 300].map((a) => `${r * 1.08 * Math.cos((a * Math.PI) / 180)},${r * 1.08 * Math.sin((a * Math.PI) / 180)}`).join(" ")} fill={fill} stroke={line} strokeWidth="3" strokeLinejoin="round" />
  ) : (
    <circle r={r} fill={fill} stroke={line} strokeWidth="3" />
  );

/** One coin or note, drawn at its true size so a big one is always bigger than a small one. */
export function Piece({ money, rubbing = false, turn = 0 }: { money: Money; rubbing?: boolean; turn?: number }) {
  const [fill, line] = INK[rubbing ? "grey" : money.colour]!;
  const dash = rubbing ? "3 2" : undefined;
  if (money.kind === "note") {
    const w = money.big ? 112 : 80;
    const h = money.big ? 62 : 46;
    return (
      <svg viewBox={`${-w / 2} ${-h / 2} ${w} ${h}`} width={w} height={h} aria-hidden="true" data-money={money.id}>
        <g>
          <rect x={-w / 2 + 2} y={-h / 2 + 2} width={w - 4} height={h - 4} rx="4" fill={fill} stroke={line} strokeWidth="3" strokeDasharray={dash} />
          <rect x={-w / 2 + 8} y={-h / 2 + 8} width={w - 16} height={h - 16} fill="none" stroke={line} strokeWidth="1.5" />
          <g transform={`scale(${money.big ? 1.3 : 1})`}>
            <Drawing emblem={money.emblem} fill={line} />
          </g>
        </g>
      </svg>
    );
  }
  const r = money.big ? 40 : 26;
  const box = r * 2 + 10;
  const hole = money.edge === "hole";
  return (
    <svg viewBox={`${-box / 2} ${-box / 2} ${box} ${box}`} width={box} height={box} aria-hidden="true" data-money={money.id}>
      <g transform={`rotate(${turn})`} strokeDasharray={dash}>
        {outline(money.edge, r, fill, line)}
        {/* A holed coin carries its drawing above the hole. */}
        <g transform={hole ? `translate(0 ${-r * 0.48}) scale(${r / 46})` : `scale(${r / 24})`}>
          <Drawing emblem={money.emblem} fill={line} />
        </g>
        {hole ? <circle cy={r * 0.28} r={r * 0.3} fill="#fff" stroke={line} strokeWidth="3" /> : null}
      </g>
    </svg>
  );
}

/** Coin Shop: hand over the coin or note pictured on each toy's price tag. */
export function CoinShopGame({ scene, outcome, onAnswer }: SceneRendererProps<CoinShopData>) {
  useGameStyles("w-coinshop", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { purse, turns, prices, toys, rubbing, words, skin, ui } = scene;
  const [given, setGiven] = useState<string[]>([]);
  const [held, setHeld] = useState<string>();
  const at = Math.min(given.length, prices.length - 1);
  const stopped = locked || given.length >= prices.length;
  const toy = toys[at]!;
  const holding = purse.find((m) => m.id === held);

  const nameOf = (m: Money, grey: boolean): string => {
    const parts = [words[m.big ? "big" : "small"], ...(grey ? [] : [words[m.colour]]), ...(m.kind === "coin" ? [words[m.edge]] : []), words[m.emblem]];
    return `${words[m.kind]}: ${parts.join(", ")}`;
  };

  const give = (): void => {
    if (held === undefined) return;
    const next = [...given, held];
    setGiven(next);
    if (next.length >= prices.length) {
      send(next.join("."));
      return;
    }
    setHeld(undefined);
    announce(`${words.toy} ${next.length + 1}: ${toys[next.length]!.name}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-coinshop">
      <div className="ms-dots" role="img" aria-label={`${words.toy} ${at + 1} / ${prices.length}`}>
        {prices.map((p, i) => (
          <span key={`${p.id}-${i}`} className={`ms-dot${i <= at ? " ms-dot-on" : ""}`} />
        ))}
      </div>
      <div className="ms-stall" key={at}>
        <span className="ms-toy" role="img" aria-label={toy.name}>
          {toy.emoji}
        </span>
        <span className="ms-tag" role="img" aria-label={`${words.price}${rubbing ? ` (${words.rubbing})` : ""}: ${nameOf(prices[at]!, rubbing)}`}>
          <Piece money={prices[at]!} rubbing={rubbing} />
        </span>
      </div>
      <div className="ms-hand" role="group" aria-label={holding === undefined ? `${words.hand}: ${words.empty}` : words.hand}>
        <span aria-hidden="true">🤲</span>
        {holding === undefined ? null : (
          <button type="button" className="ms-piece" disabled={stopped} aria-label={`${words.back}: ${nameOf(holding, false)}`} onClick={() => setHeld(undefined)}>
            <Piece money={holding} turn={turns[purse.indexOf(holding)]!} />
          </button>
        )}
        <button type="button" className="fg-go" disabled={stopped || holding === undefined} aria-label={words.give} onClick={give}>
          <span aria-hidden="true">✅ </span>
          {words.give}
        </button>
      </div>
      <div className="ms-purse" role="group" aria-label={words.purse}>
        {purse.map((m, i) => (
          <button
            key={m.id}
            type="button"
            className="ms-piece"
            disabled={stopped}
            aria-label={nameOf(m, false)}
            aria-pressed={held === m.id}
            style={held === m.id ? { visibility: "hidden" } : undefined}
            onClick={() => setHeld(m.id)}
          >
            <Piece money={m} turn={turns[i]!} />
          </button>
        ))}
      </div>
      {region}
    </GameShell>
  );
}
