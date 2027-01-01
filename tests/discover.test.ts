import { describe, expect, it } from "vitest";

import { discoveredActivities, findActivity, validActivities } from "../src/discover.js";
import { classifyActivity, classifyAll, folderOfPath, isSkippedFolder } from "../src/discoverCore.js";

const manifest = {
  id: "demo",
  version: "1.0.0",
  interfaceVersion: 1,
  format: "numeric",
  competencyIds: ["math.x"],
  tiers: [1],
  icon: "x",
};

describe("discovery (glob)", () => {
  it("finds the pilot activities as valid", () => {
    expect(validActivities().map((a) => a.id)).toEqual(expect.arrayContaining(["mental-addition", "preschool-count-in-order-5"]));
    expect(discoveredActivities.every((a) => a.status === "valid")).toBe(true);
  });

  it("finds by id or folder", () => {
    expect(findActivity("mental-addition")?.folder).toBe("mental-addition");
    expect(findActivity("nope")).toBeUndefined();
  });
});

describe("discovery (rules)", () => {
  it("skips _ folders and reads folder names from paths", () => {
    expect(isSkippedFolder("_starter")).toBe(true);
    expect(isSkippedFolder("demo")).toBe(false);
    expect(folderOfPath("../islands/isle/activities/demo/index.ts")).toBe("demo");
    expect(folderOfPath("C:\\x\\islands\\isle\\activities\\demo\\index.ts")).toBe("demo");
    expect(folderOfPath("elsewhere/index.ts")).toBeUndefined();
  });

  it("marks a folder/id mismatch invalid", () => {
    const found = classifyActivity("other", manifest, { default: {} });
    expect(found.status).toBe("invalid");
    expect(found.problems.join()).toMatch(/does not equal folder/);
  });

  it("marks a bad manifest and an incompatible interfaceVersion invalid", () => {
    expect(classifyActivity("demo", { ...manifest, tiers: [] }, { default: {} }).status).toBe("invalid");
    const found = classifyActivity("demo", { ...manifest, interfaceVersion: 99 }, { default: {} });
    expect(found.problems.join()).toMatch(/activity demo targets interface v99, kit supports v1/);
  });

  it("marks a missing manifest or default export invalid", () => {
    expect(classifyActivity("demo", undefined, { default: {} }).problems).toContain("missing activity.json");
    expect(classifyActivity("demo", manifest, undefined).problems).toContain("index.ts has no default export");
    expect(classifyActivity("demo", manifest, { default: undefined }).status).toBe("invalid");
    expect(classifyActivity("demo", "nonsense", { default: {} }).id).toBe("demo");
  });

  it("accepts a valid folder, keeps the manifest and skips _ folders", () => {
    const all = classifyAll(
      { "../islands/isle/activities/demo/activity.json": manifest, "../islands/_template/activities/_starter/activity.json": manifest },
      { "../islands/isle/activities/demo/index.ts": { default: { id: "demo" } }, "../islands/isle/activities/loose/index.ts": { default: {} }, "elsewhere/x.ts": {} },
    );
    expect(all.map((a) => [a.folder, a.status])).toEqual([
      ["demo", "valid"],
      ["loose", "invalid"],
    ]);
    expect(all[0]!.manifest).toEqual(manifest);
  });

  it("classifies from manifests only when no modules are given", () => {
    const all = classifyAll({ "islands/isle/activities/demo/activity.json": manifest, "x/y.json": manifest }, undefined);
    expect(all[0]!.status).toBe("valid");
  });
});
