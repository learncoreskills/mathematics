import { useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { JobDocksGame as JobDocksData } from "./types.js";

const CSS = `
.fg--w-jobdocks .jd-card{display:grid;justify-items:center;gap:.4rem;width:min(94vw,460px);padding:.9rem;border-radius:22px;background:#fff;border:4px solid var(--c1);animation:fg-pop .3s ease}
.fg--w-jobdocks .jd-thing{font-size:3.6rem;line-height:1.1}
.fg--w-jobdocks .jd-text{margin:0;font-size:1.3rem;font-weight:800;color:var(--ink);text-align:center}
.fg--w-jobdocks .jd-tools{display:flex;flex-wrap:wrap;gap:.8rem;justify-content:center}
.fg--w-jobdocks .jd-tool{width:104px;min-height:104px;border-radius:22px;border:4px solid var(--c1);background:#fff;color:var(--ink);display:grid;place-items:center;align-content:center;gap:.2rem;font-weight:800;cursor:pointer;box-shadow:0 6px 0 rgba(0,0,0,.22)}
.fg--w-jobdocks .jd-tool span{font-size:2.5rem;line-height:1.1}
.fg--w-jobdocks .jd-tool:hover:not(:disabled){transform:translateY(-3px)}
.fg--w-jobdocks .jd-tool:disabled{opacity:.5}
.fg--w-jobdocks .jd-done{display:flex;flex-wrap:wrap;gap:.5rem;justify-content:center;list-style:none;margin:0;padding:0;min-height:48px}
.fg--w-jobdocks .jd-chip{padding:.3rem .7rem;border-radius:999px;background:color-mix(in srgb,var(--c2) 40%,white);font-size:1.6rem;animation:fg-pop .3s ease}
.fg--w-jobdocks .jd-wait{background:#fff;border:3px dashed var(--c1);opacity:.6}
.fg--w-jobdocks .jd-actions{display:flex;gap:.8rem;flex-wrap:wrap;justify-content:center}
.fg--w-jobdocks .jd-btn{min-height:48px;padding:.3rem 1.2rem;border:3px solid var(--c1);border-radius:999px;background:#fff;color:var(--ink);font-weight:800;cursor:pointer}
`;

/** Reads a job aloud for children who cannot read yet; silent where the browser has no speech. */
function speak(text: string, lang: string): void {
  if (typeof window.speechSynthesis === "undefined" || typeof window.SpeechSynthesisUtterance === "undefined") return;
  const line = new window.SpeechSynthesisUtterance(text);
  line.lang = lang;
  line.rate = 0.85;
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(line);
}

/** A fishing net full of fish, hanging from its rope; sized like an emoji. */
function FishingNet() {
  return (
    <svg className="jd-net" viewBox="0 0 100 100" width="1.2em" height="1.2em" aria-hidden="true" focusable="false">
      <path d="M50 2 L18 30 M50 2 L82 30" fill="none" stroke="#8a5a2b" strokeWidth="4" />
      <path d="M18 30 C4 70 24 96 50 96 C76 96 96 70 82 30 Z" fill="#fdf3dc" />
      <text x="34" y="60" fontSize="28" textAnchor="middle">🐟</text>
      <text x="66" y="66" fontSize="28" textAnchor="middle">🐠</text>
      <text x="46" y="87" fontSize="28" textAnchor="middle">🐟</text>
      <path
        d="M18 30 C4 70 24 96 50 96 C76 96 96 70 82 30 M14 45 L62 95 M22 30 L82 86 M42 30 L90 66 M62 30 L88 50 M86 45 L38 95 M78 30 L18 86 M58 30 L10 66 M38 30 L12 50"
        fill="none"
        stroke="#8a5a2b"
        strokeWidth="2"
      />
      <path d="M16 30 H84" stroke="#8a5a2b" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/** A job's picture: its emoji, or the drawn fishing net. */
const picture = (emoji: string) => (emoji === "fishing-net" ? <FishingNet /> : emoji);

/** Harbour jobs: one job card at a time; tap the measuring tool it needs, then send all the jobs. */
export function JobDocksGame({ scene, outcome, onAnswer }: SceneRendererProps<JobDocksData>) {
  useGameStyles("w-jobdocks", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const [picked, setPicked] = useState<string[]>([]);
  const { jobs, tools, words, skin, ui } = scene;
  const full = picked.length >= jobs.length;
  const job = jobs[picked.length];

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-jobdocks">
      <ol className="jd-done" aria-label={words.done}>
        {jobs.map((j, i) => {
          const tool = tools.find((t) => t.id === picked[i]);
          return (
            <li key={`${i}-${j.text}`} className={`jd-chip${tool ? "" : " jd-wait"}`} aria-label={`${words.job} ${i + 1}: ${j.text}${tool ? ` ${tool.name}` : ""}`}>
              <span aria-hidden="true">
                {picture(j.emoji)}
                {tool ? tool.emoji : "❔"}
              </span>
            </li>
          );
        })}
      </ol>
      {job ? (
        <div className="jd-card" key={picked.length}>
          <span className="jd-thing" aria-hidden="true">{picture(job.emoji)}</span>
          <p className="jd-text">{job.text}</p>
          <button type="button" className="jd-btn" disabled={locked} onClick={() => speak(job.text, words.lang)}>
            {"🔊 "}
            {words.read}
          </button>
        </div>
      ) : null}
      <div className="jd-tools" role="group" aria-label={words.tools}>
        {tools.map((t) => (
          <button
            key={t.id}
            type="button"
            className="jd-tool"
            disabled={locked || full}
            aria-label={t.name}
            onClick={() => {
              setPicked([...picked, t.id]);
              announce(t.name);
            }}
          >
            <span aria-hidden="true">{t.emoji}</span>
            {t.name}
          </button>
        ))}
      </div>
      <div className="jd-actions">
        <button type="button" className="jd-btn" disabled={locked || picked.length === 0} onClick={() => setPicked(picked.slice(0, -1))}>
          {ui["undo"]}
        </button>
        <button type="button" className="fg-go" disabled={locked || !full} onClick={() => send(picked.join(","))}>
          {ui["go"]}
        </button>
      </div>
      {region}
    </GameShell>
  );
}
