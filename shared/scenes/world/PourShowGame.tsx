import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { PourContainer, PourShape } from "../../world-games/pourshow.js";
import type { PourShowGame as PourData } from "./types.js";

const CSS = `
.fg--w-pourshow .ps-row{display:flex;gap:.5rem;justify-content:center;align-items:flex-end;flex-wrap:wrap}
.fg--w-pourshow .ps-btn{box-sizing:border-box;width:104px;min-height:56px;padding:.3rem;border-radius:16px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-weight:800;font-size:.85rem;display:flex;flex-direction:column;align-items:center;gap:.2rem;cursor:pointer}
.fg--w-pourshow .ps-btn[aria-pressed="true"]{background:#fff3c4;box-shadow:0 0 0 4px var(--c2)}
.fg--w-pourshow .ps-btn:disabled{opacity:.45;cursor:default}
.fg--w-pourshow .ps-btn svg{width:80px;height:96px}
.fg--w-pourshow .ps-head{margin:0;font-weight:900;color:var(--ink);text-align:center}
.fg--w-pourshow .ps-log{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;list-style:none;margin:0;padding:0}
.fg--w-pourshow .ps-shot{box-sizing:border-box;width:172px;padding:.3rem;border-radius:14px;border:3px solid var(--c1);background:#e3f2fd;text-align:center;font-size:.8rem;font-weight:800;color:var(--ink)}
.fg--w-pourshow .ps-shot svg{display:block;width:100%;height:auto}
.fg--w-pourshow .ps-new{animation:fg-pop .3s ease}
.fg--w-pourshow .ps-spot{box-sizing:border-box;min-width:92px;min-height:48px;display:grid;place-items:center;border:3px dashed var(--c1);border-radius:12px;background:#fff;font-weight:800;color:var(--ink);font-size:.85rem;padding:.2rem .4rem}
`;

const WATER = "#29b6f6";
/** Every body has about the same drawn area, so the picture never tells which one holds more. */
const BODY: Record<PourShape, { w: number; h: number; colour: string }> = {
  jug: { w: 56, h: 75, colour: "#c62828" },
  jar: { w: 60, h: 70, colour: "#1565c0" },
  bottle: { w: 42, h: 100, colour: "#2e7d32" },
  pot: { w: 84, h: 50, colour: "#f9a825" },
  vase: { w: 48, h: 88, colour: "#6a1b9a" },
  mug: { w: 70, h: 60, colour: "#ef6c00" },
};

/** One container standing on y=112, filled to `level` (0 to 1) of its own height. */
function Vessel({ shape, x, level }: { shape: PourShape; x: number; level: number }) {
  const { w, h, colour } = BODY[shape];
  const left = x - w / 2;
  const top = 112 - h;
  return (
    <g>
      {level > 0 ? <rect x={left} y={112 - h * level} width={w} height={h * level} fill={WATER} /> : null}
      <path d={`M${left} ${top} V112 H${left + w} V${top}`} fill="none" stroke={colour} strokeWidth="5" strokeLinejoin="round" />
      {shape === "jug" || shape === "mug" ? <path d={`M${left + w} ${top + 10} q16 ${h / 4} 0 ${h / 2}`} fill="none" stroke={colour} strokeWidth="5" /> : null}
      {shape === "jug" ? <path d={`M${left} ${top} l-8 -6`} stroke={colour} strokeWidth="5" /> : null}
      {shape === "bottle" || shape === "vase" ? <path d={`M${left - 5} ${top} h10 M${left + w - 5} ${top} h10`} stroke={colour} strokeWidth="5" /> : null}
      {shape === "jar" ? <path d={`M${left} ${top + 9} h${w}`} stroke={colour} strokeWidth="3" /> : null}
      {shape === "pot" ? <path d={`M${left} ${top + 12} h-9 M${left + w} ${top + 12} h9`} stroke={colour} strokeWidth="6" /> : null}
    </g>
  );
}

/** Pour Showdown: fill one container, pour it into another, read the spill or the room left, then decide. */
export function PourShowGame({ scene, outcome, onAnswer }: SceneRendererProps<PourData>) {
  useGameStyles("w-pourshow", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [source, setSource] = useState<string>();
  const [pours, setPours] = useState<{ from: PourContainer; to: PourContainer }[]>([]);
  const [chosen, setChosen] = useState<PourContainer[]>([]);
  const { mode, containers, captions, words, skin, ui } = scene;
  const slots = mode === "order" ? 3 : 1;
  const tried = containers.every((c) => pours.some((p) => p.from.id === c.id || p.to.id === c.id));

  const tapPour = (c: PourContainer): void => {
    const from = containers.find((x) => x.id === source);
    if (from === undefined) return setSource(c.id);
    setSource(undefined);
    if (from.id === c.id) return;
    setPours([...pours, { from, to: c }]);
    announce(`${from.name} → ${c.name}: ${from.holds > c.holds ? words.spill : words.room}`);
  };

  const choose = (c: PourContainer): void => {
    setChosen(mode === "order" ? [...chosen, c] : [c]);
    announce(c.name);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-pourshow">
      <p className="ps-head">{words.pour}</p>
      <div className="ps-row" role="group" aria-label={words.pour}>
        {containers.map((c) => (
          <button key={c.id} type="button" className="ps-btn" aria-label={c.name} aria-pressed={source === c.id} disabled={locked} onClick={() => tapPour(c)}>
            <svg viewBox="0 0 100 120" aria-hidden="true">
              <Vessel shape={c.shape} x={50} level={source === c.id ? 1 : 0} />
            </svg>
            <span aria-hidden="true">{c.name}</span>
          </button>
        ))}
      </div>
      <ol className="ps-log" aria-label={words.log}>
        {pours.slice(-4).map((p, i) => {
          const spills = p.from.holds > p.to.holds;
          const said = spills ? words.spill : words.room;
          return (
            <li key={`${pours.length}-${i}`} className="ps-shot" aria-label={`${p.from.name} → ${p.to.name}: ${said}`}>
              <svg viewBox="0 0 220 124" aria-hidden="true">
                <Vessel shape={p.from.shape} x={52} level={0} />
                <path d="M100 40 h24 m-8 -8 l8 8 l-8 8" fill="none" stroke="#455a64" strokeWidth="5" />
                <Vessel shape={p.to.shape} x={168} level={spills ? 1 : p.from.holds / p.to.holds} />
                {spills ? (
                  <g fill={WATER}>
                    <ellipse cx={168} cy={117} rx={50} ry={6} />
                    <circle cx={168 - BODY[p.to.shape].w / 2 - 6} cy={112 - BODY[p.to.shape].h + 8} r={5} />
                    <circle cx={168 + BODY[p.to.shape].w / 2 + 6} cy={112 - BODY[p.to.shape].h + 18} r={5} />
                  </g>
                ) : null}
              </svg>
              <span aria-hidden="true">
                {p.from.name} → {p.to.name}
              </span>
              {captions ? <div aria-hidden="true">{said}</div> : null}
            </li>
          );
        })}
      </ol>
      <p className="ps-head">{tried ? words.choose : words.first}</p>
      <div className="ps-row" role="group" aria-label={words.choose}>
        {containers.map((c) => (
          <button
            key={c.id}
            type="button"
            className="ps-btn"
            aria-label={`${words.choose}: ${c.name}`}
            aria-pressed={chosen.some((x) => x.id === c.id)}
            disabled={locked || !tried || (mode === "order" && chosen.some((x) => x.id === c.id))}
            onClick={() => choose(c)}
          >
            {c.name}
          </button>
        ))}
      </div>
      {mode === "order" ? (
        <ol className="ps-log" aria-label={words.choose}>
          {[0, 1, 2].map((i) => (
            <li key={i} className="ps-spot" aria-label={`${words.spot} ${i + 1}: ${chosen[i]?.name ?? ""}`}>
              {i + 1}. {chosen[i]?.name ?? ""}
            </li>
          ))}
        </ol>
      ) : null}
      <div className="ps-row">
        <button type="button" className="ps-btn" disabled={locked || chosen.length === 0} onClick={() => setChosen(chosen.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || chosen.length < slots} onClick={() => send(chosen.map((c) => c.id).join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
