import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import type { BeltMoney } from "../../world-games/coinBelt.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { Cash } from "./CoinBeltGame.js";
import type { CoinSwapGame as CoinSwapData } from "./types.js";

const CSS = `
.fg--w-coinswap .cs-machine{display:flex;flex-direction:column;align-items:center;gap:.4rem;width:min(96vw,560px);padding:.6rem;border-radius:22px;border:6px solid #48566a;background:#dfe5ec}
.fg--w-coinswap .cs-pile{display:flex;flex-wrap:wrap;justify-content:center;gap:.3rem;width:100%;padding:.5rem;border-radius:14px;border:4px solid var(--c1);background:#fff}
.fg--w-coinswap .cs-bit{position:relative;display:grid;place-items:center;width:88px;min-height:68px;padding:0;border:3px solid transparent;border-radius:14px;background:transparent;cursor:pointer}
.fg--w-coinswap .cs-bit svg{max-width:100%;max-height:64px}
.fg--w-coinswap .cs-bit[aria-pressed="true"]{border-color:var(--ink);background:#fff1b8}
.fg--w-coinswap .cs-bit[aria-pressed="true"]::after{content:"✓";position:absolute;top:0;right:4px;font-weight:900;color:var(--ink)}
.fg--w-coinswap .cs-arrow{font-size:2rem;line-height:1;color:#48566a}
.fg--w-coinswap .cs-out{display:grid;place-items:center;width:150px;min-height:100px;border:4px dashed #48566a;border-radius:18px;background:#fff;cursor:pointer;font-size:2rem;color:#48566a}
.fg--w-coinswap .cs-shelf{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;width:min(96vw,560px)}
.fg--w-coinswap .cs-choice{display:grid;place-items:center;width:120px;min-height:96px;border:4px solid var(--c2);border-radius:18px;background:#fff;cursor:pointer}
.fg--w-coinswap button:focus-visible{outline:4px solid var(--ink)}
.fg--w-coinswap button:disabled{cursor:default}
.fg--w-coinswap.fg--correct .cs-pile .cs-bit{animation:cs-drop .7s ease-in forwards}
@keyframes cs-drop{to{transform:translateY(40px) scale(.2);opacity:0}}
@media (prefers-reduced-motion:reduce){.fg--w-coinswap.fg--correct .cs-pile .cs-bit{animation:none}}
`;

/** Coin Swap Shop: add up the pile, put the one piece worth the same in the machine's tray, then swap. */
export function CoinSwapGame({ scene, outcome, onAnswer }: SceneRendererProps<CoinSwapData>) {
  useGameStyles("w-coinswap", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { pile, shelf, words, skin, ui } = scene;
  const [counted, setCounted] = useState<number[]>([]);
  const [out, setOut] = useState<BeltMoney>();

  const nameOf = (m: BeltMoney): string => `${m.kind === "coin" ? words.coinPiece : words.notePiece} ${m.value}`;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-coinswap">
      <div className="cs-machine">
        <div className="cs-pile" role="group" aria-label={words.pile}>
          {pile.map((m, at) => (
            <button
              key={at}
              type="button"
              className="cs-bit"
              aria-label={`${nameOf(m)}, ${at + 1}`}
              aria-pressed={counted.includes(at)}
              disabled={locked}
              onClick={() => setCounted(counted.includes(at) ? counted.filter((i) => i !== at) : [...counted, at])}
            >
              <Cash money={m} />
            </button>
          ))}
        </div>
        <span className="cs-arrow" aria-hidden="true">
          ⬇
        </span>
        <button
          type="button"
          className="cs-out"
          aria-label={`${words.out}: ${out === undefined ? words.empty : nameOf(out)}`}
          disabled={locked}
          onClick={() => {
            if (out === undefined) return;
            announce(`${words.back}: ${nameOf(out)}`);
            setOut(undefined);
          }}
        >
          {out === undefined ? "?" : <Cash money={out} />}
        </button>
      </div>
      <div className="cs-shelf" role="group" aria-label={words.shelf}>
        {shelf.map((m) => (
          <button
            key={m.id}
            type="button"
            className="cs-choice"
            aria-label={nameOf(m)}
            disabled={locked}
            onClick={() => {
              setOut(m);
              announce(`${words.put}: ${nameOf(m)}`);
            }}
          >
            <Cash money={m} />
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || out === undefined} onClick={() => out !== undefined && send(String(out.value))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
