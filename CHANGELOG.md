# Changelog

Every release of Cephalon Abacus, newest first: the app's version, the engine's, and the game version
the library targets. `pnpm release:prepare` writes each entry from main's commits.

## 1.2.0 – 2026-12-31

Engine 0.2.0 · Game 45.0.5.1

### Added

- Set how often melee hits land on the head ([#775](https://github.com/kouks/cephalon-abacus/pull/775))
- Land harmony's slash at once on a heavy attack ([#774](https://github.com/kouks/cephalon-abacus/pull/774))

### Fixed

- Count the combo once on a heavy attack's extra hits ([#773](https://github.com/kouks/cephalon-abacus/pull/773))
- Make melee afflictions work on scythe heavy attacks ([#772](https://github.com/kouks/cephalon-abacus/pull/772))

## 1.1.0 – 2026-12-22

Engine 0.1.0 · Game 45.0.5.1

### Added

- Add mesa's shooting gallery as a damage buff ([#769](https://github.com/kouks/cephalon-abacus/pull/769))
- Serve five damage guides as pages under /guides ([#768](https://github.com/kouks/cephalon-abacus/pull/768))

### Fixed

- Charge the onos form in 3.3 s and make gorgon forms semi ([#767](https://github.com/kouks/cephalon-abacus/pull/767))

## 1.0.0 – 2026-12-21

Engine 0.1.0 · Game 45.0.5.1

The first release: everything built since the project began on 24 November 2026.

### The engine

- The game's damage maths in code, every number with the trace of the factors that made it: modules total into buckets, elements combine in the game's order, and damage types are quantized as the game does.
- Critical hits of any tier, status procs rolled pellet by pellet, falloff and explosions by distance, shots that miss, and enemies scaled by level through their shields, armor, health and body parts.
- Every status and its damage over time, ticking against the enemy as it is: Heat's armor strip, Blast's fuses, Gas and Electricity pulses, and the shield gate. Clouds, pools and spheres keep dealing damage where they land.
- Fights over time: firing, reloading, recharging, spooling and casting in simulated time, as Monte Carlo runs from a seed with their spread, and in closed form.
- Battle groups: up to 40 enemies in a formation, fought one target at a time, with explosions, punch-through, chains, melee swings and statuses reaching the enemies around the target. The group model is an approximation, not the game's own.
- Melee: the combo counter, heavy attacks, slams and slides, thrown and shot attacks, stances swung hit by hit, and Tennokai.
- Incarnon forms and evolutions, arcanes, mod sets, archon shards, and the extra hits modules make. Ability buffs and enemy debuffs scale with ability strength, and range or duration where the game's do.
- Checked against the game: 118 in-game tests run as fixtures on every change.

### The library

- Update 45, Hotfix 45.0.5.1, from the wiki, with corrections where the wiki is wrong: 611 weapons, 531 mods, 64 arcanes and 530 enemies, Tau's among them.
- Exalted weapons, Incarnon Genesis forms, weapon augments, and the buffs of Warframes, companions, Focus and the Operator.
- Rivens from the stats the game shows, kept in the browser.

### The app

- A build screen: the weapon, its mods, Forma and polarities, the Warframe's aura, shards and arcanes, buffs and the Incarnon form, with what each mod adds to the build's DPS and where each stat comes from.
- A target: one of the wiki's enemies, Clem, or a battle group, set up by hand or from a mission, Void Cascade or Mayhem.
- Every fight summed up: damage by source, crit tier and status, a sample run's timeline, the graphs you put together, how each enemy of a group died, and every factor of a shot.
- Builds and comparisons in tabs you can name, reorder and archive, each with its own target. A comparison holds up to six builds.
- A build or a comparison shared as a link, with a preview card where it is posted.
- A build imported from a screenshot of the arsenal, a riven from its card, and a manager for every riven you keep.
- A landing page you can read before the calculator has loaded, with featured builds, a showcase fight and the in-game tests behind the numbers, and a tutorial on the build screen.
