# Contributing

## Bugs and ideas

Report a bug with the [Bug report form](https://github.com/kouks/cephalon-abacus/issues/new?template=bug-report.yml), which the app's Report a bug opens, with a share link to the build and a screenshot or video if you can. Ask for something new with the [Feature request form](https://github.com/kouks/cephalon-abacus/issues/new?template=feature-request.yml).

## In-game readings

The engine is checked against the game. Each reading from the game is replayed as a golden fixture in `tests/golden/` on every pull request. Where the wiki is silent or unclear, the engine names its guess as an assumption until a reading settles it. Readings are the most useful help you can give, and they need no code.

### Answer an open test

Open tests are the [issues labelled `in-game test`](https://github.com/kouks/cephalon-abacus/issues?q=is%3Aissue+is%3Aopen+label%3A%22in-game+test%22). Each one says what it asks, what the wiki says, and exactly what to set up and read. Reply on the issue with your numbers and a video.

### Report a reading of your own

If you have read numbers that the engine or the wiki gets wrong, use the [In-game reading form](https://github.com/kouks/cephalon-abacus/issues/new?template=in-game-reading.yml). Its fields are what a fixture needs.

### How to read

- **Use the Simulacrum** with the AI paused and Steel Path off, unless the test says otherwise.
- **Change one thing at a time.** Leave out arcanes, abilities, shards, the companion and Focus passives unless they are what you test: Madurai's Phoenix Talons, for one, adds damage to every melee hit.
- **Record the screen.** For anything timed, read the video frame by frame and note each number's frame.
- **Write each number exactly as the game shows it,** with its colour: white, yellow, orange or red. Don't round, average or correct anything, and say what you couldn't read.
- **Health, shields and Overguard have no number on screen.** Instead, write every hit, in order, until the layer is gone.

### When a reading counts

A reading counts once it is confirmed: a second reading of the same test agrees with it, from the maintainer or from another contributor. Until then its issue carries `needs confirmation`.

When a reading disagrees with the wiki, we will look for the ordinary reasons first: another enemy, another variant of the weapon, a riven, or a buff. We will repeat your conditions back to you and ask you to confirm them. The wiki is right most of the time, so a reading overrules it only after that.

A confirmed reading becomes a fixture. The fixture keeps your report word for word, with typos fixed and every number left as you wrote it.

## Code

`CLAUDE.md` describes the architecture and the conventions, and each package's own `CLAUDE.md` its own. Before you open a pull request, run `pnpm lint && pnpm typecheck && pnpm test`.
