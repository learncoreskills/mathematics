import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeBags } from "../../world-games/partybags.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { PartyBagsGame as BagsData } from "./types.js";

const CSS = `
.fg--w-partybags .pb-card{display:flex;flex-wrap:wrap;justify-content:center;gap:.7rem}
.fg--w-partybags .pb-want{display:flex;flex-direction:column;align-items:center;gap:.15rem;min-width:120px;padding:.4rem .8rem;border-radius:16px;background:#fff;border:4px solid var(--ink)}
.fg--w-partybags .pb-big{font-size:2rem;font-weight:900;color:var(--ink);line-height:1.2}
.fg--w-partybags .pb-note{font-size:.95rem;font-weight:800;color:var(--ink)}
.fg--w-partybags .pb-box{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:2px 6px;min-height:72px;width:min(96vw,440px);padding:.4rem .6rem;border-radius:18px;background:color-mix(in srgb,var(--c2) 22%,white);border:4px solid var(--c2);font-size:1.5rem;line-height:1.2}
.fg--w-partybags .pb-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;width:min(96vw,470px)}
.fg--w-partybags .pb-slot{display:flex;flex-direction:column;align-items:center;gap:.3rem;width:min(28vw,108px)}
.fg--w-partybags .pb-bag{position:relative;box-sizing:border-box;width:100%;min-height:104px;padding:.9rem .3rem .4rem;display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:1px 3px;font-size:1.35rem;line-height:1.15;border-radius:10px 10px 26px 26px;border:5px solid var(--c1);border-top-width:12px;background:#fff;cursor:pointer;touch-action:manipulation}
.fg--w-partybags .pb-badge{position:absolute;top:-18px;right:-6px;min-width:32px;height:32px;display:grid;place-items:center;border-radius:50%;background:var(--c2);color:var(--ink);font-size:1.15rem;font-weight:900;border:3px solid #fff}
.fg--w-partybags .pb-out{min-width:56px;min-height:48px;border-radius:14px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.3rem;font-weight:800;cursor:pointer;touch-action:manipulation}
.fg--w-partybags .pb-send{min-width:180px;min-height:52px;border-radius:14px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.25rem;font-weight:800;cursor:pointer;touch-action:manipulation}
.fg--w-partybags .pb-bag:focus-visible,.fg--w-partybags .pb-out:focus-visible,.fg--w-partybags .pb-send:focus-visible{outline:4px solid var(--c2);outline-offset:2px}
.fg--w-partybags .pb-bag:disabled{cursor:default}
.fg--w-partybags .pb-out:disabled,.fg--w-partybags .pb-send:disabled{opacity:.5;cursor:default}
.fg--w-partybags .pb-say{margin:0;font-weight:700;color:var(--ink);text-align:center;max-width:min(96vw,440px)}
`;

/** Party Bags: tap a bag to drop a toy in, until every used bag holds the number on the card, then send the bags. */
export function PartyBagsGame({ scene, outcome, onAnswer }: SceneRendererProps<BagsData>) {
  useGameStyles("w-partybags", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, icon, groups, size, bags, box, words, skin, ui } = scene;
  const [filled, setFilled] = useState<number[]>(() => Array.from({ length: bags }, () => 0));
  const packed = filled.reduce((a, b) => a + b, 0);
  const left = box - packed;

  const change = (i: number, by: 1 | -1): void => {
    const now = filled[i];
    if (locked || now === undefined) return;
    if ((by === 1 && left <= 0) || (by === -1 && now <= 0)) return;
    setFilled(filled.map((c, j) => (j === i ? c + by : c)));
    announce(`${words.bag} ${String(i + 1)}: ${String(now + by)}`);
  };

  const want = (top: string, note: string) => (
    <div className="pb-want" role="group" aria-label={`${top} ${note}`}>
      <span className="pb-big" aria-hidden="true">
        {top}
      </span>
      <span className="pb-note" aria-hidden="true">
        {note}
      </span>
    </div>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-partybags">
      <div className="pb-card">
        {mode === "all" ? want(`${icon} ${String(box)}`, words.pack) : want(`🛍️ ${String(groups)}`, words.bags)}
        {want(`${icon} ${String(size)}`, words.each)}
      </div>
      <div className="pb-box" role="img" aria-label={`${words.box}: ${String(left)}`}>
        {Array.from({ length: left }, (_, i) => (
          <span key={i} aria-hidden="true">
            {icon}
          </span>
        ))}
      </div>
      <div className="pb-row">
        {filled.map((have, i) => (
          <div key={i} className="pb-slot" role="group" aria-label={`${words.bag} ${String(i + 1)}: ${String(have)}`}>
            <button type="button" className="pb-bag" aria-label={`${words.put} ${String(i + 1)}`} disabled={locked || left <= 0} onClick={() => change(i, 1)}>
              {Array.from({ length: have }, (_, k) => (
                <span key={k} aria-hidden="true">
                  {icon}
                </span>
              ))}
              {mode === "make" ? (
                <span className="pb-badge" aria-hidden="true">
                  {have}
                </span>
              ) : null}
            </button>
            <button type="button" className="pb-out" aria-label={`${words.out} ${String(i + 1)}`} disabled={locked || have <= 0} onClick={() => change(i, -1)}>
              <span aria-hidden="true">↩</span>
            </button>
          </div>
        ))}
      </div>
      <p className="pb-say" role="status">
        {outcome === "correct" ? `${String(groups)} ${words.of} ${String(size)}` : words.how}
      </p>
      <button type="button" className="pb-send fg-go" disabled={locked || packed === 0} onClick={() => send(judgeBags(filled, groups, size, mode))}>
        {words.done}
      </button>
      {region}
    </GameShell>
  );
}
