import { useState, type ReactNode } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ShoePairsGame as ShoePairsData } from "./types.js";

const CSS = `
.fg--w-shoepairs .sp-shelf{display:flex;flex-wrap:wrap;justify-content:center;align-content:flex-start;gap:.6rem;width:min(96vw,640px);min-height:96px;align-self:center;padding:.6rem;border-radius:12px;border:5px solid #8a5a2b;background:repeating-linear-gradient(0deg,#fff8e7 0 76px,#c9955a 76px 84px)}
.fg--w-shoepairs button{min-width:52px;min-height:52px;border-radius:12px;font:inherit;font-weight:800;color:var(--ink);background:#fff;border:3px solid #8a5a2b;cursor:pointer}
.fg--w-shoepairs button.sp-thing{width:76px;height:72px;padding:2px;font-size:2.6rem;line-height:1;touch-action:manipulation}
.fg--w-shoepairs button[aria-pressed="true"]{background:var(--c2);border-color:var(--c1);outline:3px solid var(--c1)}
.fg--w-shoepairs .sp-boxes{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;min-height:72px;margin:0}
.fg--w-shoepairs button.sp-box{display:flex;align-items:center;gap:.25rem;padding:.25rem .5rem;font-size:2.2rem;border-width:6px;background:#f6e3c2}
.fg--w-shoepairs .sp-empty{margin:auto;font-weight:800;color:var(--ink)}
.fg--w-shoepairs .sp-count{display:flex;flex-wrap:wrap;justify-content:center;gap:.4rem;margin:0}
.fg--w-shoepairs .sp-count p{width:100%;margin:0;text-align:center;font-weight:800;color:var(--ink)}
.fg--w-shoepairs button.fg-go{background:var(--c1);color:#fff}
.fg--w-shoepairs button:disabled{cursor:default;opacity:.5}
.fg--w-shoepairs button.sp-thing:disabled,.fg--w-shoepairs button.sp-box:disabled{opacity:1}
`;

type Thing = ShoePairsData["things"][number];

const FILL = { red: "#e0453a", blue: "#2f74d0", yellow: "#f4c430", green: "#2e9e5b" } as const;
const SHAPE = {
  boot: "M14 4h22v26l20 8q6 3 5 14H14z",
  slipper: "M4 40q2-10 14-9l12 6q8-14 22-8 10 6 8 23H6z",
  sneaker: "M4 22l14-4 12 12 22 6q10 4 8 16H4z",
  sandal: "M7 37h50q5 0 5 8t-5 8H7q-5 0-5-8t5-8z",
} as const;

/** What tells the kinds apart besides the outline: boot cuff, slipper opening, laces, sandal straps. */
const DETAIL = {
  boot: "M14 11h22",
  slipper: "M18 31q6 8 12 6",
  sneaker: "M24 24l-6 8M31 30l-6 8",
  sandal: "M12 37q10-30 22 0M36 37q8-22 18 0",
} as const;

const line = { fill: "none", stroke: "#222", strokeWidth: 3, strokeLinecap: "round" } as const;
const solid = (fill: string) => ({ fill, stroke: "#222", strokeWidth: 2.5, strokeLinejoin: "round" }) as const;

/** The shop's things that go together, drawn so each has one partner: only one shoe has empty lace holes, and so on. */
const DRAWN: Record<string, ReactNode> = {
  unlaced: (
    <>
      <path d={SHAPE.sneaker} {...solid("#fff")} />
      <path d="M5 55h56" stroke="#222" strokeWidth="5" />
      {[[22, 25], [27, 30], [32, 34], [30, 23], [36, 28], [42, 32]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2" fill="#222" />)}
    </>
  ),
  lace: (
    <>
      <path d="M8 46C8 20 30 52 32 30S50 8 56 16" fill="none" stroke="#d9480f" strokeWidth="4" strokeLinecap="round" />
      <path d="M8 46v8M56 16l5 5" stroke="#222" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
  dress: (
    <>
      <path d="M6 26q10 8 22 2l12 8q20 2 20 14H6z" {...solid("#222")} />
      <path d="M40 40q10 1 14 6" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d="M6 54h14M26 53h34" stroke="#222" strokeWidth="5" />
    </>
  ),
  polish: (
    <>
      <path d="M4 36h30v14q-15 8-30 0z" {...solid("#c9ced6")} />
      <ellipse cx="19" cy="36" rx="15" ry="6" {...solid("#222")} />
      <path d="M36 12h24v10H36z" {...solid("#a86b32")} />
      <path d="M39 22v10M45 22v10M51 22v10M57 22v10" {...line} />
    </>
  ),
  // A roller skate with its back wheel on and a bare axle in front.
  skate: (
    <>
      <path d="M12 4h20v20l20 8q7 4 5 12H12z" {...solid("#fff")} />
      <path d="M24 12l10 4M24 20l10 4M34 27l8 6" {...line} />
      <path d="M12 44h45M20 44v5M48 44v7" {...line} />
      <circle cx="20" cy="51" r="8" {...solid("#f4c430")} />
      <circle cx="48" cy="51" r="2" fill="#222" />
    </>
  ),
  wheel: (
    <>
      <circle cx="32" cy="30" r="18" {...solid("#f4c430")} />
      <circle cx="32" cy="30" r="5" {...solid("#fff")} />
    </>
  ),
  // A sandal whose ankle strap hangs open, with no buckle on it.
  strap: (
    <>
      <path d="M4 44h54q4 0 4 5t-4 5H4z" {...solid("#a86b32")} />
      <path d="M14 44q10-22 24 0" fill="none" stroke="#a86b32" strokeWidth="6" />
      <path d="M10 44V22h22l10 10" fill="none" stroke="#a86b32" strokeWidth="6" strokeLinejoin="round" />
    </>
  ),
  buckle: (
    <>
      <rect x="14" y="14" width="36" height="32" rx="7" fill="none" stroke="#222" strokeWidth="10" />
      <rect x="14" y="14" width="36" height="32" rx="7" fill="none" stroke="#f4c430" strokeWidth="5" />
      <path d="M16 30h30" {...line} strokeWidth="5" />
    </>
  ),
};

/** A drawn shoe (each colour also has its own mark, so colour is never the only clue), a drawn thing, or a picture. */
function Art({ thing }: { thing: Thing }) {
  const { kind, colour } = thing;
  const drawn = DRAWN[thing.art ?? ""];
  if (drawn === undefined && (kind === undefined || colour === undefined)) return <span aria-hidden="true">{thing.art}</span>;
  if (kind === undefined || colour === undefined) {
    return (
      <svg viewBox="0 0 64 60" width="60" height="56" aria-hidden="true" focusable="false">
        {drawn}
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 60" width="60" height="56" aria-hidden="true" focusable="false">
      <path d={SHAPE[kind]} fill={FILL[colour]} stroke="#222" strokeWidth="2.5" strokeLinejoin="round" />
      <path d={DETAIL[kind]} fill="none" stroke="#222" strokeWidth={kind === "sandal" ? 5 : 3} />
      {colour === "red" && [20, 32, 44].map((x) => <circle key={x} cx={x} cy="45" r="3" fill="#fff" />)}
      {colour === "blue" && <path d="M20 50l6-10M32 50l6-10M44 50l6-10" stroke="#fff" strokeWidth="3.5" />}
      {colour === "yellow" && <path d="M30 37l2.5 5.5 6 .5-4.5 4 1.5 6-5.5-3-5.5 3 1.5-6-4.5-4 6-.5z" fill="#222" />}
      <path d={kind === "boot" ? "M14 55h47" : "M5 55h56"} stroke="#222" strokeWidth="5" />
    </svg>
  );
}

/** Shoe Shop Pairs: put each thing with its partner in a box or on the counter (tap two, or drag one onto the other), then count the pairs. */
export function ShoePairsGame({ scene, outcome, onAnswer }: SceneRendererProps<ShoePairsData>) {
  useGameStyles("w-shoepairs", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [boxes, setBoxes] = useState<[string, string][]>([]);
  const [picked, setPicked] = useState<string | null>(null);
  const [count, setCount] = useState<number | null>(null);
  const { things, words, numbers } = scene;
  const byId = (id: string): Thing => things.find((t) => t.id === id)!;
  const boxed = new Set(boxes.flat());
  const waiting = things.filter((t) => !boxed.has(t.id));

  const join = (a: string, b: string): void => {
    if (a === b || boxed.has(a) || boxed.has(b)) return;
    setBoxes([...boxes, [a, b]]);
    setPicked(null);
    announce(`${words.made}: ${byId(a).name}, ${byId(b).name}`);
  };

  const tap = (id: string): void => {
    if (picked === null) setPicked(id);
    else if (picked === id) setPicked(null);
    else join(picked, id);
  };

  const done = (): void => {
    const wrong = boxes.map(([a, b]) => [byId(a), byId(b)] as const).filter(([a, b]) => a.mate !== b.mate);
    if (wrong.length > 0) {
      if (wrong.some(([a]) => a.kind === undefined)) return send("mix-things");
      return send(wrong.some(([a, b]) => a.kind !== b.kind) ? "mix-kind" : "mix-colour");
    }
    if (waiting.some((a) => waiting.some((b) => a.id !== b.id && a.mate === b.mate))) return send("missed");
    const pairs = boxes.length;
    if (count !== pairs) return send(count === pairs * 2 ? "shoes" : "count");
    const at = (id: string): number => things.findIndex((t) => t.id === id);
    const line = boxes
      .map(([a, b]) => (at(a) < at(b) ? [a, b] : [b, a]))
      .sort((x, y) => at(x[0]!) - at(y[0]!))
      .map((pair) => pair.join("+"));
    send([...line, `n=${count}`].join(","));
  };

  return (
    <GameShell skin={scene.skin} title={scene.ui["title"] ?? ""} outcome={outcome} ui={scene.ui} game="w-shoepairs">
      <div className="sp-shelf" role="group" aria-label={words.shelf}>
        {waiting.map((t) => (
          <button
            key={t.id}
            type="button"
            className="sp-thing"
            disabled={locked}
            draggable={!locked}
            aria-label={t.name}
            aria-pressed={picked === t.id}
            onClick={() => tap(t.id)}
            onDragStart={(e) => e.dataTransfer.setData("text/plain", t.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const from = e.dataTransfer.getData("text/plain");
              if (!locked && things.some((x) => x.id === from)) join(from, t.id);
            }}
          >
            <Art thing={t} />
          </button>
        ))}
      </div>
      <div className="sp-boxes" role="group" aria-label={words.boxes}>
        {boxes.length === 0 && <p className="sp-empty">{words.empty}</p>}
        {boxes.map(([a, b]) => (
          <button
            key={a}
            type="button"
            className="sp-box"
            disabled={locked}
            aria-label={`${words.open}: ${byId(a).name}, ${byId(b).name}`}
            onClick={() => setBoxes(boxes.filter((box) => box[0] !== a))}
          >
            <Art thing={byId(a)} />
            <Art thing={byId(b)} />
          </button>
        ))}
      </div>
      <div className="sp-count" role="group" aria-label={words.howMany}>
        <p>{words.howMany}</p>
        {numbers.map((n) => (
          <button key={n} type="button" disabled={locked} aria-label={`${words.number} ${n}`} aria-pressed={count === n} onClick={() => setCount(n)}>
            {n}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || boxes.length === 0 || count === null} onClick={done}>
        {scene.ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
