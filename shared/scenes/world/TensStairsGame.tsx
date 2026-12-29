import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { boardSlip, chantId, ROOM, slipId, topId, wrongNumbers, type StairSlip } from "../../world-games/tensstairs.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TensStairsGame as TensStairsData } from "./types.js";

const CSS = `
.fg--w-tensstairs .ts-goal{margin:0;padding:4px 16px;border-radius:999px;background:#fff;box-shadow:0 0 0 3px var(--c1);font-weight:800;font-size:22px;color:var(--ink)}
.fg--w-tensstairs .ts-stairs{display:flex;align-items:flex-end;justify-content:center;gap:2px;width:100%;min-height:176px;padding:6px 2px;border-radius:18px;background:linear-gradient(#e8f6ff 70%,#8fd0f2)}
.fg--w-tensstairs .ts-col{flex:1 1 0;min-width:0;max-width:40px;display:flex;flex-direction:column;align-items:stretch;gap:1px}
.fg--w-tensstairs .ts-sign{min-height:20px;text-align:center;font-weight:800;font-size:14px;color:#12351d}
.fg--w-tensstairs .ts-rod{height:11px;border:1px solid #7a4a12;border-radius:2px;background:repeating-linear-gradient(90deg,#f3b95f 0,#f3b95f calc(10% - 1px),#7a4a12 calc(10% - 1px),#7a4a12 10%)}
.fg--w-tensstairs .ts-new .ts-rod:first-of-type{background:repeating-linear-gradient(90deg,#ffe27a 0,#ffe27a calc(10% - 1px),#7a4a12 calc(10% - 1px),#7a4a12 10%)}
.fg--w-tensstairs .ts-new{animation:fg-pop .35s ease}
.fg--w-tensstairs .ts-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:12px}
.fg--w-tensstairs .ts-btn{min-width:72px;min-height:52px;padding:4px 14px;border:3px solid #7a4a12;border-radius:14px;background:#ffe9c2;color:#3d2405;font-family:inherit;font-weight:800;font-size:20px;cursor:pointer}
.fg--w-tensstairs .ts-btn:disabled{opacity:.45;cursor:default}
.fg--w-tensstairs .ts-line{margin:0;text-align:center;font-weight:700;color:var(--ink)}
`;

export function TensStairsGame({ scene, outcome, onAnswer }: SceneRendererProps<TensStairsData>) {
  useGameStyles("w-tensstairs", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { mode, built, target, choices, board, words, skin, ui } = scene;
  // Steps standing, and (first two tiers) how many of them have their number.
  const [steps, setSteps] = useState(built);
  const [named, setNamed] = useState(built);
  const waiting = mode !== "find" && steps > named;
  const reveal = outcome !== "pending";
  // Numbered staircases end at 100; the blank one has spare room, so filling it up is never the answer.
  const most = mode === "find" ? ROOM : 10;
  const signs = mode === "on" ? board : (choices[steps - built - 1] ?? []);

  const say = (n: number): void => {
    announce(`${words.number} ${String(n)}`);
    if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
    const line = new window.SpeechSynthesisUtterance(String(n));
    line.lang = words.lang;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(line);
  };

  const add = (): void => {
    if (locked || waiting || steps >= most) return;
    setSteps(steps + 1);
    // No count is spoken: saying the tens is the child's job.
    announce(words.added);
  };

  const remove = (): void => {
    if (locked || steps <= built) return;
    setSteps(steps - 1);
    setNamed(Math.min(named, steps - 1));
    announce(words.removed);
  };

  const choose = (n: number): void => {
    if (locked || !waiting) return;
    if (n === steps * 10) {
      setNamed(steps);
      say(n);
      if (mode === "chant" && steps === 10) send(chantId(built));
      return;
    }
    const wrong = wrongNumbers(steps);
    const slip = mode === "on" ? boardSlip(n, steps) : (Object.keys(wrong) as StairSlip[]).find((s) => wrong[s] === n);
    if (slip !== undefined) send(slipId(slip));
  };

  // The second tier starts from the one sign on its top step; a new step gets its sign only when the child finds it.
  const signed = (k: number): boolean => reveal || (mode !== "find" && k <= named && (mode === "chant" || k >= built));

  const removeButton = (
    <button type="button" className="ts-btn" aria-label={words.remove} disabled={locked || steps <= built} onClick={remove}>
      <span aria-hidden="true">➖ 🪜</span>
    </button>
  );

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-tensstairs">
      {mode !== "chant" && (
        <p className="ts-goal">
          <span aria-hidden="true">🚩 </span>
          {words.goal} {target}
        </p>
      )}
      <div className="ts-stairs" role="group" aria-label={words.stairs}>
        {Array.from({ length: steps }, (_, i) => i + 1).map((k) => (
          <div key={k} className={`ts-col${k > built && k === steps ? " ts-new" : ""}`} role="img" aria-label={signed(k) ? `${words.step} ${String(k * 10)}` : words.step}>
            <span className="ts-sign">{signed(k) ? k * 10 : waiting && k === steps ? "?" : ""}</span>
            {Array.from({ length: k }, (_, rod) => (
              <span key={rod} className="ts-rod" />
            ))}
          </div>
        ))}
        {/* Empty room to the right, so the staircase grows from the same place. */}
        {Array.from({ length: ROOM - steps }, (_, i) => (
          <div key={`room${String(i)}`} className="ts-col" aria-hidden="true" />
        ))}
      </div>
      {waiting ? (
        <>
          <p className="ts-line">{words.ask}</p>
          <div className="ts-row" role="group" aria-label={words.numbers}>
            {signs.map((n) => (
              <button key={n} type="button" className="ts-btn" aria-label={`${words.number} ${String(n)}`} disabled={locked} onClick={() => choose(n)}>
                {n}
              </button>
            ))}
          </div>
          {mode === "on" && <div className="ts-row">{removeButton}</div>}
        </>
      ) : (
        <div className="ts-row">
          <button type="button" className="ts-btn" aria-label={words.add} disabled={locked || steps >= most} onClick={add}>
            <span aria-hidden="true">➕ 🪜</span>
          </button>
          {mode !== "chant" && (
            <>
              {removeButton}
              <button type="button" className="fg-go" disabled={locked} onClick={() => send(topId(steps))}>
                {words.done}
              </button>
            </>
          )}
        </div>
      )}
      {region}
    </GameShell>
  );
}
