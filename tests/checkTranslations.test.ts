import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

import { activityIssues, compareStrings, flatten, isEnglishBlocker } from "../scripts/checkTranslations.js";

describe("checkTranslations", () => {
  it("flattens nested objects and arrays", () => {
    expect([...flatten({ a: { b: "x" }, c: ["y", "z"], d: 5 })]).toEqual([["a.b", "x"], ["c[0]", "y"], ["c[1]", "z"]]);
  });

  it("is clean when FR mirrors EN", () => {
    expect(compareStrings("a", { label: "Hi {n}" }, { label: "Salut {n}" })).toEqual([]);
  });

  it("reports a missing FR key", () => {
    expect(compareStrings("a", { label: "Hi", hint: "H" }, { label: "Salut" })).toEqual([{ activity: "a", key: "hint", kind: "missing-fr" }]);
  });

  it("reports an extra FR key and flags it as a blocker", () => {
    const [issue] = compareStrings("a", { label: "Hi" }, { label: "Salut", old: "x" });
    expect(issue?.kind).toBe("extra-fr");
    expect(isEnglishBlocker(issue!)).toBe(true);
  });

  it("reports empty strings", () => {
    const kinds = compareStrings("a", { a: " ", b: "x" }, { a: "a", b: "" }).map((i) => i.kind);
    expect(kinds).toEqual(["empty-en", "empty-fr"]);
    expect(isEnglishBlocker({ activity: "a", key: "b", kind: "empty-fr" })).toBe(false);
  });

  it("reports placeholder and section-token mismatches", () => {
    expect(compareStrings("a", { t: "Count {n} §star" }, { t: "Compte {m} §star" })[0]?.kind).toBe("placeholder-mismatch");
  });
});

describe("activityIssues", () => {
  it("finds activities at any folder depth", () => {
    const root = mkdtempSync(join(tmpdir(), "tr-"));
    try {
      const nested = join(root, "number-sense", "g1", "croc");
      mkdirSync(nested, { recursive: true });
      writeFileSync(join(nested, "strings.en.json"), JSON.stringify({ label: "Hi", hint: "H" }));
      writeFileSync(join(nested, "strings.fr.json"), JSON.stringify({ label: "Salut" }));
      expect(activityIssues(root)).toEqual([{ activity: "croc", key: "hint", kind: "missing-fr" }]);
      expect(activityIssues(root, "other")).toEqual([]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
