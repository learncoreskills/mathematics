import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { numberWords } from "../../world-games/text.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { LastTagGame as LastTagData } from "./types.js";

const CSS = `
.fg--w-lasttag .lt-creek{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.3rem;width:min(94vw,540px);margin:0;padding:.5rem;border-radius:20px;border:4px solid var(--c1);background:color-mix(in srgb,var(--c1) 18%,white);list-style:none}
.fg--w-lasttag .lt-spot{position:relative;width:44px;height:64px;display:flex;flex-direction:column;align-items:center;font-size:2rem;line-height:1.1}
.fg--w-lasttag .lt-gone{visibility:hidden}
.fg--w-lasttag .lt-on{animation:fg-pop .3s ease}
.fg--w-lasttag .lt-mini{font-size:1rem;font-weight:800;min-width:28px;border-radius:8px;border:2px solid var(--c2);background:#fff;color:var(--ink);text-align:center}
.fg--w-lasttag .lt-reeds{font-size:2.4rem;line-height:1;margin-left:.4rem}
.fg--w-lasttag .lt-talk{display:flex;align-items:center;justify-content:center;gap:.8rem;min-height:84px}
.fg--w-lasttag .lt-otter{min-width:110px;min-height:76px;border-radius:999px;border:4px solid var(--c1);background:#fff;font-size:2.4rem;cursor:pointer;box-shadow:0 5px 0 rgba(0,0,0,.22);color:var(--ink)}
.fg--w-lasttag .lt-bubble{min-width:84px;text-align:center;font-size:3rem;font-weight:800;color:var(--ink);border-radius:24px;border:4px solid var(--c2);background:#fff;padding:0 .8rem}
.fg--w-lasttag .lt-fade{animation:lt-fade 1.6s ease forwards}
@keyframes lt-fade{0%,60%{opacity:1}100%{opacity:0}}
.fg--w-lasttag .lt-sign{display:flex;align-items:center;justify-content:center;gap:.6rem;font-size:2.4rem;font-weight:800;color:var(--ink);padding:.3rem 1.2rem;border-radius:14px;border:4px solid #8d6a45;background:#fff}
.fg--w-lasttag .lt-rack{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;width:min(94vw,420px)}
.fg--w-lasttag .lt-tag{width:64px;height:56px;border-radius:12px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.7rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-lasttag .lt-tag[aria-pressed="true"]{background:var(--c2);transform:scale(1.08)}
.fg--w-lasttag button:disabled{opacity:.45;cursor:default}
.fg--w-lasttag .lt-again{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Last Number Tag: tap the otter once per number, then hang the tag that tells how many on the sign. */
export function LastTagGame({ scene, outcome, onAnswer }: SceneRendererProps<LastTagData>) {
  useGameStyles("w-lasttag", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [said, setSaid] = useState(0);
  const [chosen, setChosen] = useState<number | undefined>(undefined);
  const { groups, ask, rack, keep, words, skin, ui } = scene;
  const total = groups.reduce((sum, g) => sum + g.order.length, 0);
  const done = said >= total;

  // The groups are counted one after the other, each starting again from one.
  const starts = groups.map((_, g) => groups.slice(0, g).reduce((sum, x) => sum + x.order.length, 0));
  const counted = (g: number): number => Math.max(0, Math.min(groups[g]!.order.length, said - starts[g]!));
  let current = 0;
  starts.forEach((start, g) => {
    if (said > start) current = g;
  });
  const now = said === 0 ? 0 : said - starts[current]!;

  const count = (): void => {
    const next = said + 1;
    let g = 0;
    starts.forEach((start, i) => {
      if (next > start) g = i;
    });
    const n = next - starts[g]!;
    setSaid(next);
    speak(numberWords(n, words.lang.startsWith("fr") ? "fr" : "en"), words.lang);
    announce(`${n} ${groups[g]!.emoji}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-lasttag">
      {groups.map((group, g) => (
        <ul key={group.name} className="lt-creek" aria-label={`${words.creek}: ${group.name}`}>
          {group.order.map((_, place) => {
            const number = group.order.indexOf(place) + 1;
            const isCounted = number <= counted(g);
            return (
              <li key={place} className={`lt-spot${isCounted && !keep ? " lt-gone" : ""}${isCounted && keep ? " lt-on" : ""}`}>
                <span aria-hidden="true">{group.emoji}</span>
                {isCounted && keep ? <span className="lt-mini">{number}</span> : null}
              </li>
            );
          })}
          {keep ? null : (
            <li className="lt-reeds" aria-label={words.reeds}>
              <span aria-hidden="true">🌾🌾</span>
            </li>
          )}
        </ul>
      ))}
      <div className="lt-talk">
        <button type="button" className="lt-otter" aria-label={words.count} disabled={locked || done} onClick={count}>
          <span aria-hidden="true">🦦👆</span>
        </button>
        {said > 0 ? (
          <p key={said} className={`lt-bubble${keep ? "" : " lt-fade"}`} aria-hidden="true">
            {now}
            {groups.length > 1 ? ` ${groups[current]!.emoji}` : ""}
          </p>
        ) : null}
        <button
          type="button"
          className="lt-again"
          disabled={locked || said === 0}
          onClick={() => {
            setSaid(0);
            setChosen(undefined);
          }}
        >
          {"↺ "}
          {words.again}
        </button>
      </div>
      <p className="lt-sign" aria-label={words.sign}>
        <span aria-hidden="true">{groups[ask]!.emoji}</span>
        <span aria-hidden="true">=</span>
        <span>{chosen ?? "?"}</span>
      </p>
      <div className="lt-rack" role="group" aria-label={words.tags}>
        {rack.map((n) => (
          <button
            key={n}
            type="button"
            className="lt-tag"
            disabled={locked || !done}
            aria-pressed={chosen === n}
            aria-label={`${n}`}
            onClick={() => {
              setChosen(n);
              speak(numberWords(n, words.lang.startsWith("fr") ? "fr" : "en"), words.lang);
              announce(`${n}`);
            }}
          >
            {n}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || !done || chosen === undefined} onClick={() => send(String(chosen))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
