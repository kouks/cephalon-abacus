---
slug: critical-hits-headshots-weak-points
short: Critical hits, headshots and weak points
blurb: Crit tiers above 100%, headcrits, and how the bonuses stack.
title: 'Warframe critical hits, headshots and weak points: how the multipliers work'
description: Crit tiers above 100%, orange and red crits, where Blood Rush and Cold enter the formula, and how headshot and weak point bonuses really stack.
gameVersion: Update 45, Hotfix 45.0.5.1
updated: 2026-12-22
build: Felarx
---

# Critical hits, headshots and weak points

Crits and headshots are where the big numbers come from, and also where the game's rules are least visible. The arsenal shows a crit chance and a crit multiplier. It doesn't show what happens above 100%, that a head doubles your crit multiplier, or that "headshot damage" and "weak point damage" are two different bonuses that stack in different ways.

This guide covers the crit and body part steps of the [damage chain](/guides/damage-calculation).

## Crit chance

```
crit chance = base × (1 + percent bonuses + Blood Rush × (combo multiplier − 1)) + flat bonuses
```

Percent bonuses (Point Strike, True Steel, Pistol Gambit) add together and scale the weapon's base chance. Blood Rush is a percent bonus that grows with the melee combo multiplier. The official wiki's example: a Gram with True Steel (+120%) and Blood Rush (+40% per combo step) at 7x combo has 15% × (1 + 1.2 + 0.4 × 6) = 69%.

Flat bonuses are added afterwards, so they are worth the same on every weapon:

- Arcane Avenger and Harrow's Covenant.
- **Puncture stacks on the enemy:** +5% per stack, up to +25% at five. Since Update 45 the +180% Puncture mods allow a sixth stack, for +30%.

The Acuity mods are a case of their own: their crit chance counts on weak point hits only, alongside the other bonuses.

A weapon with 10% base chance gains little from a +150% mod and a lot from +25% flat. On a 35% weapon it is the other way round.

## Tiers: yellow, orange, red

Crit chance above 100% isn't wasted. The whole hundreds are guaranteed tiers, and the remainder is the chance of one tier more:

```
tier       = whole part of crit chance, plus one more with the chance of the remainder
multiplier = 1 + tier × (crit multiplier − 1)
```

| Tier     | Colour | At a 3.0x crit multiplier |
| -------- | ------ | ------------------------- |
| 0        | white  | 1x                        |
| 1        | yellow | 3x                        |
| 2        | orange | 5x                        |
| 3 and up | red    | 7x, 9x, …                 |

At 250% crit chance every hit is at least orange, and half are red. Each tier adds the same amount, so on average:

```
average crit multiplier = 1 + crit chance × (crit multiplier − 1)
```

With 250% and 3.0x that is 1 + 2.5 × 2 = 6x. This is why crit chance and crit damage are worth building together: each multiplies what the other adds.

Every pellet and every melee strike rolls its own tier. The Vigilante set adds a separate roll: each piece gives a critical hit a 5% chance to go up one more tier, 30% with all six, on primaries only. It never turns a white hit into a crit.

## Crit multiplier

```
crit multiplier = base × (1 + percent bonuses) + flat bonuses
```

Two details the arsenal hides.

**The base is stored in 12 bits.** A listed 2.0x is really 2.0005x and 1.6x is 1.602x. The rounding happens before mods, so it is multiplied up with them. It rarely matters for a build, and always matters when matching a number to the digit.

**Cold on the enemy adds flat crit damage.** One Cold stack adds +0.10x, each further stack +0.05x, up to +0.50x at nine. A frozen enemy, at ten stacks, gives +1.0x. Bosses and anything with Overguard hold at most four stacks, +0.25x.

The in-game text says 10%, which reads like a percentage of your multiplier. It isn't. We measured it with an Aklex on a level 200 Runner: yellow crits of 533 at one stack, 597 at six and 762 frozen. A bonus of 10% of the base would have shown 559, 668 and 1,016. Cold adds a fixed +0.1x, whatever your multiplier is, which makes it strong on low crit multiplier weapons and minor on high ones.

Two limits: the shot that applies a Cold stack doesn't benefit from it, only later hits do, and explosions get neither Cold's crit damage nor Puncture's crit chance.

## Body parts: three separate flags

Each part of an enemy has a multiplier and up to three flags:

| Flag       | What it does                                                          |
| ---------- | --------------------------------------------------------------------- |
| Weak point | The part's multiplier applies, and weak point damage bonuses count    |
| Headshot   | Weak point bonuses count 1.5 times, and "on headshot" effects trigger |
| Headcrit   | A critical hit's multiplier is doubled                                |

Most humanoid heads are 3x with all three flags. But the flags are independent: some heads are 1x, a Charger's weak point is its mouth at 1x, and some parts double crits without being heads.

### Headcrits

On a part with the headcrit flag, the crit multiplier is doubled _before_ the tier is worked out:

| Tier   | Body, 3.0x | Head, 3.0x doubled to 6.0x |
| ------ | ---------- | -------------------------- |
| Yellow | 3x         | 6x                         |
| Orange | 5x         | 11x                        |
| Red    | 7x         | 16x                        |

So a headcrit is exactly twice a body crit at yellow, and more than twice at higher tiers. With the head's own 3x, a yellow headshot is 18 times the white body hit.

The doubling covers the whole multiplier, flat bonuses included. On the same Runner, head crits read 3,200 at one Cold stack and 4,571 frozen, six times the body crits at every step. Had Cold's bonus been left out of the doubling they would have been 3,124 and 3,809. The wiki's own pages disagree on this point; the game doesn't.

### Weak point damage and headshot damage

These sound like the same thing and are not.

**Weak point damage** (the Acuity mods, some riven traits) is added to the part's multiplier, 1.5 times over on heads:

```
part multiplier = part's own multiplier + (1.5 on heads, 1 elsewhere) × weak point bonuses
```

**Headshot damage** (the Deadhead arcanes, Prowl, a sniper's zoom) adds up with other headshot damage, and then multiplies the result, on heads only:

```
on a head: part multiplier × (1 + headshot bonuses)
```

The wiki's example: a 3x head with weak point bonuses of +350% and +75% is 3 + 1.5 × 4.25 = 9.375x. The same bonuses on a 1x weak point that isn't a head give 5.25x. Add +30% and +40% headshot damage on the head and it becomes 9.375 × 1.7 = 15.94x.

That headshot bonuses add to each other, and don't multiply, is something we checked: a Vectis Prime's zoom with Primary Deadhead read 1.7x and 1.9x on a head at its two zoom levels, not the 1.82x and 2.08x that multiplying would give.

So the first source of each kind is worth the most. Weak point damage and headshot damage multiply each other; two headshot bonuses only add.

## What procs inherit

A status proc keeps the crit tier and the head of the hit that created it. A Slash proc from a red headshot ticks as a red headshot for its whole life.

Headshot damage even counts twice on those ticks, once in the proc's seed and once on the tick, the same way faction bonuses do. The head's own 3x and weak point damage count once. More on this in the [status guide](/guides/status-effects-damage-over-time).

## Odd cases

- **Explosions can't headshot**, and take no weak point bonuses. They do take headshot _damage_ when they go off at a head. In our readings that happened on about half the explosions aimed at one, so Abacus gives it to half of them.
- **Some weak points promote.** A few parts, such as a Rogue Culverin's canisters, raise every hit by one tier, white hits included.
- **Attrition.** The Laetum, Phenmor and Felarx evolutions give non-critical hits a 50% chance of +2,000% damage. That is × 21 on a white hit, and never applies to a crit, so it rewards a crit chance well below 100%.
- **Set crit chance.** An effect that sets your crit chance, as Citrine's Crystallize does, ignores every other crit chance bonus.

## How Abacus handles it

Abacus offers two ways to run a fight. Expected value treats each hit as its average: at 250% crit chance, half an orange hit and half a red one, each traced separately. Monte Carlo rolls a tier for every pellet, run after run, and shows the spread.

Either way, every hit can be opened to see its crit chance with each bonus named, the tier, whether the head doubled it, and the part multiplier with its weak point and headshot bonuses apart. You pick the part each shot lands on, so a build can be read as all headshots, all body shots or anything between.

To see it on a real build, open the Felarx build from the front page and click a hit: the crit factor shows the tier and every bonus behind its chance.

## Sources

The rules in this guide come from the official Warframe wiki, [wiki.warframe.com](https://wiki.warframe.com) (CC BY-NC-SA 3.0), mainly its Critical Hit, Enemy Body Parts, Cold Damage and Puncture Damage pages, and from our own readings in the Simulacrum. Cephalon Abacus is a fan project and is not affiliated with Digital Extremes.
