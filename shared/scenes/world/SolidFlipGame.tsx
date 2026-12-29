import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { judgeFlip } from "../../world-games/solidflip.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import { Solid } from "./NameTagsGame.js";
import type { SolidFlipGame as SolidFlipData } from "./types.js";

const CSS = `
.fg--w-solidflip .sf-beach{width:min(94vw,390px);margin:0 auto 10px;padding:10px 6px;border-radius:22px;background:linear-gradient(#bfe6fb,#e4f6fd 30%,#f6dfa4 30%,#eecb7c);box-sizing:border-box}
.fg--w-solidflip .sf-row{display:flex;justify-content:center;gap:6px;margin:6px 0}
.fg--w-solidflip .sf-card{display:flex;flex-direction:column;align-items:center;justify-content:center;flex:1;min-width:0;max-width:100px;height:104px;padding:2px;border:3px solid #17212b;border-radius:14px;background:var(--c1);color:#fff;font:inherit;font-weight:800;font-size:16px;cursor:pointer}
.fg--w-solidflip .sf-card[data-kind="name"]{background:var(--c2)}
.fg--w-solidflip .sf-card[data-up]{background:#fff;color:#17212b}
.fg--w-solidflip .sf-card[data-found]{border-color:#15803d;background:#dcfce7}
.fg--w-solidflip .sf-card[data-miss]{border-color:#b91c1c;background:#fee2e2}
.fg--w-solidflip .sf-card svg{display:block;width:100%;max-width:84px;height:84px;pointer-events:none}
.fg--w-solidflip .sf-back{font-size:34px;line-height:1}
.fg--w-solidflip .sf-card:focus-visible{outline:3px solid var(--ink)}
.fg--w-solidflip .sf-judge{display:flex;flex-direction:column;align-items:center;gap:6px;min-height:92px}
.fg--w-solidflip .sf-judge p{margin:0;font-weight:800;font-size:18px}
.fg--w-solidflip .sf-answers{display:flex;gap:14px}
.fg--w-solidflip .sf-answers button{min-width:110px;min-height:56px}
`;

/** Reads a name card aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

export function SolidFlipGame({ scene, outcome, onAnswer }: SceneRendererProps<SolidFlipData>) {
  useGameStyles("w-solidflip", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { pics, deck, labels, words, skin, ui } = scene;
  const [pic, setPic] = useState<number | undefined>(undefined);
  const [name, setName] = useState<number | undefined>(undefined);
  /** Two different cards stay face up until the child turns the next one, so there is time to remember them. */
  const [seen, setSeen] = useState(false);
  const [found, setFound] = useState<number[]>([]);

  const solidFound = (i: number): boolean => found.some((p) => pics[p]!.solid === deck[i]);
  const describe = (i: number): string => {
    const t = pics[i]!;
    return t.look === "plain" ? words[`plain_${t.solid}`] : words[t.look];
  };
  const asking = pic !== undefined && name !== undefined && !seen;

  const turn = (kind: "pic" | "name", i: number): void => {
    if (locked || asking) return;
    if (kind === "pic" ? found.includes(i) : solidFound(i)) return;
    let [p, n] = [pic, name];
    if (seen) {
      [p, n] = [undefined, undefined];
      setSeen(false);
    }
    if (kind === "pic") {
      if (p !== undefined) return announce(words.needName);
      setPic(i);
      setName(n);
      announce(describe(i));
    } else {
      if (n !== undefined) return announce(words.needPicture);
      setName(i);
      setPic(p);
      speak(labels[deck[i]!], words.lang);
      announce(labels[deck[i]!]);
    }
  };

  const judge = (yes: boolean): void => {
    if (locked || !asking) return;
    const verdict = judgeFlip(pics[pic]!.solid, deck[name]!, yes);
    if (verdict !== "right") return send(verdict);
    if (!yes) {
      setSeen(true);
      announce(words.different);
      return;
    }
    const now = [...found, pic];
    setFound(now);
    setPic(undefined);
    setName(undefined);
    announce(words.pair);
    if (now.length === pics.length) send("right");
  };

  const card = (kind: "pic" | "name", i: number) => {
    const done = kind === "pic" ? found.includes(i) : solidFound(i);
    const up = done || (kind === "pic" ? pic === i : name === i);
    const miss = outcome === "wrong" && !done && up;
    const base = `${kind === "pic" ? words.picture : words.name} ${i + 1}`;
    const shown = kind === "pic" ? describe(i) : labels[deck[i]!];
    return (
      <button
        key={`${kind}${i}`}
        type="button"
        className="sf-card"
        data-kind={kind}
        data-up={up ? true : undefined}
        data-found={done ? true : undefined}
        data-miss={miss ? true : undefined}
        aria-label={up ? `${base}, ${shown}${done ? `, ${words.found}` : ""}${miss ? `, ${words.miss}` : ""}` : base}
        disabled={locked}
        onClick={() => turn(kind, i)}
      >
        {!up ? (
          <span className="sf-back" aria-hidden="true">{kind === "pic" ? "🐚" : "🔊"}</span>
        ) : kind === "pic" ? (
          <Solid thing={pics[i]!} />
        ) : (
          <span>{shown}</span>
        )}
      </button>
    );
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-solidflip">
      <div className="sf-beach">
        <div className="sf-row" role="group" aria-label={words.pictures}>
          {pics.map((_, i) => card("pic", i))}
        </div>
        <div className="sf-row" role="group" aria-label={words.names}>
          {deck.map((_, i) => card("name", i))}
        </div>
      </div>
      <div className="sf-judge">
        {asking ? (
          <>
            <p>{words.ask}</p>
            <div className="sf-answers" role="group" aria-label={words.judge}>
              <button type="button" className="fg-go" aria-label={words.yes} disabled={locked} onClick={() => judge(true)}>
                ✓ {words.yes}
              </button>
              <button type="button" className="fg-go" aria-label={words.no} disabled={locked} onClick={() => judge(false)}>
                ✗ {words.no}
              </button>
            </div>
          </>
        ) : (
          <p>{seen ? words.different : words.first}</p>
        )}
      </div>
      {region}
    </GameShell>
  );
}
