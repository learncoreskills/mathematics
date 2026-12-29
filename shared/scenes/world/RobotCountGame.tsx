import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { RobotCountGame as RobotData } from "./types.js";

const CSS = `
.fg--w-robotcount .rc-creek{display:flex;flex-wrap:wrap;justify-content:center;align-items:flex-end;gap:.3rem;width:min(94vw,520px);min-height:64px;margin:0;padding:.6rem;border-radius:20px;border:4px solid var(--c1);background:color-mix(in srgb,var(--c1) 18%,white)}
.fg--w-robotcount .rc-stone{width:30px;height:16px;border-radius:50%;background:#8d8578}
.fg--w-robotcount .rc-robot{font-size:2.2rem;line-height:1;animation:fg-pop .3s ease}
.fg--w-robotcount .rc-talk{display:flex;justify-content:center;align-items:center;gap:.8rem}
.fg--w-robotcount .rc-old{font-size:1.8rem;font-weight:800;color:var(--ink);opacity:.55}
.fg--w-robotcount .rc-bubble{min-width:130px;padding:.4rem 1rem;border-radius:24px;border:4px solid var(--c2);background:#fff;text-align:center;color:var(--ink);animation:fg-pop .3s ease}
.fg--w-robotcount .rc-bubble b{display:block;font-size:3rem;line-height:1.1}
.fg--w-robotcount .rc-row{display:flex;flex-wrap:wrap;justify-content:center;gap:.8rem}
.fg--w-robotcount .rc-btn{min-width:64px;min-height:56px;padding:.3rem 1.1rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-size:1.1rem;font-weight:800;cursor:pointer;box-shadow:0 4px 0 rgba(0,0,0,.2)}
.fg--w-robotcount .rc-oops{background:var(--c2)}
.fg--w-robotcount .rc-num{font-size:1.8rem}
.fg--w-robotcount .rc-num[aria-pressed="true"]{background:var(--c2);transform:scale(1.1)}
.fg--w-robotcount .rc-btn:disabled{opacity:.45;cursor:default}
`;

function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** Robot Skips a Number: listen word by word, stop the robot at its slip, then give the word it should have said. */
export function RobotCountGame({ scene, outcome, onAnswer }: SceneRendererProps<RobotData>) {
  useGameStyles("w-robotcount", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [at, setAt] = useState(0);
  const [stopped, setStopped] = useState(false);
  const [chosen, setChosen] = useState<number | undefined>(undefined);
  const { said, choices, trail, words, skin, ui } = scene;
  const now = said[at]!;
  const last = at >= said.length - 1;

  const tell = (i: number): void => {
    setAt(i);
    speak(said[i]!.word, words.lang);
    announce(`${said[i]!.n}`);
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-robotcount">
      <div className="rc-creek" role="img" aria-label={words.stones}>
        {said.slice(0, at).map((_, i) => (
          <span key={i} className="rc-stone" />
        ))}
        <span key={`r${at}`} className="rc-robot">
          🤖
        </span>
      </div>
      <div className="rc-talk">
        {trail && at > 0 ? <span className="rc-old">{said[at - 1]!.n}</span> : null}
        <p key={at} className="rc-bubble">
          <b>{now.n}</b>
          {now.word}
        </p>
      </div>
      {stopped ? (
        <>
          <p>{words.ask}</p>
          <div className="rc-row" role="group" aria-label={words.ask}>
            {choices[at]!.map((n) => (
              <button
                key={n}
                type="button"
                className="rc-btn rc-num"
                disabled={locked}
                aria-pressed={chosen === n}
                onClick={() => {
                  setChosen(n);
                  announce(`${n}`);
                }}
              >
                {n}
              </button>
            ))}
          </div>
          <div className="rc-row">
            <button
              type="button"
              className="rc-btn"
              disabled={locked}
              onClick={() => {
                setStopped(false);
                setChosen(undefined);
              }}
            >
              {words.back}
            </button>
            <button type="button" className="fg-go" disabled={locked || chosen === undefined} onClick={() => send(`${at}-${chosen}`)}>
              {ui["go"]}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="rc-row">
            <button type="button" className="rc-btn" disabled={locked || last} onClick={() => tell(at + 1)}>
              {words.next}
            </button>
            <button type="button" className="rc-btn rc-oops" disabled={locked || at === 0} onClick={() => setStopped(true)}>
              {words.oops}
            </button>
          </div>
          <div className="rc-row">
            <button type="button" className="rc-btn" disabled={locked} onClick={() => speak(now.word, words.lang)}>
              {words.hear}
            </button>
            <button type="button" className="rc-btn" disabled={locked || at === 0} onClick={() => tell(0)}>
              {words.again}
            </button>
          </div>
        </>
      )}
      {region}
    </GameShell>
  );
}
