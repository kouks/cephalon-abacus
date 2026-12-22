---
slug: dps-and-time-to-kill
short: DPS and time to kill
blurb: Burst and sustained DPS, and why a fight needs simulating.
title: "Warframe DPS and time to kill: why one number isn't enough"
description: How burst and sustained DPS are calculated in Warframe, from multishot and fire rate to reloads and beams, and why a simulated fight tells you more.
gameVersion: Update 45, Hotfix 45.0.5.1
updated: 2026-12-22
build: Praedos
---

# DPS and time to kill: why one number isn't enough

"What's the DPS?" is the first question about any build and the hardest to answer honestly. There are at least three different numbers people mean by it, none of them includes the enemy, and the things that decide a real fight, such as status stacks building up, armor coming off and crits landing or not, don't fit into a formula at all.

This guide covers the numbers you can calculate, how the game's timing rules feed them, and where a simulation has to take over. The damage of a single hit is in the [damage guide](/guides/damage-calculation).

## Three numbers

**Damage per shot** is one trigger pull, averaged: every pellet's damage with the average crit multiplier, times multishot.

**Burst DPS** is that shot times the fire rate. It is the damage while the trigger is held and the magazine lasts.

**Sustained DPS** includes the reloads:

```
shots per magazine  = magazine ÷ ammo cost per shot
shooting proportion = shots ÷ (shots + fire rate × reload time)
sustained DPS       = burst DPS × shooting proportion
```

Take a rifle that fires 8.75 rounds a second from a 45 round magazine and reloads in 2 seconds, with an average shot of 400:

- Burst DPS: 400 × 8.75 = 3,500.
- Shooting proportion: 45 ÷ (45 + 8.75 × 2) = 72%.
- Sustained DPS: 3,500 × 0.72 = 2,520.

More than a quarter of that weapon's time goes to reloading. This is why a magazine or reload mod can beat a damage mod on paper: +30% magazine brings the proportion to 77%, and +30% reload speed (2 ÷ 1.3 = 1.54 seconds) to the same.

A detail for digit matchers: a modded magazine is a whole number, rounded from a 32-bit product. 45 × 1.3 is 58, not 58.5 rounded up to 59.

## Multishot

Multishot is the number of projectiles per shot. The whole part always fires, and the remainder is the chance of one more: at 2.8, every shot fires two pellets and has an 80% chance of a third.

- Extra pellets cost no extra ammo.
- Every pellet rolls its own crit and its own status procs.
- On a beam, multishot doesn't show as extra numbers. The beams merge into one hit a tick, with their damage and status chance added up.

Multishot is a multiplier of a kind nothing else touches, which is why it is in nearly every gun build. It also multiplies status procs, since each pellet rolls separately.

## Fire rate isn't always fire rate

The fire rate in the arsenal is only the real rate for automatic and semi-automatic weapons. The rest have their own rules:

| Trigger                   | Shots per second                                          |
| ------------------------- | --------------------------------------------------------- |
| Automatic, semi-automatic | fire rate                                                 |
| Charge                    | 1 ÷ (charge time + 1 ÷ fire rate)                         |
| Bow                       | 1 ÷ (charge time + reload time)                           |
| Burst                     | burst count ÷ (1 ÷ fire rate + (count − 1) × burst delay) |

Times shrink by division: a reload or charge time is its base ÷ (1 + speed bonuses).

**Bows count fire rate bonuses twice.** The mods say so in their small print ("+30% Fire Rate, x2 for Bows"), and the game agrees: a Paris charges in 0.5 seconds, and in 0.23 seconds with Speed Trigger's +60%, which is 0.5 ÷ 2.2. Counted once it would be 0.31. Penalties double too.

**Spooling weapons start slow.** A Soma Prime starts at 25% of its fire rate and gains 30% a shot, reaching full speed on the fourth. After every reload it starts again.

**Beams ramp up.** A beam starts at about 20% of its damage on a target and reaches 100% over 0.6 seconds. Leave the target for 0.8 seconds and it decays again over 2. The ramp is per target, so sweeping a beam across a room keeps it weak.

**Ammo efficiency** cuts the ammo cost of each shot and is capped at 75%, four times the shots per magazine at most. Fewer reloads means more sustained DPS, so anything that saves ammo is a damage bonus too.

## What the three numbers leave out

All of the above assumes an enemy that doesn't exist: no armor, no shields, no health, and no memory of the last shot. Against a real one, four things break the formula.

**The enemy has layers.** Shields, armor and Overguard each change what a hit deals, and they change during the fight. See the [enemy guide](/guides/enemy-armor-health-level-scaling).

**Damage builds up.** The first shot meets a fresh enemy. The tenth meets one with Viral stacks, less armor and a Heat proc running, and deals several times as much. Mods and arcanes that stack on hits or kills take time to get going as well. A build has a ramp, and a DPS number is one point on it.

**Damage over time overlaps.** A Slash proc lasts six seconds. Whether the enemy lives long enough for it to matter depends on everything else in the build. Formulas can give the total a proc _would_ deal, but not how much of it lands before the enemy is dead. More in the [status guide](/guides/status-effects-damage-over-time).

**Overkill counts for nothing.** A hit of a million on an enemy with a hundred thousand health did a hundred thousand of work. Paper DPS rewards one enormous hit, while clearing a room rewards many adequate ones.

What you really want to know is the **time to kill**: how long this build takes against this enemy. That takes running the fight.

## Averages can't kill

There are two ways to run a fight, and they answer different questions.

**The average fight.** Every shot deals its average: 2.8 pellets, each a blend of its crit tiers, each applying a fraction of a proc. It always gives the same answer, it is fast, and it suits comparing two mods.

**Rolled fights.** Every pellet is a whole pellet with one crit tier and whole procs, decided by dice, and the fight is run many times over.

They differ whenever whole hits matter. Take an enemy with 1,000 health and a shot that deals 600, or 1,200 on a crit, with a 50% crit chance. The average shot is 900, so the average fight needs two shots. But in the game, half of all fights end on the first shot and the other half on the second. The real average is a shot and a half, and no fight ever takes that long.

So rolled fights are reported as a spread: the typical time to kill, a fast one and a slow one. For a weapon that kills in a few big hits, the spread is the whole story. For a fast, low-crit weapon, the two modes barely differ.

One oddity: the first shot lands at zero seconds, so a build that kills with it has a time to kill of 0.

## How Abacus handles it

Abacus shows the formula numbers, per shot, burst and sustained, for direct damage and for damage over time separately. They are quick and good for seeing what a mod changes.

Next to them, it fights. The engine keeps a queue of events (shots, pellets landing, ticks, statuses running out, reloads) and one state for the enemy, so every hit meets the enemy as the ones before it left it. The weapon keeps its real cycle: charges, burst delays, spool-up, beam ramp, the reload at the end of the magazine.

You choose how the fight runs:

- **Expected value** runs the average fight once.
- **Monte Carlo** rolls it 200 times and reports the mean, the median, and the 10th and 90th percentile of DPS and time to kill, with the share of runs that killed the enemy at all. The rolls come from a seed, so the same build gives the same result every time and a shared link shows what you saw.

The result is a timeline, with damage per tenth of a second, direct and over time apart, and the statuses on the enemy underneath. Any shot or tick on it can be opened to see every factor.

Fights against groups work the same way, with enemies placed at distances and each keeping its own state. There, damage past an enemy's remaining health is left out of the DPS, so a build isn't rewarded for overkill.

To see it on a real build, open the Praedos build from the front page: a fight against eighteen enemies, with its timeline.

## Sources

The rules in this guide come from the official Warframe wiki, [wiki.warframe.com](https://wiki.warframe.com) (CC BY-NC-SA 3.0), mainly its Damage/Calculation, Fire Rate, Multishot, Reload and Continuous Weapon pages, and from our own readings in the Simulacrum. Cephalon Abacus is a fan project and is not affiliated with Digital Extremes.
