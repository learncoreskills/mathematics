import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeGift } from "../../world-games/gift.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { GiftGame as GiftData } from "./types.js";

const CSS = `
.fg--w-gift .gi-card{width:min(96vw,620px);padding:.6rem;border:4px solid var(--c1);border-radius:20px;background:#fff;display:flex;flex-direction:column;gap:.5rem;align-items:center;color:var(--ink)}
.fg--w-gift .gi-wish{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.5rem;margin:0;font-weight:800}
.fg--w-gift .gi-big{font-size:2.2rem}
.fg--w-gift .gi-row{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.4rem;margin:0;padding:0;list-style:none}
.fg--w-gift .gi-spot{min-width:44px;min-height:50px;display:grid;place-items:center;border:3px dashed var(--c2);border-radius:12px;font-size:1.8rem}
.fg--w-gift .gi-pad{min-width:64px;min-height:60px;display:grid;justify-items:center;padding:.2rem .5rem;border:4px solid var(--c1);border-radius:18px;background:#fff;color:var(--ink);font-size:1.8rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.22)}
.fg--w-gift .gi-pad small{font-size:.85rem}
.fg--w-gift .gi-undo{min-height:48px;padding:.2rem .9rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
.fg--w-gift button:disabled{opacity:.5;cursor:default}
.fg--w-gift button:focus-visible{outline:4px solid var(--ink);outline-offset:2px}
`;

/** Song for a Friend: invent a repeating part, build the song with it, then say the part. */
export function GiftGame({ scene, outcome, onAnswer }: SceneRendererProps<GiftData>) {
  useGameStyles("w-gift", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { friend, liked, sounds, check, words, skin, ui } = scene;
  const [song, setSong] = useState<string[]>([]);
  const [card, setCard] = useState<string[]>([]);
  const soundOf = (id: string) => sounds.find((s) => s.id === id)!;
  const full = song.length === check.spots;

  const pads = (label: string, off: boolean, add: (id: string) => void, undoOff: boolean, undo: () => void) => (
    <div className="gi-row" role="group" aria-label={label}>
      {sounds.map((s) => (
        <button
          key={s.id}
          type="button"
          className="gi-pad"
          disabled={locked || off}
          aria-label={s.name}
          onClick={() => {
            add(s.id);
            announce(s.name);
          }}
        >
          <span aria-hidden="true">{s.emoji}</span>
          <small aria-hidden="true">{s.name}</small>
        </button>
      ))}
      <button type="button" className="gi-undo" aria-label={`${ui["undo"]}: ${label}`} disabled={locked || undoOff} onClick={undo}>
        {ui["undo"]}
      </button>
    </div>
  );

  const submit = (): void => {
    const answer = `${song.join(".")}|${card.join(".")}`;
    // Many songs are right: a right one is sent as built, a slip is sent as its name so the help line can explain it.
    const verdict = judgeGift(check, answer);
    send(verdict === "ok" ? answer : verdict);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-gift">
      <div className="gi-card">
        <p className="gi-wish">
          <span className="gi-big" aria-hidden="true">{friend.emoji}</span>
          <span>{words.wish}</span>
          {liked.map((s) => (
            <span key={s.id}>
              <span className="gi-big" aria-hidden="true">{s.emoji}</span> {s.name}
            </span>
          ))}
        </p>
        <p className="gi-wish">{words.size}</p>
        <ol className="gi-row" aria-label={words.song}>
          {Array.from({ length: check.spots }, (_, i) => (
            <li key={i} className="gi-spot" aria-label={song[i] === undefined ? words.empty : soundOf(song[i]).name}>
              <span aria-hidden="true">{song[i] === undefined ? "🎵" : soundOf(song[i]).emoji}</span>
            </li>
          ))}
        </ol>
        {pads(words.sounds, full, (id) => setSong([...song, id]), song.length === 0, () => {
          setSong(song.slice(0, -1));
          setCard([]);
        })}
      </div>
      <div className="gi-card">
        <p className="gi-wish">{words.card}</p>
        <ol className="gi-row" aria-label={words.card}>
          {(card.length === 0 ? [""] : card).map((id, i) => (
            <li key={i} className="gi-spot" aria-label={id === "" ? words.empty : soundOf(id).name}>
              <span aria-hidden="true">{id === "" ? "💬" : soundOf(id).emoji}</span>
            </li>
          ))}
        </ol>
        {pads(words.say, !full || card.length >= check.spots, (id) => setCard([...card, id]), card.length === 0, () => setCard(card.slice(0, -1)))}
      </div>
      <button type="button" className="fg-go" disabled={locked || !full || card.length === 0} onClick={submit}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
