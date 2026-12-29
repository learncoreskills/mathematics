import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { badgeName, judgeCabin } from "../../world-games/carrollcabin.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CabinAxis, CabinBadge, CarrollCabinGame as CabinData } from "./types.js";

const CSS = `
.fg--w-carrollcabin .cc-table{display:grid;grid-template-columns:minmax(72px,.55fr) 1fr 1fr;gap:4px;width:min(96vw,600px);padding:6px;border-radius:16px;background:var(--c1)}
.fg--w-carrollcabin .cc-head{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.2rem;padding:.3rem;border-radius:10px;background:#fff;color:var(--ink);font-weight:900;text-align:center}
.fg--w-carrollcabin .cc-corner{border-radius:10px;background:color-mix(in srgb,var(--c2) 45%,white)}
.fg--w-carrollcabin .cc-box{display:flex;flex-direction:column;align-items:center;gap:.3rem;padding:.3rem;min-height:130px;border-radius:10px;background:#fff}
.fg--w-carrollcabin .cc-row{display:flex;flex-wrap:wrap;gap:.2rem;justify-content:center;align-items:center;flex:1}
.fg--w-carrollcabin .cc-badge{display:grid;place-items:center;min-width:56px;min-height:56px;padding:2px;border:3px solid transparent;border-radius:14px;background:transparent;cursor:grab}
.fg--w-carrollcabin .cc-badge[aria-pressed="true"]{border-color:var(--ink);background:color-mix(in srgb,var(--c2) 45%,white)}
.fg--w-carrollcabin .cc-shelf{display:flex;flex-wrap:wrap;gap:.4rem;justify-content:center;align-items:center;width:min(96vw,600px);min-height:72px;border-bottom:8px solid var(--c1);border-radius:6px}
.fg--w-carrollcabin .cc-btn{min-height:48px;min-width:48px;padding:.3rem .8rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-carrollcabin .cc-put{width:100%;border-style:dashed}
.fg--w-carrollcabin .cc-bar{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center}
.fg--w-carrollcabin .cc-btn:disabled,.fg--w-carrollcabin .cc-badge:disabled{opacity:.55;cursor:default}
`;

const PAINT: Record<string, string> = { red: "#d62828", blue: "#1d6fd8", yellow: "#ffc933" };

const OUTLINES: Record<string, string> = {
  round: "M20 3C30 3 37 10 37 20S30 37 20 37S3 30 3 20S10 3 20 3Z",
  square: "M5 5H35V35H5Z",
  star: "M20 1L26 14L39 15L29 25L32 39L20 32L8 39L11 25L1 15L14 14Z",
};

function Badge({ b }: { b: CabinBadge }) {
  const width = b.size === "small" ? 32 : 52;
  const clip = `cc-clip-${b.id}`;
  return (
    <svg width={width} height={width} viewBox="0 0 40 40" aria-hidden="true">
      <path d={OUTLINES[b.shape]} fill={PAINT[b.colour]} />
      {b.stripes === "striped" ? (
        <>
          <clipPath id={clip}>
            <path d={OUTLINES[b.shape]} />
          </clipPath>
          <path d="M-4 16L16 -4M-4 30L30 -4M4 36L36 4M10 44L44 10M24 44L44 24" clipPath={`url(#${clip})`} stroke="#fff" strokeWidth="5" />
        </>
      ) : null}
      <path d={OUTLINES[b.shape]} fill="none" stroke="#222" strokeWidth="2" />
    </svg>
  );
}

/** The heading's picture: paint, an outline, stripes or two sizes; crossed out for "not". */
function HeadPicture({ axis, not }: { axis: CabinAxis; not: boolean }) {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
      {axis.trait === "colour" ? <path d="M6 20Q4 6 18 7Q34 2 35 17Q40 34 22 33Q7 38 6 20Z" fill={PAINT[axis.value]} stroke="#222" strokeWidth="2" /> : null}
      {axis.trait === "shape" ? <path d={OUTLINES[axis.value]} fill="none" stroke="#222" strokeWidth="3" /> : null}
      {axis.trait === "stripes" ? (
        <>
          <circle cx="20" cy="20" r="17" fill="none" stroke="#222" strokeWidth="2" />
          <path d="M5 26L26 5M9 33L33 9M15 36L36 15" stroke="#222" strokeWidth="3" />
        </>
      ) : null}
      {axis.trait === "size" ? (
        <>
          <circle cx="15" cy="20" r="14" fill="#222" />
          <circle cx="34" cy="28" r="5" fill="none" stroke="#222" strokeWidth="2" />
        </>
      ) : null}
      {not ? (
        <>
          <path d="M3 3L37 37M37 3L3 37" stroke="#fff" strokeWidth="8" />
          <path d="M3 3L37 37M37 3L3 37" stroke="#222" strokeWidth="4" />
        </>
      ) : null}
    </svg>
  );
}

/** Carroll Cabin: put every badge in the box that fits the side word and the top word. */
export function CarrollCabinGame({ scene, outcome, onAnswer }: SceneRendererProps<CabinData>) {
  useGameStyles("w-carrollcabin", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { down, across, badges, sized, words, skin, ui } = scene;
  const [held, setHeld] = useState("");
  const [moves, setMoves] = useState<Record<string, string>[]>([]);
  const start = Object.fromEntries(badges.flatMap((b) => (b.start === undefined ? [] : [[b.id, b.start]])));
  const placed: Record<string, string> = moves.at(-1) ?? start;
  const order = (a: CabinAxis): ("y" | "n")[] => (a.yesFirst ? ["y", "n"] : ["n", "y"]);
  const text = (a: CabinAxis, v: string): string => (v === "y" ? a.yes : a.no);

  /** Move a badge to a box; an empty box name puts it back on the shelf. */
  const move = (id: string, cell: string, said: string) => {
    if (locked || !badges.some((b) => b.id === id) || (placed[id] ?? "") === cell) return;
    const next = { ...placed };
    if (cell === "") delete next[id];
    else next[id] = cell;
    setMoves([...moves, next]);
    setHeld("");
    announce(said);
  };

  const badge = (b: CabinBadge) => (
    <button
      key={b.id}
      type="button"
      className="cc-badge"
      draggable={!locked}
      disabled={locked}
      aria-label={badgeName(words, b, sized)}
      aria-pressed={held === b.id}
      onDragStart={(e) => e.dataTransfer.setData("text/plain", b.id)}
      onClick={() => setHeld(held === b.id ? "" : b.id)}
    >
      <Badge b={b} />
    </button>
  );

  const head = (a: CabinAxis, v: "y" | "n") => (
    <div className="cc-head">
      <HeadPicture axis={a} not={v === "n"} />
      <span>{text(a, v)}</span>
    </div>
  );

  const box = (row: "y" | "n", col: "y" | "n") => {
    const cell = `${row}${col}`;
    const name = `${text(down, row)}, ${text(across, col)}`;
    const put = `${words["put"]}: ${name}`;
    return (
      <section
        key={cell}
        className="cc-box"
        aria-label={name}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          move(e.dataTransfer.getData("text/plain"), cell, put);
        }}
      >
        <div className="cc-row">{badges.filter((b) => placed[b.id] === cell).map(badge)}</div>
        <button type="button" className="cc-btn cc-put" disabled={locked || held === ""} aria-label={put} onClick={() => move(held, cell, put)}>
          ⬇
        </button>
      </section>
    );
  };

  const waiting = badges.filter((b) => placed[b.id] === undefined);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-carrollcabin">
      <div className="cc-table" role="group" aria-label={words["table"]}>
        <div className="cc-corner" />
        {order(across).map((col) => (
          <div key={col} style={{ display: "contents" }}>
            {head(across, col)}
          </div>
        ))}
        {order(down).map((row) => (
          <div key={row} style={{ display: "contents" }}>
            {head(down, row)}
            {order(across).map((col) => box(row, col))}
          </div>
        ))}
      </div>
      <div className="cc-shelf" role="group" aria-label={words["shelf"]}>
        {waiting.map(badge)}
      </div>
      <div className="cc-bar">
        <button type="button" className="cc-btn" disabled={locked || held === "" || placed[held] === undefined} onClick={() => move(held, "", words["back"]!)}>
          {words["back"]}
        </button>
        <button
          type="button"
          className="cc-btn"
          disabled={locked || moves.length === 0}
          onClick={() => {
            setMoves(moves.slice(0, -1));
            setHeld("");
          }}
        >
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || waiting.length > 0} onClick={() => send(judgeCabin(badges, down, across, placed))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
