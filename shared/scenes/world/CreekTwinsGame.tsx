import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CreekTwinsGame as CreekTwinsData } from "./types.js";

const CSS = `
.fg--w-creektwins .ct-how{margin:0;font-size:1.4rem;font-weight:800;text-align:center}
.fg--w-creektwins .ct-board{display:grid;grid-template-columns:72px minmax(44px,120px) auto;justify-content:center;align-items:stretch;padding:.5rem;border-radius:28px;background:#bfe3f5;user-select:none}
.fg--w-creektwins .ct-col{display:grid;grid-auto-rows:1fr}
.fg--w-creektwins .ct-cell{display:flex;align-items:center;justify-content:center;padding:4px 0}
.fg--w-creektwins .ct-lines{width:100%;height:100%;overflow:visible}
.fg--w-creektwins button.ct-end{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border:4px solid var(--c1);color:var(--ink);cursor:pointer;touch-action:none;margin:0}
.fg--w-creektwins button.ct-pad{width:68px;height:68px;border-radius:50%;background:#c9efb4;font-size:1.9rem;font-weight:900}
.fg--w-creektwins button.ct-pond{min-width:116px;min-height:72px;padding:5px 8px;border-radius:26px;background:#e8f7ff}
.fg--w-creektwins button.ct-end[aria-pressed="true"]{background:#ffe27a;border-style:double;border-width:7px;box-shadow:0 0 0 3px #7a4b00}
.fg--w-creektwins button.ct-end:disabled{cursor:default}
.fg--w-creektwins .ct-loose{display:grid;grid-template-columns:repeat(4,23px);grid-template-rows:repeat(3,21px)}
.fg--w-creektwins .ct-frame{display:grid;grid-template-columns:repeat(5,18px);gap:1px;padding:2px;background:#57708a;border-radius:5px}
.fg--w-creektwins .ct-box{display:flex;align-items:center;justify-content:center;width:18px;height:18px;background:#fff}
.fg--w-creektwins .ct-fish{display:flex;align-items:center;justify-content:center;font-size:15px;line-height:1}
`;

/** One colour and dash per line, so lines that cross stay easy to follow. */
const LOOKS = [
  { colour: "#c0392b", dash: undefined },
  { colour: "#1d4e89", dash: "10 5" },
  { colour: "#1e7a3c", dash: "3 4" },
  { colour: "#7d3c98", dash: "14 4 3 4" },
  { colour: "#8a5300", dash: "7 7" },
];
const TEN = Array.from({ length: 10 }, (_, i) => i);
const TWELVE = Array.from({ length: 12 }, (_, i) => i);

type Side = "number" | "pond";
interface End {
  side: Side;
  at: number;
}

const Fish = () => <span className="ct-fish">🐟</span>;

function Water({ layout, n, spots }: { layout: "loose" | "frame"; n: number; spots: number[] }) {
  if (layout === "loose") {
    return (
      <span className="ct-loose" aria-hidden="true">
        {TWELVE.map((cell) => (
          <span key={cell} className="ct-fish">
            {spots.includes(cell) ? "🐟" : null}
          </span>
        ))}
      </span>
    );
  }
  return (
    <>
      {(n > 10 ? [10, n - 10] : [n]).map((held, f) => (
        <span key={f} className="ct-frame" aria-hidden="true">
          {TEN.map((cell) => (
            <span key={cell} className="ct-box">
              {cell < held ? <Fish /> : null}
            </span>
          ))}
        </span>
      ))}
    </>
  );
}

/** Numeral Twins: draw a line from each number to the pond with that many fish. */
export function CreekTwinsGame({ scene, outcome, onAnswer }: SceneRendererProps<CreekTwinsData>) {
  useGameStyles("w-creektwins", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { layout, numbers, ponds, words, skin, ui } = scene;
  /** For each number (by place), the place of its pond. */
  const [lines, setLines] = useState<Record<number, number>>({});
  const [held, setHeld] = useState<End | null>(null);
  const dragFrom = useRef<End | null>(null);
  const dragged = useRef(false);
  const need = Math.min(numbers.length, ponds.length);

  const numberOfPond = (pond: number): number | undefined => {
    const found = Object.entries(lines).find(([, p]) => p === pond);
    return found === undefined ? undefined : Number(found[0]);
  };

  const join = (a: End, b: End) => {
    const number = a.side === "number" ? a.at : b.at;
    const pond = a.side === "pond" ? a.at : b.at;
    const next = Object.fromEntries(Object.entries(lines).filter(([k, p]) => Number(k) !== number && p !== pond));
    setLines({ ...next, [number]: pond });
    setHeld(null);
    announce(`${words.pad} ${String(numbers[number])}, ${words.joined} ${words.pond} ${String(pond + 1)}`);
  };

  const tap = (end: End) => {
    if (held !== null && held.side !== end.side) {
      join(held, end);
      return;
    }
    if (held !== null && held.at === end.at) {
      setHeld(null);
      return;
    }
    // Picking up a card that already has a line takes the line away.
    const number = end.side === "number" ? end.at : numberOfPond(end.at);
    if (number !== undefined) setLines(Object.fromEntries(Object.entries(lines).filter(([k]) => Number(k) !== number)));
    setHeld(end);
  };

  const release = (event: PointerEvent) => {
    const from = dragFrom.current;
    dragFrom.current = null;
    if (from === null || locked) return;
    const under = document.elementFromPoint?.(event.clientX, event.clientY)?.closest<HTMLElement>("[data-side]");
    if (!under) return;
    const side = under.dataset["side"] as Side;
    if (side === from.side) return;
    dragged.current = true;
    join(from, { side, at: Number(under.dataset["at"]) });
  };

  const endProps = (end: End) => ({
    type: "button" as const,
    "data-side": end.side,
    "data-at": end.at,
    "aria-pressed": held?.side === end.side && held.at === end.at,
    disabled: locked,
    onPointerDown: () => {
      dragFrom.current = end;
      dragged.current = false;
    },
    onPointerUp: release,
    onClick: () => {
      // A drag has already drawn its line; the click that may follow it is not a tap.
      if (dragged.current) dragged.current = false;
      else tap(end);
    },
  });

  const y = (at: number, of: number) => ((at + 0.5) / of) * 100;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-creektwins">
      <p className="ct-how" aria-hidden="true">
        👆 🔢 ➖ 🐟 👆
      </p>
      <div className="ct-board">
        <div className="ct-col" role="group" aria-label={words.numbers}>
          {numbers.map((n, i) => {
            const pond = lines[i];
            return (
              <div key={i} className="ct-cell">
                <button
                  {...endProps({ side: "number", at: i })}
                  className="ct-end ct-pad"
                  style={pond === undefined ? undefined : { borderColor: LOOKS[i]!.colour }}
                  aria-label={pond === undefined ? `${words.pad} ${String(n)}` : `${words.pad} ${String(n)}, ${words.joined} ${words.pond} ${String(pond + 1)}`}
                >
                  <span aria-hidden="true">{n}</span>
                </button>
              </div>
            );
          })}
        </div>
        <svg className="ct-lines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          {Object.entries(lines).map(([k, pond]) => {
            const i = Number(k);
            return (
              <line key={k} x1={0} y1={y(i, numbers.length)} x2={100} y2={y(pond, ponds.length)} stroke={LOOKS[i]!.colour} strokeWidth={5} strokeDasharray={LOOKS[i]!.dash} vectorEffect="non-scaling-stroke" />
            );
          })}
        </svg>
        <div className="ct-col" role="group" aria-label={words.ponds}>
          {ponds.map((p, j) => {
            const number = numberOfPond(j);
            const name = `${words.pond} ${String(j + 1)}, ${words.fish}: ${String(p.n)}`;
            return (
              <div key={j} className="ct-cell">
                <button
                  {...endProps({ side: "pond", at: j })}
                  className="ct-end ct-pond"
                  style={number === undefined ? undefined : { borderColor: LOOKS[number]!.colour }}
                  aria-label={number === undefined ? name : `${name}, ${words.joined} ${words.pad} ${String(numbers[number])}`}
                >
                  <Water layout={layout} n={p.n} spots={p.spots} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
      <button
        type="button"
        className="fg-go"
        disabled={locked || Object.keys(lines).length < need}
        onClick={() =>
          send(
            Object.entries(lines)
              .map(([k, pond]) => [numbers[Number(k)]!, ponds[pond]!.n] as const)
              .sort((a, b) => a[0] - b[0])
              .map(([a, b]) => `${String(a)}-${String(b)}`)
              .join("+"),
          )
        }
      >
        {words.check}
      </button>
      {region}
    </GameShell>
  );
}
