import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { DoubleLanesGame as LanesData } from "./types.js";

const CSS = `
.fg--w-doublelanes .dl-road{display:flex;justify-content:center;align-items:center;gap:.5rem;flex-wrap:wrap;padding:10px;border-radius:16px;background:#555b66;min-height:120px}
.fg--w-doublelanes .dl-car{display:flex;align-items:center;gap:.4rem;padding:8px 12px;border:4px solid var(--c1);border-radius:22px 22px 12px 12px;background:#fff;color:var(--ink);font-weight:900;font-size:1.6rem}
.fg--w-doublelanes .dl-front{font-size:2.2rem;box-shadow:0 0 12px var(--c2)}
.fg--w-doublelanes .dl-small{font-size:1rem;padding:4px 8px;border-width:2px}
.fg--w-doublelanes .dl-now{border-color:var(--ink);background:var(--c2)}
.fg--w-doublelanes .dl-wait{opacity:.6;font-size:1rem}
.fg--w-doublelanes .dl-side{display:inline-grid;justify-items:center;gap:2px;min-width:1.8em}
.fg--w-doublelanes .dl-dots{display:grid;grid-template-columns:repeat(3,.5em);gap:.14em;justify-content:center}
.fg--w-doublelanes .dl-dot{width:.5em;height:.5em;border-radius:50%;background:var(--ink)}
.fg--w-doublelanes .dl-lanes{display:grid;grid-template-columns:1fr 1fr;gap:.6rem;margin-top:.6rem}
.fg--w-doublelanes .dl-lane{display:flex;flex-direction:column;align-items:center;gap:.4rem;padding:8px;border:3px dashed var(--c1);border-radius:14px;background:#fff;min-height:96px}
.fg--w-doublelanes .dl-send{min-height:56px;width:100%;border:3px solid var(--c1);border-radius:14px;background:var(--c2);color:var(--ink);font-weight:900;font-size:1.1rem;cursor:pointer}
.fg--w-doublelanes .dl-send:disabled{cursor:default;opacity:.6}
.fg--w-doublelanes .dl-ask{margin:.5rem 0;text-align:center;color:var(--ink);font-weight:800}
.fg--w-doublelanes .dl-totals{display:grid;grid-template-columns:repeat(5,56px);gap:.5rem;justify-content:center}
.fg--w-doublelanes .dl-num{min-height:56px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.4rem;font-weight:900;cursor:pointer}
.fg--w-doublelanes .dl-row{display:flex;justify-content:center;gap:.6rem;margin-top:.5rem}
.fg--w-doublelanes .dl-undo{min-height:48px;min-width:80px;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

type Card = LanesData["cards"][number];

function Side({ n, show, dots }: { n: number; show: Card["left"]; dots: string }) {
  return (
    <span className="dl-side">
      {show !== "num" && (
        <span className="dl-dots" role="img" aria-label={`${n} ${dots}`}>
          {Array.from({ length: n }, (_, i) => (
            <span key={i} className="dl-dot" />
          ))}
        </span>
      )}
      {show !== "dots" && <span>{n}</span>}
    </span>
  );
}

function Sum({ card, dots }: { card: Card; dots: string }) {
  return (
    <>
      <span aria-hidden="true">🏎️</span>
      <Side n={card.a} show={card.left} dots={dots} />
      <span>+</span>
      <Side n={card.b} show={card.right} dots={dots} />
    </>
  );
}

/** Double Lanes: steer each sum car into the double lane or the other lane, then give every double's total. */
export function DoubleLanesGame({ scene, outcome, onAnswer }: SceneRendererProps<LanesData>) {
  useGameStyles("w-doublelanes", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [lanes, setLanes] = useState<boolean[]>([]);
  const [totals, setTotals] = useState<number[]>([]);
  const { cards, totals: most, words, skin, ui } = scene;

  const front = lanes.length;
  const sorting = front < cards.length;
  const doubles = cards.map((_, i) => i).filter((i) => lanes[i] === true);
  const asking = sorting ? undefined : doubles[totals.length];
  const totalOf = (i: number): number | undefined => totals[doubles.indexOf(i)];

  const steer = (double: boolean): void => {
    setLanes([...lanes, double]);
    announce(`${words.car} ${front + 1}: ${double ? words.double : words.other}`);
  };
  const undo = (): void => {
    if (totals.length > 0) setTotals(totals.slice(0, -1));
    else setLanes(lanes.slice(0, -1));
  };
  const answer = (): string => cards.map((_, i) => (lanes[i] === true ? (totalOf(i) ?? 0) : 0)).join(",");

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-doublelanes">
      <div className="dl-road" role="group" aria-label={words.road}>
        {sorting ? (
          <>
            <div className="dl-car dl-front" role="group" aria-label={`${words.car} ${front + 1}`}>
              <Sum card={cards[front]!} dots={words.dots} />
            </div>
            {cards.slice(front + 1).map((_, i) => (
              <span key={i} className="dl-car dl-wait" aria-hidden="true">
                🏎️
              </span>
            ))}
          </>
        ) : (
          <span aria-hidden="true" style={{ fontSize: "2.4rem" }}>
            🏁
          </span>
        )}
      </div>
      <div className="dl-lanes">
        {[true, false].map((double) => (
          <div key={String(double)} className="dl-lane" role="group" aria-label={double ? words.double : words.other}>
            <button type="button" className="dl-send" disabled={locked || !sorting} onClick={() => steer(double)}>
              {double ? `👯 ${words.double}` : words.other}
            </button>
            {cards.map((card, i) =>
              lanes[i] === double ? (
                <div key={i} className={`dl-car dl-small${asking === i ? " dl-now" : ""}`}>
                  <Sum card={card} dots={words.dots} />
                  {double && totalOf(i) !== undefined && <span>= {totalOf(i)}</span>}
                </div>
              ) : null,
            )}
          </div>
        ))}
      </div>
      <p className="dl-ask">{sorting ? words.sort : asking === undefined ? words.done : words.ask}</p>
      {asking !== undefined && (
        <div className="dl-totals" role="group" aria-label={words.totals}>
          {Array.from({ length: most }, (_, i) => i + 1).map((t) => (
            <button
              key={t}
              type="button"
              className="dl-num"
              aria-label={`${words.total} ${t}`}
              disabled={locked}
              onClick={() => {
                setTotals([...totals, t]);
                announce(`${words.total} ${t}`);
              }}
            >
              {t}
            </button>
          ))}
        </div>
      )}
      <div className="dl-row">
        <button type="button" className="dl-undo" disabled={locked || front === 0} onClick={undo}>
          {ui["undo"]}
        </button>
        {!sorting && asking === undefined && (
          <button type="button" className="fg-go" disabled={locked} onClick={() => send(answer())}>
            {ui["go"]}
          </button>
        )}
      </div>
      {region}
    </GameShell>
  );
}
