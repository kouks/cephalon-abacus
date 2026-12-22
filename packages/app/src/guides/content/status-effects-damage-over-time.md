---
slug: status-effects-damage-over-time
short: Status effects and damage over time
blurb: How procs roll, what a tick is made of, and what Viral does.
title: 'Warframe status effects and damage over time: how procs roll and tick'
description: How status chance rolls per pellet, how Slash, Heat, Toxin, Gas and Electricity ticks are calculated, why faction mods count twice, and what Viral really does.
gameVersion: Update 45, Hotfix 45.0.5.1
updated: 2026-12-22
build: Akarius Prime
---

# Status effects and damage over time

In late-game Warframe, a lot of the damage isn't the hit. It is the Slash proc ticking past armor, the Heat stack that keeps refreshing, the Viral stacks that multiply everything else. Status is also where a single formula stops being enough, because what a hit does depends on what earlier hits left on the enemy.

This guide covers how procs are rolled, what a tick is made of, and the rules that are easy to get wrong. It builds on the [damage chain](/guides/damage-calculation).

## Rolling a proc

Status chance has the same shape as crit chance:

```
status chance = base × (1 + percent bonuses + Weeping Wounds × (combo multiplier − 1)) + flat bonuses
```

Three rules decide what happens with it:

1. **It rolls per pellet.** The arsenal has shown the chance per pellet for years, so nothing needs converting. A shotgun with eight pellets at 30% rolls eight times.
2. **Above 100% is not wasted.** At 240%, every pellet applies two procs and has a 40% chance of a third. The same status can come up twice.
3. **Each proc picks a damage type by its share of the hit.** A hit of 480 Viral, 132 Slash, 83 Puncture and 50 Impact procs Viral about 64% of the time. The shares are of the damage as the game rounds it, so a type too small to survive the rounding never procs.

Forced procs skip the roll: a stance's guaranteed Slash, Hunter Munitions, a weapon that always procs Impact. Tau stacks on the enemy raise the chance of everything else, by 10% of your status chance per stack. They multiply it, they don't add points. In one reading a weapon that put 204 Heat stacks on an enemy put 406 on one with ten Tau stacks.

## What each status does to damage

| Status      | Effect                                         | Stacks                    |
| ----------- | ---------------------------------------------- | ------------------------- |
| Slash       | Bleed: 35% of the seed per tick, ignores armor | no limit, each on its own |
| Toxin       | 50% per tick, skips shields                    | no limit, each on its own |
| Heat        | 50% per tick, and strips up to 50% of armor    | merged into one           |
| Electricity | 50% per tick, also to enemies within 3 m       | no limit                  |
| Gas         | 50% per tick in a cloud of 3 to 6 m            | 10                        |
| Blast       | Goes off after 1.5 s for 30% of the seed       | 10                        |
| Viral       | Health damage +100%, +25% per further stack    | 10, up to × 4.25          |
| Magnetic    | The same, on shields and Overguard             | 10, up to × 4.25          |
| Corrosive   | Armor −26%, −6% more per further stack         | 10, down to −80%          |
| Cold        | Flat crit damage on the enemy                  | 10, or 4 on bosses        |
| Puncture    | Flat crit chance on the enemy                  | 5                         |

Past the limit, a new stack replaces the oldest one.

## What a tick is made of

A damage-over-time proc starts from a **seed**, fixed at the moment of the hit:

```
seed = modded base damage × faction bonus × final multipliers
       × body part × falloff × crit multiplier of the hit
```

Modded base damage here means the weapon's total base with base damage mods, and nothing else: no elemental mods, no physical mods, and none of the rounding to 32nds that direct hits get.

Each second, the proc deals:

```
tick = (seed × status damage + 1) × coefficient × its own element's mods × faction bonus
```

The coefficient is 0.35 for Slash and 0.5 for Heat, Toxin, Electricity and Gas. The enemy's side then applies as for any hit: its weakness to the tick's damage type, Viral, armor.

Four things in that formula trip people up.

**Faction bonuses count twice.** Once in the seed and once on the tick. A Bane mod's +30% becomes 1.3 × 1.3 = +69% on every tick, and a primed one's +55% becomes +140%. This is the "double dip", and it is why faction mods are so strong on status builds.

**The crit and the headshot are kept.** The seed holds the crit multiplier and the body part of the hit that made it, so a proc from a red headshot ticks at that strength for its whole life. Headshot damage bonuses count twice, like faction.

**Only the proc's own element counts.** A Toxin tick is raised by Toxin mods, a Heat tick by Heat mods. Gas is its own element: Heat and Toxin mods don't raise it, although they are what made it. We measured a Gas tick of 66 on a build whose Heat and Toxin mods would have made it 144 if they counted. Slash has no elemental mods at all, which is why base damage, crit and faction are everything to a Bleed build.

**There is a +1.** The game starts a tick's sum at 1, not 0. The official wiki documents it and the game agrees: an unmodded Tigris Prime pellet with 195 base damage bleeds for (195 + 1) × 0.35 = 69, not 68. Status damage mods multiply the seed but not the 1. It is a tiny number, and it is how you tell a right formula from a nearly right one.

A fuller example, an Arca Plasmor with +90% Toxin: a white hit's Toxin proc ticks for (600 + 1) × 0.5 × 1.9 = 571. A yellow crit at its listed 1.6x ticks for (600 × 1.602 + 1) × 0.5 × 1.9 = 914. Both are what the game shows.

## How long and how often

A proc lasts 6 seconds times your status duration and ticks once a second.

- **Slash, Toxin and Heat** start one second after the hit: six ticks at base duration, seven at +30%.
- **Electricity and Gas** tick at once, and then every second while the proc lasts.

Status duration is therefore worth exactly as many extra ticks as it adds whole seconds.

## Bleed is not Slash damage

A Slash proc deals its ticks as a damage type of its own, which ignores armor and has no faction weakness or resistance. Infested are weak to Slash, but their bleeds are not × 1.5: a Tigris Prime's bleed on an Infested Runner reads 69, the same as on anything else.

Shields still stop a bleed. Toxin is the mirror image: it skips shields, and armor reduces it.

## Heat is one stack

Every Heat proc on an enemy joins a single burning instance. Each new proc adds its seed and refreshes the whole thing to full duration, so Heat keeps going as long as procs keep coming.

The catch is that the instance takes its Heat mods and faction bonus from the _first_ proc. If a weak, unmodded source lights the enemy first, every later proc ticks with that source's bonuses until the fire goes out.

Heat also strips armor, in steps: 16% after half a second, 29%, 40%, and its full 50% at two seconds. More procs don't speed that up. When the fire ends, the armor returns over six seconds.

## Blast goes off

A Blast proc doesn't tick. It detonates once, 1.5 seconds after it lands, for 30% of its seed, with faction counting twice as on any proc. At ten stacks they all go off at once. When they do, or when the enemy dies with Blast on it, every other enemy within 5 m takes 300% of each stack's seed.

## Viral, Magnetic and Corrosive

These three deal nothing themselves and multiply everything else.

- **Viral** doubles health damage at one stack and reaches × 4.25 at ten. A tick takes the Viral that is on the enemy when the tick lands, not when the proc was made: a bleed of 35 a second deals 70 while a Viral stack lasts.
- **Magnetic** does the same to shields and Overguard.
- **Corrosive** removes 26% of the armor at one stack and 80% at ten. Since armor's reduction follows a square root, the last stacks matter most. See the [enemy guide](/guides/enemy-armor-health-level-scaling).

## Pellets see each other's procs

A shotgun's pellets don't land as one batch. They resolve one after another, and each sees what the ones before it applied.

The wiki's Viral page says the pellets of one shot don't benefit from each other's Viral procs. We tested it: the first Hek shot on a fresh enemy showed white hits of 101 next to a white 201, an earlier pellet's Viral already doubling a later one. Corrosive's armor strip did the same.

This matters more than it looks. Mods that scale with the number of statuses on the target, such as Condition Overload and the Galvanized mods, grow _within_ a single shot.

## How Abacus handles it

A formula can give the damage of one proc. It can't say how many Viral stacks are up when the fourth pellet lands, or whether the Heat stack is still burning at the next reload. So Abacus keeps a state for each enemy, with its health layers, the armor it has left, and every status with its stacks and timers, and runs the fight against it as a sequence of events: shots, pellets, ticks, expiries, reloads.

Each pellet meets the enemy as the pellets before it left it. Each tick lands on the enemy as it is at that moment. Heat merges and ramps its armor strip in the same steps as the game. In the app, the timeline shows a lane for each status on the enemy, and any tick can be opened to see its seed and every factor on it. Direct damage and damage over time are reported as separate numbers, so you can see which one the build lives on.

To see it on a real build, open the Akarius Prime build from the front page and look at its timeline.

## Sources

The rules in this guide come from the official Warframe wiki, [wiki.warframe.com](https://wiki.warframe.com) (CC BY-NC-SA 3.0), mainly its Status Effect, Damage over Time, Damage/Calculation and individual damage type pages, and from our own readings in the Simulacrum. Cephalon Abacus is a fan project and is not affiliated with Digital Extremes.
