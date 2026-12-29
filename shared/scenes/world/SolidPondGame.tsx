import { useRef, useState, type CSSProperties } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeCatch } from "../../world-games/solidpond.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { Solid } from "./NameTagsGame.js";
import type { SolidPondGame as SolidPondData } from "./types.js";

const LANES = 3;

const CSS = `
.fg--w-solidpond .sp-call{display:flex;align-items:center;justify-content:center;gap:8px;margin:0 auto 8px;width:min(94vw,390px)}
.fg--w-solidpond .sp-sign{flex:1;margin:0;padding:10px;border:3px solid #17212b;border-radius:16px;background:#fff;color:#17212b;font-weight:800;font-size:20px;text-align:center}
.fg--w-solidpond .sp-hear{width:56px;height:56px;border:3px solid #17212b;border-radius:50%;background:var(--c2);font-size:26px;cursor:pointer}
.fg--w-solidpond .sp-pond{width:min(94vw,390px);margin:0 auto;padding:8px 0;border:6px solid #eecb7c;border-radius:40px;background:linear-gradient(#8fd3f4,#4fa8d8);box-sizing:border-box}
.fg--w-solidpond .sp-lane{position:relative;height:92px;overflow:hidden}
.fg--w-solidpond .sp-fish{position:absolute;top:2px;left:var(--at);width:84px;height:88px;padding:2px;border:3px solid #fff;border-radius:50%;background:rgba(255,255,255,.82);cursor:pointer;animation:sp-drift 18s linear infinite;animation-delay:var(--delay)}
.fg--w-solidpond .sp-lane[data-back] .sp-fish{animation-direction:reverse}
.fg--w-solidpond .sp-fish[data-miss]{border-color:#b91c1c;background:#fee2e2}
.fg--w-solidpond .sp-fish svg{display:block;width:100%;height:100%;pointer-events:none}
.fg--w-solidpond .sp-fish:focus-visible,.fg--w-solidpond .sp-hear:focus-visible{outline:4px solid var(--ink)}
.fg--w-solidpond .sp-pond:has(:focus-visible) .sp-fish{animation:none}
.fg--w-solidpond .sp-pond[data-still] .sp-fish{animation-play-state:paused}
@media (hover:hover){.fg--w-solidpond .sp-pond:hover .sp-fish{animation-play-state:paused}}
.fg--w-solidpond .sp-bucket{display:flex;align-items:center;justify-content:center;gap:4px;width:min(94vw,390px);min-height:64px;margin:8px auto 0;border:3px dashed #17212b;border-radius:0 0 28px 28px;background:#fff;color:#17212b;font-weight:800}
.fg--w-solidpond .sp-bucket svg{width:52px;height:52px}
@keyframes sp-drift{from{left:-90px}to{left:100%}}
@media (prefers-reduced-motion:reduce){.fg--w-solidpond .sp-fish{animation:none}}
`;

/** Says the call aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

export function SolidPondGame({ scene, outcome, onAnswer }: SceneRendererProps<SolidPondData>) {
  useGameStyles("w-solidpond", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { solids, calls, words, skin, ui } = scene;
  const [caught, setCaught] = useState<number[]>([]);
  const [missed, setMissed] = useState<number | undefined>(undefined);
  const hear = useRef<HTMLButtonElement>(null);

  const asked = calls[Math.min(caught.length, calls.length - 1)]!;
  const sign = words[`call_${asked}`];
  const describe = (i: number): string => {
    const t = solids[i]!;
    return t.look === "plain" ? words[`plain_${t.solid}`] : words[t.look];
  };

  const hook = (i: number): void => {
    if (locked || caught.length >= calls.length) return;
    const verdict = judgeCatch(asked, solids[i]!.solid);
    if (verdict !== "right") {
      setMissed(i);
      return send(verdict);
    }
    const now = [...caught, i];
    setCaught(now);
    setMissed(undefined);
    // The hooked button leaves the pond, so keyboard focus goes back to the call.
    hear.current?.focus();
    const next = calls[now.length];
    if (next === undefined) return send("right");
    speak(words[`call_${next}`], words.lang);
    announce(`${words.caught} ${words[`call_${next}`]}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-solidpond">
      <div className="sp-call">
        <span aria-hidden="true" style={{ fontSize: 40 }}>🎣</span>
        <p className="sp-sign">{sign}</p>
        <button ref={hear} type="button" className="sp-hear" aria-label={words.hear} onClick={() => speak(sign, words.lang)}>
          <span aria-hidden="true">🔊</span>
        </button>
      </div>
      <div className="sp-pond" role="group" aria-label={words.pond} data-still={outcome === "wrong" ? true : undefined}>
        {Array.from({ length: LANES }, (_, lane) => {
          const inLane = solids.map((_s, i) => i).filter((i) => i % LANES === lane);
          return (
            <div key={lane} className="sp-lane" data-back={lane === 1 ? true : undefined}>
              {inLane.map((i, j) =>
                caught.includes(i) ? null : (
                  <button
                    key={solids[i]!.id}
                    type="button"
                    className="sp-fish"
                    style={{ "--at": `calc(${(j * 100) / inLane.length}% + 4px)`, "--delay": `${-(18 * j) / inLane.length - lane * 2}s` } as CSSProperties}
                    data-miss={outcome === "wrong" && missed === i ? true : undefined}
                    aria-label={`${words.solid} ${i + 1}, ${describe(i)}${outcome === "wrong" && missed === i ? `, ${words.miss}` : ""}`}
                    disabled={locked}
                    onClick={() => hook(i)}
                  >
                    <Solid thing={solids[i]!} />
                  </button>
                ),
              )}
            </div>
          );
        })}
      </div>
      <div className="sp-bucket" role="group" aria-label={words.bucket}>
        <span aria-hidden="true">🪣</span>
        {caught.map((i) => (
          <Solid key={solids[i]!.id} thing={solids[i]!} />
        ))}
        <span>
          {caught.length} {words.of} {calls.length}
        </span>
      </div>
      {region}
    </GameShell>
  );
}
