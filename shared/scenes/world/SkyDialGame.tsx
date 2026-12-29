import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { SkyDialGame as SkyDialData } from "./types.js";

const CSS = `
.fg--w-skydial .sd-card{display:flex;align-items:center;justify-content:center;gap:.6rem;width:min(96vw,460px);padding:.5rem;border:4px solid var(--c1);border-radius:18px;background:#fff;color:var(--ink);font-weight:900;font-size:1.15rem}
.fg--w-skydial .sd-pic{font-size:2.8rem;line-height:1.1}
.fg--w-skydial .sd-hear{min-width:48px;min-height:48px;border:3px solid var(--c1);border-radius:999px;background:#fff;cursor:pointer;font-size:1.2rem}
.fg--w-skydial .sd-sky{width:min(90vw,360px);height:auto;border:6px solid #c99a4b;border-radius:180px 180px 18px 18px}
.fg--w-skydial .sd-name{min-height:1.6em;margin:0;color:var(--ink);font-weight:900;font-size:1.2rem}
.fg--w-skydial .sd-dial{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.4rem;padding:.4rem .6rem;border-radius:999px;background:#f3d9a4;border:4px solid #c99a4b}
.fg--w-skydial .sd-turn,.fg--w-skydial .sd-mark{min-width:52px;min-height:52px;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);cursor:pointer;font-size:1.5rem}
.fg--w-skydial .sd-mark[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 55%,white);transform:scale(1.18)}
.fg--w-skydial .sd-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.6rem}
.fg--w-skydial .sd-back{min-height:48px;padding:.3rem 1rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-skydial .sd-done{display:flex;gap:.35rem;min-height:2rem;margin:0;padding:0;list-style:none}
.fg--w-skydial .sd-done li{padding:.1rem .4rem;border-radius:10px;background:#fff;font-size:1.3rem}
`;

type Part = SkyDialData["settings"][number]["id"];

const ICON: Record<Part, string> = { morning: "🌅", day: "☀️", evening: "🌇", night: "🌙" };
const SKY: Record<Part, [string, string]> = {
  morning: ["#8fc4ee", "#ffe0d0"],
  day: ["#3fa9f5", "#cdeeff"],
  evening: ["#5b3f8c", "#ff9a4d"],
  night: ["#0b1640", "#26386f"],
};

/** The window on the dunes. Morning: a low sun rising on the left. Evening: a low sun sinking on the right. */
function Sky({ part, label }: { part: Part | null; label: string }) {
  const [top, low] = part === null ? ["#b9bec9", "#d9dce3"] : SKY[part];
  return (
    <svg className="sd-sky" viewBox="0 0 200 124" role="img" aria-label={label} data-part={part ?? "closed"}>
      <rect width="200" height="62" fill={top} />
      <rect y="62" width="200" height="62" fill={low} />
      {part === "morning" && (
        <g>
          <circle cx="45" cy="80" r="21" fill="#ffd23f" />
          <path d="M45 48V24M36 33l9-10 9 10" stroke="#7a4a00" strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      )}
      {part === "day" && (
        <g stroke="#ffd23f" strokeWidth="5" strokeLinecap="round">
          <circle cx="100" cy="36" r="17" fill="#ffd23f" />
          <path d="M100 6v7M100 59v7M70 36h7M123 36h7M79 15l5 5M116 52l5 5M121 15l-5 5M84 52l-5 5" />
        </g>
      )}
      {part === "evening" && (
        <g>
          <circle cx="155" cy="80" r="21" fill="#ff5a36" />
          <path d="M155 24v24M146 39l9 10 9-10" stroke="#fff" strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      )}
      {part === "night" && (
        <g fill="#fff6c4">
          <path d="M112 16a24 24 0 1 0 17 39 20 20 0 0 1-17-39z" />
          {[[30, 22], [58, 48], [160, 20], [176, 52], [145, 44], [40, 66], [80, 14]].map(([x, y]) => (
            <circle key={`${String(x)}-${String(y)}`} cx={x} cy={y} r="2.6" />
          ))}
        </g>
      )}
      {part === null && (
        <text x="100" y="62" textAnchor="middle" fontSize="44" fontWeight="900" fill="#4a4f5c">
          ?
        </text>
      )}
      <path d="M0 92q45-24 100 0t100-6v38H0z" fill={part === "night" ? "#6d5a3a" : "#e8b865"} />
      <path d="M0 110q60-22 120 0t80-4v18H0z" fill={part === "night" ? "#57472d" : "#d49b45"} />
    </svg>
  );
}

/** A card's picture. No emoji shows pyjamas, so that one is drawn: a child in striped pyjamas beside a bed. */
function CardPic({ card }: { card: SkyDialData["cards"][number] }) {
  if (card.id !== "pyjamas") return <>{card.pic}</>;
  return (
    <svg viewBox="0 0 80 64" width="1.25em" height="1em" data-art="pyjamas" aria-hidden="true">
      {/* bed */}
      <path d="M34 20v40M76 38v22" stroke="#8a5a2b" strokeWidth="5" strokeLinecap="round" />
      <rect x="36" y="40" width="40" height="12" rx="3" fill="#e05a6d" />
      <rect x="38" y="32" width="15" height="9" rx="4" fill="#fff" stroke="#888" />
      {/* child: head, striped top and trousers, bare feet */}
      <circle cx="17" cy="12" r="10" fill="#c98a5e" />
      <path d="M7 11q1-11 10-10t10 10q-10-7-20 0z" fill="#3b2314" />
      <path d="M8 23h18l7 14-6 3-3-6v13H10V34l-3 6-6-3z" fill="#4d8fe0" />
      <path d="M10 47h14l2 13h-7l-2-9-2 9H8z" fill="#4d8fe0" />
      <path d="M10 29h14M10 36h14M10 43h14M10 53h5M20 53h5" stroke="#fff" strokeWidth="2.5" />
      <path d="M8 62h7M19 62h7" stroke="#c98a5e" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

/** Reads a card aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Turn the Sky Dial: one card at a time; turn the sky to when it happens, then keep it. Taking back is allowed. */
export function SkyDialGame({ scene, outcome, onAnswer }: SceneRendererProps<SkyDialData>) {
  useGameStyles("w-skydial", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [kept, setKept] = useState<Part[]>([]);
  // The dial starts shut for every card, so no card is ever already answered.
  const [turned, setTurned] = useState<Part | null>(null);
  const { cards, settings, words, skin, ui } = scene;
  const index = Math.min(kept.length, cards.length - 1);
  const card = cards[index]!;
  const nameOf = (part: Part): string => settings.find((s) => s.id === part)?.name ?? "";

  const turnTo = (part: Part): void => {
    if (locked) return;
    setTurned(part);
    announce(nameOf(part));
  };
  const step = (by: 1 | -1): void => {
    const at = settings.findIndex((s) => s.id === turned);
    const next = at < 0 ? (by === 1 ? 0 : settings.length - 1) : (at + by + settings.length) % settings.length;
    turnTo(settings[next]!.id);
  };
  const keep = (): void => {
    if (locked || turned === null) return;
    const next = [...kept.slice(0, index), turned];
    setKept(next);
    if (next.length === cards.length) send(next.join(","));
    else {
      setTurned(null);
      announce(`${words.card} ${String(next.length + 1)}: ${cards[next.length]!.text}`);
    }
  };
  const back = (): void => {
    if (locked || kept.length === 0) return;
    setTurned(kept[kept.length - 1]!);
    setKept(kept.slice(0, -1));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-skydial">
      <ol className="sd-done" aria-label={words.done}>
        {kept.map((part, i) => (
          <li key={cards[i]!.id} aria-label={`${cards[i]!.text} ${nameOf(part)}`}>
            <CardPic card={cards[i]!} />
            {ICON[part]}
          </li>
        ))}
      </ol>
      <div className="sd-card" role="group" aria-label={`${words.card} ${String(index + 1)} / ${String(cards.length)}`}>
        <span className="sd-pic" aria-hidden="true">
          <CardPic card={card} />
        </span>
        <span>{card.text}</span>
        <button type="button" className="sd-hear" aria-label={words.hear} onClick={() => speak(card.text, words.lang)}>
          🔊
        </button>
      </div>
      <Sky part={turned} label={turned === null ? words.closed : nameOf(turned)} />
      <p className="sd-name">{turned === null ? words.closed : nameOf(turned)}</p>
      <div className="sd-dial" role="group" aria-label={words.dial}>
        <button type="button" className="sd-turn" disabled={locked} aria-label={words.left} onClick={() => step(-1)}>
          ↺
        </button>
        {settings.map((s) => (
          <button key={s.id} type="button" className="sd-mark" disabled={locked} aria-label={s.name} title={s.name} aria-pressed={turned === s.id} onClick={() => turnTo(s.id)}>
            {ICON[s.id]}
          </button>
        ))}
        <button type="button" className="sd-turn" disabled={locked} aria-label={words.right} onClick={() => step(1)}>
          ↻
        </button>
      </div>
      <div className="sd-row">
        <button type="button" className="sd-back" disabled={locked || kept.length === 0} onClick={back}>
          ↩ {words.back}
        </button>
        <button type="button" className="fg-go" disabled={locked || turned === null} onClick={keep}>
          {words.set}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
