import { useState } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeSigns, photoName, type DuckPhoto, type Sign } from "../../world-games/ducksigns.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { DuckSignsGame as DuckSignsData } from "./types.js";

const CSS = `
.fg--w-ducksigns .ds-photos{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;width:100%}
.fg--w-ducksigns .ds-photo{display:flex;flex-direction:column;align-items:center;gap:4px;min-width:200px;max-width:100%;padding:6px 8px;border-radius:16px;border:4px solid #b9c6d0;background:linear-gradient(#e4f6ff,#a9dcf5);color:var(--ink);cursor:pointer}
.fg--w-ducksigns .ds-photo[aria-pressed="true"]{border-color:var(--ink);box-shadow:0 0 0 4px var(--c2)}
.fg--w-ducksigns .ds-photo:disabled{cursor:default}
.fg--w-ducksigns .ds-row{display:flex;align-items:flex-end;justify-content:center;gap:2px;max-width:100%}
.fg--w-ducksigns .ds-row svg{flex:0 1 30px;min-width:0;height:auto}
.fg--w-ducksigns .ds-flag{font-size:1.8rem;line-height:1}
.fg--w-ducksigns .ds-chosen{min-height:1.4em;padding:0 8px;border-radius:999px;background:#fff;font-size:.95rem;font-weight:800}
.fg--w-ducksigns .ds-signs{display:flex;flex-wrap:wrap;justify-content:center;gap:10px}
.fg--w-ducksigns .ds-sign{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:96px;min-width:130px;max-width:260px;padding:6px 16px;border-radius:16px;border:4px solid var(--c1);background:#fff;color:var(--ink);font-size:1.2rem;font-weight:900;cursor:pointer}
.fg--w-ducksigns .ds-pic{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:center;gap:2px;min-height:34px;font-size:1.5rem;line-height:1}
.fg--w-ducksigns .ds-hear{min-height:48px;padding:4px 18px;border-radius:999px;border:3px solid var(--c1);background:#fff;color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer}
.fg--w-ducksigns .ds-sign:disabled{cursor:default}
`;

const ICON: Record<Sign, string> = { place: "🚩", amount: "🎩", none: "✖" };
const SIGNS: readonly Sign[] = ["place", "amount", "none"];

function Duck({ hat, faceLeft }: { hat: boolean; faceLeft: boolean }) {
  return (
    <svg width="30" height="46" viewBox="0 0 30 46" aria-hidden="true" data-hat={hat}>
      <g transform={faceLeft ? undefined : "translate(30 0) scale(-1 1)"}>
        <ellipse cx="17" cy="36" rx="12" ry="8" fill="#ffd83d" stroke="#5a4300" strokeWidth="2" />
        <circle cx="12" cy="24" r="7" fill="#ffd83d" stroke="#5a4300" strokeWidth="2" />
        <path d="M6 24 L0 27 L6 29 Z" fill="#f08a1d" />
        <circle cx="10" cy="22" r="1.6" fill="#222" />
      </g>
      {hat && <path d={faceLeft ? "M12 1 L20 18 L4 18 Z" : "M18 1 L26 18 L10 18 Z"} fill="#d6322a" stroke="#4d0d09" strokeWidth="2" strokeLinejoin="round" />}
    </svg>
  );
}

function Photo({ photo, count }: { photo: DuckPhoto; count: number }) {
  const flag = <span className="ds-flag">🚩</span>;
  return (
    <span className="ds-row" aria-hidden="true">
      {photo.flag === "left" && flag}
      {Array.from({ length: count }, (_, i) => (
        <Duck key={i} hat={photo.hats.includes(i + 1)} faceLeft={photo.flag === "left"} />
      ))}
      {photo.flag === "right" && flag}
    </span>
  );
}

/** A small spot in a line, with or without a party hat. */
function Spot({ hat }: { hat: boolean }) {
  return (
    <svg width="18" height="32" viewBox="0 0 18 32" aria-hidden="true">
      <circle cx="9" cy="23" r="8" fill="#ffd83d" stroke="#5a4300" strokeWidth="2" />
      {hat && <path d="M9 1 L16 15 L2 15 Z" fill="#d6322a" stroke="#4d0d09" strokeWidth="2" strokeLinejoin="round" />}
    </svg>
  );
}

/** The picture on a sign: one hat at a place in a line from the flag, a bunch of hats, or a cross. */
function SignPicture({ sign, place, many, last }: { sign: Sign; place: number; many: number; last: boolean }) {
  if (sign === "none") return <span className="ds-pic" aria-hidden="true">✖</span>;
  if (sign === "amount") {
    return (
      <span className="ds-pic" aria-hidden="true">
        {Array.from({ length: many }, (_, i) => (
          <span key={i}>🎩</span>
        ))}
      </span>
    );
  }
  return (
    <span className="ds-pic" aria-hidden="true">
      <span>🚩</span>
      {last ? (
        <>
          <Spot hat={false} />
          <span>…</span>
          <Spot hat />
          <span>┃</span>
        </>
      ) : (
        Array.from({ length: place }, (_, i) => <Spot key={i} hat={i === place - 1} />)
      )}
    </span>
  );
}

/** Reads words aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Duck Photos: put every photo on the sign that tells about its hats (a place, an amount, or neither). */
export function DuckSignsGame({ scene, outcome, onAnswer }: SceneRendererProps<DuckSignsData>) {
  useGameStyles("w-ducksigns", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { count, place, many, last, photos, signs, words, skin, ui, ariaLabel } = scene;
  const [chosen, setChosen] = useState<(Sign | undefined)[]>(() => photos.map(() => undefined));
  const [at, setAt] = useState(0);

  const put = (sign: Sign) => {
    speak(signs[sign], words.lang);
    const next = chosen.map((c, i) => (i === at ? sign : c));
    setChosen(next);
    announce(`${words.photo} ${String(at + 1)}: ${signs[sign]}`);
    const open = next.findIndex((c) => c === undefined);
    if (open >= 0) setAt(open);
  };
  const done = chosen.every((c): c is Sign => c !== undefined);

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-ducksigns">
      <button type="button" className="ds-hear" onClick={() => speak(`${ariaLabel}${SIGNS.map((s) => signs[s]).join(". ")}.`, words.lang)}>
        {"🔊 "}
        {words.hear}
      </button>
      <div className="ds-photos" role="group" aria-label={words.photos}>
        {photos.map((photo, i) => {
          const sign = chosen[i];
          return (
            <button
              key={i}
              type="button"
              className="ds-photo"
              aria-label={`${photoName(i, photo, count, words)}${sign === undefined ? "" : `. ${signs[sign]}`}`}
              aria-pressed={at === i}
              disabled={locked}
              onClick={() => setAt(i)}
            >
              <Photo photo={photo} count={count} />
              <span className="ds-chosen">{sign === undefined ? "?" : `${ICON[sign]} ${signs[sign]}`}</span>
            </button>
          );
        })}
      </div>
      <div className="ds-signs" role="group" aria-label={words.signs}>
        {SIGNS.map((sign) => (
          <button key={sign} type="button" className="ds-sign" aria-label={signs[sign]} disabled={locked} onClick={() => put(sign)}>
            <SignPicture sign={sign} place={place} many={many} last={last} />
            {signs[sign]}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || !done} onClick={() => done && send(judgeSigns(photos, { count, place, many }, chosen as Sign[]))}>
        {ui["done"]}
      </button>
      {region}
    </GameShell>
  );
}
