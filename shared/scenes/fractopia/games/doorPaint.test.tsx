import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/shade-three-quarters/index.js";
import type { DoorPaintPayload } from "../../../fractopia-games/doorPaint.js";

const WORDS = {
  en: { door: "Door", part: "Part", on: "painted", bare: "bare", done: "Done!", rows: [["Painted parts", "All the parts"], ["Top number", "Bottom number"]] },
  fr: { door: "Porte", part: "Partie", on: ", peinte", bare: "pas peinte", done: "J'ai fini !", rows: [["Parts peintes", "Toutes les parts"], ["Nombre du haut", "Nombre du bas"]] },
} as const;

const show = (tier: number, seed: number, lang: "en" | "fr") => {
  const q = activity.generateQuestion(tier, seed);
  const shown = activity.toPresentation!(q, lang);
  if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
  const onAnswer = vi.fn();
  const view = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
  return { q, onAnswer, ...view };
};

describe("Paint Three Quarters plays inside the scene", { timeout: 120_000 }, () => {
  it("picks the door, paints the parts, builds the fraction and finishes", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (const seed of [1, 2, 3, 4]) {
          const { q, onAnswer, container, unmount } = show(tier, seed, lang);
          const [id, count] = q.correctId!.split(":");
          const want = Number(count);
          const { doors } = q["payload"] as DoorPaintPayload;
          if (doors.length > 1) {
            const at = doors.findIndex((d) => d.id === id) + 1;
            await user.click(screen.getByRole("button", { name: new RegExp(`^${words.door} ${at},`) }));
          }
          const parts = screen.getAllByRole("button", { name: new RegExp(`^${words.part} \\d,`) });
          for (const part of parts.slice(0, want)) await user.click(part);
          const [top, bottom] = words.rows[tier === 1 ? 0 : 1];
          await user.click(screen.getByRole("button", { name: `${top}: ${want}` }));
          await user.click(screen.getByRole("button", { name: `${bottom}: 4` }));
          await user.click(screen.getByRole("button", { name: words.done }));
          expect(onAnswer).toHaveBeenCalledTimes(1);
          expect(activity.validateAnswer(q, onAnswer.mock.calls[0]![0] as string).correct, `${lang} ${tier}/${seed}`).toBe(true);
          expect(container.textContent).not.toMatch(/undefined|NaN|null|\{/);
          unmount();
        }
      }
    }
  });

  it("paints and unpaints a part with the keyboard", async () => {
    const user = userEvent.setup({ delay: null });
    show(1, 1, "en");
    const first = screen.getByRole("button", { name: /^Part 1,/ });
    first.focus();
    await user.keyboard("{Enter}");
    expect(first.getAttribute("aria-pressed")).toBe("true");
    await user.keyboard(" ");
    expect(first.getAttribute("aria-pressed")).toBe("false");
  });
});
