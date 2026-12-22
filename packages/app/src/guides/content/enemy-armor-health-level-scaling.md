---
slug: enemy-armor-health-level-scaling
short: Enemy armor, health and level scaling
blurb: The armor formula, strips, faction weaknesses and levels.
title: 'Warframe enemy armor, health and level scaling: the formulas'
description: The armor formula and its 2,700 cap, how armor strips stack, every faction's weaknesses, and how enemy health and armor grow with level and on the Steel Path.
gameVersion: Update 45, Hotfix 45.0.5.1
updated: 2026-12-22
build: EFV-5 Jupiter
---

# Enemy armor, health and level scaling

Half of every damage number is the enemy. The same hit that shows 770 on an enemy stripped of its armor shows 77 on a Heavy Gunner at level 60 with its armor intact. This guide covers the enemy's side of the [damage chain](/guides/damage-calculation): its health layers, its armor, its faction's weaknesses, and how all of it grows with level.

## Three layers

Damage meets an enemy's layers in order: **Overguard**, then **shields**, then **health**.

| Layer     | Armor applies | Multiplied by                 | Skipped by |
| --------- | ------------- | ----------------------------- | ---------- |
| Overguard | no            | Magnetic stacks, Void (× 1.5) |            |
| Shields   | no            | Magnetic stacks               | Toxin      |
| Health    | yes           | Viral stacks                  |            |

A few rules follow from the table:

- **Armor only protects health.** Shields and Overguard take damage in full.
- **Toxin goes straight to health**, hits and procs alike. Armor still reduces it.
- **Slash procs ignore armor but not shields.** A bleed on a shielded enemy wears the shield down first.
- **Overguard has no faction weaknesses.** It takes × 1 from every type but Void, whatever faction wears it.

### The shield gate

When a hit breaks an enemy's shields, the rest of that hit doesn't carry over to health. Only 5% of the leftover does, and for the next 0.1 seconds health takes 5% of everything else too. A hit on a weak point is exempt: it carries over in full.

This is easiest to see with a shotgun. In our readings, once a Hek's pellet broke an enemy's shield, the pellets behind it showed 12 on health, 5% of the 233 each would have dealt.

So against shields, either aim for the head, or bring Toxin and skip the shield altogether.

## Armor

```
damage reduction = 0.9 × √(armor ÷ 2,700)
```

Armor is capped at 2,700, which is 90% reduction. Armored enemies never start below 200.

| Armor | Damage reduction | Damage that gets through |
| ----- | ---------------- | ------------------------ |
| 200   | 24.5%            | 75.5%                    |
| 675   | 45.0%            | 55.0%                    |
| 1,350 | 63.6%            | 36.4%                    |
| 2,000 | 77.5%            | 22.5%                    |
| 2,700 | 90.0%            | 10.0%                    |

The square root is the important part. The first points of armor do the most, and the reduction flattens as armor grows. Read the other way: stripping the first half of a capped enemy's armor takes it from 10% to 36% damage taken, and the second half from 36% to 100%.

Two small rules matter when matching numbers to the digit. The game keeps armor as a whole number, rounded down: a level 50 Lancer has 553, not the 553.75 the formula gives. And every damage type that armor reduces still deals at least 1.

## Stripping armor

Armor strips come in two kinds, and they stack differently.

**A share of the enemy's full armor.** Corrosive Projection (18% each) and ability strips such as Terrify or Avalanche. These add up: one Corrosive Projection with a 60% ability strip leaves 100 − 18 − 60 = 22%.

**A share of what is left.** The Corrosive and Heat status effects. These multiply, with each other and with the first kind.

| On the enemy                  | Armor left of 2,700 | Damage reduction |
| ----------------------------- | ------------------- | ---------------- |
| nothing                       | 2,700               | 90.0%            |
| 1 Corrosive stack (−26%)      | 1,998               | 77.4%            |
| 5 Corrosive stacks (−50%)     | 1,350               | 63.6%            |
| 10 Corrosive stacks (−80%)    | 540                 | 40.2%            |
| Heat (−50%)                   | 1,350               | 63.6%            |
| Heat and 10 Corrosive stacks  | 270                 | 28.5%            |
| …and one Corrosive Projection | 221                 | 25.8%            |

Even one Corrosive stack more than doubles your damage to a capped enemy, from 10% getting through to 22.6%.

**The cap comes before the strips.** A Heavy Gunner's armor formula passes 2,700 before level 60 and reads over 6,000 at level 100, but the game caps it first and strips from 2,700. So a strip is worth exactly as much on a level 9,999 enemy as on a level 60 one. Our readings confirm it: with Corrosive Projection, a capped enemy takes damage as if it had 2,214 armor.

Heat's strip isn't instant. It arrives in steps over two seconds and leaves again over six once the fire is out.

## Faction weaknesses

Since Update 36, an enemy's faction decides what it is weak to. A weakness is × 1.5, a resistance × 0.5, everything else × 1.

| Faction            | Weak to (× 1.5)        | Resists (× 0.5) |
| ------------------ | ---------------------- | --------------- |
| Grineer            | Impact, Corrosive      |                 |
| Kuva Grineer       | Impact, Corrosive      | Heat            |
| Scaldra            | Impact, Corrosive      | Gas             |
| Corpus             | Puncture, Magnetic     |                 |
| Corpus Amalgam     | Electricity, Magnetic  | Blast           |
| Techrot            | Magnetic, Gas          | Cold            |
| Infested           | Slash, Heat            |                 |
| Infested Deimos    | Blast, Gas             | Viral           |
| Orokin (Corrupted) | Puncture, Viral        | Radiation       |
| Sentient           | Cold, Radiation        | Corrosive       |
| Narmer             | Slash, Toxin           | Magnetic        |
| The Murmur         | Electricity, Radiation | Viral           |
| Zariman            | Void                   |                 |
| Anarchs            | Impact, Electricity    | Radiation       |
| Fornax Drowners    | Cold, Electricity      | Toxin           |
| Sump Dazannah      | Impact, Tau            | Radiation       |

The multiplier applies to each damage type of a hit separately. A weakness is a welcome bonus more than a reason to rebuild: Viral's × 4.25 on health and Corrosive's armor strip are worth more than × 1.5 on one type, against any faction that doesn't resist them.

Two traps:

- **A Slash proc is not Slash damage.** Bleeds have no faction multiplier, so Infested don't take × 1.5 from them.
- **Faction mods follow different groups.** Bane of Grineer works on Kuva Grineer but not on Corrupted, Narmer or Scaldra. Infested mods don't work on Techrot.

## How enemies grow with level

Every stat is the enemy's base value times a multiplier that depends on how far its level is above its **base level**. Two curves are involved: a steep one for the first 70 levels, a flatter one from 80 on, blended in between.

For armor, with d = level − base level:

```
up to d = 70:   1 + 0.005 × d^1.75
from d = 80:    1 + 0.4 × d^0.75
```

For Grineer health:

```
up to d = 70:   1 + 0.015 × d^2.12
from d = 80:    1 + 10.7332 × d^0.72
```

Each faction has its own health coefficients, and shields and Overguard have curves of their own. A Lancer, with 100 base health and 100 base armor, comes out as:

| Level | Health  | Armor | Damage reduction |
| ----- | ------- | ----- | ---------------- |
| 1     | 100     | 200   | 24.5%            |
| 30    | 1,990   | 281   | 29.0%            |
| 50    | 5,845   | 553   | 40.7%            |
| 100   | 29,449  | 1,355 | 63.8%            |
| 200   | 48,618  | 2,219 | 81.6%            |
| 500   | 94,151  | 2,700 | 90.0%            |
| 9,999 | 814,179 | 2,700 | 90.0%            |

Three things to take from it:

- **Growth slows after level 80.** Health multiplies fivefold between level 50 and 100, and by less than 30 between 100 and 9,999.
- **Armor stops.** Once an enemy reaches 2,700, only its health keeps growing. A heavy unit gets there before level 60, a Lancer around level 260.
- **Base level matters.** A Heavy Gunner's base level is 8, so its level 50 is 42 levels of growth, not 49.

The game does this arithmetic in 32-bit floats and rounds shields to whole numbers, so a level 100 Crewman has 8,007 shields, not the 8,006.68 a calculator gives. Enemy level tops out at 9,999.

## Steel Path

The Steel Path adds 100 levels to a mission and multiplies health and shields by 2.5. Since Update 36 it no longer multiplies armor.

So a Steel Path enemy is exactly its normal self at the level shown, with 2.5 times the health and shields. Guides that describe Steel Path armor as boosted are out of date.

## Eximus and Overguard

Eximus units get an extra health multiplier that grows from × 1 at level 15 to × 6 above level 100, and a layer of Overguard on top.

Overguard starts small and grows faster than anything else in the game. By its curve, an Eximus's 12 base Overguard is about 195,000 at level 100. It ignores armor strips, since it has no armor, and Viral, which only multiplies health. Magnetic stacks and Void damage are what work on it. Enemies with Overguard also hold at most four Cold stacks, which caps Cold's crit damage bonus on them.

## Other damage reduction

A few enemies reduce damage outside all of the above, and each reduction multiplies with the rest:

- **Eximus auras.** A Guardian Eximus gives nearby allies 90% reduction.
- **Damage attenuation**, on bosses. A hit of D deals D × M ÷ (D + M), where M is the boss's own number, so no single hit can deal more than M however large it is. Many small hits get through better than one big one.
- **Sentient adaptation.** At 25%, 45%, 65% and 80% of health lost, most Sentients adapt to the damage type they took the most of, taking up to 90% less of it afterwards. Dealing several types at once is the answer.

## How Abacus handles it

In Abacus an enemy is data: base stats, a faction, a scaling curve, and body parts with their multipliers. The library holds more than 500 of them, read from the official wiki and corrected where our in-game readings showed a difference. You pick the enemy, its level, and whether it is on the Steel Path or an Eximus.

From there the engine does what the game does. It scales each stat with the same curves in the same 32-bit arithmetic, keeps armor whole, and applies the cap before the strips. Every hit and every tick goes through Overguard, shields and health in order, against what each has left at that moment, shield gate included. Open any hit and the armor factor shows the armor the enemy had when it landed, with each strip named.

To see it on a real build, open the EFV-5 Jupiter build from the front page. Its target is a level 7,777 Corrupted Heavy Gunner Eximus: capped armor, Overguard and all.

## Sources

The rules in this guide come from the official Warframe wiki, [wiki.warframe.com](https://wiki.warframe.com) (CC BY-NC-SA 3.0), mainly its Armor, Enemy Level Scaling, Overguard, Shield, Steel Path and Damage pages, and from our own readings in the Simulacrum. Cephalon Abacus is a fan project and is not affiliated with Digital Extremes.
