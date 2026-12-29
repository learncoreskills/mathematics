import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeDeal } from "../../world-games/dealout.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { DealOutGame as DealData } from "./types.js";

const CSS = `
.fg--w-dealout .dl-pile{display:flex;align-items:center;justify-content:center;min-height:76px;width:min(96vw,420px);padding:.4rem .6rem;border-radius:18px;background:color-mix(in srgb,var(--c2) 22%,white);border:4px solid var(--c2)}
.fg--w-dealout .dl-heap{display:flex;flex-wrap:wrap;justify-content:center;gap:2px 6px;font-size:1.6rem;line-height:1.2}
.fg--w-dealout .dl-heap span:nth-child(3n+1){transform:rotate(-8deg)}
.fg--w-dealout .dl-heap span:nth-child(3n+2){transform:translateY(-3px) rotate(7deg)}
.fg--w-dealout .dl-sack{display:flex;align-items:center;gap:.7rem;font-size:2.4rem}
.fg--w-dealout .dl-sacknum{display:grid;place-items:center;min-width:64px;height:56px;padding:0 .5rem;border-radius:14px;background:#fff;border:4px solid var(--ink);font-size:2rem;font-weight:900;color:var(--ink)}
.fg--w-dealout .dl-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.7rem}
.fg--w-dealout .dl-friend{display:flex;flex-direction:column;align-items:center;gap:.3rem;width:min(30vw,128px)}
.fg--w-dealout .dl-face{font-size:2.2rem;line-height:1}
.fg--w-dealout .dl-name{font-size:.95rem;font-weight:800;color:var(--ink)}
.fg--w-dealout .dl-plate{position:relative;box-sizing:border-box;width:100%;min-height:104px;padding:.35rem;display:flex;align-items:center;justify-content:center;border-radius:50% / 40%;border:5px solid var(--c1);background:#fff;cursor:pointer;touch-action:manipulation}
.fg--w-dealout .dl-items{display:flex;flex-wrap:wrap;justify-content:center;gap:1px 3px;font-size:1.4rem;line-height:1.15}
.fg--w-dealout .dl-badge{position:absolute;top:-12px;right:-6px;min-width:34px;height:34px;display:grid;place-items:center;border-radius:50%;background:var(--c2);color:var(--ink);font-size:1.2rem;font-weight:900;border:3px solid #fff}
.fg--w-dealout .dl-back,.fg--w-dealout .dl-num,.fg--w-dealout .dl-done{min-width:56px;min-height:52px;border-radius:14px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.3rem;font-weight:800;cursor:pointer;touch-action:manipulation}
.fg--w-dealout .dl-num{font-size:1.8rem;min-width:66px}
.fg--w-dealout .dl-plate:focus-visible,.fg--w-dealout .dl-back:focus-visible,.fg--w-dealout .dl-num:focus-visible,.fg--w-dealout .dl-done:focus-visible{outline:4px solid var(--c2);outline-offset:2px}
.fg--w-dealout .dl-plate:disabled,.fg--w-dealout .dl-back:disabled,.fg--w-dealout .dl-num:disabled,.fg--w-dealout .dl-done:disabled{opacity:.55;cursor:default}
.fg--w-dealout .dl-say{margin:0;font-weight:700;color:var(--ink);text-align:center;max-width:min(96vw,420px)}
`;

const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);

/** Deal Out the Feast: give the pile out one piece at a time until every plate is the same, then say how many each friend has. */
export function DealOutGame({ scene, outcome, onAnswer }: SceneRendererProps<DealData>) {
  useGameStyles("w-dealout", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { plates: start, pile: pile0, mode, icon, friends, nums, words, skin, ui } = scene;
  const total = pile0 + sum(start);
  const [plates, setPlates] = useState<number[]>(start);
  const [fair, setFair] = useState(false);
  const pile = total - sum(plates);
  const frozen = locked || fair;

  const change = (i: number, by: 1 | -1): void => {
    if (frozen) return;
    const f = friends[i];
    const now = plates[i];
    if (f === undefined || now === undefined) return;
    if ((by === 1 && pile <= 0) || (by === -1 && now <= 0)) return;
    setPlates(plates.map((c, j) => (j === i ? c + by : c)));
    announce(`${f.name}: ${String(now + by)}`);
  };

  const done = (): void => {
    if (locked || fair || pile > 0) return;
    const verdict = judgeDeal(plates);
    if (verdict === "fair") {
      setFair(true);
      announce(words.ask);
    } else send(verdict);
  };

  const pileLabel = `${mode === "sack" ? words.sack : words.pile}: ${String(pile)}`;
  const solved = outcome === "correct";

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-dealout">
      <div className="dl-pile" role="img" aria-label={pileLabel}>
        {mode === "sack" ? (
          <span className="dl-sack" aria-hidden="true">
            🧺 <span className="dl-sacknum">{pile}</span>
          </span>
        ) : (
          <span className="dl-heap" aria-hidden="true">
            {pile > 0 ? Array.from({ length: pile }, (_, i) => <span key={i}>{icon}</span>) : "🧺"}
          </span>
        )}
      </div>
      <div className="dl-row">
        {friends.map((f, i) => {
          const have = plates[i] ?? 0;
          return (
            <div key={i} className="dl-friend" role="group" aria-label={`${f.name}: ${String(have)}`}>
              <span className="dl-face" aria-hidden="true">
                {f.icon}
              </span>
              <span className="dl-name" aria-hidden="true">
                {f.name}
              </span>
              <button type="button" className="dl-plate" aria-label={f.give} disabled={frozen || pile <= 0} onClick={() => change(i, 1)}>
                <span className="dl-items" aria-hidden="true">
                  {Array.from({ length: have }, (_, k) => (
                    <span key={k}>{icon}</span>
                  ))}
                </span>
                {mode === "count" ? (
                  <span className="dl-badge" aria-hidden="true">
                    {have}
                  </span>
                ) : null}
              </button>
              <button type="button" className="dl-back" aria-label={f.take} disabled={frozen || have <= 0} onClick={() => change(i, -1)}>
                <span aria-hidden="true">↩</span>
              </button>
            </div>
          );
        })}
      </div>
      {solved ? (
        <p className="dl-say" role="status">
          {`${plates.join(" + ")} = ${String(total)}`}
        </p>
      ) : (
        <p className="dl-say">{fair ? words.ask : pile > 0 ? words.how : words.finish}</p>
      )}
      {fair ? (
        <div className="dl-row" role="group" aria-label={words.ask}>
          {nums.map((v) => (
            <button key={v} type="button" className="dl-num" aria-label={`${words.each} ${String(v)}`} disabled={locked} onClick={() => send(String(v))}>
              <span aria-hidden="true">{v}</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="dl-row">
          <button type="button" className="dl-done fg-go" disabled={locked || pile > 0} onClick={done}>
            {words.done}
          </button>
        </div>
      )}
      {region}
    </GameShell>
  );
}
