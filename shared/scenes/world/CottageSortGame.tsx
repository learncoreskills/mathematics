import { useRef, useState, type PointerEvent } from "react";

import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { CottageSortGame as CottageSortData } from "./types.js";

const CSS = `
.fg--w-cottagesort .cs-groups{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem;min-height:92px;width:min(94vw,420px)}
.fg--w-cottagesort button.cs-card{width:88px;height:88px;padding:2px;border:3px solid var(--c1);border-radius:16px;background:#cdeeb9;cursor:grab;touch-action:none}
.fg--w-cottagesort button.cs-chosen{border-color:#e0a100;background:#ffe27a;box-shadow:0 0 0 4px #e0a100}
.fg--w-cottagesort .cs-card svg,.fg--w-cottagesort .cs-yard svg{display:block;width:100%;height:100%}
.fg--w-cottagesort .cs-mat{position:relative;width:min(88vw,320px);aspect-ratio:1;border:4px dashed var(--c1);border-radius:24px;background:#cdeeb9}
.fg--w-cottagesort button.cs-gnome{position:absolute;transform:translate(-50%,-50%);width:11.5%;height:11.5%;padding:0;border:0;border-radius:50%;background:transparent;cursor:pointer}
.fg--w-cottagesort button.cs-gnome svg{display:block;width:100%;height:100%;overflow:visible}
.fg--w-cottagesort button.cs-marked{background:#ffd23f;box-shadow:0 0 0 2px #6b4a00}
.fg--w-cottagesort .cs-houses{display:flex;justify-content:center;align-items:stretch;gap:.4rem;width:min(96vw,460px)}
.fg--w-cottagesort .cs-house{flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;gap:.3rem;padding:.3rem;border:3px solid var(--c1);border-radius:40% 40% 14px 14px/22% 22% 14px 14px;background:var(--c2)}
.fg--w-cottagesort button.cs-door{display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;min-height:72px;border:3px solid #6b3f1d;border-radius:30px 30px 8px 8px;background:#f4c98a;color:#3a2008;font-size:2rem;font-weight:900;cursor:pointer}
.fg--w-cottagesort .cs-door i{font-style:normal;font-size:1.6rem}
.fg--w-cottagesort .cs-frame{width:80px;height:34px;fill:#3a2008}
.fg--w-cottagesort button.cs-yard{width:100%;max-width:120px;aspect-ratio:1;padding:2px;border:3px dashed var(--c1);border-radius:14px;background:#cdeeb9;cursor:pointer}
.fg--w-cottagesort .cs-inside{display:flex;flex-wrap:wrap;justify-content:center;gap:.25rem}
.fg--w-cottagesort .cs-inside button.cs-card{width:56px;height:56px}
.fg--w-cottagesort button:disabled{cursor:default;opacity:.6}
`;

type Spot = [number, number];

/** One gnome: red pointed hat, round face, white beard, blue coat. Drawn around (0, 0) in a box 10 wide. */
const Gnome = () => (
  <>
    <path d="M-3.6 5Q0 -1 3.6 5Z" fill="#2f6db5" />
    <circle cy={-0.4} r={2.3} fill="#f6c7a0" />
    <path d="M-2.4 0Q0 6 2.4 0Q0 1.4-2.4 0Z" fill="#fff" stroke="#667" strokeWidth={0.25} />
    <path d="M-3.1-1.2L0-6L3.1-1.2Z" fill="#d22f27" />
  </>
);

/** A small picture of a whole group; gnomes already counted keep their yellow mark. */
const Crowd = ({ spots, marks }: { spots: Spot[]; marks?: ReadonlySet<string> | undefined; }) => (
  <svg viewBox="0 0 100 100" aria-hidden="true">
    {spots.map(([x, y], i) => (
      <g key={i} transform={`translate(${String(x)} ${String(y)})`}>
        {marks?.has(String(i)) === true ? <circle r={6} fill="#ffd23f" /> : null}
        <Gnome />
      </g>
    ))}
  </svg>
);

/** The door's number as dots in rows of five. */
const Frame = ({ n }: { n: number }) => (
  <svg className="cs-frame" viewBox="0 0 50 20" aria-hidden="true">
    {Array.from({ length: n }, (_, i) => (
      <circle key={i} cx={5 + 10 * (i % 5)} cy={5 + 10 * Math.floor(i / 5)} r={3.5} />
    ))}
  </svg>
);

/** Cottage Count Sort: count each group of gnomes and send it to the cottage for that many. Answer: "c0=h1,c1=h0,...". */
export function CottageSortGame({ scene, outcome, onAnswer }: SceneRendererProps<CottageSortData>) {
  useGameStyles("w-cottagesort", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { cards, doors, words, skin, ui } = scene;
  const [homes, setHomes] = useState<Record<string, string>>({});
  const [chosen, setChosen] = useState<string | null>(cards[0]?.id ?? null);
  const [marks, setMarks] = useState<Record<string, ReadonlySet<string>>>({});
  const from = useRef<Spot | null>(null);

  const nameOf = (id: string) => `${words.group} ${String(cards.findIndex((c) => c.id === id) + 1)}`;
  const current = cards.find((c) => c.id === chosen && homes[c.id] === undefined);
  // A yard can be looked at big, too, without letting go of the chosen group.
  const [peek, setPeek] = useState<string | null>(null);
  const yardAt = doors.findIndex((d) => d.id === peek);
  const shown =
    yardAt >= 0
      ? { id: doors[yardAt]!.id, spots: doors[yardAt]!.yard, name: `${words.cottage} ${String(yardAt + 1)}` }
      : current !== undefined
        ? { id: current.id, spots: current.spots, name: nameOf(current.id) }
        : undefined;
  const allHome = cards.every((c) => homes[c.id] !== undefined);

  const place = (id: string, door: string) => {
    if (locked) return;
    const next = { ...homes, [id]: door };
    setHomes(next);
    setPeek(null);
    setChosen(cards.find((c) => next[c.id] === undefined)?.id ?? null);
    announce(`${nameOf(id)}: ${words.cottage} ${String(doors.findIndex((d) => d.id === door) + 1)}`);
  };
  const takeOut = (id: string) => {
    const next = { ...homes };
    delete next[id];
    setHomes(next);
    setPeek(null);
    setChosen(id);
    announce(nameOf(id));
  };
  const mark = (card: string, gnome: number) => {
    const now = new Set(marks[card]);
    if (!now.delete(String(gnome))) now.add(String(gnome));
    setMarks({ ...marks, [card]: now });
  };

  const drag = (id: string) => ({
    onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
      from.current = [e.clientX, e.clientY];
      if ("setPointerCapture" in HTMLElement.prototype) e.currentTarget.setPointerCapture(e.pointerId);
    },
    onPointerUp: (e: PointerEvent<HTMLButtonElement>) => {
      const start = from.current;
      from.current = null;
      if (start === null || Math.hypot(e.clientX - start[0], e.clientY - start[1]) < 12) return;
      const door = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-door]")?.getAttribute("data-door");
      if (door !== null && door !== undefined) place(id, door);
    },
  });

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-cottagesort">
      <div className="cs-groups" role="group" aria-label={words.groups}>
        {cards
          .filter((c) => homes[c.id] === undefined)
          .map((c) => (
            <button
              key={c.id}
              type="button"
              className={chosen === c.id ? "cs-card cs-chosen" : "cs-card"}
              aria-label={nameOf(c.id)}
              aria-pressed={chosen === c.id}
              disabled={locked}
              onClick={() => {
                setPeek(null);
                setChosen(c.id);
              }}
              {...drag(c.id)}
            >
              <Crowd spots={c.spots} marks={marks[c.id]} />
            </button>
          ))}
      </div>
      {shown !== undefined ? (
        <div className="cs-mat" role="group" aria-label={`${words.mat}: ${shown.name}`}>
          {shown.spots.map(([x, y], i) => {
            const marked = marks[shown.id]?.has(String(i)) === true;
            return (
              <button
                key={`${shown.id}-${String(i)}`}
                type="button"
                className={marked ? "cs-gnome cs-marked" : "cs-gnome"}
                style={{ left: `${String(x)}%`, top: `${String(y)}%` }}
                aria-label={`${words.gnome} ${String(i + 1)}`}
                aria-pressed={marked}
                disabled={locked}
                onClick={() => mark(shown.id, i)}
              >
                <svg viewBox="-5 -6 10 12" aria-hidden="true">
                  <Gnome />
                </svg>
              </button>
            );
          })}
        </div>
      ) : null}
      <div className="cs-houses">
        {doors.map((door, d) => (
          <div key={door.id} className="cs-house" data-door={door.id}>
            {door.yard.length > 0 ? (
              <button type="button" className="cs-yard" aria-label={`${words.yard} ${String(d + 1)}`} aria-pressed={peek === door.id} disabled={locked} onClick={() => setPeek(door.id)}>
                <Crowd spots={door.yard} marks={marks[door.id]} />
              </button>
            ) : null}
            <button
              type="button"
              className="cs-door"
              aria-label={`${words.cottage} ${String(d + 1)}${door.number > 0 ? `: ${String(door.number)}` : ""}`}
              disabled={locked || current === undefined}
              onClick={() => {
                if (current !== undefined) place(current.id, door.id);
              }}
            >
              {door.number > 0 ? <span aria-hidden="true">{door.number}</span> : <i aria-hidden="true">🚪</i>}
              {door.dots ? <Frame n={door.number} /> : null}
            </button>
            <div className="cs-inside">
              {cards
                .filter((c) => homes[c.id] === door.id)
                .map((c) => (
                  <button key={c.id} type="button" className="cs-card" aria-label={nameOf(c.id)} disabled={locked} onClick={() => takeOut(c.id)}>
                    <Crowd spots={c.spots} marks={marks[c.id]} />
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
      <button
        type="button"
        className="fg-go"
        aria-label={words.done}
        disabled={locked || !allHome}
        onClick={() => send(cards.map((c) => `${c.id}=${homes[c.id] ?? ""}`).join(","))}
      >
        ✔ {words.done}
      </button>
      {current !== undefined ? <p>{words.send}</p> : null}
      {region}
    </GameShell>
  );
}
