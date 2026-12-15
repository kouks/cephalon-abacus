# Changelog

Every release of Cephalon Abacus, newest first: the app's version, the engine's, and the game version
the library targets. `pnpm release:prepare` writes each entry from main's commits.

## 0.1.0 – 2026-12-15

Engine 0.1.0 · Game 44.1.4.1

The first release: everything built since the project began on 24 November 2026.

### The engine

- The game's damage maths in code, every number with the trace of the factors that made it: modules total into buckets, elements combine in the game's order, and damage types are quantized as the game does.
- Critical hits of any tier, status procs rolled pellet by pellet, falloff and explosions by distance, and enemies scaled by level through their shields, armor, health and body parts.
- Every status and its damage over time, ticking against the enemy as it is: Heat's armor strip, Blast's fuses, Gas and Electricity pulses, and the shield gate.
- Fights over time: firing, reloading, spooling and casting in simulated time, as Monte Carlo runs from a seed with their spread, and in closed form.
- Melee: the combo counter, heavy attacks, slams and slides, stances swung hit by hit, and Tennokai.
- Incarnon forms and evolutions, arcanes, ability buffs, enemy debuffs, and the extra hits modules make.
- Checked against the game: 103 in-game tests run as fixtures on every change.

### The library

- The wiki's weapons, mods, arcanes, enemies and stances for Update 44, Hotfix 44.1.4.1, with corrections where the wiki is wrong.
- Rivens from the stats the game shows, and your own items, kept in the browser.

### The app

- A build screen: the weapon, its mods, Forma and polarities, the Warframe's aura and arcanes, buffs, the Incarnon form, and a target from the wiki's enemies or Clem.
- Every fight summed up: damage by source, crit tier and status, a sample run's timeline and the graphs you put together, and every factor of a shot.
- Up to six builds compared side by side, and a build or a comparison shared as a link.
- A build imported from a screenshot of the arsenal, and a riven from its card.
- A landing page with a showcase fight and the in-game tests behind the numbers.
