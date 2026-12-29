import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { KitCheckGame as KitData } from "./types.js";

const CSS = `
.fg--w-kitcheck .kc-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:stretch;gap:.5rem}
.fg--w-kitcheck .kc-card{display:flex;flex-direction:column;align-items:center;gap:.3rem;width:min(46vw,210px);padding:.5rem;border:4px solid var(--c1);border-radius:18px;background:#fff;color:var(--ink);font-weight:800}
.fg--w-kitcheck .kc-grid{display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(3,2.4rem);width:100%;place-items:center;font-size:1.7rem;line-height:1}
.fg--w-kitcheck .kc-stop{min-width:88px;min-height:104px;padding:.3rem .5rem;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.15rem;border:4px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-kitcheck .kc-stop[aria-pressed="true"]{background:var(--c2);box-shadow:0 0 0 4px var(--ink)}
.fg--w-kitcheck .kc-mark{display:flex;justify-content:center;gap:.3rem}
.fg--w-kitcheck .kc-unit{display:flex;flex-direction:column;align-items:center;font-size:1.5rem;line-height:1.15;border:2px solid var(--c1);border-radius:10px;padding:.1rem}
.fg--w-kitcheck .kc-unit span{min-height:1.75rem}
.fg--w-kitcheck .kc-pair{display:flex;flex-direction:column;align-items:center;justify-content:space-between;min-width:2.2rem;min-height:4.4rem;font-size:1.7rem;line-height:1.2}
.fg--w-kitcheck button:disabled{cursor:default}
`;

/** Reads a dial position aloud, where the browser can. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.9;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Kit Check: compare the detectives with their things, set the dial (short, just enough, extra) and send it. */
export function KitCheckGame({ scene, outcome, onAnswer }: SceneRendererProps<KitData>) {
  useGameStyles("w-kitcheck", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { sides, dial, messy, words, skin, ui } = scene;
  const [set, setSet] = useState<string | undefined>(undefined);

  const children = sides.find((s) => s.who === "children")!;
  const things = sides.find((s) => s.who === "things")!;

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-kitcheck">
      <div className="kc-row">
        {sides.map((side) => (
          <div key={side.who} className="kc-card" role="group" aria-label={side.label}>
            <span aria-hidden="true">
              {side.emoji} {side.label}
            </span>
            <div className="kc-grid">
              {Array.from({ length: 12 }, (_, at) => {
                const cell = side.cells.find((c) => c.at === at);
                const shift = messy ? `translate(${String(((at * 7) % 5) * 3 - 6)}px,${String(((at * 5) % 3) * 6 - 6)}px)` : undefined;
                return cell ? (
                  <span key={at} role="img" aria-label={side.label} style={{ transform: shift }}>
                    {cell.emoji}
                  </span>
                ) : (
                  <span key={at} aria-hidden="true" />
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <div className="kc-row" role="group" aria-label={words.dial}>
        {dial.map((stop) => (
          <button
            key={stop.id}
            type="button"
            className="kc-stop"
            aria-label={stop.label}
            aria-pressed={set === stop.id}
            disabled={locked}
            onClick={() => {
              setSet(stop.id);
              announce(stop.label);
              speak(stop.label, words.lang);
            }}
          >
            <span className="kc-mark" aria-hidden="true">
              {stop.art.map((column, i) => (
                <span key={i} className="kc-unit">
                  {column.map((picture) => (
                    <span key={picture}>{picture}</span>
                  ))}
                </span>
              ))}
            </span>
            <span aria-hidden="true">{stop.label}</span>
          </button>
        ))}
      </div>
      <div className="kc-row">
        <button
          type="button"
          className="fg-go"
          disabled={locked || set === undefined}
          onClick={() => {
            if (set !== undefined) send(set);
          }}
        >
          {words.send}
        </button>
      </div>
      {outcome === "correct" && (
        // Only after a right answer: one child to one thing, so the child sees who or what is left.
        <div className="kc-row" role="img" aria-label={words.pairs}>
          {Array.from({ length: Math.max(children.count, things.count) }, (_, i) => (
            <span key={i} className="kc-pair" aria-hidden="true">
              <span>{i < children.count ? "🧒" : "\u00a0"}</span>
              <span>{i < things.count ? things.emoji : "👐"}</span>
            </span>
          ))}
        </div>
      )}
      {region}
    </GameShell>
  );
}
