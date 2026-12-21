---
name: release
description: Release the app. It prepares the next version and its changelog entry from main's commits, opens the release pull request, and tags it once merged, which deploys it to abacus.idalon.com and publishes a GitHub release. Use when the user asks to release, cut or ship a version, put main live, deploy to production, write or update the changelog, bump the app's or the engine's version, tag a release, or launch 1.0.0.
---

# Releasing the app

## Versions

A release has three versions. Its entry in `CHANGELOG.md` and the app's footer show them.

- **The app's**, in `packages/app/package.json`, tagged `vX.Y.Z`. A breaking change (a `!` commit) bumps the major, or the minor while it is 0.x. A `feat` bumps the minor, and anything else the patch. A `!` marks a change that breaks what a player keeps: a saved build, a link or a user file. The first release, the public launch, is 1.0.0, set by hand.
- **The engine's**, in `packages/engine/package.json`. It moves by the same rule, but only for the commits that touch `packages/engine/src`, leaving out its tests and `src/testing/`. A release that doesn't touch the engine keeps its version, so two releases with the same engine and game version compute the same way. A library fix at the same game version changes the numbers but moves only the app's version. `API_VERSION` is the Worker's contract, a separate number.
- **The game's**, which the library targets: `gameVersion` in `packages/data/library/weapons/primary.json`. `data:update` moves it, not a release.

Only a tag goes live. A merge to main goes to staging, `https://main-cephalon-abacus.kx-personal.workers.dev` (behind Cloudflare Access, as every preview is), with the commit after its version in the footer (`0.2.0+3f2a1c9`).

## Prepare

1. Work in a worktree from an up-to-date `origin/main`, never in the shared checkout. Check that main's last CI run passed (`gh run list --workflow ci.yml --branch main --limit 1`). If it failed, stop and say so.
2. Run `pnpm release:prepare`. It reads the commits since the last tag. It sets the next app and engine versions in their `package.json` and puts the entry first in `CHANGELOG.md`. It prints what it did. Pass `--version X.Y.Z` only when the user asks for a version, as for 1.0.0 at launch.
3. Read the entry. It lists Breaking, Added, Fixed and Faster from the `!`, `feat`, `fix` and `perf` commits, newest first, each linking its pull request. Keep it as it is, except:
   - merge the lines of one change made over several pull requests into one, keeping every link;
   - drop a line that a later line in the same release undoes;
   - never add what no commit says.

   **The first release** (no tag before it) is the exception: replace the lists with a short summary of what has been built so far, by area. Keep the version line.

4. Make a branch `release/X.Y.Z` and commit `chore(release): X.Y.Z`. Release branches and titles are exempt from the ticket rules, and the hooks accept them. Push, and open a pull request with the same title. Its body is the entry, then "Staging: https://main-cephalon-abacus.kx-personal.workers.dev".
5. Stop. The user reviews and merges it. Never merge it yourself.

## Tag

6. Once the pull request is merged (`merged_at` is set), tag its squash commit on main. Tag that commit and no other: CI refuses a tag that isn't the app's version or isn't on main. Push it with `release/X.Y.Z` checked out: the pre-push hook checks the current branch's name, and refuses `main` or a detached HEAD.

   ```bash
   git fetch origin
   git tag -a vX.Y.Z <merge commit> -m "Cephalon Abacus X.Y.Z"
   git push origin vX.Y.Z
   ```

7. The tag runs CI: the checks, e2e, `deploy` to abacus.idalon.com, then a GitHub release with the entry. Watch it with `gh run list --workflow ci.yml --event push --limit 3` and `gh run watch <id>`. Report the release's address (`gh release view vX.Y.Z --json url`).

## When it goes wrong

- **A check fails on the tag:** if the failure is flaky, rerun the job. Otherwise fix it on main through a normal pull request and release a patch. Never move or delete a tag that has been pushed.
- **The deploy passed, but the release is broken:** revert on main through a pull request, then release a patch. If players can't wait for that, Cloudflare's dashboard rolls the Worker back to its previous version; say so, but don't do it without the user.
