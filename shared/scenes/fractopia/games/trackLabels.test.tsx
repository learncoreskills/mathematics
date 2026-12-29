import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { SceneView } from "@learncoreskills/activity-ui";

import "../../../registerScenes.js";
import activity from "../../../../islands/fractions/activities/syllabus-g2-counts-in-halves-and-quarters/index.js";
import { signName, type TrackLabelsPayload } from "../../../fractopia-games/trackLabels.js";

const WORDS = {
  en: { card: "Sign", empty: "Empty post", post: "Post", take: "Take it back", check: "Check my signs" },
  fr: { card: "Panneau", empty: "Poteau vide", post: "Poteau", take: "Le reprendre", check: "Vérifier mes panneaux" },
} as const;

describe("Signs on the Shore plays inside the scene", { timeout: 120_000 }, () => {
  it("puts up signs, takes one back and checks the track", async () => {
    const user = userEvent.setup({ delay: null });
    for (const lang of ["en", "fr"] as const) {
      const words = WORDS[lang];
      for (const tier of [1, 2, 3]) {
        for (const seed of [1, 2, 3, 4]) {
          const q = activity.generateQuestion(tier, seed);
          const shown = activity.toPresentation!(q, lang);
          if (shown.presentation.kind !== "choice") throw new Error("expected a choice question");
          const onAnswer = vi.fn();
          const { container, unmount } = render(<SceneView scene={shown.presentation.scene!} label="game" outcome="pending" reducedMotion onAnswer={onAnswer} />);
          const { posts, cards } = q["payload"] as TrackLabelsPayload;
          const right = q.correctId!.split("-").map(Number);
          const gaps = posts.flatMap((v, i) => (v === null ? [i] : []));
          const put = async (card: number, post: number) => {
            await user.click(screen.getByRole("button", { name: `${words.card} ${signName(card)}` }));
            await user.click(screen.getByRole("button", { name: `${words.empty} ${post + 1}` }));
          };
          // A wrong sign first, then taken back.
          const extra = cards.find((c) => !right.includes(c))!;
          await put(extra, gaps[0]!);
          await user.click(screen.getByRole("button", { name: `${words.post} ${gaps[0]! + 1}: ${signName(extra)}. ${words.take}` }));
          for (const [i, card] of right.entries()) await put(card, gaps[i]!);
          await user.click(screen.getByRole("button", { name: words.check }));
          expect(onAnswer).toHaveBeenCalledTimes(1);
          expect(onAnswer.mock.calls[0]![0], `${lang} ${tier}/${seed}`).toBe(q.correctId);
          expect(container.textContent).not.toMatch(/undefined|NaN|null|\{/);
          unmount();
        }
      }
    }
  });
});
