import { useEffect, useRef, useState } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { NumberTagGame as NumberTagData } from "./types.js";

const CSS = `
.fg--w-numbertag .nt-water{display:grid;justify-content:center;gap:.5rem;width:100%;max-width:340px;padding:.6rem .3rem;border-radius:24px;background:#bfe3f5}
.fg--w-numbertag .nt-frame{display:grid;grid-template-columns:repeat(5,52px);gap:3px;justify-content:center;padding:4px;background:#8d6a45;border-radius:12px}
.fg--w-numbertag .nt-cell{display:flex;align-items:center;justify-content:center;width:52px;height:52px;background:#fffaf0;border-radius:6px}
.fg--w-numbertag .nt-row{display:flex;justify-content:center;gap:6px}
.fg--w-numbertag .nt-row:nth-child(even){transform:translateX(16px)}
.fg--w-numbertag .nt-row:nth-child(3n){transform:translateX(-18px)}
.fg--w-numbertag .nt-pond{display:grid;grid-template-columns:repeat(5,48px);justify-content:center;gap:6px;padding-bottom:7px}
.fg--w-numbertag .nt-spot{display:flex;align-items:center;justify-content:center;width:48px;height:48px}
.fg--w-numbertag .nt-spot:nth-child(odd){transform:translateY(7px)}
.fg--w-numbertag button.nt-thing{display:flex;align-items:center;justify-content:center;width:48px;height:48px;padding:0;border:3px solid transparent;border-radius:50%;background:transparent;font-size:1.9rem;cursor:pointer}
.fg--w-numbertag button.nt-thing[aria-pressed="true"]{background:#ffe27a;border-color:#7a4b00;border-style:double;border-width:5px}
.fg--w-numbertag .nt-tag{display:flex;align-items:center;justify-content:center;gap:.6rem;min-width:150px;min-height:76px;padding:.3rem 1rem;border:5px solid #8d6a45;border-radius:14px;background:#f3dcb4;color:var(--ink);font-size:2.6rem;font-weight:900}
.fg--w-numbertag .nt-keys{display:grid;grid-template-columns:repeat(5,minmax(48px,60px));justify-content:center;gap:.4rem}
.fg--w-numbertag .nt-keys button{min-height:52px;border:3px solid var(--c1);border-radius:12px;background:#fff;color:var(--ink);font:inherit;font-size:1.5rem;font-weight:900;cursor:pointer}
.fg--w-numbertag .nt-keys button:disabled,.fg--w-numbertag button.nt-thing:disabled{cursor:default}
`;

const DIGITS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
const CELLS = Array.from({ length: 10 }, (_, i) => i);

/** Number Tags: count the creek animals, then write the numeral on the tag. */
export function NumberTagGame({ scene, outcome, onAnswer }: SceneRendererProps<NumberTagData>) {
  useGameStyles("w-numbertag", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { layout, things, rows, spots, target, words, skin, ui } = scene;
  const [marked, setMarked] = useState<number[]>([]);
  const [typed, setTyped] = useState("");

  const press = (digit: string) => {
    if (locked) return;
    // Two digits at most (up to 20), and no leading zero.
    const next = typed === "0" ? digit : typed.length >= 2 ? typed : typed + digit;
    setTyped(next);
    announce(next);
  };
  const erase = () => {
    if (locked) return;
    setTyped(typed.slice(0, -1));
  };

  // The physical keyboard types too: digits, Backspace, and Enter to send. Once a number is typed, Enter sends it
  // even while a clicked button has the focus (a keypad key, or an animal the child went on typing from); a button
  // reached with Tab still answers to Enter, and every key answers to Space.
  const typedFrom = useRef<EventTarget | null>(null);
  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const at = e.target;
    if (at instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName)) return;
    if (/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      typedFrom.current = at;
      press(e.key);
    } else if (e.key === "Backspace") {
      e.preventDefault();
      erase();
    } else if (e.key === "Enter" && (!(at instanceof HTMLButtonElement) || at.closest(".nt-keys") !== null || at === typedFrom.current) && typed !== "") {
      e.preventDefault();
      send(typed);
    }
  };
  const onKeyRef = useRef(onKey);
  useEffect(() => {
    onKeyRef.current = onKey;
  });
  useEffect(() => {
    const handler = (e: KeyboardEvent) => onKeyRef.current(e);
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  // A tapped animal is marked, so it is not counted twice. No running number is shown or said.
  const animal = (i: number) => {
    const it = things[i];
    if (!it) return null;
    const on = marked.includes(i);
    return (
      <button
        type="button"
        className="nt-thing"
        aria-label={`${words.mark}: ${it.name}`}
        aria-pressed={on}
        disabled={locked}
        onClick={() => setMarked(on ? marked.filter((m) => m !== i) : [...marked, i])}
      >
        <span aria-hidden="true">{it.emoji}</span>
      </button>
    );
  };

  const water = () => {
    if (layout === "pond") {
      return (
        <div className="nt-pond">
          {Array.from({ length: 25 }, (_, spot) => (
            <div key={spot} className="nt-spot">
              {animal((spots ?? []).indexOf(spot))}
            </div>
          ))}
        </div>
      );
    }
    if (layout === "rows") {
      let from = 0;
      return (rows ?? []).map((size, r) => {
        const start = from;
        from += size;
        return (
          <div key={r} className="nt-row">
            {Array.from({ length: size }, (_, i) => (
              <span key={i}>{animal(start + i)}</span>
            ))}
          </div>
        );
      });
    }
    return (layout === "two" ? [0, 10] : [0]).map((first) => (
      <div key={first} className="nt-frame">
        {CELLS.map((cell) => (
          <div key={cell} className="nt-cell">
            {animal(first + cell)}
          </div>
        ))}
      </div>
    ));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-numbertag">
      <div className="nt-water" role="group" aria-label={words.group}>
        {water()}
      </div>
      <div className="nt-tag" role="group" aria-label={words.tag}>
        <span aria-hidden="true">{target.emoji}</span>
        <span>{typed === "" ? "?" : typed}</span>
      </div>
      <div className="nt-keys" role="group" aria-label={words.keys}>
        {DIGITS.map((d) => (
          <button key={d} type="button" disabled={locked} onClick={() => press(d)}>
            {d}
          </button>
        ))}
        <button type="button" aria-label={words.erase} disabled={locked || typed === ""} onClick={erase}>
          ⌫
        </button>
      </div>
      <button type="button" className="fg-go" aria-label={words.check} disabled={locked || typed === ""} onClick={() => send(typed)}>
        ✔
      </button>
      {region}
    </GameShell>
  );
}
