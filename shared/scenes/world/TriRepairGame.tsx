import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { goneSides, judgeRepair } from "../../world-games/trirepair.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TriRepairGame as TriRepairData } from "./types.js";

const CSS = `
.fg--w-trirepair .tr-bench{position:relative;width:min(92vw,360px);aspect-ratio:1;border-radius:20px;border:4px solid var(--c1);background:#f4ead2}
.fg--w-trirepair .tr-bench svg{width:100%;height:100%;display:block}
.fg--w-trirepair .tr-spot{position:absolute;width:48px;height:48px;transform:translate(-50%,-50%);border-radius:50%;border:3px dashed var(--c1);background:#fff;color:var(--ink);font-size:1.3rem;cursor:pointer;padding:0}
.fg--w-trirepair .tr-spot[aria-pressed="true"]{border-style:solid;background:var(--c2)}
.fg--w-trirepair .tr-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem}
.fg--w-trirepair .tr-tool{min-height:56px;padding:.3rem 1rem;border-radius:14px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-weight:800;font-size:1.05rem;cursor:pointer}
.fg--w-trirepair .tr-tool[aria-pressed="true"]{background:var(--c2);box-shadow:inset 0 3px 6px rgba(0,0,0,.25)}
.fg--w-trirepair button:disabled{opacity:.4;cursor:default}
`;

const TINTS = ["#c0392b", "#1f6f8b", "#2e7d32", "#6a3d9a", "#b85c00"];
const NEW_WOOD = "#d9a441";

type Point = [number, number];
interface Repair {
  planks: number[];
  pulled: number | null;
}

const mid = (a: Point, b: Point): Point => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
/** A point `by` further from the middle of the bench. */
const out = (p: Point, by: number): Point => {
  const far = Math.hypot(p[0], p[1]) || 1;
  return [p[0] + (p[0] / far) * by, p[1] + (p[1] / far) * by];
};
const place = ([x, y]: Point) => ({ left: `${((x + 150) / 300) * 100}%`, top: `${((y + 150) / 300) * 100}%` });

/** The way one side is drawn: straight, broken in its middle, or bowed. */
function sidePath(a: Point, b: Point, state: "ok" | "gap" | "curve", bend: number, gap: number): string {
  if (state === "curve") {
    // The control point sits twice as far as the curve reaches.
    const c = out(mid(a, b), 2 * bend);
    return `M${a[0]},${a[1]}Q${c[0]},${c[1]} ${b[0]},${b[1]}`;
  }
  if (state === "gap") {
    const t = 0.5 - gap / 2 / Math.hypot(b[0] - a[0], b[1] - a[1]);
    return `M${a[0]},${a[1]}L${a[0] + (b[0] - a[0]) * t},${a[1] + (b[1] - a[1]) * t}M${b[0] + (a[0] - b[0]) * t},${b[1] + (a[1] - b[1]) * t}L${b[0]},${b[1]}`;
  }
  return `M${a[0]},${a[1]}L${b[0]},${b[1]}`;
}

/** Triangle Repair Shop: lay planks and pull a nail until the frame is a triangle, or leave a good one alone. */
export function TriRepairGame({ scene, outcome, onAnswer }: SceneRendererProps<TriRepairData>) {
  useGameStyles("w-trirepair", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [tool, setTool] = useState<"plank" | "pliers">("plank");
  const [repair, setRepair] = useState<Repair>({ planks: [], pulled: null });
  const [past, setPast] = useState<Repair[]>([]);
  const { corners, sides, bend, gap, tint, words, skin, ui } = scene;

  const n = corners.length;
  const gone = goneSides(n, repair.pulled);
  const colour = TINTS[tint] ?? TINTS[0]!;

  const change = (next: Repair, said: string): void => {
    setPast([...past, repair]);
    setRepair(next);
    announce(said);
  };
  const plank = (i: number): void => {
    const on = repair.planks.includes(i);
    change({ ...repair, planks: on ? repair.planks.filter((p) => p !== i) : [...repair.planks, i] }, on ? words.back : words.planked);
  };
  const pull = (i: number): void => {
    if (repair.pulled === i) change({ ...repair, pulled: null }, words.back);
    else change({ planks: repair.planks.filter((p) => !goneSides(n, i).includes(p)), pulled: i }, words.pulled);
  };
  const undo = (): void => {
    const last = past[past.length - 1];
    if (!last) return;
    setRepair(last);
    setPast(past.slice(0, -1));
    announce(words.back);
  };

  const at = (i: number): Point => corners[i % n]!;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-trirepair">
      <div className="tr-bench">
        <svg viewBox="-150 -150 300 300" role="img" aria-label={words.drawing}>
          <g fill="none" strokeWidth="10" strokeLinecap="round">
            {sides.map((state, i) => {
              if (gone.includes(i)) return null;
              const fixed = repair.planks.includes(i);
              return <path key={i} d={sidePath(at(i), at(i + 1), fixed ? "ok" : state, bend[i] ?? 0, gap)} stroke={fixed ? NEW_WOOD : colour} />;
            })}
            {repair.pulled !== null && <path d={sidePath(at(repair.pulled + n - 1), at(repair.pulled + 1), "ok", 0, 0)} stroke={NEW_WOOD} />}
          </g>
          {corners.map(([x, y], i) => (repair.pulled === i ? null : <circle key={i} cx={x} cy={y} r="8" fill="#fff" stroke="#23384a" strokeWidth="4" />))}
        </svg>
        {tool === "plank"
          ? sides.map((_, i) =>
              gone.includes(i) ? null : (
                <button
                  key={`s${i}`}
                  type="button"
                  className="tr-spot"
                  style={place(out(mid(at(i), at(i + 1)), 44))}
                  aria-label={`${words.side} ${i + 1}`}
                  aria-pressed={repair.planks.includes(i)}
                  disabled={locked}
                  onClick={() => plank(i)}
                >
                  <span aria-hidden="true">🪵</span>
                </button>
              ),
            )
          : corners.map((c, i) => (
              <button
                key={`c${i}`}
                type="button"
                className="tr-spot"
                style={place(out(c, 24))}
                aria-label={`${words.corner} ${i + 1}`}
                aria-pressed={repair.pulled === i}
                disabled={locked || (repair.pulled !== null && repair.pulled !== i)}
                onClick={() => pull(i)}
              >
                <span aria-hidden="true">🔩</span>
              </button>
            ))}
      </div>
      <div className="tr-row" role="group" aria-label={words.tools}>
        <button type="button" className="tr-tool" aria-pressed={tool === "plank"} disabled={locked} onClick={() => setTool("plank")}>
          <span aria-hidden="true">🪵 </span>
          {words.plank}
        </button>
        <button type="button" className="tr-tool" aria-pressed={tool === "pliers"} disabled={locked} onClick={() => setTool("pliers")}>
          <span aria-hidden="true">🔩 </span>
          {words.pliers}
        </button>
        <button type="button" className="tr-tool" disabled={locked || past.length === 0} onClick={undo}>
          {ui["undo"]}
        </button>
      </div>
      <button type="button" className="fg-go" disabled={locked} onClick={() => send(judgeRepair(scene, repair.planks, repair.pulled))}>
        {words.done}
      </button>
      {region}
    </GameShell>
  );
}
