import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import type { SpotKind } from "../../world-games/balloons.js";
import { judgeLadybird } from "../../world-games/ladybird.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { LadybirdGame as LadybirdData } from "./types.js";

const CSS = `
.fg--w-ladybird .lb-board{width:min(94vw,360px);aspect-ratio:1;margin:0 auto;border-radius:24px;background:linear-gradient(#cdeefa,#eaf8fd 60%,#f6dfa4)}
.fg--w-ladybird .lb-board svg{display:block;width:100%;height:100%}
.fg--w-ladybird .lb-bug{transition:transform .7s ease-in-out}
@media (prefers-reduced-motion:reduce){.fg--w-ladybird .lb-bug{transition:none}}
.fg--w-ladybird .lb-say{margin:6px 0;min-height:1.4em;font-weight:800;color:var(--ink);text-align:center}
.fg--w-ladybird .lb-trail{display:flex;justify-content:center;flex-wrap:wrap;gap:6px;margin:0 0 8px;padding:0;list-style:none}
.fg--w-ladybird .lb-trail li{width:34px;height:34px;border-radius:50%;border:2px dashed #52606d;background:#fff;color:#17212b;display:flex;align-items:center;justify-content:center}
.fg--w-ladybird .lb-trail li[data-full]{border-style:solid}
.fg--w-ladybird .lb-trail li[data-miss]{border:4px solid #b91c1c;background:#fee2e2}
.fg--w-ladybird .lb-row{display:flex;justify-content:center;flex-wrap:wrap;gap:10px;margin-bottom:8px}
.fg--w-ladybird .lb-name{min-width:96px;min-height:64px;padding:6px 10px;border-radius:16px;border:3px solid var(--c2);background:#fff;color:#17212b;font:inherit;font-weight:800;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px}
.fg--w-ladybird .lb-name:disabled,.fg--w-ladybird .lb-back:disabled{opacity:.5;cursor:default}
.fg--w-ladybird .lb-back{min-height:48px;padding:6px 14px;border-radius:999px;border:2px solid #52606d;background:#fff;color:#17212b;font:inherit;font-weight:700;cursor:pointer}
`;

const ICON: Record<SpotKind, string> = { corner: "M4 20L14 4L24 20", side: "M3 12L25 12", curve: "M3 18C8 3 20 3 25 18" };

function Icon({ kind }: { kind: SpotKind }) {
  return (
    <svg width="28" height="24" viewBox="0 0 28 24" aria-hidden="true">
      <path d={ICON[kind]} fill="none" stroke="currentColor" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="miter" />
    </svg>
  );
}

export function LadybirdGame({ scene, outcome, onAnswer }: SceneRendererProps<LadybirdData>) {
  useGameStyles("w-ladybird", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { path, stops, buttons, words, skin, ui } = scene;
  const [said, setSaid] = useState<SpotKind[]>([]);

  const full = said.length === stops.length;
  const firstMiss = outcome === "wrong" ? said.findIndex((k, i) => k !== stops[i]!.kind) : -1;
  const at = firstMiss >= 0 ? firstMiss : Math.min(said.length, stops.length - 1);
  const stop = stops[at]!;
  const counter = (i: number): string => `${words.stop} ${i + 1} ${words.of} ${stops.length}`;
  // The ladybird stands just outside the shape, head towards the dot, so it never hides the edge.
  const turn = (Math.atan2(-stop.ny, -stop.nx) * 180) / Math.PI + 90;

  const name = (kind: SpotKind): void => {
    if (locked || full) return;
    const next = [...said, kind];
    setSaid(next);
    announce(next.length === stops.length ? words.ready : counter(next.length));
  };
  const back = (): void => {
    if (locked || said.length === 0) return;
    setSaid(said.slice(0, -1));
    announce(counter(said.length - 1));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-ladybird">
      <div className="lb-board">
        <svg viewBox="0 0 100 100" role="img" aria-label={words.board}>
          <path d={path} fill="#ffd166" stroke="#5b3a12" strokeWidth={1.6} strokeLinejoin="miter" />
          <circle cx={stop.x} cy={stop.y} r={1.8} fill="#17212b" stroke="#fff" strokeWidth={0.6} />
          <g className="lb-bug" style={{ transform: `translate(${stop.x + 8 * stop.nx}px, ${stop.y + 8 * stop.ny}px)` }}>
            <g transform={`rotate(${Math.round(turn)})`}>
              <path d="M-4 -2L-6 -3M-4.5 1L-6.5 1M-4 3L-6 5M4 -2L6 -3M4.5 1L6.5 1M4 3L6 5" stroke="#17212b" strokeWidth={0.8} />
              <circle cx={0} cy={-3.6} r={2.2} fill="#17212b" />
              <circle cx={0} cy={1} r={4.4} fill="#dc2626" stroke="#17212b" strokeWidth={0.6} />
              <path d="M0 -3.4L0 5.4" stroke="#17212b" strokeWidth={0.6} />
              {[[-2.2, -0.3], [2.2, -0.3], [-1.8, 2.8], [1.8, 2.8]].map(([x, y]) => (
                <circle key={`${x} ${y}`} cx={x} cy={y} r={0.9} fill="#17212b" />
              ))}
            </g>
          </g>
        </svg>
      </div>
      <p className="lb-say">{full && outcome === "pending" ? words.ready : counter(at)}</p>
      <ol className="lb-trail">
        {stops.map((s, i) => {
          const kind = said[i];
          const miss = outcome === "wrong" && kind !== s.kind;
          const label = buttons.find((b) => b.kind === kind)?.label;
          return (
            <li key={i} data-full={kind ? true : undefined} data-miss={miss ? true : undefined} aria-label={[counter(i), label, miss ? words.miss : undefined].filter(Boolean).join(", ")}>
              {kind ? <Icon kind={kind} /> : null}
            </li>
          );
        })}
      </ol>
      <div className="lb-row">
        {buttons.map((b) => (
          <button key={b.kind} type="button" className="lb-name" aria-label={b.label} disabled={locked || full} onClick={() => name(b.kind)}>
            <Icon kind={b.kind} />
            <span>{b.label}</span>
          </button>
        ))}
      </div>
      <div className="lb-row">
        <button type="button" className="lb-back" disabled={locked || said.length === 0} onClick={back}>
          {words.undo}
        </button>
        <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(judgeLadybird(stops, said))}>
          {words.done}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
