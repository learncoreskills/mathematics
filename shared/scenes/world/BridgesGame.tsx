import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { boatText, judgeBridges, type Bridge } from "../../world-games/bridges.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { BridgesGame as BridgesData } from "./types.js";

const CSS = `
.fg--w-bridges .br-sea{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:.7rem;width:min(96vw,620px);padding:.7rem;border-radius:22px;background:#cdeeff}
.fg--w-bridges .br-boat{min-height:84px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.25rem;padding:.4rem .3rem .6rem;border:3px solid #6b3f16;border-radius:10px 10px 34px 34px;background:#ffe2ae;color:#2b1704;font-size:1.5rem;font-weight:900;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-bridges .br-boat[aria-pressed="true"]{background:#fff;border-color:var(--c1);outline:4px solid var(--c1);transform:translateY(-4px)}
.fg--w-bridges .br-boat:disabled{cursor:default}
.fg--w-bridges .br-joined{background:color-mix(in srgb,var(--c2) 30%,white);border-style:double;border-width:6px}
.fg--w-bridges .br-flag{font-size:1rem}
.fg--w-bridges .br-dots{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.45rem}
.fg--w-bridges .br-group{display:grid;grid-template-columns:repeat(5,10px);gap:2px}
.fg--w-bridges .br-group i{width:10px;height:10px;border-radius:50%;background:#6b3f16}
.fg--w-bridges .br-group + .br-group i{background:#1d5fbf}
.fg--w-bridges .br-list{display:flex;flex-direction:column;align-items:center;gap:.4rem;margin:0;padding:0;list-style:none;min-height:56px}
.fg--w-bridges .br-span{display:flex;align-items:center;gap:.6rem;padding:.2rem .3rem .2rem 1rem;border-radius:999px;border-bottom:6px solid #6b3f16;background:#fff;color:var(--ink);font-size:1.35rem;font-weight:900}
.fg--w-bridges .br-sum{display:flex;align-items:center;gap:.45rem;white-space:nowrap}
.fg--w-bridges .br-eq{display:grid;place-items:center;min-width:56px;height:48px;border-radius:12px;background:#6b3f16;color:#fff;font-size:2.6rem;line-height:1;font-weight:900}
.fg--w-bridges .br-cut{min-width:48px;min-height:48px;border:3px solid var(--c1);border-radius:50%;background:#fff;color:var(--ink);font-size:1.2rem;font-weight:900;cursor:pointer}
.fg--w-bridges .br-note{margin:0;font-weight:800;color:var(--ink);text-align:center}
`;

/** Harbour Bridges: join two boats that are worth the same, then check the harbour. */
export function BridgesGame({ scene, outcome, onAnswer }: SceneRendererProps<BridgesData>) {
  useGameStyles("w-bridges", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [bridges, setBridges] = useState<Bridge[]>([]);
  const [picked, setPicked] = useState<string>();
  const { boats, dots, words, skin, ui } = scene;
  const textOf = (id: string): string => boatText(boats.find((b) => b.id === id)!.terms);
  const sentence = ([a, b]: Bridge): string => `${textOf(a)} = ${textOf(b)}`;

  const tap = (id: string): void => {
    if (locked) return;
    if (picked === undefined || picked === id) {
      setPicked(picked === id ? undefined : id);
      if (picked !== id) announce(`${words.picked} ${textOf(id)}`);
      return;
    }
    const bridge: Bridge = [picked, id];
    setBridges([...bridges, bridge]);
    setPicked(undefined);
    announce(sentence(bridge));
  };
  const cut = (at: number): void => {
    announce(`${words.remove} ${sentence(bridges[at]!)}`);
    setBridges(bridges.filter((_, i) => i !== at));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-bridges">
      <div className="br-sea" role="group" aria-label={words.boats}>
        {boats.map((boat) => {
          const span = bridges.findIndex((b) => b.includes(boat.id));
          return (
            <button
              key={boat.id}
              type="button"
              className={`br-boat${span < 0 ? "" : " br-joined"}`}
              aria-label={`${words.boat} ${boatText(boat.terms)}`}
              aria-pressed={picked === boat.id}
              disabled={locked || span >= 0}
              onClick={() => tap(boat.id)}
            >
              <span aria-hidden="true">{boatText(boat.terms)}</span>
              {dots ? (
                <span className="br-dots" aria-hidden="true">
                  {boat.terms.map((n, i) => (
                    <span key={i} className="br-group">
                      {Array.from({ length: n }, (_, k) => (
                        <i key={k} />
                      ))}
                    </span>
                  ))}
                </span>
              ) : null}
              {span < 0 ? null : (
                <span className="br-flag" aria-hidden="true">
                  🚩 {span + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {bridges.length === 0 ? <p className="br-note">{words.none}</p> : null}
      <ul className="br-list" aria-label={words.bridges}>
        {bridges.map((bridge, at) => (
          <li key={bridge.join()} className="br-span">
            <span aria-hidden="true">🚩 {at + 1}</span>
            <span className="br-sum">
              {textOf(bridge[0])} <b className="br-eq">=</b> {textOf(bridge[1])}
            </span>
            <button type="button" className="br-cut" disabled={locked} aria-label={`${words.remove} ${sentence(bridge)}`} onClick={() => cut(at)}>
              ✕
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="fg-go" disabled={locked || bridges.length === 0} onClick={() => send(judgeBridges(boats, bridges))}>
        {words.check}
      </button>
      {region}
    </GameShell>
  );
}
