import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { HALF_MAX, QUARTER_MAX, type Coin } from "../../../fractopia-games/coinSwap.js";
import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { CoinSwapGame as Data } from "./types.js";

const CSS = `
.fg--coin-swap .cs-tray{width:100%;box-sizing:border-box;display:flex;flex-direction:column;align-items:center;gap:.4rem;padding:.6rem;border:3px solid var(--ink);border-radius:16px;background:#fff}
.fg--coin-swap .cs-out{border-style:dashed;background:var(--c2)}
.fg--coin-swap .cs-name{font-weight:800}
.fg--coin-swap .cs-coins{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;justify-content:center;min-height:68px}
.fg--coin-swap .cs-coin{display:block;height:64px;width:auto;animation:fg-pop .3s ease}
.fg--coin-swap path,.fg--coin-swap circle{stroke:var(--ink);stroke-width:4}
.fg--coin-swap [data-coin="h"]{fill:var(--c1)}
.fg--coin-swap [data-coin="q"]{fill:var(--c2)}
.fg--coin-swap .cs-out [data-coin="q"]{fill:#fff}
.fg--coin-swap text{fill:var(--ink);font-weight:800;text-anchor:middle;dominant-baseline:central;paint-order:stroke;stroke:#fff;stroke-width:5}
.fg--coin-swap .cs-arrow{font-size:1.6rem;font-weight:800;line-height:1}
.fg--coin-swap .cs-row{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;justify-content:center}
.fg--coin-swap .cs-btn{min-width:52px;min-height:52px;padding:.35rem 1rem;border:3px solid var(--ink);border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.18)}
.fg--coin-swap .cs-btn:disabled{opacity:.45;cursor:default}
.fg--coin-swap .cs-say{margin:0;font-weight:800;text-align:center}
`;

/** How many quarters of the round coin each piece covers. */
const SIZE: Record<Coin, number> = { h: 2, q: 1 };
const TEXT: Record<Coin, string> = { h: "1/2", q: "1/4" };

/** A slice of a circle of radius 46 around (50,50), starting `from` quarters after twelve o'clock. */
function slice(from: number, coin: Coin): string {
  const at = (quarters: number): string => {
    const a = (quarters * Math.PI) / 2 - Math.PI / 2;
    return `${(50 + 46 * Math.cos(a)).toFixed(2)} ${(50 + 46 * Math.sin(a)).toFixed(2)}`;
  };
  return `M50 50L${at(from)}A46 46 0 0 1 ${at(from + SIZE[coin])}Z`;
}

/** Where the number sits inside a slice. */
function middle(from: number, coin: Coin): { x: number; y: number } {
  const a = ((from + SIZE[coin] / 2) * Math.PI) / 2 - Math.PI / 2;
  return { x: 50 + 25 * Math.cos(a), y: 50 + 25 * Math.sin(a) };
}

/** One coin: a half or quarter slice (cropped to its own shape), or a round coin that only shows its number. */
function CoinPicture({ coin, shaped }: { coin: Coin; shaped: boolean }) {
  const box = !shaped ? "0 0 100 100" : coin === "h" ? "46 0 54 100" : "46 0 54 54";
  const spot = shaped ? middle(0, coin) : { x: 50, y: 50 };
  return (
    <svg className="cs-coin" viewBox={box} aria-hidden="true" style={shaped && coin === "q" ? { height: 34 } : undefined}>
      {shaped ? <path data-coin={coin} d={slice(0, coin)} /> : <circle data-coin="q" cx="50" cy="50" r="46" />}
      <text x={spot.x} y={spot.y} fontSize={shaped && coin === "q" ? 18 : 26}>
        {TEXT[coin]}
      </text>
    </svg>
  );
}

/** After the lever: the coins fitted together into whole round coins, so both amounts can be compared. */
function Joined({ coins }: { coins: Coin[] }) {
  // Halves first, so no half is ever cut across two round coins.
  const sorted = [...coins].sort((a, b) => SIZE[b] - SIZE[a]);
  const rounds: { coin: Coin; from: number }[][] = [];
  let used = 0;
  for (const coin of sorted) {
    if (used % 4 === 0) rounds.push([]);
    rounds[rounds.length - 1]!.push({ coin, from: used % 4 });
    used += SIZE[coin];
  }
  return (
    <>
      {rounds.map((pieces, i) => (
        <svg key={i} className="cs-coin" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="46" fill="none" strokeDasharray="6 6" />
          {pieces.map((p, k) => (
            <path key={k} data-coin={p.coin} d={slice(p.from, p.coin)} />
          ))}
        </svg>
      ))}
    </>
  );
}

const value = (coins: Coin[]): number => coins.reduce((sum, c) => sum + SIZE[c], 0);

/** Coin Swap: choose the coins the machine gives back, worth exactly what went in, then pull the lever. */
export function CoinSwapGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("coin-swap", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, purse, shaped } = scene;
  const [out, setOut] = useState<Coin[]>([]);

  const names = (coins: Coin[]): string => (coins.length === 0 ? (ui["csEmpty"] ?? "") : coins.map((c) => ui[c === "h" ? "csHalf" : "csQuarter"]).join(", "));
  const full = (coin: Coin): boolean => out.filter((c) => c === coin).length >= (coin === "h" ? HALF_MAX : QUARTER_MAX);
  const change = (next: Coin[]): void => {
    if (locked) return;
    setOut(next);
    announce(`${ui["csOut"]}: ${names(next)}`);
  };
  const shown = locked && out.length > 0;
  const gap = value(out) - value(purse);
  const tray = (coins: Coin[]) => (shown ? <Joined coins={coins} /> : coins.map((c, i) => <CoinPicture key={i} coin={c} shaped={shaped} />));

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="coin-swap">
      <div className="cs-tray">
        <span className="cs-name">{ui["csMine"]}</span>
        <div className="cs-coins" role="img" aria-label={`${ui["csMine"]}: ${names(purse)}`}>
          {tray(purse)}
        </div>
      </div>
      <span className="cs-arrow" aria-hidden="true">
        ⚙️ ⬇
      </span>
      <div className="cs-tray cs-out">
        <span className="cs-name">{ui["csOut"]}</span>
        <div className="cs-coins" role="img" aria-label={`${ui["csOut"]}: ${names(out)}`}>
          {tray(out)}
        </div>
      </div>
      {shown && <p className="cs-say">{ui[gap === 0 ? "csSame" : gap < 0 ? "csLess" : "csMore"]}</p>}
      <div className="cs-row">
        {(["h", "q"] as const).map((coin) => (
          <button key={coin} type="button" className="cs-btn" disabled={locked || full(coin)} onClick={() => change([...out, coin])}>
            {ui[coin === "h" ? "csAddH" : "csAddQ"]}
          </button>
        ))}
        <button type="button" className="cs-btn" disabled={locked || out.length === 0} onClick={() => change(out.slice(0, -1))}>
          {ui["csBack"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || out.length === 0} onClick={() => send(`${out.filter((c) => c === "h").length}h${out.filter((c) => c === "q").length}q`)}>
          {ui["csPull"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
