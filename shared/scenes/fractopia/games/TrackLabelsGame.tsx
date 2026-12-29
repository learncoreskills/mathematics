import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { signName } from "../../../fractopia-games/trackLabels.js";
import { Frac, FracText, GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { TrackLabelsGame as Data } from "./types.js";

const CSS = `
.fg--track-labels .tl-walk{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-start;row-gap:1rem;width:100%;box-sizing:border-box;padding:.8rem .3rem;border-radius:16px;background:linear-gradient(180deg,#d6f1fb 60%,#f6dfae 60%)}
.fg--track-labels .tl-step{display:flex;align-items:flex-start}
.fg--track-labels .tl-arrow{width:1.2rem;text-align:center;line-height:64px;font-weight:800}
.fg--track-labels .tl-post{display:flex;flex-direction:column;align-items:center;width:66px}
.fg--track-labels .tl-sign{display:flex;align-items:center;justify-content:center;gap:.25rem;width:66px;height:64px;box-sizing:border-box;padding:0;border:3px solid var(--ink);border-radius:12px;background:#fff;color:var(--ink);font:inherit;font-size:1.25rem;font-weight:800}
.fg--track-labels button.tl-sign{cursor:pointer}
.fg--track-labels .tl-empty{border-style:dashed;background:#ffffffb0}
.fg--track-labels .tl-put{background:var(--c2)}
.fg--track-labels .tl-pole{width:10px;height:26px;background:#8a5a2b;border-radius:0 0 4px 4px}
.fg--track-labels .tl-pics{display:flex;flex-wrap:wrap;justify-content:center;gap:2px;margin-top:4px}
.fg--track-labels .tl-pics svg{width:30px;height:30px}
.fg--track-labels .tl-tray{display:flex;flex-wrap:wrap;gap:.7rem;justify-content:center;min-height:64px}
.fg--track-labels .tl-card{touch-action:none;cursor:grab;box-shadow:0 4px 0 rgba(0,0,0,.2);background:var(--c2)}
.fg--track-labels .tl-card[aria-pressed="true"]{transform:translateY(-6px);background:#ffd84a}
.fg--track-labels .tl-card:disabled{cursor:default;opacity:.6}
`;

/** A sign's number, with its fraction stacked. */
function Sign({ quarters }: { quarters: number }) {
  const text = signName(quarters);
  const mixed = /^(\d+) (\d+)\/(\d+)$/.exec(text);
  return mixed ? (
    <>
      <span aria-hidden="true">{mixed[1]}</span>
      <Frac n={mixed[2]!} d={mixed[3]!} />
    </>
  ) : (
    <FracText text={text} />
  );
}

const SLICES = ["M20 20V2A18 18 0 0 1 38 20Z", "M20 20H38A18 18 0 0 1 20 38Z", "M20 20V38A18 18 0 0 1 2 20Z", "M20 20H2A18 18 0 0 1 20 2Z"];

/** The amount as pizzas cut in four: whole ones, then the part left. Zero is one empty tray. */
function Pizzas({ quarters }: { quarters: number }) {
  const count = Math.max(1, Math.ceil(quarters / 4));
  return (
    <span className="tl-pics" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <svg key={i} viewBox="0 0 40 40">
          <circle cx="20" cy="20" r="18" fill="#fff" stroke="#8a5a2b" strokeWidth="2" strokeDasharray={quarters === 0 ? "4 3" : undefined} />
          {SLICES.slice(0, Math.max(0, Math.min(4, quarters - i * 4))).map((d) => (
            <path key={d} d={d} fill="#f4a63a" stroke="#8a5a2b" strokeWidth="2" />
          ))}
        </svg>
      ))}
    </span>
  );
}

/** Signs on the Shore: drag (or tap) the sign cards onto the empty posts, in counting order, then check. */
export function TrackLabelsGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("track-labels", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, posts, cards, pics } = scene;
  /** Post number -> the card on it. */
  const [put, setPut] = useState<Record<number, number>>({});
  const [held, setHeld] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ card: number; x: number; y: number; dx: number; dy: number } | null>(null);
  const dragged = useRef(false);

  const gaps = posts.flatMap((v, i) => (v === null ? [i] : []));
  const used = Object.values(put);
  const full = used.length === gaps.length;

  const place = (post: number, card: number): void => {
    if (locked) return;
    const next = Object.fromEntries(Object.entries(put).filter(([, c]) => c !== card));
    next[post] = card;
    setPut(next);
    setHeld(null);
    announce(`${signName(card)}. ${ui["tlPlaced"]}`);
  };

  const tapPost = (post: number): void => {
    if (locked) return;
    if (held !== null) return place(post, held);
    if (put[post] === undefined) return announce(ui["tlFirst"] ?? "");
    setPut(Object.fromEntries(Object.entries(put).filter(([p]) => Number(p) !== post)));
    announce(ui["tlReturned"] ?? "");
  };

  const up = (e: PointerEvent<HTMLButtonElement>): void => {
    if (drag === null) return;
    setDrag(null);
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
    // A drag is not also a tap.
    dragged.current = true;
    // The dragged card ignores the pointer, so the post under the finger is found.
    e.currentTarget.style.pointerEvents = "none";
    const under = document.elementFromPoint?.(e.clientX, e.clientY);
    e.currentTarget.style.pointerEvents = "";
    const post = under?.closest("[data-post]")?.getAttribute("data-post");
    if (post != null) place(Number(post), drag.card);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="track-labels">
      <div className="tl-walk">
        {posts.map((sign, i) => {
          const card = put[i];
          return (
            <span className="tl-step" key={i}>
              {i > 0 && (
                <span className="tl-arrow" aria-hidden="true">
                  →
                </span>
              )}
              <span className="tl-post">
                {sign !== null ? (
                  <span className="tl-sign" role="img" aria-label={`${ui["tlPost"]} ${i + 1}: ${signName(sign)}`}>
                    <Sign quarters={sign} />
                  </span>
                ) : (
                  <button
                    type="button"
                    data-post={i}
                    className={card === undefined ? "tl-sign tl-empty" : "tl-sign tl-put"}
                    disabled={locked}
                    aria-label={card === undefined ? `${ui["tlEmpty"]} ${i + 1}` : `${ui["tlPost"]} ${i + 1}: ${signName(card)}. ${ui["tlTake"]}`}
                    onClick={() => tapPost(i)}
                  >
                    {card === undefined ? "?" : <Sign quarters={card} />}
                  </button>
                )}
                <span className="tl-pole" aria-hidden="true" />
                {pics && sign !== null && <Pizzas quarters={sign} />}
              </span>
            </span>
          );
        })}
      </div>
      <div className="tl-tray">
        {cards
          .filter((card) => !used.includes(card))
          .map((card) => (
            <button
              key={card}
              type="button"
              className="tl-sign tl-card"
              disabled={locked}
              aria-pressed={held === card}
              aria-label={`${ui["tlCard"]} ${signName(card)}`}
              style={drag?.card === card ? { transform: `translate(${drag.dx}px,${drag.dy}px)` } : undefined}
              onClick={() => {
                if (dragged.current) dragged.current = false;
                else setHeld(held === card ? null : card);
              }}
              onPointerDown={(e) => {
                dragged.current = false;
                e.currentTarget.setPointerCapture?.(e.pointerId);
                setDrag({ card, x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
              }}
              onPointerMove={(e) => {
                if (drag !== null) setDrag({ ...drag, dx: e.clientX - drag.x, dy: e.clientY - drag.y });
              }}
              onPointerUp={up}
              onPointerCancel={() => setDrag(null)}
            >
              <Sign quarters={card} />
            </button>
          ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(gaps.map((i) => put[i]).join("-"))}>
        {ui["tlCheck"]}
      </button>
      {region}
    </GameShell>
  );
}
