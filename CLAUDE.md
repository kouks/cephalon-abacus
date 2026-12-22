# Cephalon Abacus

A damage calculator for Warframe that simulates the game's maths. Builds are put together from modules (mods, arcanes, ability buffs, shards, enemy debuffs), weapons are presets of base stats, and every number traces back to the factors that made it. One TypeScript monorepo: a pure, deterministic engine, a versioned data library with its importers, and a React app that runs the engine in a Web Worker.

This file has what every task needs. Each package's own conventions are in a `CLAUDE.md` in its folder, which Claude Code loads when it reads a file there (see Where the rest is). When a convention changes, update the nearest `CLAUDE.md` in the same commit.

## Where the rest is

| File                                   | What it holds                                                                                                    |
| -------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `packages/engine/CLAUDE.md`            | How the engine works and the rules it keeps, and the game's mechanics gotchas                                    |
| `packages/data/CLAUDE.md`              | The library: envelope, ids, user items, rivens, schemas, the loader, reference files, and what each folder holds |
| `packages/importers/CLAUDE.md`         | The wiki importers, overrides, generated files and the changelog                                                 |
| `packages/app/CLAUDE.md`               | The app, components, the design system, numbers and copy                                                         |
| `tests/golden/CLAUDE.md`               | How a report becomes a golden fixture                                                                            |
| `.claude/skills/in-game-test/SKILL.md` | Asking for in-game tests, pushing back, and recording readings: the `in-game-test` skill                         |
| `.claude/skills/release/SKILL.md`      | Releasing the app: its versions, the changelog, the release pull request and the tag: the `release` skill        |
| `docs/data-updates.md`                 | Refreshing the library for a new game version                                                                    |

## Product pillars

1. **Right numbers, shown working.** All maths is deterministic, unit-tested code in `packages/engine`. Every result carries a trace that names every factor; a number the trace can't explain is a bug.
2. **Everything is a module.** A weapon is data; a mod is a list of effects on named buckets. The engine never branches on a weapon or mod id: what effects can't express goes through a registered hook.
3. **The game changes, the code doesn't.** Damage types, buckets, factions, scaling curves and every item live in versioned data files. A balance patch is a data change.
4. **Verified against the game.** Wiki examples become unit tests; in-game measurements become golden fixtures that run on every pull request. A rule the wiki doesn't settle sits behind a named assumption until Pavel or a test settles it; tests are regressions, asked for when the engine is off (the `in-game-test` skill).
5. **Small, readable code.** Lint and an architecture test enforce small files, small functions and strict boundaries.
6. **Accessible.** Interactive parts of the app are built on React Aria. Text contrast is tested.

## Sources of truth

- **Mechanics, formulas and architecture:** the BIBLE, our R&D spec, is a Claude Doc: [Cephalon Abacus — Research & Engine Spec](https://claude.ai/artifact/9uUVRXTC8cFiNbKHx8oJhs). It changes as we learn, so it lives only there: read and edit it with the Claude Docs tools, and don't copy it into the repo. Cite it in code comments, tests and tickets as `BIBLE §8`; keep its section numbers stable. It tags every rule: **[W]** wiki, consistent; **[W?]** wiki, incomplete or self-contradictory; **[C]** community, unverified; **[T]** needs an in-game test. When the code learns something the BIBLE doesn't say, or proves it wrong, update it as part of the same ticket and say so in the pull request.
- **Work:** Linear, team **ABA** (`linear.app/kx-abacus`). One project per phase: Abacus 1: Core engine, Abacus 2: Status and enemies, Abacus 3: Melee and buffs, Abacus 4: Breadth and hooks, Abacus 5: The app, Abacus 6: Encounters. Each project has acceptance criteria and ends in a gate ticket of in-game tests. Each ticket has Goal, Steps, Done when and Spec.
- **Game data:** wiki.warframe.com, the official wiki since 2025. **Never the Fandom wiki:** it is a stale fork. Then WFCD's `@wfcd/items`, DE's Public Export, and warframe.com patch notes for every hotfix.
- **Ground truth:** in-game tests, Pavel's and, once confirmed, other players' (the `in-game-test` skill). But the wiki is right most of the time, so a test that disagrees with it doesn't win by itself: push back first. Only what the tester then confirms, with every condition and result stated back, overrules the wiki, and the BIBLE records why.
- **Licences:** the code is MIT (`LICENSE`, ABA-168). The wiki declares its content CC BY-NC-SA 3.0, so its saved data modules, the overrides and the library written from them are shared under it: credit, non-commercial, share-alike. Each of those folders has the legal code as its own `LICENSE`, kept out of the root so GitHub reads the repository as MIT, and the data and importers packages say `MIT AND CC-BY-NC-SA-3.0`. `NOTICE.md` records each source's licence and whether it ships (ABA-46). Nothing of DE's (Public Export, images, logos) ships without a decision there first, and no DE trademark goes in the product's name. The polarity marks (ABA-219) and the damage type marks (ABA-236) are the decisions so far: DE's art, under its content policy, credited in the footer; and a player's screenshots in `tests/e2e/screenshots/` (ABA-354), which a test reads and the app never ships.
- **Game version:** the library targets one version at a time, currently Update 45, Hotfix 45.0.5.1. Every item records the version it was checked against. Update 45's Impact, Puncture and Slash mod values came from each mod's own page, as the wiki's data module didn't have them yet (ABA-491).

## Commands

Keep the list in step with `package.json`.

```bash
pnpm install              # pnpm runs scripts on Node 24 (devEngines.runtime); `nvm use` for a bare shell
pnpm dev                  # the app (Vite), with the engine in a Web Worker
pnpm build                # every package, then the app into packages/app/dist, its landing page and guides as HTML (tools/app)
pnpm storybook            # the design system's workshop, on port 6006
pnpm storybook:build      # Storybook into packages/app/storybook-static (CI builds it)
pnpm app:deploy           # build, then put packages/app/dist live on Cloudflare Workers (wrangler.jsonc); CI does it on a release tag
pnpm app:preview <alias> # build, then upload a version that isn't deployed, at <alias>-cephalon-abacus.<subdomain>.workers.dev; CI does it per pull request, and at `main` for staging
pnpm release:prepare      # the next app and engine versions from the commits since the last tag, and their CHANGELOG.md entry (`--version X.Y.Z` sets the app's)
pnpm release:notes <v>    # that version's CHANGELOG.md entry, for its GitHub release
pnpm lint                 # ESLint, zero warnings allowed
pnpm format               # Prettier write  (format:check in CI)
pnpm typecheck            # tsc -b across the workspace, tools last
pnpm test                 # Vitest: unit and property tests in every package, plus tools (not golden or featured)
pnpm test:coverage        # the engine's tests again, with coverage; fails if packages/engine drops below 90%
pnpm test:golden          # the in-game fixtures in tests/golden, through the public engine API
pnpm test:e2e             # Playwright and axe against the built app, desktop and phone (`pnpm exec playwright install chromium` once)
pnpm data:validate        # load the whole library; fails on any error or a missing source or gameVersion
pnpm data:wiki            # save the wiki's weapon, mod, arcane, enemy and stance data modules as raw Lua in packages/importers/wiki, and its Enemy Body Parts page and Riven Mods page (at a pinned revision)
pnpm data:weapons --game-version <v>   # write library/weapons/ from that Lua and the overrides
pnpm data:modules --game-version <v>   # write library/mods/ and library/arcanes/ the same way, and say what it left out
pnpm data:enemies --game-version <v>   # write library/enemies/ the same way
pnpm data:stances --game-version <v>   # write library/stances/ the same way
pnpm data:rivens --game-version <v>    # write library/rivens.json, the riven stats' name parts and roll coefficients
pnpm data:update --game-version <v>   # the five writers above, then data:validate, then CHANGELOG/<v>.md (docs/data-updates.md)
pnpm bench                # how long phase A takes for a full build (the limit is 1 ms)
pnpm showcase:write       # the landing page's showcase fight again, once the engine fights it otherwise
pnpm featured:check       # the landing page's featured builds against their links, each fought at its own runs (slow, CI's `featured` job)
pnpm featured:write       # fight each featured link again and write landing/featured.json
pnpm deps:audit           # known vulnerabilities in the dependencies (fails on high or critical)
pnpm commit:check <file>  # Conventional Commits and Linear ID check (`--text "…"` for a string)
pnpm branch:check         # the current branch name against the Linear pattern
```

Before you call any change done, run `pnpm lint && pnpm typecheck && pnpm test`. If it touches the engine or the library, also `pnpm test:golden && pnpm data:validate`.

## Toolchain and version pins

| Tool       | Version                                                                     | Notes                                                                          |
| ---------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Node       | 24 LTS                                                                      | Pinned in `package.json#devEngines.runtime`; `.nvmrc` matches.                 |
| pnpm       | 11                                                                          | `pnpm-workspace.yaml` blocks new releases for 24 h and all install scripts.    |
| TypeScript | **`~6.0` (pinned)**                                                         | `latest` is 7.x, but typescript-eslint supports `<6.1`. Don't bump the major.  |
| Validation | zod                                                                         | Every library file and every `Scenario`.                                       |
| Build      | Vite 8 (app), `tsc -b` (packages)                                           |                                                                                |
| React      | 19.3                                                                        | No React Compiler; see The app.                                                |
| UI library | React Aria Components 1.22                                                  | Accessible behaviour for every interactive part.                               |
| Routing    | React Router 8                                                              | `BrowserRouter` in the app's `main.ts`; React Aria's links go through it.      |
| Styling    | vanilla-extract                                                             | `css`, `recipes`, `dynamic`                                                    |
| Workshop   | Storybook 11                                                                | `packages/app/.storybook`, with the a11y addon. 10 was a major behind already. |
| Lint       | ESLint 10 flat config, typescript-eslint, import-x, check-file, react-hooks |                                                                                |
| Tests      | Vitest 5, fast-check, Testing Library, Playwright 1, axe                    | Unit, property, golden fixtures, components in jsdom, e2e (`tests/e2e`).       |
| Hosting    | Cloudflare Workers, static assets                                           | The app is static: a file per route, or 404.html. DNS is on Cloudflare.        |

## Directory map

```
packages/
  data/
    src/schema/     zod schemas, one file per type, and the types inferred from them
    src/load/       the loader: validates library files, collects every error
    src/riven/      a riven from the stats the game shows (rivenOf)
    src/testing/    made-up items for tests
    src/assert.ts   the shared assert module
    library/        damageTypes.json, buckets.json, factions.json, scaling.json, statuses.json, rivens.json,
                    weapons/, mods/, arcanes/, buffs/, debuffs/, shards/, enemies/, stances/, sets/
    CHANGELOG/      one file per game version, written by data:update
  engine/
    src/build/      effects, buckets, modded stats, element combiner, damage composition
    src/enemy/      an enemy's stats at its level
    src/group/      a group's layout: formation presets, and the kinds dealt over them
    src/resolve/    rollers, crits, the hit resolver, health layers, extra hits
    src/metrics/    per shot, DPS and lifetime damage, and the same of DoT, in closed form
    src/timeline/   event queue, enemy state, statuses and DoTs, weapon cycle, combo
    src/hooks/      the hook registry (`registry.ts`), `patchAttack`, and every hook
    src/trace/      trace records
    src/assumptions.ts   every [T] rule as a named flag (the lists in src/assumptions/)
    src/testing/    libraries and scenarios for tests, with real items
    src/api.ts      evaluate() and simulate(): the only public entry
  importers/        wiki Lua, WFCD and enemy importers; wiki/ holds the wiki's data modules as raw Lua,
                    overrides/ the hand corrections
  app/              Vite + React; src/engine/ is the Worker and its bridge, src/user/ the user's items, src/ocr/ the screenshot reader, src/format/ the
                    formatting module, src/debug/ what the debug page is made of, src/theme/ the theme,
                    src/Foundations/ the theme's stories, src/ui/ the controls, src/mods/ the mod components
                    and the game's drain rules, src/shards/ the Archon Shard card and picker, src/damage/ DE's damage type marks and the text
                    that shows them, src/weapons/ the weapon components, src/landing/ the landing page,
                    src/guides/ the guides and their Markdown,
                    src/compare/ the Compare tab, src/tutorial/ the tutorial's steps and bar, src/links/ how a share link is packed, src/testing/ the library for stories and tests,
                    .storybook/ Storybook's config
tests/golden/       in-game fixtures, one file per test, and their runner
tests/e2e/          Playwright tests of the built app (`playwright.config.ts`), each screen with axe; screenshots/ is a
                    player's own, which screenshots.spec.ts reads for real
tools/              architecture test, ESLint config test, git checks, library checks, data:update (data/update/),
                    the landing page as HTML (app/), the release's versions and changelog (release/)
CHANGELOG.md        every release, newest first, written by release:prepare
eslint/             ESLint config modules, composed by eslint.config.ts
docs/data-updates.md   refreshing the library for a new game version
.github/            workflows, Dependabot, the shared setup action, the issue forms
```

### Layering

A package may import from itself or from packages to its left. The `architecture/layers` lint rule enforces this.

```
data  →  engine  →  app
data  →  importers
```

- **The engine is pure:** no React, DOM, Node APIs, `Date`, `performance` or `Math.random`. Randomness comes only from a `Roller`; time is simulated time, passed in.
- **The app runs the engine only inside `app/src/engine/`** (the Worker and its bridge). Everywhere else it imports engine types only (`import type`).
- **Importers never import the engine.** Their job is data; the loader validates it.
- **`tests/golden` calls only `evaluate` and `simulate`** from `engine/src/api.ts`, exactly as the app does. `API_VERSION` goes up when a `Scenario` or a `Result` changes in a way that breaks its readers.
- **Imports:** `@abacus/<package>` across packages. Inside a package, `@/…` for anything outside the current folder; relative paths for siblings and at most one level up (`../`). `../../` is banned.
- **Packages are consumed from source.** `package.json#exports` points at `src`, `tsc -b` emits declarations only, and Vite and Vitest resolve `@/…` from the importing file's own package (`resolve.tsconfigPaths`).
- **`tools/` and `eslint/` run on Node directly** (type stripping, no build), so they import with the `.ts` extension, and reach each other and the packages through `package.json#imports` (`#eslint/…`, `#data/…`). A script that imports a package runs through `node tools/run.ts <script>`, which resolves `@/…` as Vite does.

## TypeScript

- `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `verbatimModuleSyntax`, `erasableSyntaxOnly`, `noImplicitOverride`, `noImplicitReturns`, `noPropertyAccessFromIndexSignature`, no unused locals or parameters.
- **Banned:** `any`, `enum` (use `as const` objects and unions), non-null `!` (use `must()` / `invariant()` from `@abacus/data/assert`), object-literal type assertions.
- Use `type`, not `interface` (BIBLE §15 sketches with `interface`; write them as `type`). Use `import type` for type-only imports. Exhaustive `switch`es end in `assertNever(x)`.
- Prefer `readonly` arrays and fields for data that crosses module boundaries. Library types are deeply `readonly`.
- `exactOptionalPropertyTypes` clashes with some library props. Pass the type the library wants; don't cast.

## Size and complexity limits

These are lint **errors**. Don't use `eslint-disable` to get around them.

| Rule                  | Limit                                |
| --------------------- | ------------------------------------ |
| Lines per file        | 150 (300 for tests, 200 for stories) |
| Lines per function    | 40 (no limit in tests)               |
| Cyclomatic complexity | 8                                    |
| Nesting depth         | 3                                    |
| Parameters            | 3; use an options object beyond that |
| Nested callbacks      | 3                                    |

Split long files by concern, extract helpers, and use early returns and lookup tables. A formula with many terms is a lookup of named factors, not one long expression. JSON library files are exempt; their schemas are not.

## Lint and the architecture test

- **ESLint** config is split across `eslint/` modules, composed in `eslint.config.ts`:
  - `base`: typescript-eslint strict and stylistic (type-checked), react-hooks, import-x (`no-default-export`, `no-cycle`), `func-style: expression`, strict `no-irregular-whitespace`.
  - `limits`, `naming` (check-file: no `index` files, PascalCase `.tsx`, hooks and stories only in component folders), `boundaries` (`architecture/layers`, the app's engine imports), `purity` (engine and data: framework-free imports, determinism bans), `syntax` (shared option lists), `files` (shared globs), `rules/` (our own rules).
- **Gotcha:** if two config blocks set `no-restricted-syntax` (or `@typescript-eslint/no-restricted-imports`) on the same file, the later one replaces the earlier. Every block that sets one must spread `BASE_SYNTAX` / `BASE_RESTRICTED_IMPORTS` from `eslint/syntax.ts`.
- **`tools/eslint/eslintConfig*.test.ts`** lint virtual files against the real config: every banned pattern must error and well-formed code must pass. When you add a rule, add a case.
- **The architecture test** (`tools/architecture/`) enforces what lint can't: the layers in each `package.json` and `tsconfig.json`, component folder contents, `X.tsx` exporting only `X`/`XProps` and calling only `useX`, no id literals in the engine outside `hooks/` (tests and `testing/` aside), and every flag in `assumptions.ts` saying what it assumes in a sentence and citing a test (`T-5`) and a BIBLE section (`§7`).

## Testing

- **Vitest**, one project per package plus `tools`. Pure logic gets thorough unit tests. Coverage of `packages/engine`, from its own tests, must stay at or above 90%. The test files of every package but the app share a worker's modules (`isolate: false`, ABA-655), so a test mustn't leave module state behind for the next file.
- **Every worked example in the BIBLE is a unit test**, named after it (`gram crit chance at 7x combo is 69%`).
- **Property tests** (fast-check): the Monte Carlo mean converges to the expected value; damage is never negative; a module with only positive effects never lowers expected damage, except documented traps (Acuity locks multishot; an element can re-pair the others).
- **Golden fixtures** run through the public API on every pull request (`tests/golden/CLAUDE.md`). A mismatch prints the hit's factors, and what each would have to be to explain the reported number on its own. What a fixture covers needs no test elsewhere.
- **A test must be able to fail.** Change the constant it checks and watch it go red before trusting it.
- **Component tests** (`Foo.test.tsx`): the app's Vitest project runs in jsdom, through the app's Vite config (React, vanilla-extract), with Testing Library and user-event (`packages/app/vitest.setup.ts` cleans up after each, and clears `localStorage`, where the build screen keeps its builds). Query by role and name, as a user finds things, and act through `userEvent`.
- **Playwright** (`tests/e2e/*.spec.ts`) builds the app and runs against `vite preview`, on a desktop and a phone (Pixel 7). Every screen gets an axe scan for WCAG 2.2 AA, which must find nothing. It asks for reduced motion, so that axe never reads a fade.

## Linear, branches and pull requests

- **One ticket, one pull request.** Before starting, read the ticket, its blockers and its project's acceptance criteria. If the work outgrows one PR, split the ticket in Linear first (sub-issues) and branch from the sub-issue. Work with no ticket gets one first, in the right project, with the same template (Goal, Steps, Done when, Spec).
- **Branch names:** `<type>/aba-<n>-<short-topic>`, lower case, words joined by hyphens: `feat/aba-14-quantization`, `fix/aba-22-armor-cap`. The ID links the branch and its PR to the ticket. Linear's "Copy git branch name" (Cmd/Ctrl+Shift+.) follows the workspace's branch format (Settings → Features → Integrations → GitHub → Branch format) and gives `koukskoch/aba-14-…` by default; swap the username for the type before pushing.
- **Commits:** Conventional Commits with the ticket as scope: `type(ABA-n)!: summary`, imperative, lower-case summary, header at most 72 characters. Types: `feat`, `fix`, `perf`, `refactor`, `style`, `test`, `docs`, `build`, `ci`, `chore`, `revert`. `!` marks a breaking change. The commit-msg hook fills in `(ABA-n)` from the branch name when the scope is missing, and refuses a scope that names another ticket.
- **Pull request titles** follow the same format: `feat(ABA-14): quantize damage types to 1/32 of base damage`. Pull requests are squash-merged, so the title becomes the commit on `main`. The body ends with `Closes ABA-n`. The "Pull request title" workflow checks the format and that the ID matches the branch's.
- The patterns `tools/git/` checks:

  ```
  branch  ^(feat|fix|perf|refactor|style|test|docs|build|ci|chore|revert)/aba-[1-9][0-9]*-[a-z0-9]+(-[a-z0-9]+)*$
  header  ^(feat|fix|perf|refactor|style|test|docs|build|ci|chore|revert)\(ABA-[1-9][0-9]*\)!?: [a-z].*$   (≤ 72 characters)
  release ^release/\d+\.\d+\.\d+$, titled ^chore\(release\): \d+\.\d+\.\d+$ with the branch's version
  ```

- **Ticket status:** once Linear's GitHub integration is connected, a linked ticket moves to In Progress when its PR opens and to Done when it merges (Settings → Team → Workflows & automations changes this). Until then, set the status in Linear by hand.
- **Stacked pull requests** follow Linear's "blocked by": branch from the blocker's branch, open the PR against it, and retarget it to `main` once the first is merged.
- **Exempt from the ID rules:** Dependabot's branches and its `chore(deps)` pull requests, and a release's (`release/X.Y.Z`, `chore(release): X.Y.Z`, the `release` skill). Nothing else.
- **Don't commit to `main` directly.** lefthook: pre-commit runs Prettier and ESLint on staged files; commit-msg checks (and fills in) the message; pre-push checks the branch name, then runs typecheck and tests. Don't bypass hooks with `--no-verify`.

## Releases and versions

- **Only a tag goes live.** A merge to `main` goes to staging. A release is a pull request from `release/X.Y.Z` that `pnpm release:prepare` writes. Once it is merged, its commit is tagged `vX.Y.Z`, which deploys it and publishes a GitHub release. The `release` skill does all of it, and has the details.
- **Three versions:**
  - the app's (`packages/app/package.json`, the tag);
  - the engine's (`packages/engine/package.json`), which only commits to `packages/engine/src` move;
  - the game version the library targets.

  The footer shows the first two; the changelog shows all three.

- **The commits set the versions,** so a type and a `!` mean something to a release:
  - a `!` bumps the major (the minor while 0.x), and marks a change that breaks what a player keeps: a saved build, a link or a user file;
  - a `feat` bumps the minor, and anything else the patch;
  - `feat`, `fix` and `perf` summaries are the changelog's lines, so write them for a player.

  1.0.0 is the first release, the public launch.

## CI (GitHub Actions)

- `.github/workflows/ci.yml`, on every pull request, push to `main` and release tag: `checks` (format, lint, typecheck, golden fixtures, `data:validate`, build, Storybook's build, and `pnpm bench`, which can't fail it), `unit` (the unit tests, then the engine's again with coverage, ABA-655) and `e2e` (Playwright's Chromium, `pnpm test:e2e`). `e2e` runs on every push to `main` and release tag, and on a pull request only where it changes the app (`packages/app/`, `tests/e2e/`, `playwright.config.ts` or `pnpm-lock.yaml`, as the `changes` job finds); skipped, it counts as passed, so it can be a required check. A failed e2e run uploads the Playwright report and traces.
- `featured`, in the same workflow: `pnpm featured:check`, the landing page's featured builds against what the engine and library give their links now (ABA-497). Each link fights its own runs on the main thread, about 45 s for 200, too slow for `pnpm test`, so it is a Vitest project of its own, out of `test` and `test:coverage`. It runs on every push to `main` and release tag, and on a pull request where the engine, the library or the app changes (`packages/engine/`, `packages/data/`, `packages/app/`, `vitest.config.ts` or `pnpm-lock.yaml`, as `changes` finds); skipped, it counts as passed.
- `preview`, in the same workflow, on a pull request that changes the app, after `checks` and `unit`, from this repository alone (forks and Dependabot get no secrets): `pnpm app:preview pr-<number>`, a version uploaded but not deployed, at a workers.dev preview address it puts in one comment on the pull request and keeps up to date (ABA-174). Not a required check: Cloudflare being down mustn't block a merge.
- `staging`, in the same workflow, after `checks`, `unit`, `e2e` and `featured` on a push to `main`: `pnpm app:preview main`, a version uploaded but not deployed, at `main-cephalon-abacus.kx-personal.workers.dev` (ABA-460).
- `deploy`, in the same workflow, after `checks`, `unit`, `e2e` and `featured` on a release tag (`v*`) alone: it checks that the tag is the app's version and on `main`, then `pnpm app:deploy`, then a GitHub release with the tag's `CHANGELOG.md` entry (ABA-460). The deploy runs with the repository secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` (ABA-172). `wrangler.jsonc` sits at the root, since the build runs across the workspace: the Worker serves `packages/app/dist`, a file per route and `404.html`, with that status, for any other path (ABA-654), at its custom domain, abacus.idalon.com. Cloudflare's own Git builds stay off, so only CI deploys.
- `.github/workflows/pull-request-title.yml` checks the title and its ticket ID against the branch.
- `.github/workflows/audit.yml`: `pnpm deps:audit` on pull requests, pushes to `main` and weekly. Fails on high or critical.
- **Dependabot** (`.github/dependabot.yml`): npm, weekly, minor and patch only, grouped into one pull request, and only for releases a week old. Majors are done by hand (TypeScript stays `~6.0`).
- `.github/actions/setup` is the shared setup: pnpm (from `packageManager`), Node from `.nvmrc`, `pnpm install --frozen-lockfile`.
- Action versions are pinned to major tags; bump them together.

## Gotchas

- **TS 7:** `pnpm add -D typescript` installs 7.x. Keep the `~6.0` pin until typescript-eslint supports it.
- **The Fandom wiki is stale.** It froze at Hotfix 38.5.1, and some pages are far older. Old sources also describe Damage 2.0 health classes (Ferrite, Alloy, Flesh), gone since Update 36.0: ignore them.
- **wiki.warframe.com sometimes refuses automated fetches** of large pages. A revision URL (`?oldid=…`) or the page's `Module:*/data` source usually works.
