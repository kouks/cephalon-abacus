---
slug: damage-calculation
short: How damage is calculated
blurb: The order every multiplier applies in, and the rounding the game hides.
title: How Warframe calculates damage, step by step
description: The order Warframe multiplies damage in, from base damage and mods to crits, weak points and armor, with the rounding rules the game doesn't tell you about.
gameVersion: Update 45, Hotfix 45.0.5.1
updated: 2026-12-22
build: Corecracker
---

# How Warframe calculates damage, step by step

Every damage number in Warframe is a product of the same few factors, applied in the same order. Once you know the order, most modding questions answer themselves: why Serration and Heavy Caliber add together, why a faction mod is worth more than its percentage says, why swapping two elemental mods changes the whole build.

This guide walks through that order for one hit on one enemy. The other guides go deeper on [critical hits and weak points](/guides/critical-hits-headshots-weak-points), [status effects](/guides/status-effects-damage-over-time), [enemy armor and scaling](/guides/enemy-armor-health-level-scaling) and [DPS](/guides/dps-and-time-to-kill).

## Three ways a bonus can stack

Every bonus in the game does one of three things to a stat:

| How it stacks          | Rule                                                                 | Example                                               |
| ---------------------- | -------------------------------------------------------------------- | ----------------------------------------------------- |
| Adds with its own kind | Percent bonuses to the same stat add up, then multiply the base once | Serration and Heavy Caliber: base × (1 + 1.65 + 1.65) |
| Multiplies on its own  | Each source is a separate multiplier                                 | Two damage reductions: × 0.55 × 0.85                  |
| Flat                   | Added after the percent bonuses                                      | Arcane Avenger's crit chance, Cold's crit damage      |

Put together:

```
stat = base × (1 + sum of percent bonuses) × each separate multiplier + flat bonuses
```

This is the whole reason "diminishing returns" exist. A second +165% damage mod doesn't double your damage, it takes the multiplier from 2.65 to 4.3. A bonus of a kind you don't have yet multiplies everything you already built. A good build spreads its mods across kinds: base damage, an element, crit chance, crit damage, multishot, faction.

The order of mods in the build doesn't matter, with one exception: elements.

## The chain for one hit

For each damage type in a hit, the game multiplies:

```
damage of a type =
    the type's value after mods, rounded (see below)
  × faction bonus          (Bane mods, Roar)
  × each final multiplier  (a sniper's shot combo, some ability buffs)
  × crit multiplier        (by the tier rolled)
  × body part multiplier   (headshots, weak points)
  × distance               (falloff, an explosion's radius)
  × faction weakness       (× 1.5, × 0.5 or × 1)
  × what the type does to the layer it meets (Viral, Magnetic)
  × armor
  × every other damage reduction on the enemy
```

The types are then added up, and the total is the number you see. Because every line multiplies, an enemy's weaknesses and its armor apply to each damage type separately. That is why a Corrosive hit and a Viral hit of the same size show different numbers on a Grineer.

## Base damage and elements

A weapon's base damage is the sum of its types, for example 20 Impact, 30 Puncture and 50 Slash. Three kinds of mods change it:

- **Base damage mods** (Serration, Hornet Strike, Pressure Point, the Merciless arcanes) scale everything, elements included.
- **Elemental mods** add a share of the _total_ base damage as a new type. A +90% Toxin mod on that weapon adds 90 Toxin, whatever the weapon's own types are.
- **Physical mods** (Impact, Puncture, Slash) scale only the type the weapon already has. +120% Slash on a weapon with 5 Slash adds 6.

Since elemental mods count the whole base and physical mods only one slice of it, an elemental mod is almost always the bigger bonus.

### Element order

Two different primary elements next to each other combine:

| Combined  | From                |
| --------- | ------------------- |
| Blast     | Heat + Cold         |
| Corrosive | Electricity + Toxin |
| Gas       | Heat + Toxin        |
| Magnetic  | Cold + Electricity  |
| Radiation | Electricity + Heat  |
| Viral     | Cold + Toxin        |

The rules that decide which ones meet:

1. Elements are read in mod slot order, top left first.
2. The first two different primaries combine. A third stays on its own, unless a fourth pairs with it.
3. A second mod of an element you already have joins the first one where it stands.
4. A weapon's own primary element goes last, unless you equip a mod of the same element. Then it takes that mod's place.
5. A weapon's own combined element (the Ogris's Blast) never combines further.
6. Elemental buffs from abilities never combine. They add to a matching element if you have one.

Since Update 45, Tau also pairs with the first physical type a mod changes, making Bind, Marrow or Rend. The pair deals the sum of both, and loses the physical type's faction weakness.

## The rounding nobody mentions

Before any further multiplier, the game rounds each damage type to the nearest 1/32 of the attack's modded base damage. It rounds the ratio, not the number:

```
ratio   = type's value ÷ modded base damage
rounded = round(ratio × 32) ÷ 32
```

Take the weapon above with Serration (+165%), a +90% Toxin mod and a +90% Cold mod. Modded base damage is 100 × 2.65 = 265, and a 32nd of it is 8.28.

| Type     | Before rounding | In 32nds  | After rounding |
| -------- | --------------- | --------- | -------------- |
| Impact   | 53.0            | 6.4 → 6   | 49.69          |
| Puncture | 79.5            | 9.6 → 10  | 82.81          |
| Slash    | 132.5           | 16        | 132.5          |
| Viral    | 477.0           | 57.6 → 58 | 480.31         |
| Total    | 742.0           |           | 745.31         |

The effect is small on big types and large on small ones:

- **A small type can vanish.** The official wiki's example is 1.73 Impact on a 173 damage attack: a hundredth of the base rounds to nothing. Measured in the Simulacrum, a type rounded to zero also never procs its status, although the game's status overlay still shows a chance for it.
- **A bonus can lower your total.** +51% Heat and +51% Cold make Blast at 33/32 of base. Put a sliver of Toxin in front of them and the Heat goes into Gas instead, leaving 16/32 of Gas and 16/32 of Cold: less damage from more mods.
- **Status weights use the rounded values**, since those are the damage the hit really deals.

Damage over time is the exception. A Slash or Heat proc is seeded from modded base damage directly, with no rounding.

The number on screen is rounded once more, to a whole number, at the very end. The arsenal's per-type numbers leave multishot out, while its total includes it.

## The multipliers, one by one

**Faction bonus.** Bane mods and Roar add together, then multiply the hit. On damage over time they count twice, which the [status guide](/guides/status-effects-damage-over-time) covers.

**Final multipliers.** A few bonuses sit outside every other kind and multiply on their own, such as a sniper rifle's shot combo.

**Crits.** Crit chance above 100% guarantees a tier and gives a chance at the next. The crit multiplier is stored in 12 bits, so a listed 2.0x is really 2.0005x and 1.6x is 1.602x. On a single hit that is a rounding error; on a reading you are trying to match to the digit, it is the difference between right and off by one. Details in the [crit guide](/guides/critical-hits-headshots-weak-points).

**Body part.** A humanoid head is usually 3x. Weak point and headshot bonuses change that number in two different ways.

**Faction weakness.** Since Update 36 each faction takes × 1.5 from one or two damage types, and many take × 0.5 from another. Everything else is neutral.

**Layer.** Damage meets Overguard first, then shields, then health. Viral stacks multiply health damage, Magnetic stacks multiply shield and Overguard damage, and Toxin skips shields altogether.

**Armor.** Armor only protects health:

```
damage reduction = 0.9 × √(armor ÷ 2,700), with armor capped at 2,700
```

Each damage type that armor reduces still deals at least 1.

## A whole hit

The rounded hit above totals 745.31. Fire it at a level 50 Lancer, a Grineer with 553 armor and no shields:

- Grineer take × 1.5 from Impact: 49.69 becomes 74.53, and the total 770.16.
- Armor: 0.9 × √(553 ÷ 2,700) = 40.7% reduction, so × 0.593.
- 770.16 × 0.593 = 456.

A yellow crit at a listed 2.0x multiplies that by 2.0005, the multiplier as the game stores it.

## How Abacus handles it

Abacus follows this chain literally. It works in two steps. The first turns a build into per-attack numbers once: bonuses summed by kind, elements combined in slot order, every type rounded to its 32nds. The second resolves one hit on one enemy, as many times as the fight needs.

Every factor of every hit is recorded, so each number on screen can be opened to see what it is made of: the rounded type, the faction bonus, the crit tier, the body part, the armor left at that moment. If a number can't be explained by its factors, that is a bug.

The rules themselves are data, not code: damage types, how each kind of bonus stacks, faction weaknesses, scaling curves. When a patch changes one, the data changes and the engine stays as it is. And where the wiki and the game disagree, in-game readings decide. More than a hundred of them run as tests against the engine on every change.

To see the chain on a real build, open the Corecracker build from the front page and click any hit.

## Sources

The rules in this guide come from the official Warframe wiki, [wiki.warframe.com](https://wiki.warframe.com) (CC BY-NC-SA 3.0), mainly its Damage, Damage/Calculation and Calculating Bonuses pages, and from our own readings in the Simulacrum. Cephalon Abacus is a fan project and is not affiliated with Digital Extremes.
