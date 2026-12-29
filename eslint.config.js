import js from "@eslint/js";
import tseslint from "typescript-eslint";

// Activities are standalone plugins (spec 072, contracts/activity-contract.md): they may import only the
// kit, the plugin engine and files in their own folder, and must be deterministic.
const ACTIVITY_FILES = ["islands/**/*.{ts,tsx}"];
const ACTIVITY_IMPORT_PATTERNS = [
  {
    regex: "^(?!(@learncoreskills/(activity-kit|plugin-engine)|vitest)$|[.]/|(?:[.][.]/)+shared/(fractopia|world)-games/).+",
    message: "Activities may import only @learncoreskills/activity-kit, @learncoreskills/plugin-engine and files in their own folder (plus the shared mini-game libraries).",
  },
];

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ignores: ["**/dist/**", "**/node_modules/**", "coverage/**", "playground/dist/**"],
  },
  {
    files: ACTIVITY_FILES,
    rules: {
      "no-restricted-properties": [
        "error",
        { object: "Math", property: "random", message: "Use the seeded rng the base provides." },
        { object: "Date", property: "now", message: "Activities must be deterministic: no Date." },
      ],
      "no-restricted-globals": ["error", { name: "Date", message: "Activities must be deterministic: no Date." }],
      "no-restricted-imports": ["error", { patterns: ACTIVITY_IMPORT_PATTERNS }],
    },
  },
);
