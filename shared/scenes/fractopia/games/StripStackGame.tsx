import { Fragment, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { CARD_PIECES, PILE_MAX, QUARTERS, type Piece } from "../../../fractopia-games/stripStack.js";
import { Frac, GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { StripStackGame as Data } from "./types.js";

const CSS = `
.fg--strip-stack .ss-board{width:100%;display:flex;flex-direction:column;gap:.6rem}
.fg--strip-stack .ss-lane{position:relative;display:flex;min-height:52px}
.fg--strip-stack .ss-over{position:absolute;inset:0;display:flex;opacity:.7;animation:ss-slide .8s ease-out}
.fg--strip-stack .ss-piece{box-sizing:border-box;flex:none;height:52px;display:flex;align-items:center;justify-content:center;border:3px solid var(--ink);border-radius:6px;font-weight:800;background:var(--c1);color:#fff}
.fg--strip-stack .ss-piece[data-piece="q"]{background:var(--c2);color:var(--ink)}
.fg--strip-stack .ss-piece[data-piece="w"]{background:#fff6e6;color:var(--ink)}
.fg--strip-stack .ss-over .ss-piece{border-style:dashed;border-width:4px}
.fg--strip-stack .ss-live{animation:none}
.fg--strip-stack .ss-live .ss-piece:last-child{animation:ss-slide .5s ease-out}
.fg--strip-stack .ss-frame{position:absolute;left:0;top:-5px;bottom:-5px;width:50%;border:2px dashed var(--ink);border-radius:8px}
.fg--strip-stack .ss-card{display:flex;align-items:center;justify-content:center;gap:.5rem;align-self:center;padding:.5rem 1.2rem;border:3px dashed var(--c1);border-radius:14px;background:#fff;font-size:1.5rem;font-weight:800}
.fg--strip-stack .ss-pile{display:flex;flex-direction:column;gap:4px;min-height:60px;padding:.5rem 0;border-top:3px dotted var(--c1)}
.fg--strip-stack .ss-pile .ss-piece{height:34px}
.fg--strip-stack .ss-row{display:flex;flex-wrap:wrap;gap:.6rem;align-items:center;justify-content:center}
.fg--strip-stack .ss-btn{min-width:52px;min-height:52px;padding:.35rem 1rem;border:3px solid var(--ink);border-radius:14px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.18)}
.fg--strip-stack .ss-btn:disabled{opacity:.45;cursor:default}
.fg--strip-stack .ss-say{margin:0;font-weight:800;text-align:center}
@keyframes ss-slide{from{transform:translateY(90px)}}
`;

/** The board is two whole strips wide, so even a pile that is too long stays in sight. */
const BOARD = 8;
const TEXT: Record<Piece, string> = { w: "1", h: "1/2", q: "1/4" };
const NAME: Record<Piece, string> = { w: "ssWhole", h: "ssHalf", q: "ssQuarter" };

const length = (pieces: Piece[]): number => pieces.reduce((sum, p) => sum + QUARTERS[p], 0);

function Strip({ pieces }: { pieces: Piece[] }) {
  return (
    <>
      {pieces.map((p, i) => (
        <span key={i} className="ss-piece" data-piece={p} aria-hidden="true" style={{ width: `${(QUARTERS[p] / BOARD) * 100}%` }}>
          {TEXT[p]}
        </span>
      ))}
    </>
  );
}

/** Strip Stack: add quarter strips until they are exactly as long as the half strips. */
export function StripStackGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("strip-stack", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, live, model, card, start } = scene;
  const [added, setAdded] = useState(0);

  const pile = Array<Piece>(added).fill("q");
  const goal = card === null ? model : CARD_PIECES[card];
  const slid = locked && added > 0;
  // Tier 1 lays each quarter straight on the strip; later the pile only goes on when the child commits.
  const onStrip = live || slid;
  const gap = length([...start, ...pile]) - length(goal);
  const verdict = ui[gap === 0 ? "ssSame" : gap < 0 ? "ssShort" : "ssLong"] ?? "";
  const names = (pieces: Piece[]): string => (pieces.length === 0 ? (ui["ssEmpty"] ?? "") : pieces.map((p) => ui[NAME[p]]).join(", "));

  const change = (by: number): void => {
    if (locked) return;
    setAdded(added + by);
    announce(`${ui["ssPile"]}: ${names(Array<Piece>(added + by).fill("q"))}`);
  };
  const laneName = `${ui["ssTop"]}: ${names(goal)}${live ? `. ${ui["ssMine"]}: ${names([...start, ...pile])}` : ""}`;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="strip-stack">
      {card !== null && (
        <div className="ss-card">
          {CARD_PIECES[card].map((p, i) => (
            <Fragment key={i}>
              {i > 0 && <span>+</span>}
              <Frac n={1} d={p === "h" ? 2 : 4} />
            </Fragment>
          ))}
          {card === "same" && (
            <>
              <span>=</span>
              <span>?</span>
              <Frac n={1} d={4} />
            </>
          )}
        </div>
      )}
      <div className="ss-board">
        {(card === null || slid) && (
          <div className="ss-lane" role="img" aria-label={laneName}>
            {/* The outline of one whole strip, so the empty rest of it can be seen. */}
            {live && <span className="ss-frame" aria-hidden="true" />}
            <Strip pieces={goal} />
            {onStrip && (
              <div className={`ss-over${live ? " ss-live" : ""}`}>
                <Strip pieces={[...start, ...pile]} />
              </div>
            )}
          </div>
        )}
        {!onStrip && (
          <div className="ss-lane" role="img" aria-label={`${ui["ssMine"]}: ${names(start)}`}>
            <Strip pieces={start} />
          </div>
        )}
        {!live && (
          <div className="ss-pile" role="img" aria-label={`${ui["ssPile"]}: ${names(pile)}`}>
            {/* Stacked and nudged sideways, so the pile cannot be measured against the strip before it is slid over. */}
            {!slid &&
              pile.map((p, i) => (
                <span key={i} style={{ display: "flex", paddingLeft: `${30 + (i % 3) * 7}%` }}>
                  <span className="ss-piece" data-piece={p} aria-hidden="true" style={{ width: `${(QUARTERS[p] / BOARD) * 100 * (100 / (70 - (i % 3) * 7))}%` }}>
                    {TEXT[p]}
                  </span>
                </span>
              ))}
          </div>
        )}
      </div>
      {slid && <p className="ss-say">{verdict}</p>}
      <div className="ss-row">
        <button type="button" className="ss-btn" disabled={locked || added >= PILE_MAX} onClick={() => change(1)}>
          {ui["ssAddQ"]}
        </button>
        <button type="button" className="ss-btn" disabled={locked || added === 0} onClick={() => change(-1)}>
          {ui["ssBack"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || added === 0} onClick={() => send(`${added}q`)}>
          {ui[live ? "ssDone" : "ssSlide"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
