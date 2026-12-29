import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TwinRocketsGame as TwinData } from "./types.js";

const CSS = `
.fg--w-twinrockets .tw-pair{display:flex;justify-content:center;gap:clamp(.6rem,5vw,2.5rem);flex-wrap:wrap}
.fg--w-twinrockets .tw-rocket{display:grid;justify-items:center;gap:.2rem;color:var(--ink);font-weight:800}
.fg--w-twinrockets .tw-nose{font-size:2.6rem;line-height:1}
.fg--w-twinrockets .tw-wing{display:grid;grid-template-columns:repeat(2,52px);grid-auto-rows:52px;gap:6px;justify-content:center;align-content:center;padding:10px;border:4px solid var(--c1);border-radius:24px 24px 12px 12px;background:#fff;min-width:110px;min-height:168px;margin:0}
.fg--w-twinrockets .tw-spot{width:52px;height:52px;box-sizing:border-box;border-radius:50%;border:3px dashed var(--c1);background:#fff;padding:0}
.fg--w-twinrockets button.tw-spot{cursor:pointer}
.fg--w-twinrockets .tw-on{border:3px solid var(--ink);background:var(--c2);box-shadow:0 0 8px var(--c2)}
.fg--w-twinrockets .tw-big{grid-column:1/-1;grid-row:1/-1;display:grid;place-items:center;font-size:3.2rem;font-weight:900;color:var(--ink)}
.fg--w-twinrockets .tw-ask{margin:0;text-align:center;color:var(--ink);font-weight:800}
.fg--w-twinrockets .tw-totals{display:grid;grid-template-columns:repeat(5,56px);gap:.5rem;justify-content:center}
.fg--w-twinrockets .tw-num{min-height:56px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.4rem;font-weight:900;cursor:pointer}
.fg--w-twinrockets .tw-row{display:flex;justify-content:center}
`;

/** Twin Rockets: light the twin like the first rocket, then say how many lights both have. */
export function TwinRocketsGame({ scene, outcome, onAnswer }: SceneRendererProps<TwinData>) {
  useGameStyles("w-twinrockets", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [on, setOn] = useState<number[]>([]);
  const [asking, setAsking] = useState(false);
  const { count, lit, spots, totals, cover, numeral, words, skin, ui } = scene;
  const cells = Array.from({ length: spots }, (_, i) => i);
  // The doors open again once the answer is judged, so the child can check by looking.
  const closed = cover && asking && outcome === "pending";

  const toggle = (i: number): void => {
    const next = on.includes(i) ? on.filter((x) => x !== i) : [...on, i];
    setOn(next);
    announce(`${words.twin}: ${next.length}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-twinrockets">
      <div className="tw-pair">
        <div className="tw-rocket">
          <span className="tw-nose" aria-hidden="true">
            🚀
          </span>
          <span>{words.first}</span>
          <div
            className="tw-wing"
            role="img"
            aria-label={closed ? `${words.first}: ${words.closed}` : `${words.first}: ${count}`}
          >
            {closed ? (
              <span className="tw-big">🔒</span>
            ) : numeral ? (
              <span className="tw-big">{count}</span>
            ) : (
              cells.map((i) => <span key={i} className={`tw-spot${lit.includes(i) ? " tw-on" : ""}`} />)
            )}
          </div>
        </div>
        <div className="tw-rocket">
          <span className="tw-nose" aria-hidden="true">
            🚀
          </span>
          <span>{words.twin}</span>
          <div className="tw-wing" role="group" aria-label={words.twin}>
            {closed ? (
              <span className="tw-big" role="img" aria-label={words.closed}>
                🔒
              </span>
            ) : (
              cells.map((i) => (
                <button
                  key={i}
                  type="button"
                  className={`tw-spot${on.includes(i) ? " tw-on" : ""}`}
                  aria-label={`${words.spot} ${i + 1}`}
                  aria-pressed={on.includes(i)}
                  disabled={locked || asking}
                  onClick={() => toggle(i)}
                />
              ))
            )}
          </div>
        </div>
      </div>
      <p className="tw-ask">{asking ? words.ask : words.load}</p>
      {asking ? (
        <div className="tw-totals" role="group" aria-label={words.totals}>
          {Array.from({ length: totals }, (_, i) => i + 1).map((t) => (
            <button key={t} type="button" className="tw-num" aria-label={`${words.total} ${t}`} disabled={locked} onClick={() => send(`${on.length}:${t}`)}>
              {t}
            </button>
          ))}
        </div>
      ) : (
        <div className="tw-row">
          <button type="button" className="fg-go" disabled={locked || on.length === 0} onClick={() => setAsking(true)}>
            {words.ready}
          </button>
        </div>
      )}
      {region}
    </GameShell>
  );
}
