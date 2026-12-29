import { useRef, useState, type CSSProperties, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { SAY_MAX, dealAnswer, type BoxLook } from "../../../fractopia-games/toyDeal.js";
import { GameShell, useGameStyles, useSubmit } from "./GameShell.js";
import type { ToyDealGame as Data } from "./types.js";

const CSS = `
.fg--toy-deal .td-pile{display:flex;flex-wrap:wrap;gap:.25rem;justify-content:center;align-items:center;min-height:56px;width:100%;font-size:1.9rem;line-height:1}
.fg--toy-deal .td-next{display:inline-flex;align-items:center;justify-content:center;width:56px;height:56px;border:3px solid var(--c1);border-radius:16px;background:#fff;cursor:grab;touch-action:none;position:relative;z-index:5;user-select:none}
.fg--toy-deal .td-tip{min-height:2.6em;margin:0;text-align:center;font-weight:800}
.fg--toy-deal .td-boxes{display:grid;grid-template-columns:1fr 1fr;gap:.8rem;width:100%}
.fg--toy-deal .td-box{display:flex;flex-direction:column;align-items:center;gap:.3rem;min-width:0;padding:.4rem;border:5px solid #a86b32;border-radius:18px;background:#f2d3a4;font:inherit;color:var(--ink);cursor:pointer}
.fg--toy-deal .td-box:disabled{cursor:default}
.fg--toy-deal .td-mark{font-size:1.8rem;line-height:1}
.fg--toy-deal .td-in{display:block;position:relative;width:100%;height:136px;border-radius:12px;background:#fff8ea;overflow:hidden;font-size:1.7rem;line-height:1}
.fg--toy-deal .td-in--spots{display:grid;grid-template-columns:repeat(2,44px);grid-template-rows:repeat(3,42px);justify-content:center;align-content:center;gap:2px}
.fg--toy-deal .td-spot{display:flex;align-items:center;justify-content:center;border:2px dashed #c9a36b;border-radius:50%}
.fg--toy-deal .td-toy{position:absolute;animation:fg-pop .3s ease both}
.fg--toy-deal .td-lid{display:flex;align-items:center;justify-content:center;width:100%;height:100%;background:repeating-linear-gradient(45deg,#c98f52 0 14px,#b97d40 14px 28px);font-size:2.4rem;animation:td-plop .3s ease}
.fg--toy-deal .td-say{margin:0;font-weight:800;font-size:1.25rem;text-align:center}
.fg--toy-deal .td-blank{display:inline-block;min-width:2.2em;border-bottom:4px solid var(--ink)}
.fg--toy-deal .td-nums{display:grid;grid-template-columns:repeat(5,minmax(48px,60px));gap:.4rem;justify-content:center}
.fg--toy-deal .td-btn{min-width:48px;min-height:48px;padding:.2rem .8rem;border:3px solid var(--ink);border-radius:999px;background:#fff;color:var(--ink);font:inherit;font-weight:800;cursor:pointer}
.fg--toy-deal .td-btn[aria-pressed="true"]{background:var(--ink);color:#fff}
.fg--toy-deal .td-btn:disabled{opacity:.45;cursor:default}
@keyframes td-plop{40%{transform:translateY(6px) scale(.95)}}
`;

const MARKS = ["⭐", "❤️"] as const;

/** A heaped toy's place: four across and three down, nudged so it looks tipped in. */
const heapStyle = (place: number): CSSProperties => ({
  left: `${3 + (place % 4) * 23 + ((place * 7) % 5)}%`,
  top: `${6 + Math.floor(place / 4) * 40 + ((place * 11) % 9)}px`,
  rotate: `${((place * 47) % 40) - 20}deg`,
});

function Inside({ look, count, toy, places }: { look: BoxLook; count: number; toy: string; places: number[] }) {
  if (look === "spots") {
    return (
      <span className="td-in td-in--spots" aria-hidden="true">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="td-spot">
            {i < count ? toy : ""}
          </span>
        ))}
      </span>
    );
  }
  return (
    <span className="td-in" aria-hidden="true">
      {places.slice(0, count).map((place) => (
        <span key={place} className="td-toy" style={heapStyle(place)}>
          {toy}
        </span>
      ))}
    </span>
  );
}

/** Toy Box Deal: put the toys one by one into two boxes (tap a box, or drag the toy), then say what half is. */
export function ToyDealGame({ scene, outcome, onAnswer }: SceneRendererProps<Data>) {
  useGameStyles("toy-deal", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { skin, ui, total, toy, look, places } = scene;
  /** The box (0 star, 1 heart) each dealt toy went into, in order. */
  const [dealt, setDealt] = useState<number[]>([]);
  const [said, setSaid] = useState<number | null>(null);
  const [drag, setDrag] = useState<{ x: number; y: number; dx: number; dy: number } | null>(null);
  const boxes = useRef<HTMLDivElement>(null);
  const left = total - dealt.length;
  const done = left === 0;
  const counts = [dealt.filter((b) => b === 0).length, dealt.filter((b) => b === 1).length] as const;
  const names = [ui["tdStar"] ?? "", ui["tdHeart"] ?? ""];
  // Shut lids open once the answer is in, so the child can see what each box got.
  const shut = look === "shut" && outcome === "pending";

  const put = (box: number) => {
    if (locked || done) return;
    setDealt([...dealt, box]);
    announce(`${ui["tdIn"]} ${names[box]}.${left === 1 ? ` ${ui["tdAllIn"]}` : ""}`);
  };

  const takeBack = () => {
    const last = dealt[dealt.length - 1];
    if (locked || last === undefined) return;
    setSaid(null);
    setDealt(dealt.slice(0, -1));
    announce(`${ui["tdOut"]} ${names[last]}.`);
  };

  const up = (e: PointerEvent<HTMLSpanElement>) => {
    if (drag === null) return;
    setDrag(null);
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 10) return;
    // The dragged toy ignores the pointer, so the box under the finger is found.
    e.currentTarget.style.pointerEvents = "none";
    const target = document.elementFromPoint?.(e.clientX, e.clientY)?.closest<HTMLElement>("[data-toy-box]");
    e.currentTarget.style.pointerEvents = "";
    if (target != null && boxes.current?.contains(target)) put(Number(target.dataset["toyBox"]));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="toy-deal">
      <div className="td-pile" role="img" aria-label={`${ui["tdLeft"]} ${left}`}>
        {Array.from({ length: left }, (_, i) =>
          i === 0 ? (
            <span
              key={`next-${dealt.length}`}
              className="td-next"
              style={drag !== null ? { transform: `translate(${drag.dx}px,${drag.dy}px)` } : undefined}
              onPointerDown={(e) => {
                if (locked) return;
                e.currentTarget.setPointerCapture?.(e.pointerId);
                setDrag({ x: e.clientX, y: e.clientY, dx: 0, dy: 0 });
              }}
              onPointerMove={(e) => {
                if (drag !== null) setDrag({ ...drag, dx: e.clientX - drag.x, dy: e.clientY - drag.y });
              }}
              onPointerUp={up}
              onPointerCancel={() => setDrag(null)}
            >
              {toy}
            </span>
          ) : (
            <span key={i}>{toy}</span>
          ),
        )}
      </div>
      <p className="td-tip">{done ? ui["tdAllIn"] : ui["tdPut"]}</p>
      <div className="td-boxes" ref={boxes}>
        {MARKS.map((mark, box) => (
          <button key={mark} type="button" className="td-box" data-toy-box={box} aria-label={`${ui["tdPutIn"]} ${names[box]}`} disabled={locked || done} onClick={() => put(box)}>
            <span className="td-mark" aria-hidden="true">
              {mark}
            </span>
            {shut ? (
              <span className="td-in" aria-hidden="true">
                <span key={counts[box]} className="td-lid">
                  {mark}
                </span>
              </span>
            ) : (
              <Inside look={look} count={counts[box]!} toy={toy} places={places[box]!} />
            )}
          </button>
        ))}
      </div>
      <button type="button" className="td-btn" disabled={locked || dealt.length === 0} onClick={takeBack}>
        {ui["tdTakeBack"]}
      </button>
      <p className="td-say">
        {ui["tdHalfOf"]} {total} {ui["tdIs"]} <span className="td-blank">{said ?? ""}</span>
      </p>
      <div className="td-nums" role="group" aria-label={ui["tdNumbers"]}>
        {Array.from({ length: SAY_MAX }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" className="td-btn" aria-pressed={said === n} disabled={locked || !done} onClick={() => setSaid(n)}>
            {n}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="fg-go"
        disabled={locked || !done || said === null}
        onClick={() => {
          if (said !== null) send(dealAnswer(counts[0], counts[1], said));
        }}
      >
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
