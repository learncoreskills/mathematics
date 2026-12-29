import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { GateSorterGame as GateData } from "./types.js";

const CSS = `
.fg--w-gate .gs-stage{width:min(94vw,560px);height:auto;background:#fff;border:4px solid var(--c1);border-radius:20px}
.fg--w-gate .gs-parcel{transition:transform .5s ease}
.fg--w-gate .gs-bump{animation:gs-bump .35s ease .5s}
@keyframes gs-bump{30%{translate:-8px 0}70%{translate:5px 0}}
.fg--w-gate .gs-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-gate .gs-btn{min-height:52px;min-width:110px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;font-size:1.05rem;cursor:pointer}
.fg--w-gate .gs-btn:disabled{opacity:.45;cursor:default}
.fg--w-gate .gs-chutes{display:grid;grid-template-columns:1fr 1fr;gap:.8rem;width:min(94vw,560px)}
.fg--w-gate .gs-chute{display:flex;flex-direction:column;align-items:center;gap:.4rem;padding:.5rem;border-radius:18px;border:4px dashed var(--c1);background:color-mix(in srgb,var(--c1) 10%,white)}
.fg--w-gate .gs-send{width:100%}
.fg--w-gate .gs-load{display:flex;flex-wrap:wrap;gap:.3rem;justify-content:center;align-items:flex-end;min-height:60px}
.fg--w-gate .gs-mini{min-width:48px;min-height:48px;display:grid;place-items:end center;padding:2px;border:0;background:transparent;cursor:pointer}
.fg--w-gate .gs-queue{font-weight:800;color:var(--ink);margin:0}
@media (prefers-reduced-motion:reduce){.fg--w-gate .gs-parcel{transition:none}.fg--w-gate .gs-bump{animation:none}}
`;

const FLOOR = 170;
/** Where a parcel waits and where the gate stands, in the stage's units. */
const WAIT = 90;
const GATE = 310;

function Box({ w, h, n }: { w: number; h: number; n: string }) {
  return (
    <g>
      <rect x={-w / 2} y={-h} width={w} height={h} rx={3} fill="#e0a45c" fillOpacity={0.92} stroke="#6b3f14" strokeWidth={2.5} />
      <line x1={-w / 2} y1={-h} x2={w / 2} y2={0} stroke="#6b3f14" strokeWidth={1} opacity={0.35} />
      <circle cx={0} cy={-h / 2} r={9} fill="#fff" />
      <text x={0} y={-h / 2 + 4.5} textAnchor="middle" fontSize={13} fontWeight={800} fill="#3a2308">
        {n}
      </text>
    </g>
  );
}

/** The part of the gate drawn behind the parcel. */
function Back({ gate }: { gate: GateData["gate"] }) {
  const { kind, w = 0, h = 0 } = gate;
  if (kind === "hole")
    return (
      <g>
        <rect x={188} y={6} width={244} height={FLOOR - 6} fill="#c9b7a3" />
        <rect x={GATE - w / 2} y={FLOOR - h} width={w} height={h} fill="#2f3b52" />
      </g>
    );
  if (kind === "bridge")
    return (
      <g fill="#8a6a50">
        <rect x={188} y={FLOOR - h - 16} width={244} height={16} />
        <rect x={188} y={FLOOR - h} width={8} height={h} />
        <rect x={424} y={FLOOR - h} width={8} height={h} />
      </g>
    );
  return (
    <g fill="#4d6b8a">
      <rect x={GATE - w / 2 - 10} y={FLOOR - 40} width={10} height={40} />
      <rect x={GATE + w / 2} y={FLOOR - 40} width={10} height={40} />
      <rect x={GATE - w / 2 - 10} y={FLOOR} width={w + 20} height={7} />
      <circle cx={GATE - w / 2 + 8} cy={FLOOR + 14} r={8} />
      <circle cx={GATE + w / 2 - 8} cy={FLOOR + 14} r={8} />
    </g>
  );
}

/** The edges that limit a parcel, drawn over it so that whatever sticks out can be seen. */
function Edges({ gate }: { gate: GateData["gate"] }) {
  const { kind, w = 0, h = 0 } = gate;
  const common = { fill: "none", stroke: "#c2185b", strokeWidth: 4 };
  if (kind === "hole") return <path d={`M${GATE - w / 2} ${FLOOR}V${FLOOR - h}H${GATE + w / 2}V${FLOOR}`} {...common} />;
  if (kind === "bridge") return <path d={`M196 ${FLOOR - h}H424`} {...common} />;
  return <path d={`M${GATE - w / 2} ${FLOOR - 40}V${FLOOR}M${GATE + w / 2} ${FLOOR - 40}V${FLOOR}`} {...common} />;
}

/** Gate sorter: try each parcel at the gate, then send it to the chute that names it. */
export function GateSorterGame({ scene, outcome, onAnswer }: SceneRendererProps<GateData>) {
  useGameStyles("w-gate", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { gate, parcels, bins, words, skin, ui } = scene;
  const [queue, setQueue] = useState<string[]>(() => parcels.map((p) => p.id));
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [turned, setTurned] = useState(false);
  const [atGate, setAtGate] = useState(false);
  const [tried, setTried] = useState(false);

  const current = parcels.find((p) => p.id === queue[0]);
  const number = (id: string): string => id.slice(1);
  const size = current === undefined ? undefined : turned ? { w: current.h, h: current.w } : { w: current.w, h: current.h };
  const passes = size !== undefined && (gate.w === undefined || size.w <= gate.w) && (gate.h === undefined || size.h <= gate.h);
  const result = passes ? words.passes : words.bumps;

  const next = (rest: string[]): void => {
    setQueue(rest);
    setTurned(false);
    setAtGate(false);
    setTried(false);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-gate">
      <svg className="gs-stage" viewBox="0 0 440 194" role="img" aria-label={`${words.gate}. ${current ? `${words.parcel} ${number(current.id)}. ${atGate ? result : ""}` : ""}`}>
        <rect x={0} y={FLOOR} width={440} height={24} fill="#e7ded2" />
        <Back gate={gate} />
        {current && size ? (
          <g key={current.id} className="gs-parcel" style={{ transform: `translate(${atGate ? GATE : WAIT}px, ${FLOOR}px)` }}>
            <g className={atGate && !passes ? "gs-bump" : undefined}>
              <Box w={size.w} h={size.h} n={number(current.id)} />
            </g>
          </g>
        ) : null}
        <Edges gate={gate} />
      </svg>
      <p className="gs-queue">
        {words.queue} {"📦".repeat(Math.max(0, queue.length - 1))}
      </p>
      <div className="gs-actions">
        <button
          type="button"
          className="gs-btn"
          disabled={locked || !current || atGate}
          onClick={() => {
            setAtGate(true);
            setTried(true);
            announce(result);
          }}
        >
          {words.try}
        </button>
        {gate.kind === "flat" ? (
          <button
            type="button"
            className="gs-btn"
            disabled={locked || !current}
            onClick={() => {
              setTurned(!turned);
              setAtGate(false);
            }}
          >
            {words.turn}
          </button>
        ) : null}
      </div>
      <div className="gs-chutes">
        {bins.map((bin) => (
          <div key={bin.id} className="gs-chute">
            <button
              type="button"
              className="gs-btn gs-send"
              aria-label={`${words.send} ${bin.label}`}
              disabled={locked || !current || !tried}
              onClick={() => {
                if (!current) return;
                setPlaced({ ...placed, [current.id]: bin.id });
                announce(`${words.parcel} ${number(current.id)}: ${bin.label}`);
                next(queue.slice(1));
              }}
            >
              {bin.label}
            </button>
            <div className="gs-load">
              {parcels
                .filter((p) => placed[p.id] === bin.id)
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="gs-mini"
                    disabled={locked}
                    aria-label={`${words.back} ${words.parcel} ${number(p.id)}`}
                    onClick={() => {
                      const rest = { ...placed };
                      delete rest[p.id];
                      setPlaced(rest);
                      next([p.id, ...queue]);
                    }}
                  >
                    <svg width={p.w * 0.4} height={p.h * 0.4} viewBox={`${-p.w / 2 - 2} ${-p.h - 2} ${p.w + 4} ${p.h + 4}`} aria-hidden="true">
                      <Box w={p.w} h={p.h} n={number(p.id)} />
                    </svg>
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
      <div className="gs-actions">
        <button type="button" className="fg-go" disabled={locked || queue.length > 0} onClick={() => send(parcels.map((p) => `${p.id}=${placed[p.id]}`).join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
