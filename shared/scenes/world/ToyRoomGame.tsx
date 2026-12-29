import { useEffect, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { ToyRoomGame as ToyRoomData } from "./types.js";

const CSS = `
.fg--w-toyroom .tr-hear{min-height:52px;padding:.3rem 1.3rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;font-size:1.05rem;cursor:pointer}
.fg--w-toyroom .tr-room{display:flex;flex-wrap:wrap;justify-content:center;gap:.6rem;width:100%}
.fg--w-toyroom .tr-station{position:relative;width:224px;height:180px;border-radius:18px;border:3px solid color-mix(in srgb,var(--c1) 45%,white);background:linear-gradient(#f4f9ff 0 170px,#d9b98a 170px)}
.fg--w-toyroom .tr-station svg{position:absolute;left:0;top:0;pointer-events:none}
.fg--w-toyroom .tr-front{z-index:2}
.fg--w-toyroom .tr-toy{position:absolute;z-index:1;width:48px;height:48px;padding:0;display:grid;place-items:center;font-size:2.1rem;line-height:1;border:2px dashed transparent;border-radius:50%;background:transparent;cursor:pointer}
.fg--w-toyroom .tr-toy:hover:not(:disabled){border-color:var(--c1)}
.fg--w-toyroom .tr-toy[aria-pressed="true"]{border:3px solid var(--ink);background:var(--c2)}
`;

/** Reads the clue aloud for children who cannot read yet; silent where the browser has no speech. */
export function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

type Rel = ToyRoomData["toys"][number]["rel"];

/** Height of the surface a toy sits on, for the furniture that has a top. */
const TOP: Record<string, number> = { table: 90, chair: 100, bed: 95 };

/** Where a toy's 48px button goes; `slot` is its place among the `n` toys sharing that spot. */
export function place(at: string, rel: Rel,slot: number, n: number): { left: number; top: number } {
  if (rel === "next") return { left: n === 1 ? 148 : 124 + slot * 50, top: 122 };
  const left = n === 1 ? 44 : 20 + slot * 52;
  if (rel === "under") return { left, top: 122 };
  // A toy inside a holder shows its upper half above the front wall; the wagon's wall is higher, to leave room below.
  if (rel === "in") return { left, top: at === "wagon" ? 68 : 86 };
  return { left, top: (TOP[at] ?? 90) - 48 };
}

const WOOD = "#9c6b3f";
const DARK = "#6e4726";

/** The part of the furniture behind the toys. */
export function Back({ id }: { id: string }) {
  switch (id) {
    case "table":
      return (
        <g fill={WOOD}>
          <rect x="4" y="90" width="116" height="11" rx="3" />
          <rect x="9" y="100" width="9" height="70" />
          <rect x="106" y="100" width="9" height="70" />
        </g>
      );
    case "chair":
      return (
        <g fill="#c0562f">
          <rect x="6" y="34" width="12" height="136" rx="4" />
          <rect x="6" y="100" width="114" height="11" rx="3" />
          <rect x="108" y="108" width="10" height="62" />
        </g>
      );
    case "bed":
      return (
        <g>
          <rect x="3" y="62" width="10" height="108" rx="4" fill={DARK} />
          <rect x="111" y="84" width="10" height="86" rx="4" fill={DARK} />
          <rect x="10" y="95" width="104" height="20" rx="6" fill="#6c8fd6" />
          <rect x="14" y="85" width="24" height="12" rx="6" fill="#fff" stroke="#6c8fd6" strokeWidth="2" />
        </g>
      );
    case "box":
      return <rect x="10" y="100" width="108" height="20" fill={DARK} />;
    case "basket":
      return <ellipse cx="64" cy="110" rx="58" ry="11" fill={DARK} />;
    default:
      return <rect x="10" y="82" width="108" height="14" fill="#8e2f2f" />;
  }
}

/** The front wall of a holder, drawn over a toy that is inside it. */
export function Front({ id }: { id: string }) {
  switch (id) {
    case "box":
      return (
        <g>
          <rect x="10" y="112" width="108" height="58" fill="#d8a35d" stroke={DARK} strokeWidth="3" />
          <path d="M64 112 V168" stroke={DARK} strokeWidth="2" />
        </g>
      );
    case "basket":
      return (
        <g>
          <path d="M6 110 Q64 128 122 110 L108 169 L20 169 Z" fill="#c8924a" stroke={DARK} strokeWidth="3" />
          <path d="M12 134 H116 M16 152 H112" stroke={DARK} strokeWidth="3" strokeDasharray="10 6" />
        </g>
      );
    case "wagon":
      return (
        <g>
          <rect x="6" y="94" width="116" height="28" rx="5" fill="#d64545" />
          <path d="M16 122 V156 M112 122 V156" stroke="#555" strokeWidth="5" />
          <circle cx="16" cy="157" r="12" fill="#333" />
          <circle cx="112" cy="157" r="12" fill="#333" />
          <circle cx="16" cy="157" r="4" fill="#ddd" />
          <circle cx="112" cy="157" r="4" fill="#ddd" />
        </g>
      );
    default:
      return null;
  }
}

/** Toy Spotter: hear where a toy is, then tap the toy in that place (two toys and Go on the top tier). */
export function ToyRoomGame({ scene, outcome, onAnswer }: SceneRendererProps<ToyRoomData>) {
  useGameStyles("w-toyroom", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { count, stations, toys, words, skin, ui, ariaLabel } = scene;
  const [chosen, setChosen] = useState<string[]>([]);
  const clue = ariaLabel ?? "";

  useEffect(() => {
    speak(clue, words.lang);
  }, [clue, words.lang]);

  const tap = (id: string, name: string): void => {
    if (locked) return;
    announce(name);
    if (count === 1) {
      setChosen([id]);
      send(id);
      return;
    }
    // A second tap puts a toy back; a third toy takes the place of the first one picked.
    setChosen((now) => (now.includes(id) ? now.filter((x) => x !== id) : [...now, id].slice(-count)));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-toyroom">
      <button type="button" className="tr-hear" onClick={() => speak(clue, words.lang)}>
        <span aria-hidden="true">🔊 </span>
        {words.hear}
      </button>
      <div className="tr-room" role="group" aria-label={words.room}>
        {stations.map((s) => (
          <div key={s.id} className="tr-station" data-thing={s.id}>
            <svg width="224" height="180" viewBox="0 0 224 180" aria-hidden="true">
              <Back id={s.id} />
            </svg>
            {toys
              .filter((t) => t.at === s.id)
              .map((t, _, here) => {
                const group = here.filter((o) => o.rel === t.rel);
                return (
                  <button key={t.id} type="button" className="tr-toy" style={place(s.id, t.rel, group.indexOf(t), group.length)} aria-label={t.name} aria-pressed={chosen.includes(t.id)} disabled={locked} onClick={() => tap(t.id, t.name)}>
                    <span aria-hidden="true">{t.emoji}</span>
                  </button>
                );
              })}
            <svg className="tr-front" width="224" height="180" viewBox="0 0 224 180" aria-hidden="true">
              <Front id={s.id} />
            </svg>
          </div>
        ))}
      </div>
      {count > 1 && (
        <button type="button" className="fg-go" disabled={locked || chosen.length < count} onClick={() => send([...chosen].sort().join(","))}>
          {ui["go"]}
        </button>
      )}
      {region}
    </GameShell>
  );
}
