import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { FitMiddleGame as FitData } from "./types.js";

const CSS = `
.fg--w-fitmiddle .fm-row{display:flex;gap:4px;justify-content:center;align-items:flex-end;width:min(96vw,460px);padding:6px 2px;border-radius:16px}
.fg--w-fitmiddle .fm-line{border-bottom:12px solid #8d6e63;background:color-mix(in srgb,var(--c2) 18%,white)}
.fg--w-fitmiddle .fm-tray{background:color-mix(in srgb,var(--c1) 12%,white);min-height:150px}
.fg--w-fitmiddle .fm-card{width:min(17vw,76px);min-height:48px;aspect-ratio:64/178;padding:0;border:3px solid transparent;border-radius:12px;background:transparent;display:block;box-sizing:border-box}
.fg--w-fitmiddle .fm-card svg{display:block;width:100%;height:100%;pointer-events:none}
.fg--w-fitmiddle button.fm-card{cursor:pointer;touch-action:none;position:relative}
.fg--w-fitmiddle .fm-tray button.fm-card{border-color:var(--c1);background:#fff}
.fg--w-fitmiddle .fm-line button.fm-gap{border:3px dashed var(--c1);background:#fff}
.fg--w-fitmiddle .fm-line button.fm-gap[aria-pressed="true"]{border-style:solid;box-shadow:0 0 0 3px var(--c2)}
.fg--w-fitmiddle .fm-line button.fm-filled{border:3px dashed var(--c1);background:#fff}
.fg--w-fitmiddle button.fm-card:disabled{cursor:default}
`;

type Piece = FitData["pieces"][number];
type Attr = FitData["attr"];

/** The ground the poles and buckets stand on (board units). */
const FLOOR = 172;

/** One thing, true to its value: a pole's height, a bucket's size, or how far a sack pulls its spring. */
function Thing({ attr, v }: { attr: Attr; v: number }) {
  if (attr === "length") {
    const h = 8 + v * 10;
    return (
      <>
        <rect x="24" y={FLOOR - h} width="16" height={h} rx="3" fill="#b7791f" stroke="#5f370e" strokeWidth="2.5" />
        <rect x="21" y={FLOOR - h} width="22" height="7" rx="3" fill="#c53030" />
      </>
    );
  }
  if (attr === "capacity") {
    const h = 8 + v * 10;
    const w = 12 + v * 3;
    const l = 32 - w / 2;
    const t = FLOOR - h;
    return (
      <>
        <path d={`M${l} ${t}L${l + w * 0.12} ${FLOOR}H${l + w * 0.88}L${l + w} ${t}Z`} fill="#90cdf4" stroke="#1a365d" strokeWidth="3" strokeLinejoin="round" />
        <path d={`M${l} ${t}Q32 ${t - 6} ${l + w} ${t}`} fill="none" stroke="#1a365d" strokeWidth="2" />
      </>
    );
  }
  const drop = 4 + v * 8.6;
  const coils = Array.from({ length: 8 }, (_, i) => `L${i % 2 === 0 ? 40 : 24} ${8 + (drop * (i + 0.5)) / 8}`).join("");
  return (
    <>
      <path d="M8 6H56" stroke="#2d3748" strokeWidth="6" strokeLinecap="round" />
      <path d={`M32 6${coils}L32 ${8 + drop}`} fill="none" stroke="#4a5568" strokeWidth="2.5" />
      <path d={`M26 ${8 + drop}H38L35 ${12 + drop}Q50 ${18 + drop} 46 ${30 + drop}H18Q14 ${18 + drop} 29 ${12 + drop}Z`} fill="#d6b07a" stroke="#5f370e" strokeWidth="2.5" />
    </>
  );
}

const Picture = ({ attr, v }: { attr: Attr; v: number }) => (
  <svg viewBox="0 0 64 178" aria-hidden="true">
    <Thing attr={attr} v={v} />
  </svg>
);

/** Fit in the Middle: fill the gap(s) of a line that goes in order. Answer: the piece ids from left to right, `,`-joined. */
export function FitMiddleGame({ scene, outcome, onAnswer }: SceneRendererProps<FitData>) {
  useGameStyles("w-fitmiddle", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { attr, places, pieces, words, skin, ui } = scene;
  const gaps = places.flatMap((v, i) => (v === 0 ? [i] : []));
  const [put, setPut] = useState<Record<number, string>>({});
  const [chosen, setChosen] = useState<number | undefined>(undefined);
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number } | undefined>(undefined);
  const start = useRef<{ id: string; x: number; y: number; moved: boolean } | undefined>(undefined);
  const dragged = useRef(false);

  const nameOf = (p: Piece): string => `${words.item} ${pieces.indexOf(p) + 1}: ${words.size} ${p.v}`;

  /** Puts a piece in a gap (taking it out of any other), or back with the loose ones when `at` is undefined. */
  const move = (id: string, at: number | undefined): void => {
    const next: Record<number, string> = {};
    for (const [k, v] of Object.entries(put)) if (v !== id) next[Number(k)] = v;
    if (at !== undefined) next[at] = id;
    setPut(next);
    setChosen(undefined);
    const piece = pieces.find((p) => p.id === id)!;
    announce(`${nameOf(piece)} ${at === undefined ? words.back : words.put}`);
  };

  const tapLoose = (id: string): void => {
    // The chosen gap, else the first empty one; with a single gap, a second piece takes the first one's place.
    const at = chosen ?? gaps.find((g) => put[g] === undefined) ?? (gaps.length === 1 ? gaps[0] : undefined);
    if (at !== undefined) move(id, at);
  };

  const down = (id: string, e: ReactPointerEvent<HTMLButtonElement>): void => {
    dragged.current = false;
    if (locked) return;
    start.current = { id, x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const along = (e: ReactPointerEvent): void => {
    const s = start.current;
    if (!s) return;
    const [dx, dy] = [e.clientX - s.x, e.clientY - s.y];
    if (!s.moved && Math.hypot(dx, dy) < 8) return;
    s.moved = true;
    setDrag({ id: s.id, dx, dy });
  };
  const up = (e: ReactPointerEvent): void => {
    const s = start.current;
    start.current = undefined;
    setDrag(undefined);
    if (!s?.moved) return;
    dragged.current = true;
    // The dragged piece is under the finger, so it must not answer the hit test itself.
    const self = e.currentTarget as HTMLElement;
    self.style.pointerEvents = "none";
    const at = document.elementFromPoint?.(e.clientX, e.clientY)?.closest<HTMLElement>("[data-fit-gap]")?.dataset["fitGap"];
    self.style.pointerEvents = "";
    if (at !== undefined) move(s.id, Number(at));
  };

  const loose = (p: Piece) => (
    <button
      key={p.id}
      type="button"
      className="fm-card"
      aria-label={nameOf(p)}
      disabled={locked}
      style={drag?.id === p.id ? { transform: `translate(${drag.dx}px,${drag.dy}px)`, zIndex: 5 } : undefined}
      onPointerDown={(e) => down(p.id, e)}
      onPointerMove={along}
      onPointerUp={up}
      onPointerCancel={() => {
        start.current = undefined;
        setDrag(undefined);
      }}
      onClick={(e) => {
        // A finished drag is followed by a click, which must not move the piece again (keyboard clicks have detail 0).
        if (dragged.current && e.detail !== 0) {
          dragged.current = false;
          return;
        }
        tapLoose(p.id);
      }}
    >
      <Picture attr={attr} v={p.v} />
    </button>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-fitmiddle">
      <div className="fm-row fm-line" role="group" aria-label={words.line}>
        {places.map((fixed, i) => {
          if (fixed !== 0)
            return (
              <div key={i} className="fm-card" role="img" aria-label={`${words.item}: ${words.size} ${fixed}`}>
                <Picture attr={attr} v={fixed} />
              </div>
            );
          const here = pieces.find((p) => p.id === put[i]);
          return (
            <button
              key={i}
              type="button"
              className={here ? "fm-card fm-filled" : "fm-card fm-gap"}
              data-fit-gap={i}
              disabled={locked}
              aria-pressed={chosen === i}
              aria-label={here ? `${words.back}: ${nameOf(here)}` : `${words.gap} ${i + 1}`}
              onClick={() => (here ? move(here.id, undefined) : setChosen(chosen === i ? undefined : i))}
            >
              {here ? (
                <Picture attr={attr} v={here.v} />
              ) : (
                <svg viewBox="0 0 64 178" aria-hidden="true">
                  <text x="32" y="104" fontSize="40" fontWeight="bold" textAnchor="middle" fill="var(--ink)">
                    ?
                  </text>
                </svg>
              )}
            </button>
          );
        })}
      </div>
      <div className="fm-row fm-tray" role="group" aria-label={words.loose}>
        {pieces.map((p) => (Object.values(put).includes(p.id) ? <div key={p.id} className="fm-card" aria-hidden="true" /> : loose(p)))}
      </div>
      <button type="button" className="fg-go" disabled={locked || gaps.some((g) => put[g] === undefined)} onClick={() => send(gaps.map((g) => put[g]!).join(","))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
