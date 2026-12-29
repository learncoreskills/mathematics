import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

import { setUiTranslation } from "@learncoreskills/activity-ui";

import { strings } from "@web-i18n/strings.js";

// The scenes take their chrome text from the host app's table (activity-ui's setUiTranslation); the tests
// use the app's real English table, read from source. Same lookup as the app's useTranslation, minus its router.
const table = strings.en as Record<string, unknown>;
setUiTranslation(() => ({
  lang: "en",
  t: (key, params) => {
    const value = table[key];
    return typeof value === "function" ? (value as (p: unknown) => string)(params) : (value as string);
  },
}));

afterEach(() => {
  cleanup();
});
