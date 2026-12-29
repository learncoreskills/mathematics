import { useState, type CSSProperties } from "react";
import { useAnnounce, type SceneRendererProps } from "@learncoreskills/activity-ui";

import { buildId, fallOf, type Build, type PostKind, type Spot } from "../../world-games/bridge.js";
import { GameShell, useGameStyles, useSubmit } from "../fractopia/games/GameShell.js";
import type { BridgeGame as BridgeData } from "./types.js";

const CSS = `
.fg--w-bridge .br-card{display:flex;flex-direction:column;align-items:center;gap:.2rem;max-width:100%;overflow-x:auto;padding:.4rem;border:4px solid var(--c1);border-radius:18px;background:#fff;color:var(--ink);font-weight:800}
.fg--w-bridge .br-card--old{opacity:.85;border-style:dashed}
.fg--w-bridge .br-river{display:flex;align-items:stretch}
.fg--w-bridge .br-bank{width:3rem;background:#7a9e4b;border-top:6px solid #4d6b2a}
.fg--w-bridge .br-bank--left{width:1.5rem}
.fg--w-bridge .br-water{position:relative;height:6.4rem;background:repeating-linear-gradient(90deg,#bfe3f7 0,#bfe3f7 calc(3rem - 2px),#8cc6e8 calc(3rem - 2px),#8cc6e8 3rem)}
.fg--w-bridge .br-plank{position:absolute;top:0;height:1rem;border:2px solid #5a3410;border-radius:3px;background:#c98a46;box-sizing:border-box;z-index:1}
.fg--w-bridge .br-plank--down{transform:translateY(3.6rem) rotate(14deg)}
.fg--w-bridge .br-spot{position:absolute;bottom:0;width:3rem;height:5.4rem;padding:0;border:0;background:transparent;font:inherit;color:var(--ink)}
.fg--w-bridge button.br-spot{cursor:pointer}
.fg--w-bridge .br-ground{position:absolute;bottom:0;left:.25rem;right:.25rem;height:1.6rem;border-radius:12px 12px 0 0;background:#9aa0a6;font-size:.75rem;line-height:1.6rem;text-align:center}
.fg--w-bridge .br-ground--mud{background:#8a5a32;color:#fff;border-radius:4px}
.fg--w-bridge .br-post{position:absolute;bottom:1.6rem;top:-.4rem;left:50%;transform:translateX(-50%);background:#5a3410}
.fg--w-bridge .br-post--stick{width:.3rem}
.fg--w-bridge .br-post--block{width:2.2rem;border-radius:4px}
.fg--w-bridge .br-mark{position:absolute;top:1.1rem;transform:translateX(-50%);font-size:1.6rem;color:#b00020;z-index:2}
.fg--w-bridge .br-hero{position:absolute;top:-1.7rem;left:-1.4rem;font-size:1.6rem;z-index:3}
.fg--w-bridge .br-hero--go{animation:br-walk 1.4s linear forwards}
@keyframes br-walk{to{left:100%}}
@media (prefers-reduced-motion:reduce){.fg--w-bridge .br-hero--go{animation:none;left:100%}}
.fg--w-bridge .br-tray{display:flex;flex-wrap:wrap;justify-content:center;gap:.5rem}
.fg--w-bridge .br-pick{min-width:48px;min-height:56px;padding:.4rem;display:flex;align-items:center;justify-content:center;border:4px solid var(--c1);border-radius:14px;background:#fff;cursor:pointer}
.fg--w-bridge .br-seg{width:1.6rem;height:1rem;background:#c98a46;border:2px solid #5a3410}
.fg--w-bridge .br-pick:disabled{opacity:.35;cursor:default}
`;

const UNIT = 3;
const at = (squares: number): string => `${String(squares * UNIT)}rem`;
const fill = (text: string, values: Record<string, string | number>): string => text.replace(/%([gns])/g, (_, k: string) => String(values[k]));

interface RiverProps {
  width: number;
  spots: Spot[];
  build: Build;
  words: BridgeData["words"];
  /** Show where this bridge breaks. */
  broken: boolean;
  across?: boolean;
  onSpot?: ((spot: number) => void) | undefined;
}

function River({ width, spots, build, words, broken, across, onSpot }: RiverProps) {
  const fall = broken ? fallOf(width, spots, build) : undefined;
  let start = 0;
  return (
    <div className="br-river">
      <div className="br-bank br-bank--left" />
      <div className="br-water" style={{ width: at(width) }}>
        {build.planks.map((length, i) => {
          const left = start;
          start += length;
          const down = fall !== undefined && i >= fall.plank;
          return <div key={i} className={`br-plank${down ? " br-plank--down" : ""}`} style={{ left: at(left), width: at(length) }} />;
        })}
        {spots.map((spot) => {
          const post = build.posts.find((p) => p.at === spot.at);
          const style: CSSProperties = { left: at(spot.at - 0.5) };
          const name = fill(words.spot, { g: words[spot.ground], n: spot.at, s: words[post?.kind ?? "none"] });
          const inside = (
            <>
              {post !== undefined && <span className={`br-post br-post--${post.kind}`} />}
              <span className={`br-ground br-ground--${spot.ground}`} aria-hidden="true">
                {words[spot.ground]}
              </span>
            </>
          );
          return onSpot === undefined ? (
            <span key={spot.at} className="br-spot" style={style} role="img" aria-label={name}>
              {inside}
            </span>
          ) : (
            <button key={spot.at} type="button" className="br-spot" style={style} aria-label={name} onClick={() => onSpot(spot.at)}>
              {inside}
            </button>
          );
        })}
        {fall !== undefined && (
          <span className="br-mark" style={{ left: at(fall.at) }} aria-hidden="true">
            ✖
          </span>
        )}
        {across !== undefined && (
          <span className={`br-hero${across ? " br-hero--go" : ""}`} aria-hidden="true">
            🕵️
          </span>
        )}
      </div>
      <div className="br-bank" />
    </div>
  );
}

export function BridgeGame({ scene, outcome, onAnswer }: SceneRendererProps<BridgeData>) {
  useGameStyles("w-bridge", CSS);
  const { announce, region } = useAnnounce();
  const { locked, send } = useSubmit(outcome, onAnswer);
  const { width, spots, tray, sticks, blocks, fallen, words, skin, ui } = scene;
  /** Tray positions of the planks laid, in order. */
  const [laid, setLaid] = useState<number[]>([]);
  const [posts, setPosts] = useState<Build["posts"]>([]);
  const planks = laid.map((i) => tray[i]!);
  const reached = planks.reduce((a, b) => a + b, 0) >= width;
  const build: Build = { planks, posts };

  /** A tap moves a spot on: empty, thin stick, wide block, empty (skipping a post that is used up). */
  const change = (spot: number): void => {
    if (locked) return;
    const now = posts.find((p) => p.at === spot)?.kind;
    const rest = posts.filter((p) => p.at !== spot);
    const free = (kind: PostKind): boolean => rest.filter((p) => p.kind === kind).length < (kind === "stick" ? sticks : blocks);
    const next: PostKind | undefined =
      now === undefined && free("stick") ? "stick" : now !== "block" && free("block") ? "block" : undefined;
    setPosts(next === undefined ? rest : [...rest, { at: spot, kind: next }]);
    const ground = spots.find((s) => s.at === spot)!.ground;
    announce(fill(words.spot, { g: words[ground], n: spot, s: words[next ?? "none"] }));
  };

  return (
    <GameShell skin={skin} title={ui["title"] ?? ""} outcome={outcome} ui={ui} game="w-bridge">
      <div className="br-card br-card--old" role="group" aria-label={words.old}>
        <span>{words.old}</span>
        <River width={width} spots={spots} build={fallen} words={words} broken />
      </div>
      <div className="br-card" role="group" aria-label={words.mine}>
        <span>{words.mine}</span>
        <River
          width={width}
          spots={spots}
          build={build}
          words={words}
          broken={outcome === "wrong"}
          across={outcome === "correct"}
          onSpot={locked ? undefined : change}
        />
      </div>
      <div className="br-tray" role="group" aria-label={words.tray}>
        {tray.map((length, i) => {
          const name = fill(words.plank, { n: length });
          return (
            <button
              key={i}
              type="button"
              className="br-pick"
              aria-label={name}
              disabled={locked || reached || laid.includes(i)}
              onClick={() => {
                setLaid([...laid, i]);
                announce(name);
              }}
            >
              {Array.from({ length }, (_, k) => (
                <span key={k} className="br-seg" aria-hidden="true" />
              ))}
            </button>
          );
        })}
      </div>
      <button type="button" className="fg-go" disabled={locked || laid.length === 0} onClick={() => setLaid(laid.slice(0, -1))}>
        {ui["undo"]}
      </button>
      <button type="button" className="fg-go" disabled={locked || laid.length === 0} onClick={() => send(buildId(build))}>
        {words.test}
      </button>
      {region}
    </GameShell>
  );
}
