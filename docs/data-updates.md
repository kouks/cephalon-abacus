# Refreshing the library for a new game version

The library's weapons, mods, arcanes, enemies, stances and riven stats come from the official wiki's data modules and pages, with hand corrections (overrides) applied on top. The rest of the library is written by hand: the reference files, buffs, debuffs and sets. An update has three steps: fetch the wiki's data, write the library from it, and review what changed.

## 1. Fetch the wiki's data

```bash
pnpm data:wiki
```

This saves these wiki pages, raw, to `packages/importers/wiki/`:

- `Module:Weapons/data`
- `Module:Mods/data`
- `Module:Arcane/data`
- `Module:Enemies/data`
- `Module:Stances/data`
- the Enemy Body Parts page
- the Riven Mods page, at the revision `RIVEN_REVISION` pins (`packages/importers/src/wiki/modules.ts`)

`git diff packages/importers/wiki` then shows the wiki's own changes. Read that diff before going on: it is what the update brings in.

The Riven Mods page is read at a pinned revision, not its latest. To move to a newer one, read the page's history, set `RIVEN_REVISION`, then run `data:wiki` and `data:update` as usual: the changelog lists each riven stat that changed (ABA-342).

## 2. Write the library

```bash
pnpm data:update --game-version 44.2
```

The command:

1. runs `data:weapons`, `data:modules`, `data:enemies`, `data:stances` and `data:rivens`, which write `library/weapons/`, `library/mods/`, `library/arcanes/`, `library/enemies/`, `library/stances/` and `library/rivens.json`, stamping every item with the version;
2. validates the whole library (`data:validate`);
3. writes `packages/data/CHANGELOG/<version>.md`.

The changelog lists:

- each item added or removed;
- each item that changed, field by field: `attacks[normal].critChance: 0.32 → 0.34`. A version stamp alone doesn't count as a change.
- the golden fixtures that name an item that changed or went. A change to a reference file touches every fixture.

If validation fails, the command stops before it writes the changelog. The library files are written by then, so `git checkout packages/data/library` puts them back.

Each writer also prints what it left out and why: notes with no override, entries the schema refused, Conclave mods, a weapon's firing modes that don't map (`data:weapons`, ABA-289) and the like. A count that jumps is worth a look.

## 3. Review

- **New notes:** an item the importer has no rule for is left out with a note. To bring it in, write an override in `packages/importers/overrides/` with its reason, then run `data:update` again. To keep it out, add it to that file's `leftOut`, with its reason. Where the wiki's own data is wrong or leaves out a field the importer has a rule for, a weapon's correction goes in `overrides/wikiCorrections.json` instead, in the wiki's words, before it is read.
- **Wiki corrections:** where a data module lags the item's own page, a correction sets the entry in the wiki's words: a weapon's in `overrides/wikiCorrections.json`, a mod's in `overrides/mods.json` (ABA-491). `pnpm test` fails on a correction the wiki has caught up with (`corrections.test.ts`, `libraryModules.test.ts`). Remove it, and the import stays the same. Never edit a generated library file: the next update overwrites it, and `libraryWeapons.test.ts`, `libraryModules.test.ts`, `libraryEnemies.test.ts` and `libraryStances.test.ts` fail on any difference.
- **Golden fixtures:** for each fixture the changelog flags, run `pnpm test:golden`. A fixture that fails because an item it uses changed brings that item as it was when read, under its id and the version (`crash-course-44-1-4-1`), and its cases use it, so the reading stays a test of the maths (Pavel, ABA-491). Never change an observed value to make a fixture pass.
- **Hand-written files:** check the patch notes for changes to what isn't imported: damage types, statuses, scaling and buffs. Edit those files by hand, with their `gameVersion`.
- **Guides:** read the guides in `packages/app/src/guides/content/` against the patch notes and fix what changed, then move each one's `gameVersion` to the new version and its `updated` to the day: the sitemap and its JSON-LD give search engines that date.
- **Checks:** run `pnpm lint && pnpm typecheck && pnpm test && pnpm test:golden`, then commit the wiki's Lua, the library and the changelog together.

CI validates the library on every pull request (`data:validate` in `ci.yml`), so an item without `source` or `gameVersion` can't be merged.
