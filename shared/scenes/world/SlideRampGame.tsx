import { useState, type CSSProperties } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import type { Exhibit } from "../../world-games/nametags.js";
import { judgeRamp, testedPose, thingKey, truthOf, type Guess, type Pose, type RampTurn } from "../../world-games/slideramp.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { Solid } from "./NameTagsGame.js";
import type { SlideRampGame as SlideRampData } from "./types.js";

const CSS = `
.fg--w-slideramp .sl-stage{display:block;width:min(94vw,360px);margin:0 auto;border-radius:22px;background:#d9f1fd}
.fg--w-slideramp .sl-count,.fg--w-slideramp .sl-say{display:block;margin:6px auto;text-align:center;font-weight:800;font-size:18px;min-height:24px}
.fg--w-slideramp .sl-row{display:flex;justify-content:center;gap:12px;margin:8px auto;width:min(94vw,360px)}
.fg--w-slideramp .sl-pick{flex:1;min-height:60px;border:3px solid #17212b;border-radius:16px;background:#fff;color:#17212b;font:inherit;font-weight:800;font-size:19px;cursor:pointer}
.fg--w-slideramp .sl-pick[aria-pressed="true"]{background:#ffd166;border-width:5px}
.fg--w-slideramp .sl-pick:focus-visible{outline:4px solid var(--ink)}
.fg--w-slideramp .sl-pick span{display:block;font-size:24px}
.fg--w-slideramp .sl-mover{animation-duration:1.4s;animation-timing-function:ease-in;animation-fill-mode:both}
.fg--w-slideramp .sl-mover[data-go="roll"]{animation-name:sl-roll}
.fg--w-slideramp .sl-mover[data-go="curl"]{animation-name:sl-curl}
.fg--w-slideramp .sl-turned{animation:sl-turn .6s ease-out both}
.fg--w-slideramp .sl-mover[data-moved]{animation-delay:.6s}
.fg--w-slideramp .sl-spin{animation:sl-spin 1.4s ease-in both;transform-origin:0 -36px}
.fg--w-slideramp .sl-block{animation:1.4s ease-in both}
.fg--w-slideramp .sl-block[data-go="on"]{animation-name:sl-rest}
.fg--w-slideramp .sl-block[data-go="off"]{animation-name:sl-drop}
.fg--w-slideramp .sl-block[data-moved]{animation-delay:.6s}
@keyframes sl-roll{from{transform:translate(150px,122px) scale(.9)}to{transform:translate(150px,226px) scale(1.15)}}
@keyframes sl-curl{0%{transform:translate(150px,122px) scale(.9) rotate(0deg)}60%{transform:translate(160px,185px) scale(1) rotate(8deg)}100%{transform:translate(225px,206px) scale(1.05) rotate(35deg)}}
@keyframes sl-turn{from{transform:rotate(-90deg)}to{transform:rotate(0deg)}}
@keyframes sl-spin{to{transform:rotate(720deg)}}
@keyframes sl-rest{from{transform:translate(150px,32px)}to{transform:translate(150px,var(--top))}}
@keyframes sl-drop{0%{transform:translate(150px,32px) rotate(0deg)}45%{transform:translate(150px,var(--top)) rotate(0deg)}100%{transform:translate(252px,196px) rotate(100deg)}}
@media (prefers-reduced-motion:reduce){.fg--w-slideramp .sl-mover,.fg--w-slideramp .sl-turned,.fg--w-slideramp .sl-spin,.fg--w-slideramp .sl-block{animation-duration:1ms;animation-delay:0ms}}
`;

const SIZE: Partial<Record<Exhibit["look"], [number, number]>> = { drum: [64, 42], log: [40, 70] };

/** How the solid is drawn in a pose, with the lowest and highest point of the drawing on its 100 by 100 board. */
export function drawn(t: RampTurn, pose: Pose): { thing: Exhibit; foot: number; top: number } {
  const [w, h] = t.solid === "cylinder" ? (SIZE[t.look] ?? [48, 64]) : t.solid === "cone" ? [54, 66] : t.solid === "sphere" ? [72, 72] : [66, 66];
  const base = { id: t.id, solid: t.solid, look: t.look, colour: t.colour, w, h };
  if (t.solid === "cube") return { thing: { ...base, angle: 0 }, foot: 83, top: 27 };
  if (t.solid === "sphere") return { thing: { ...base, angle: 0 }, foot: 50 + w / 2, top: 50 - w / 2 };
  if (t.solid === "cylinder") {
    return pose === "down"
      ? { thing: { ...base, angle: 90 }, foot: 50 + w / 2, top: 50 - w / 2 }
      : { thing: { ...base, angle: 0 }, foot: 50 + h / 2 + w * 0.075, top: 50 - h / 2 + w * 0.075 };
  }
  if (pose !== "down") return { thing: { ...base, angle: 0 }, foot: 50 + h / 2, top: 50 - h / 2 };
  // A lying cone is turned until its lower slanting side is level.
  const lean = Math.atan(w / 2 / (h - w * 0.15));
  const foot = 50 + (Math.sin(lean) * h) / 2;
  return { thing: { ...base, angle: 90 + (lean * 180) / Math.PI }, foot, top: foot - 40 };
}

function Stage({ turn, shown }: { turn: RampTurn; shown: Guess | undefined }) {
  const pose = shown === undefined ? turn.pose : testedPose(turn);
  const { thing, foot, top } = drawn(turn, pose);
  const moved = shown !== undefined && turn.move !== undefined;
  const ramp = turn.test === "ramp";
  const scale = ramp ? 1 : 1.3;
  const ground = ramp ? 122 : 204;
  const go = shown === "roll" ? (turn.solid === "cone" ? "curl" : "roll") : undefined;
  const solid = (
    <g className={moved ? "sl-turned" : undefined} style={{ transformOrigin: `0 ${50 - foot}px` }}>
      <g className={go !== undefined && turn.solid === "sphere" ? "sl-spin" : undefined}>
        <svg x={-50} y={-foot} width={100} height={100} viewBox="0 0 100 100" overflow="visible">
          <Solid thing={thing} />
        </svg>
      </g>
    </g>
  );
  return (
    <svg className="sl-stage" viewBox="0 0 300 240" aria-hidden="true" data-test={turn.test}>
      {ramp ? (
        <>
          <path d="M0 70H300V240H0Z" fill="#f6dfa4" />
          {/* A low wooden ramp: thin side edges show the gentle rise; plank seams and grain show it is rough. */}
          <path d="M100 100L38 232V238L100 122ZM200 100L262 232V238L200 122ZM38 232H262V238H38Z" fill="#7c4a1e" stroke="#17212b" strokeWidth={2} strokeLinejoin="round" />
          <path d="M100 100H200L262 232H38Z" fill="#c8904f" stroke="#17212b" strokeWidth={3} strokeLinejoin="round" />
          <path d="M89 123H211M76 151H224M62 182H238M48 211H252" stroke="#7c4a1e" strokeWidth={3} />
          <path d="M112 112h18M168 135h22M92 165h26M180 168h14M130 196h30M66 222h24M196 220h28M118 140h10M205 198h16" stroke="#8a5a2b" strokeWidth={2} strokeLinecap="round" />
          <path d="M106 111h.1M194 111h.1M82 165h.1M218 165h.1M56 222h.1M244 222h.1" stroke="#451a03" strokeWidth={5} strokeLinecap="round" />
        </>
      ) : (
        <path d="M0 204H300V240H0Z" fill="#f6dfa4" stroke="#17212b" strokeWidth={2} />
      )}
      <g className="sl-mover" data-go={go} data-moved={moved || undefined} style={{ transform: `translate(150px,${ground}px) scale(${ramp ? 0.9 : scale})` }}>
        {solid}
      </g>
      {ramp ? null : (
        <g
          className="sl-block"
          data-go={shown}
          data-moved={moved || undefined}
          style={{ transform: "translate(150px,32px)", "--top": `${ground - (foot - top) * scale}px` } as CSSProperties}
        >
          <path d="M-30 -18H26V0H-30Z" fill="#dc2626" stroke="#17212b" strokeWidth={2} />
          <path d="M-30 -18L-22 -26H34L26 -18Z" fill="#f87171" stroke="#17212b" strokeWidth={2} />
          <path d="M26 -18L34 -26V-8L26 0Z" fill="#991b1b" stroke="#17212b" strokeWidth={2} />
        </g>
      )}
      {turn.move !== undefined && shown === undefined ? (
        <g fill="none" stroke="#1d4ed8" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
          <path d="M222 66Q266 74 262 122" />
          <path d="M248 110L262 124L274 108" />
        </g>
      ) : null}
    </svg>
  );
}

export function SlideRampGame({ scene, outcome, onAnswer }: SceneRendererProps<SlideRampData>) {
  useGameStyles("w-slideramp", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { turns, names, words, skin, ui } = scene;
  const [at, setAt] = useState(0);
  const [guess, setGuess] = useState<Guess | undefined>(undefined);
  const [gone, setGone] = useState(false);

  const turn = turns[at]!;
  const truth = truthOf(turn);
  const shown = gone ? truth : undefined;
  const last = at === turns.length - 1;
  const pose = shown === undefined ? turn.pose : testedPose(turn);
  const label = `${names[thingKey(turn)] ?? ""}${pose === "any" ? "" : `, ${words[pose]}`}`;
  const picks: [Guess, string][] = turn.test === "ramp" ? [["roll", "🔄"], ["stay", "✋"]] : [["on", "👍"], ["off", "⤵️"]];
  const question = `${turn.move === undefined ? "" : `${words[turn.move]} `}${words[turn.test]}`;

  const letGo = (): void => {
    if (locked || gone || guess === undefined) return;
    setGone(true);
    announce(words[`did_${truth}`]);
    const verdict = judgeRamp(turn, guess);
    if (verdict !== "right") send(verdict);
    else if (last) send("right");
  };
  const next = (): void => {
    setAt(at + 1);
    setGuess(undefined);
    setGone(false);
    announce(`${words.turn} ${at + 2} ${words.of} ${turns.length}: ${names[thingKey(turns[at + 1]!)] ?? ""}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-slideramp">
      <div role="group" aria-label={words.stage}>
        <span className="sl-count">
          {words.turn} {at + 1} {words.of} {turns.length}
        </span>
        <div role="img" aria-label={label}>
          <Stage key={turn.id} turn={turn} shown={shown} />
        </div>
        <span className="sl-say">{gone ? words[`did_${truth}`] : question}</span>
        <div className="sl-row">
          {picks.map(([id, icon]) => (
            <button key={id} type="button" className="sl-pick" aria-label={words[id]} aria-pressed={guess === id} disabled={locked || gone} onClick={() => setGuess(id)}>
              <span aria-hidden="true">{icon}</span>
              {words[id]}
            </button>
          ))}
        </div>
        <div className="sl-row">
          {gone && !last && !locked ? (
            <button type="button" className="fg-go" onClick={next}>
              {words.next}
            </button>
          ) : (
            <button type="button" className="fg-go" disabled={locked || gone || guess === undefined} onClick={letGo}>
              {words.go}
            </button>
          )}
        </div>
      </div>
      {region}
    </GameShell>
  );
}
