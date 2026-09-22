# learncoreskills/subject-math

The mathematics subject for Learn Core Skills, published as an independent, runtime-loaded plugin
for the [`learncoreskills/app`](../app) framework (029-independent-deployment). This repo owns
every mathematics exercise package, the mathematics competency/curriculum data, and the build step
that packages both into one self-contained JS bundle plus a `manifest.json` the framework discovers
and loads at runtime — with no framework rebuild required to publish a change here.

## Layout

```text
packages/
  <22 exercise packages>/  Each exercise's own generator/plugin/tests (baseline-*, mental-*,
                            number-sense-*, place-value-*) — unchanged in shape from when they
                            lived in app/packages/exercises/*.
src/
  curriculum.ts             Every mathematics Competency + MathematicsArea, ported from
                             app's former curriculum.ts.
  exercises.ts               Aggregates all 22 packages' plugins into one validated plugin
                             registry (via @learncoreskills/plugin-engine, reused unchanged) and
                             into the framework's ExerciseDefinition shape.
  skillsReference.ts          Grade-tiered (P/G1-G5) English+French skills-reference text, ported
                             verbatim from app's former skillsFrameworkSkills.ts/.fr.ts
                             "mathematics" entries (030-math-skills-reference-migration) — app
                             now reads this live from the loaded module instead of hardcoding it.
  index.ts                   The subject entry point — default-exported SubjectEntry per
                             @learncoreskills/subject-contract.
scripts/
  build-manifest.ts          Emits dist/manifest.json after the Vite build.
vendor/
  *.tgz                      Vendored (npm pack'd) tarballs of the framework's own contract
                             packages this repo depends on — see "Dependency mechanism" below.
```

## Development

```bash
npm install
npm test          # this repo's own tests + all 22 packages' own test suites
npm run coverage
npm run lint
npm run typecheck
npm run build      # vite build (dist/subject-math.js) + manifest generation (dist/manifest.json)
```

## Dependency mechanism (no real npm registry yet)

This project has no private npm registry. `@learncoreskills/subject-contract`,
`@learncoreskills/competency-model`, `@learncoreskills/plugin-engine`, and
`@learncoreskills/mastery-engine` — the framework's own versioned contract packages this subject
is built against — are vendored as `npm pack`'d tarballs under `vendor/*.tgz` and referenced via
`file:./vendor/...tgz` in this repo's root `package.json`. The tarballs are committed to this repo
(not gitignored) so CI can `npm install` from a fresh checkout without needing network access to a
registry that doesn't exist — see the inline comment in `.github/workflows/ci-cd.yml` for the same
tradeoff spelled out at the point it matters.

Each tarball must ship **compiled JS** (`dist/`), not the package's raw TypeScript source: this
subject's own `scripts/build-manifest.ts` and `scripts/build-subjects-index.ts` run under plain
`node --experimental-strip-types`, which refuses to type-strip anything under `node_modules` — so
a vendored package whose `main`/`types` still point at `src/*.ts` breaks the build the moment
anything in this repo actually imports it at runtime (Vite/Vitest never hit this, since they have
their own resolvers; only these plain-`node`-invoked scripts do). Regenerate a tarball like this,
from an `app` checkout, whenever the framework's contract packages change version:

```bash
cd app/packages/core/<name>            # subject-contract | competency-model | plugin-engine | mastery-engine
npx tsc                                # emits dist/ (tsconfig.json's outDir), left gitignored in app
# point the packed package.json at the compiled output instead of source, then pack:
node -e '
  const fs = require("fs");
  const p = JSON.parse(fs.readFileSync("package.json", "utf-8"));
  p.main = "./dist/src/index.js";
  p.types = "./dist/src/index.d.ts";
  p.files = ["dist"];
  delete p.scripts;
  delete p.devDependencies;
  fs.writeFileSync("package.json.packed", JSON.stringify(p, null, 2));
'
cp package.json package.json.orig-backup
cp package.json.packed package.json
npm pack --pack-destination /path/to/subject-math/vendor/
cp package.json.orig-backup package.json   # restore — app's own package.json must stay unchanged
rm package.json.orig-backup package.json.packed dist -r
```

Then replace the corresponding `vendor/*.tgz` here and `npm install --legacy-peer-deps` to pick it
up. `app`'s own core packages keep `main`/`types` pointing at `src/*.ts` for their own workspace
(Vite/Vitest resolve that fine there) — only the vendored copy here needs compiled output.

## This repo's independent publish step

Per [research.md Decision 1](../specs/specs/029-independent-deployment/research.md) and
[FR-015](../specs/specs/029-independent-deployment/spec.md), `subject-math` publishes itself to
`learncoreskills/distrib`'s `subjects/math/` path **independently of `app`** — publishing a new
mathematics exercise, fixing a bug in one, or bumping a competency's data never requires a
framework rebuild or redeploy, and vice versa. Concretely (see `.github/workflows/ci-cd.yml`):

1. **`quality` job** — `npm install`, `npm run lint`, `npm run typecheck`, `npm run coverage`
   (95%+ gate on every exercise package, mirroring `app`'s ADR-0004 gate), then `npm run build`.
2. **`deploy` job** (main branch only, after `quality` passes) — re-runs the build, then pushes
   `dist/` (containing `subject-math.js` and `manifest.json`) to `learncoreskills/distrib`'s
   `subjects/math/` path via `peaceiris/actions-gh-pages`, using the same `DISTRIB_DEPLOY_TOKEN`
   secret as `app`'s own workflow (one PAT shared by every repo that publishes to `distrib`,
   rather than a dedicated token per subject) — `destination_dir: subjects/math` is what actually
   keeps this job scoped to its own path, not the token.

The already-deployed framework discovers this subject at runtime: on navigation to
`/subjects/math`, it fetches `/subjects/math/manifest.json`, checks `contractVersion`
compatibility against its own accepted `@learncoreskills/subject-contract` range, dynamically
`import()`s `manifest.entryUrl` (`subject-math.js`), and calls its default export — no static
import, no shared build, no framework redeploy. Publishing a `subject-math`-only update again
requires nothing from `app`'s own pipeline.

To carry this out by hand (e.g. the CI runner is unavailable): run `npm run build` locally, then
copy `dist/subject-math.js` and `dist/manifest.json` into `learncoreskills/distrib`'s
`subjects/math/` path and push that repo — that's the entirety of what the `deploy` job automates.

## Refreshing app/apps/web's vendored devDependency tarball

`app/apps/web` depends on this package (`@learncoreskills/subject-math`) as a `devDependency` too
— seeded into `subjectLoader.ts` via `seedSubjectForTests` so tests exercise real mathematics
content (see `app/apps/web/src/test-setup.ts`). It's vendored the same way as this repo's own
`vendor/*.tgz`: a tarball under `app/apps/web/vendor/`. After any change here that should reach
those tests, refresh it:

```bash
npm run build   # regenerate dist/
npm pack        # writes ./learncoreskills-subject-math-0.1.0.tgz (prepack/postpack strip deps)
cp learncoreskills-subject-math-0.1.0.tgz ../app/apps/web/vendor/
rm learncoreskills-subject-math-0.1.0.tgz
```

Then, from `app/`, **don't** just run a plain `npm install` — npm pins the tarball's integrity
hash in `package-lock.json` by content, so a same-named/same-version tarball with different bytes
is rejected as "corrupted" unless the lockfile entry is explicitly refreshed:

```bash
npm install @learncoreskills/subject-math@file:./apps/web/vendor/learncoreskills-subject-math-0.1.0.tgz \
  --workspace=apps/web --save-dev
```
