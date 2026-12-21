# Cephalon Abacus

A damage calculator for Warframe that simulates the game's maths and shows its working.

- **Right numbers, explained.** The maths is deterministic and unit-tested, and every result carries a trace that names each factor behind it.
- **Everything is a module.** Weapons, mods, arcanes, buffs and debuffs are data: lists of effects on named buckets. Unique mechanics go through hooks, never special cases in the engine.
- **The game changes, the code doesn't.** Damage types, buckets, factions, scaling curves and items live in versioned data files.
- **Verified against the game.** Worked examples from the wiki are unit tests, and in-game measurements become fixtures that run on every pull request.

It runs at [abacus.idalon.com](https://abacus.idalon.com). [CHANGELOG.md](CHANGELOG.md) says what each release brings.

## Getting started

You need [pnpm](https://pnpm.io) 11. It downloads the right Node version itself.

```bash
pnpm install
pnpm build
pnpm test
pnpm dev      # the app
```

## Layout

| Path                 | What it holds                                                  |
| -------------------- | -------------------------------------------------------------- |
| `packages/data`      | Schemas, the loader and the versioned game library             |
| `packages/engine`    | The pure damage engine                                         |
| `packages/importers` | Scripts that build the library from the wiki and other sources |
| `packages/app`       | The React app, which runs the engine in a Web Worker           |
| `tests/golden`       | Fixtures recorded in the game                                  |
| `CLAUDE.md`          | Architecture and conventions, with one per package for its own |

## Contributing

You can help without writing code: the engine needs numbers read in the game. [CONTRIBUTING.md](CONTRIBUTING.md) says how, and the [open in-game tests](https://github.com/kouks/cephalon-abacus/issues?q=is%3Aissue+is%3Aopen+label%3A%22in-game+test%22) say what.

## Licence

The code is under the [MIT licence](LICENSE). The game data comes from the [Warframe Wiki](https://wiki.warframe.com) and is shared under CC BY-NC-SA 3.0, with a `LICENSE` in each folder that holds it: see [NOTICE.md](NOTICE.md).

Cephalon Abacus is a fan project. It is not affiliated with Digital Extremes.
