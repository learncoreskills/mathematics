# learncoreskills/subject-math

The mathematics subject for Learn Core Skills, published as an independent, runtime-loaded plugin
for the [`learncoreskills/app`](../app) framework (029-independent-deployment). This repo owns
every mathematics exercise package, the mathematics competency/curriculum data, and the build step
that packages both into JS bundles plus a `manifest.json` the framework discovers
and loads at runtime — with no framework rebuild required to publish a change here.

## Layout

```text
subject.json               The subject: id and the name of its sea.
sea.json                   Written by `npm run sea` from subject.json and every island.json; the app draws the sea from it.
islands/
  <island>/island.json       One island: names, colour, creature, place in the story.
  <island>/activities/<id>/  One drop-in folder per activity: activity.json (manifest: format, grade,
                            competencies), strings.en.json + strings.fr.json (name, description), then
                            index.ts (generator via activity-kit) and *.test.ts, or game.html for a
                            standalone game (`"format": "game"`). Activities never import each other.
  _template/               Copied by `npm run new:island` and `npm run new:activity` (never discovered).
catalogue/
  subject.json, K.json .. G6.json   Declarative levels / topics / skills and which activities
                            appear where (order, competencyIds). Edit these, not code, to reorder.
playground/                Dev-only Vite+React preview that plays any discovered activity
                            (en/fr, every tier); unlisted activities show under "Unlisted".
src/
  curriculum.ts             Every mathematics Competency + MathematicsArea.
  skillsReference.ts          Grade-tiered (P/G1-G5) English+French skills-reference text, ported
                             verbatim from app's former skillsFrameworkSkills.ts/.fr.ts
                             "mathematics" entries (030-math-skills-reference-migration) — app
                             now reads this live from the loaded module instead of hardcoding it.
  subject.ts                 What the subject gives the app (`SubjectModule` of @learncoreskills/subject-contract).
  index.ts                   The whole subject in one module, every activity included.
  core.ts                    The same subject without the activities' code, loaded per island on demand.
scripts/
  buildBundles.ts            Builds dist/subject-math.js and dist/bundles/ (core, shared, one per island).
  build-manifest.ts          Emits dist/manifest.json after them; checkBundles.ts then plays from the result.
vendor/
  *.tgz                      Vendored (npm pack'd) tarballs of the framework's own contract
                             packages this repo depends on — see "Dependency mechanism" below.
```

## Development

```bash
npm install
npm test          # everyday: all tests, English, one seed (activity tests + conformance, catalogue, boundaries)
npm run test:full # every language and seed: CI (on push and nightly) and before a push
npm run coverage  # full run, with coverage
npm run lint
npm run typecheck
npm run preview    # playground (dev only)
npm run catalogue:check   # catalogue entries resolve to real activities
npm run test:activity -- <id>   # tests + conformance for ONE activity
npm run test:game -- <id>       # the same for a standalone game
npm run build      # dist/subject-math.js (whole), dist/bundles/ (per island), dist/manifest.json, then a check
```

## Working on activities

- **Anatomy**: manifest + generator + en/fr strings + tests in `islands/<island>/activities/<id>/`; the base classes
  and conformance suite come from `@learncoreskills/activity-kit`, shared scenes from `activity-ui`.
- **Add**: `npm run new:activity -- <island> <id> --format choice --grade G2 --competency <competency id>`
  (formats: choice, numeric, scene, or game for a standalone page), try it in `npm run preview`, then add an entry
  in the right `catalogue/<grade>.json`. The catalogue check fails while an activity is in no level.
- **Edit the catalogue**: change `catalogue/*.json` only; `npm run catalogue:check` names any bad entry.
- **Validate one activity**: `npm run test:activity -- <id>` or, from the specs repo,
  `scripts/validate.ps1 -Repo mathematics -Activity <id>`.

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
`learncoreskills/distrib`'s `subjects/mathematics/` path **independently of `app`** — publishing a new
mathematics exercise, fixing a bug in one, or bumping a competency's data never requires a
framework rebuild or redeploy, and vice versa. Concretely (see `.github/workflows/ci-cd.yml`):

1. **`quality` job** — `npm install`, `npm run lint`, `npm run typecheck`, `npm run coverage`
   (95%+ gate on every exercise package, mirroring `app`'s ADR-0004 gate), then `npm run build`.
2. **`deploy` job** (main branch only, after `quality` passes) — re-runs the build, then pushes
   `dist/` (the bundles and `manifest.json`) to `learncoreskills/distrib`'s
   `subjects/mathematics/` path via `peaceiris/actions-gh-pages`, using the same `DISTRIB_DEPLOY_TOKEN`
   secret as `app`'s own workflow (one PAT shared by every repo that publishes to `distrib`,
   rather than a dedicated token per subject) — `destination_dir: subjects/mathematics` is what actually
   keeps this job scoped to its own path, not the token.

The already-deployed framework discovers this subject at runtime: on navigation to
`/mathematics`, it fetches `/subjects/mathematics/manifest.json`, checks `contractVersion`
compatibility against its own accepted `@learncoreskills/subject-contract` range, dynamically
`import()`s `manifest.coreUrl` (an app from before 096: `manifest.entryUrl`, the whole subject), and calls its
default export. An island's bundle is fetched when one of its activities opens — no static
import, no shared build, no framework redeploy. Publishing a `subject-math`-only update again
requires nothing from `app`'s own pipeline.

To carry this out by hand (e.g. the CI runner is unavailable): run `npm run build` locally, then
copy the content of `dist/` into `learncoreskills/distrib`'s
`subjects/mathematics/` path and push that repo — that's the entirety of what the `deploy` job automates.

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

## License

- **Software** (source code and scripts): [GNU AGPL-3.0](LICENSE).
- **Educational content and documentation** (lessons, activities, texts, articles, specs):
  [CC BY-SA 4.0](LICENSE-CONTENT).
- **Artwork and branding** (characters, illustrations, images, icons, the LearnCoreSkills name and logo):
  all rights reserved. Not covered by the licenses above.

Contact: mail@learncoreskills.com
