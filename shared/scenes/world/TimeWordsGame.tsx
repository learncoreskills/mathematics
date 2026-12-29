import { useState, type DragEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { TimeWordsGame as TimeWordsData, TimeWordsMoment } from "./types.js";

const CSS = `
.fg--w-timewords .tw-path{display:flex;justify-content:center;align-items:flex-end;gap:.3rem;width:min(96vw,580px);margin:0;padding:.4rem;list-style:none;border-radius:18px;background:linear-gradient(#fff 55%,#f3d9a4);border-bottom:6px solid #c99a4b}
.fg--w-timewords .tw-stop{display:flex;flex:1;flex-direction:column;align-items:center;gap:.1rem;color:var(--ink);font-weight:800;font-size:.75rem;text-align:center}
.fg--w-timewords .tw-pic{font-size:2.2rem;line-height:1.1}
.fg--w-timewords .tw-camel{font-size:1.8rem;min-height:2.1rem}
.fg--w-timewords .tw-line{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:.4rem;width:min(96vw,580px);padding:.5rem;border:3px solid var(--c1);border-radius:16px;background:#fff;color:var(--ink);font-weight:800}
.fg--w-timewords .tw-pics{display:flex;gap:.3rem}
.fg--w-timewords .tw-gap{min-width:112px;min-height:52px;border:4px dashed var(--c1);background:color-mix(in srgb,var(--c1) 10%,white);color:var(--ink);font-weight:900;font-size:1rem;cursor:pointer}
.fg--w-timewords .tw-gap--order,.fg--w-timewords .tw-word--order{border-radius:10px}
.fg--w-timewords .tw-gap--when,.fg--w-timewords .tw-word--when{border-radius:999px}
.fg--w-timewords .tw-gap[data-full="yes"]{border-style:solid;background:color-mix(in srgb,var(--c2) 35%,white)}
.fg--w-timewords .tw-hear{min-width:48px;min-height:48px;border:3px solid var(--c1);border-radius:999px;background:#fff;cursor:pointer;font-size:1.2rem}
.fg--w-timewords .tw-bank{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem}
.fg--w-timewords .tw-word{min-width:112px;min-height:56px;padding:.3rem .7rem;border:4px solid var(--c1);background:#fff;color:var(--ink);font-weight:900;font-size:1.05rem;cursor:grab}
.fg--w-timewords .tw-word[aria-pressed="true"]{background:color-mix(in srgb,var(--c2) 40%,white);transform:translateY(-4px)}
`;

type Word = "before" | "after" | "now" | "later";

const ORDER: Word[] = ["before", "after"];
const WHEN: Word[] = ["now", "later"];
const FACE: Record<Word, string> = { before: "👈", after: "👉", now: "📍", later: "⏳" };
const kindOf = (word: Word): "order" | "when" => (ORDER.includes(word) ? "order" : "when");

/** Reads a sentence or a word aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

function Moment({ moment }: { moment: TimeWordsMoment }) {
  return (
    <span className="tw-pic" role="img" aria-label={moment.name} title={moment.name}>
      {moment.emoji}
    </span>
  );
}

/** Camel Word Trail: drop a time word into each sentence. Answer: one word per sentence, `,`-joined. */
export function TimeWordsGame({ scene, outcome, onAnswer }: SceneRendererProps<TimeWordsData>) {
  useGameStyles("w-timewords", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [filled, setFilled] = useState<Record<number, Word>>({});
  const [held, setHeld] = useState<Word | null>(null);
  const { path, now, lines, words, skin, ui } = scene;
  const done = lines.every((_, i) => filled[i] !== undefined);

  const sentence = (i: number): string => {
    const line = lines[i]!;
    const word = filled[i];
    return `${line.lead} ${word === undefined ? words.blank : words[word]}${line.tail === "." ? "." : ` ${line.tail}`}`;
  };

  const choose = (word: Word): void => {
    setHeld(word);
    speak(words[word], words.lang);
    announce(words[word]);
  };

  const fill = (i: number, word: Word | null): void => {
    if (locked || word === null || kindOf(word) !== lines[i]!.kind) return;
    setFilled({ ...filled, [i]: word });
    setHeld(null);
    announce(`${words.gap} ${String(i + 1)}: ${words[word]}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-timewords">
      {path.length > 0 ? (
        <ol className="tw-path" aria-label={words.path}>
          {path.map((m) => (
            <li key={m.name} className="tw-stop">
              <span className="tw-camel">
                {m.now && (
                  <span role="img" aria-label={words.camel}>
                    🐪📍
                  </span>
                )}
              </span>
              <Moment moment={m} />
              {m.name}
            </li>
          ))}
        </ol>
      ) : (
        <div className="tw-line">
          <span role="img" aria-label={words.camel} className="tw-camel">
            🐪📍
          </span>
          <Moment moment={now} />
          <span>{now.name}</span>
        </div>
      )}

      {lines.map((line, i) => {
        const word = filled[i];
        return (
          <div key={i} className="tw-line" role="group" aria-label={`${words.gap} ${String(i + 1)}`}>
            <button type="button" className="tw-hear" aria-label={`${words.hear} ${String(i + 1)}`} onClick={() => speak(sentence(i), words.lang)}>
              🔊
            </button>
            <span className="tw-pics">
              <Moment moment={line.a} />
              {line.b !== undefined && <Moment moment={line.b} />}
            </span>
            <span>{line.lead}</span>
            <button
              type="button"
              className={`tw-gap tw-gap--${line.kind}`}
              data-full={word === undefined ? "no" : "yes"}
              disabled={locked}
              aria-label={`${words.gap} ${String(i + 1)}: ${word === undefined ? words.blank : words[word]}`}
              onClick={() => fill(i, held)}
              onDragOver={(e: DragEvent) => {
                if (held !== null && kindOf(held) === line.kind) e.preventDefault();
              }}
              onDrop={(e: DragEvent) => {
                e.preventDefault();
                fill(i, held);
              }}
            >
              {word === undefined ? "❔" : `${FACE[word]} ${words[word]}`}
            </button>
            <span>{line.tail}</span>
          </div>
        );
      })}

      <div className="tw-bank" role="group" aria-label={words.bank}>
        {[...ORDER, ...WHEN].map((word) => (
          <button
            key={word}
            type="button"
            className={`tw-word tw-word--${kindOf(word)}`}
            disabled={locked}
            draggable={!locked}
            aria-pressed={held === word}
            onDragStart={(e: DragEvent) => {
              e.dataTransfer?.setData("text/plain", word);
              setHeld(word);
            }}
            onClick={() => choose(word)}
          >
            <span aria-hidden="true">{FACE[word]} </span>
            {words[word]}
          </button>
        ))}
      </div>
      <button type="button" className="fg-go" disabled={locked || !done} onClick={() => send(lines.map((_, i) => filled[i]).join(","))}>
        {ui["go"]}
      </button>
      {region}
    </GameShell>
  );
}
