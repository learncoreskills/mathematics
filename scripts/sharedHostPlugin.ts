import { readFileSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import type { Plugin } from "vite";

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const HOST = "globalThis.__lcsHost";

/** Named (non-type) imports the subject's own source takes from `pkg`. */
function importedNames(pkg: string): string[] {
  const names = new Set<string>();
  const pattern = new RegExp(`import\\s*\\{([^}]*)\\}\\s*from\\s*["']${pkg}["']`, "g");
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir)) {
      const full = join(dir, entry);
      if (statSync(full).isDirectory()) {
        if (entry !== "node_modules" && entry !== "dist") walk(full);
      } else if (/\.(ts|tsx)$/.test(entry) && !/\.test\./.test(entry)) {
        for (const m of readFileSync(full, "utf8").matchAll(pattern)) {
          for (const part of m[1]!.split(",")) {
            const name = part.trim();
            if (name !== "" && !name.startsWith("type ")) names.add(name.split(/\s+as\s+/)[0]!);
          }
        }
      }
    }
  };
  for (const dir of ["src", "shared", "islands"]) walk(join(ROOT, dir));
  return [...names];
}

/**
 * The subject's React and the framework's scene host must be the app's own: a second copy of React
 * cannot run hooks inside the app's tree, and a second scene registry is invisible to the app's
 * SceneView. So the bundle does not inline them; it reads them from `globalThis.__lcsHost`, which the
 * app sets before it loads any subject. Outside the app (Node prerender) every call is a no-op.
 */
export function sharedHost(): Plugin {
  const reactNames = Object.keys(require("react") as object).filter((k) => k !== "default" && k !== "version");
  const uiNames = importedNames("@learncoreskills/activity-ui");
  const modules: Record<string, string> = {
    "\0host:react": [
      `export default new Proxy({}, { get: (_, k) => ${HOST}?.react?.[k] });`,
      ...reactNames.map((k) => `export const ${k} = (...a) => ${HOST}?.react?.${k}?.(...a);`),
    ].join("\n"),
    "\0host:jsx": [
      "export const Fragment = Symbol.for('react.fragment');",
      `export const jsx = (...a) => ${HOST}?.jsx?.jsx(...a);`,
      `export const jsxs = (...a) => ${HOST}?.jsx?.jsxs(...a);`,
      `export const jsxDEV = (...a) => ${HOST}?.jsx?.jsx(...a);`,
    ].join("\n"),
    "\0host:ui": [
      "import { jsx } from '\0host:jsx';",
      ...uiNames.map((k) =>
        /^[A-Z]/.test(k)
          ? `export const ${k} = (props) => jsx(${HOST}.activityUi.${k}, props);`
          : `export const ${k} = (...a) => ${HOST}?.activityUi?.${k}?.(...a);`,
      ),
    ].join("\n"),
  };
  const ids: Record<string, string> = {
    react: "\0host:react",
    "react/jsx-runtime": "\0host:jsx",
    "react/jsx-dev-runtime": "\0host:jsx",
    "@learncoreskills/activity-ui": "\0host:ui",
  };
  return {
    name: "shared-host",
    enforce: "pre",
    resolveId: (id) => ids[id] ?? (id in modules ? id : undefined),
    load: (id) => modules[id],
  };
}
