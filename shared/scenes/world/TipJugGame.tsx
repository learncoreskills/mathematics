import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TipJugGame as TipData } from "./types.js";

const CSS = `
.fg--w-tipjug .tj-job{display:flex;align-items:center;gap:.6rem;justify-content:center;margin:0;padding:.3rem .8rem;border-radius:16px;background:#fff;border:3px solid var(--c2);color:var(--ink);font-weight:800;font-size:1.05rem;max-width:min(94vw,520px)}
.fg--w-tipjug .tj-job svg{width:84px;height:56px;flex:none}
.fg--w-tipjug .tj-bench{display:flex;gap:.5rem;justify-content:center;width:min(94vw,520px)}
.fg--w-tipjug .tj-ves{flex:1;min-width:0;padding:0;border:4px solid var(--c1);border-radius:18px;background:color-mix(in srgb,var(--c1) 10%,white);cursor:pointer}
.fg--w-tipjug .tj-ves:disabled{cursor:default}
.fg--w-tipjug .tj-ves svg{display:block;width:100%;height:auto}
.fg--w-tipjug .tj-water{transform-box:fill-box;transform-origin:bottom;transition:transform 1s ease-in-out}
.fg--w-tipjug .tj-tip{animation:tj-tip-r 1.1s ease-in-out;transform-origin:75px 90px}
.fg--w-tipjug .tj-tip-l{animation-name:tj-tip-l}
@keyframes tj-tip-r{40%,65%{transform:rotate(38deg)}}
@keyframes tj-tip-l{40%,65%{transform:rotate(-38deg)}}
.fg--w-tipjug .tj-row{display:flex;gap:.7rem;flex-wrap:wrap;justify-content:center;align-items:center}
.fg--w-tipjug .tj-btn{min-width:64px;min-height:56px;padding:.2rem .6rem;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-weight:800;font-size:1.4rem;cursor:pointer}
.fg--w-tipjug .tj-btn:disabled{opacity:.45;cursor:default}
.fg--w-tipjug .tj-btn svg{display:block;width:56px;height:44px;margin:auto}
.fg--w-tipjug .tj-dot{display:flex;align-items:center;justify-content:center;width:44px;height:36px;border-radius:10px;border:2px dashed var(--c1);background:#fff;font-weight:800;color:var(--ink)}
.fg--w-tipjug .tj-dot svg{width:36px;height:30px}
@media (prefers-reduced-motion:reduce){.fg--w-tipjug .tj-water{transition:none}.fg--w-tipjug .tj-tip{animation:none}}
`;

type Bench = TipData["benches"][number];
type Vessel = Bench["a"];
type Choice = "a" | "b" | "same" | "spill" | "room" | "full";

const PAINT: Record<Vessel["id"], string> = {
  jug: "#2e7d32",
  bucket: "#c62828",
  mug: "#1565c0",
  pot: "#f2b705",
  jar: "#7b1fa2",
  tin: "#616161",
};
const WATER = "#29b6f6";
/** The line the containers stand on (board units). */
const FLOOR = 130;

/** What tells one container from another: handle, spout, rim or lid. Its body is the true size. */
function Extras({ kind, w, h }: { kind: Vessel["id"]; w: number; h: number }) {
  const l = 75 - w / 2;
  const r = 75 + w / 2;
  const t = FLOOR - h;
  const line = { fill: "none", stroke: PAINT[kind], strokeWidth: 5, strokeLinejoin: "round" as const };
  if (kind === "jug") return <path {...line} d={`M${r} ${t + 6}h14v${h * 0.5}h-14M${l} ${t + 10}L${l - 12} ${t - 4}L${l} ${t}`} />;
  if (kind === "mug") return <path {...line} d={`M${r} ${t + h * 0.2}c20 0 20 ${h * 0.6} 0 ${h * 0.6}`} />;
  if (kind === "bucket") return <path {...line} strokeWidth={3} d={`M${l} ${t}C${l} ${t - 24} ${r} ${t - 24} ${r} ${t}`} />;
  if (kind === "pot") return <path {...line} d={`M${l} ${t + 12}h-13M${r} ${t + 12}h13`} />;
  if (kind === "jar") return <path {...line} d={`M${l - 6} ${t}h10M${r - 4} ${t}h10M${l - 4} ${t + 9}h8M${r - 4} ${t + 9}h8`} />;
  return <path {...line} strokeWidth={3} d={`M${l - 3} ${t + h * 0.3}h8M${r - 5} ${t + h * 0.3}h8M${l - 3} ${t + h * 0.7}h8M${r - 5} ${t + h * 0.7}h8`} />;
}

/** One container with water `level` units high, and the puddle it made if it overflowed. */
function Drawing({ v, level, spilled, tip }: { v: Vessel; level: number; spilled: boolean; tip?: "l" | "r" | undefined }) {
  const l = 75 - v.w / 2;
  const r = 75 + v.w / 2;
  const t = FLOOR - v.h;
  return (
    <>
      {spilled && (
        <g fill={WATER}>
          <ellipse cx="75" cy={FLOOR + 9} rx={Math.min(72, v.w / 2 + 28)} ry="8" />
          <path d={`M${l - 2} ${t}q-12 ${v.h * 0.5} -6 ${v.h}h6zM${r + 2} ${t}q12 ${v.h * 0.5} 6 ${v.h}h-6z`} />
        </g>
      )}
      <g className={tip === undefined ? undefined : tip === "r" ? "tj-tip" : "tj-tip tj-tip-l"}>
        <rect x={l} y={t} width={v.w} height={v.h} fill="#fff" />
        <rect className="tj-water" x={l} y={t} width={v.w} height={v.h} fill={WATER} style={{ transform: `scaleY(${level / v.h})` }} />
        <path d={`M${l} ${t}V${FLOOR}H${r}V${t}`} fill="none" stroke={PAINT[v.id]} strokeWidth="5" strokeLinejoin="round" />
        <Extras kind={v.id} w={v.w} h={v.h} />
      </g>
    </>
  );
}

/** The sign: a star over the big or small glass, or (tip it back) an arrow from the second container to the first. */
function Sign({ job, mirror }: { job: Bench["job"]; mirror: boolean }) {
  const glass = (x: number, w: number, h: number, water: number) => (
    <g>
      <rect x={x} y={54 - water} width={w} height={water} fill={WATER} />
      <path d={`M${x} ${54 - h}V54h${w}V${54 - h}`} fill="none" stroke="var(--ink)" strokeWidth="3" />
    </g>
  );
  // Tip it back: two look-alike glasses (so the sign never says which is bigger), pointing the way to pour.
  if (job === "back")
    return (
      <svg viewBox="0 0 84 56" aria-hidden="true" style={mirror ? { transform: "scaleX(-1)" } : undefined}>
        {glass(10, 22, 26, 0)}
        {glass(52, 22, 26, 26)}
        <path d="M62 22C58 2 30 2 22 16M19 6L21 18L32 15" fill="none" stroke="var(--ink)" strokeWidth="4" />
      </svg>
    );
  return (
    <svg viewBox="0 0 84 56" aria-hidden="true">
      {glass(8, 28, 34, 34)}
      {glass(58, 16, 18, 18)}
      <path transform={`translate(${job === "more" ? 22 : 66} ${job === "more" ? 9 : 22})`} d="M0 -9L3 -3L9 -2L4 2L6 9L0 5L-6 9L-4 2L-9 -2L-3 -3Z" fill="#ffb300" stroke="var(--ink)" strokeWidth="1.5" />
    </svg>
  );
}

/** A picture answer: water over the brim with a puddle, room left, or filled exactly to the brim. */
function Result({ kind }: { kind: "spill" | "room" | "full" }) {
  const top = kind === "room" ? 26 : 10;
  return (
    <svg viewBox="0 0 56 44" aria-hidden="true">
      {kind === "spill" && <path d="M16 10Q6 24 9 38H3V43H53V38H47Q50 24 40 10Z" fill={WATER} />}
      <rect x="16" y={top} width="24" height={38 - top} fill={WATER} />
      <path d="M16 10V38H40V10" fill="none" stroke="var(--ink)" strokeWidth="3" />
    </svg>
  );
}

/** Tip the Jug: pour on each bench, then answer its sign. Answer: the choices, `,`-joined. */
export function TipJugGame({ scene, outcome, onAnswer }: SceneRendererProps<TipData>) {
  useGameStyles("w-tipjug", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { benches, same, words, skin, ui } = scene;
  const [taken, setTaken] = useState<Choice[]>([]);
  // How many benches have been poured.
  const [poured, setPoured] = useState(0);

  const done = taken.length >= benches.length;
  const at = Math.min(taken.length, benches.length - 1);
  const bench = benches[at]!;
  const wet = poured > at;
  const source = bench[bench.from];
  const target = bench[bench.from === "a" ? "b" : "a"];
  const holds = source.w * source.h;
  const room = target.w * target.h;
  const spills = Math.round(holds) > Math.round(room);
  const choose = (c: Choice): void => setTaken([...taken, c]);

  const pour = (): void => {
    setPoured(at + 1);
    const state = spills ? words.spilled : Math.round(holds) < Math.round(room) ? words.partly : words.brim;
    announce(`${source.name}: ${words.empty}. ${target.name}: ${state}.`);
  };

  const vessel = (key: "a" | "b") => {
    const v = bench[key];
    const isSource = key === bench.from;
    const level = isSource ? (wet ? 0 : v.h) : wet ? Math.min(v.h, holds / v.w) : 0;
    const pourable = isSource && !wet;
    return (
      <button
        key={`${at}-${v.id}`}
        type="button"
        className="tj-ves"
        disabled={locked || done || (!pourable && (!wet || bench.job === "back"))}
        aria-label={pourable ? `${words.pour}: ${v.name}` : v.name}
        onClick={() => (pourable ? pour() : choose(key))}
      >
        <svg viewBox="0 0 150 150" aria-hidden="true">
          <path d={`M4 ${FLOOR + 3}H146`} stroke="var(--ink)" strokeWidth="3" />
          <Drawing v={v} level={level} spilled={!isSource && wet && spills} tip={isSource && wet ? (key === "a" ? "r" : "l") : undefined} />
          {pourable && (
            <path
              d={key === "a" ? "M62 18C80 0 108 4 114 20M104 16L115 21L119 9" : "M88 18C70 0 42 4 36 20M46 16L35 21L31 9"}
              fill="none"
              stroke="var(--ink)"
              strokeWidth="6"
              strokeLinecap="round"
            />
          )}
        </svg>
      </button>
    );
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tipjug">
      <p className="tj-job">
        <Sign job={bench.job} mirror={bench.from === "b"} />
        <span>
          {words[bench.job]}
          {same && bench.job !== "back" ? ` ${words.orSame}` : ""}
        </span>
      </p>
      <div className="tj-bench">
        {vessel("a")}
        {vessel("b")}
      </div>
      <div className="tj-row">
        {bench.job === "back"
          ? (["spill", "room", "full"] as const).map((c) => (
              <button key={c} type="button" className="tj-btn" disabled={locked || done || !wet} aria-label={words[c]} onClick={() => choose(c)}>
                <Result kind={c} />
              </button>
            ))
          : same && (
              <button type="button" className="tj-btn" disabled={locked || done || !wet} aria-label={words.same} onClick={() => choose("same")}>
                <span aria-hidden="true">=</span>
              </button>
            )}
      </div>
      <div className="tj-row" role="group" aria-label={words.bench}>
        {benches.map((b, i) => {
          const c = taken[i];
          return (
            <span key={i} className="tj-dot" aria-hidden="true">
              {c === "same" ? (
                "="
              ) : c === "a" || c === "b" ? (
                <svg viewBox="0 0 150 150">
                  <Drawing v={b[c]} level={0} spilled={false} />
                </svg>
              ) : (
                c !== undefined && <Result kind={c} />
              )}
            </span>
          );
        })}
      </div>
      <div className="tj-row">
        <button type="button" className="tj-btn" disabled={locked || taken.length === 0} onClick={() => setTaken(taken.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !done} onClick={() => send(taken.join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
