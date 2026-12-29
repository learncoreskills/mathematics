import { useState, type CSSProperties } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { speak } from "./ToyRoomGame.js";
import type { DanceMakerGame as DanceData } from "./types.js";

const CSS = `
.fg--w-dance .dm-stage{width:min(94vw,420px);border:4px solid var(--c1);border-radius:20px;background:linear-gradient(#2d2458,#59468f);display:block}
.fg--w-dance .dm-robot{transform:translate(var(--to-x),var(--to-y));animation:dm-go 1.5s ease-in-out both}
@keyframes dm-go{0%,25%{transform:translate(var(--from-x),var(--from-y))}80%,100%{transform:translate(var(--to-x),var(--to-y))}}
.fg--w-dance .dm-still{display:none}
@media (prefers-reduced-motion:reduce){.fg--w-dance .dm-robot{animation:none}.fg--w-dance .dm-still{display:inline}}
.fg--w-dance .dm-row{display:flex;flex-wrap:wrap;gap:.6rem;justify-content:center;width:min(94vw,520px)}
.fg--w-dance .dm-btn{min-width:56px;min-height:48px;padding:.3rem .9rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-dance .dm-btn[aria-pressed="true"]{background:var(--c2)}
.fg--w-dance .dm-box{min-width:104px;min-height:56px;padding:.3rem .5rem;border:3px dashed var(--c1);border-radius:12px;background:#fff;color:var(--ink);font-weight:800;text-align:center;list-style:none}
.fg--w-dance .dm-box[data-next="true"]{border-style:solid;background:var(--c2)}
.fg--w-dance .dm-card{min-width:104px;min-height:54px;padding:.3rem .9rem;border:3px solid var(--c1);border-radius:14px;background:#fff;color:var(--ink);font-size:1.15rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-dance .dm-card:disabled{opacity:.35;cursor:default}
.fg--w-dance .dm-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
`;

const at = ([x, y]: [number, number]): [number, number] => [30 + x * 60, 30 + y * 60];

/** A robot with a pointed nose and one eye at the front, so which way it faces is plain to see. */
function Robot({ facing, ghost }: { facing: "left" | "right"; ghost: boolean }) {
  return (
    <g transform={facing === "left" ? "scale(-1,1)" : undefined} opacity={ghost ? 0.75 : 1}>
      <rect x="-17" y="-18" width="32" height="34" rx="9" fill={ghost ? "#eef6ff" : "#ffb02e"} stroke="#222" strokeWidth="2.5" />
      <path d="M15 -6 L28 1 L15 8 Z" fill="#e8503a" stroke="#222" strokeWidth="2" />
      <circle cx="6" cy="-7" r="4.5" fill="#222" />
      <path d="M-4 -18 v-8" stroke="#222" strokeWidth="2.5" />
      <circle cx="-4" cy="-28" r="3.5" fill="#e8503a" />
      <path d="M-10 16 v8 h7 M6 16 v8 h7" fill="none" stroke="#222" strokeWidth="3.5" />
    </g>
  );
}

/** Dance Maker: watch the ghost robot's steps, line up one word card per step, then watch your own robot do them. */
export function DanceMakerGame({ scene, outcome, onAnswer }: SceneRendererProps<DanceData>) {
  useGameStyles("w-dance", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { path, says, facing, teddy, footprint, cards, words, ui, ariaLabel } = scene;
  const [chosen, setChosen] = useState<string[]>([]);
  // Which dance is on stage (the ghost's or the child's), which step of it, and whether the steps follow on by themselves.
  const [show, setShow] = useState({ mine: false, step: 0, playing: true, run: 0 });
  const steps = says.length;
  const next = chosen.length < steps ? says[chosen.length] : undefined;
  const allowed = next === undefined ? [] : next === "updown" ? ["up", "down"] : next === "nose" ? ["forwards", "backwards"] : ["towards", "away"];
  const icons = { updown: "↕", nose: "👃", teddy: "🧸" };
  const boxNames = { updown: words.updownBox, nose: words.noseBox, teddy: words.teddyBox };
  const name = (id: string): string => cards.find((c) => c.id === id)?.name ?? id;

  // The child's robot moves as the chosen words say.
  const own: [number, number][] = [path[0]!];
  const f = facing === "right" ? 1 : -1;
  const t = teddy === "left" ? -1 : 1;
  const sideways: Record<string, number> = { forwards: f, backwards: -f, towards: t, away: -t };
  for (const id of chosen) {
    const [x, y] = own[own.length - 1]!;
    const dy = id === "up" ? -1 : id === "down" ? 1 : 0;
    own.push([Math.min(6, Math.max(0, x + (sideways[id] ?? 0))), Math.min(4, Math.max(0, y + dy))]);
  }
  const shown = show.mine ? own : path;
  const from = at(shown[show.step]!);
  const to = at(shown[show.step + 1] ?? shown[show.step]!);
  const vars = { "--from-x": `${from[0]}px`, "--from-y": `${from[1]}px`, "--to-x": `${to[0]}px`, "--to-y": `${to[1]}px` } as CSSProperties;
  const watch = (step: number, playing: boolean, mine = false): void => setShow((s) => ({ mine, step, playing, run: s.run + 1 }));
  const rules = [words.updownRule, says.includes("nose") ? words.noseRule : "", teddy !== undefined ? words.teddyRule : ""].filter((r) => r !== "");

  return (
    <GameShell skin={scene.skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-dance">
      <button type="button" className="dm-btn" onClick={() => speak([ariaLabel, ...rules].join(" ").replace(/[↕👃🧸]/gu, ""), words.lang)}>
        <span aria-hidden="true">🔊 </span>
        {words.hear}
      </button>
      <svg className="dm-stage" viewBox="0 0 420 300" role="img" aria-label={words.stage}>
        {/* Teddy is on stage only for a Teddy step, level with the robot, so the step is straight towards or away. */}
        {teddy !== undefined && says[show.step] === "teddy" ? (
          <g data-teddy={teddy}>
            <line x1="30" y1={from[1]} x2="390" y2={from[1]} stroke="#f6a6c1" strokeWidth="3" strokeDasharray="8 8" />
            <g transform={`translate(${teddy === "left" ? 0 : 360},${from[1] - 30})`}>
              <rect width="60" height="60" rx="14" fill="#f6a6c1" />
              <text x="30" y="45" textAnchor="middle" fontSize="42">
                🧸
              </text>
            </g>
          </g>
        ) : null}
        <g key={show.run + "-" + show.step} data-step={show.step} data-mine={show.mine}>
          <g className={footprint ? undefined : "dm-still"} transform={`translate(${from[0]},${from[1]})`}>
            <circle r="24" fill="none" stroke="#fff" strokeWidth="3" strokeDasharray="4 7" />
          </g>
          <g
            className="dm-robot"
            style={vars}
            onAnimationEnd={() => {
              if (show.playing && show.step + 1 < shown.length - 1) watch(show.step + 1, true, show.mine);
            }}
          >
            <Robot facing={facing} ghost={!show.mine} />
          </g>
        </g>
      </svg>
      <p>{`${show.mine ? words.mine : words.ghost}: ${words.step} ${String(show.step + 1)}`}</p>
      <div className="dm-row" role="group" aria-label={words.watch}>
        <button type="button" className="dm-btn" onClick={() => watch(0, true)}>
          {"🔁 "}
          {words.watch}
        </button>
        {says.map((_, i) => (
          <button key={i} type="button" className="dm-btn" aria-label={`${words.step} ${String(i + 1)}`} aria-pressed={!show.mine && show.step === i} onClick={() => watch(i, false)}>
            {i + 1}
          </button>
        ))}
      </div>
      {rules.map((r) => (
        <p key={r}>{r}</p>
      ))}
      <ol className="dm-row" aria-label={words.boxes}>
        {says.map((say, i) => (
          <li key={i} className="dm-box" data-say={say} data-next={i === chosen.length}>
            <span aria-hidden="true">{`${String(i + 1)} ${icons[say]}`}</span>
            <span className="dm-sr">{boxNames[say]}</span>
            <br />
            {chosen[i] !== undefined ? name(chosen[i]!) : "…"}
          </li>
        ))}
      </ol>
      <div className="dm-row">
        {cards.map((c) => (
          <button
            key={c.id}
            type="button"
            className="dm-card"
            disabled={locked || !allowed.includes(c.id)}
            onClick={() => {
              setChosen([...chosen, c.id]);
              announce(c.name);
              speak(c.name, words.lang);
            }}
          >
            {c.name}
          </button>
        ))}
      </div>
      <div className="dm-row">
        <button
          type="button"
          className="dm-btn"
          disabled={locked || chosen.length === 0}
          onClick={() => {
            setChosen(chosen.slice(0, -1));
            watch(0, false);
          }}
        >
          {ui["undo"]}
        </button>
        <button
          type="button"
          className="fg-go"
          disabled={locked || chosen.length !== steps}
          onClick={() => {
            watch(0, true, true);
            send(chosen.join(","));
          }}
        >
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
