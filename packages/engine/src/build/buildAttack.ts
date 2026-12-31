import type { Attack } from '@abacus/data/schema/attack';
import type { BodyPart } from '@abacus/data/schema/effect';

import type { Assumptions } from '@/assumptions';
import type { Patched } from '@/hooks/patchAttack';
import type { ProcHooks } from '@/hooks/procHooks';
import { patchAttack } from '@/hooks/patchAttack';
import type { Carried } from '@/hooks/registry';

import type { Composition } from './composition/composeDamage';
import { momentOf } from './moment';
import type { SwungHit } from './stanceHit';
import { convertedBase, convertsAt } from './converts';
import { switchesAt } from './conditionals';
import type { Moment, Stacks } from './contributions';
import type { DotRule } from './dotRules';
import { dotRulesOf } from './dotRules';
import { procsOf } from './inflicts';
import type { Loadout } from './loadout';
import { moddedAttack } from './moddedAttack';
import type { Spawn } from './spawns';
import { spawnsOf } from './spawns';
import type { AtHit } from './statusTypes';
import { atHitOf } from './statusTypes';
import { selectionOf } from './selectEffects';
import { sniperOf } from './sniperCombo';
import type { AttackRates } from './stats/attackRates';
import { attackRates } from './stats/attackRates';
import type { AttackStats } from './stats/attackStats';
import type { BucketTotals } from './totalBuckets';
import type { ForcedProc, Inflict, Switched } from './types';

/** An attack with the build applied: all that a hit reads of the weapon and its modules. */
export type BuiltAttack = {
  readonly attack: Attack;
  readonly totals: BucketTotals;
  /** The totals for its procs: status damage, and faction once more (BIBLE §8). */
  readonly procTotals: BucketTotals;
  /** How the statuses that tick do, by status id. */
  readonly dots: ReadonlyMap<string, DotRule>;
  readonly stats: AttackStats;
  readonly rates: AttackRates;
  readonly composition: Composition;
  /** The extra hits each of its hits makes (BIBLE §13). */
  readonly spawns: readonly Spawn[];
  /** Status stacks modules inflict on its procs (BIBLE §13). */
  readonly inflicts: readonly Inflict[];
  /** The hooks that changed its attack, and what they changed (BIBLE §14). */
  readonly hooks: readonly Patched[];
  /** The hooks that add procs to its hits, and what they read (BIBLE §14). Absent: none. */
  readonly procHooks?: ProcHooks;
  /** The stacks of each status on the enemy its hit meets, which those hooks read. */
  readonly stacks?: ReadonlyMap<string, number>;
  /** What the hits behind those stacks dealt, where it is known, which hooks read too (T-139). */
  readonly carried?: ReadonlyMap<string, Carried>;
  /** The combo multiplier its hits are at (BIBLE §12). Absent: not a melee weapon. */
  readonly combo?: number;
  /** The shot combo's multiplier its hits are at (BIBLE §4). Absent: no shot combo, as an extra hit has. */
  readonly sniperCombo?: number | undefined;
  /** The build's switches, at the stacks it was built with (BIBLE §13). Absent: it has none. */
  readonly switches?: readonly Switched[];
  /** The stance hit it is (BIBLE §12). Absent: none, as an extra hit of its own type has. */
  readonly stance?: SwungHit | undefined;
  /** What its effects that scale with what a hit meets add there (BIBLE §5, §13). Absent: none. */
  readonly atHit?: AtHit;
  /** How many status types the hit met, once it has met them. */
  readonly statusTypes?: number;
  readonly assumptions: Assumptions;
};

type Where = {
  /** What the part it hits counts as. Some bonuses need a head or a weak point. */
  readonly bodyParts?: readonly BodyPart[];
  readonly moment?: Moment;
  /** Which shot it is since the reload, which hooks read. Absent: settled, as the closed form counts. */
  readonly shot?: number;
};

/** The weapon's hooks, and the shot they patch (BIBLE §14). */
const hooksAt = ({ perkHooks = [] }: Loadout['weapon'], { shot }: Where) => ({
  ids: perkHooks,
  context: shot === undefined ? {} : { shot },
});

/** The attack with the statuses modules force on every hit, after its own (BIBLE §8, ABA-545). */
const withForced = (attack: Attack, forced: readonly ForcedProc[]): Attack =>
  forced.length === 0
    ? attack
    : { ...attack, forcedProcs: [...(attack.forcedProcs ?? []), ...forced] };

/** The attack as the modules change it before any mod: what they convert, and force (ABA-544). */
const withModules = ({ weapon, collected }: Loadout, given: Attack, stacks: Stacks): Attack => {
  const tags = selectionOf(weapon, given).attackTags;
  const base = convertsAt(collected.converts, 'base', { tags, stacks });
  return withForced(convertedBase(given, base), collected.forcedProcs);
};

/** Phase A (BIBLE §3): everything about an attack that doesn't depend on its target. */
export const buildAttack = (loadout: Loadout, given: Attack, where: Where = {}): BuiltAttack => {
  const { build, library, weapon, collected, combo, sniper, stance, assumptions } = loadout;
  const { bodyParts = [], moment: start = momentOf(collected, combo, build.player) } = where;
  const changed = withModules(loadout, given, start.stacks);
  const { attack, patched } = patchAttack(changed, hooksAt(weapon, where));
  const selection = { ...selectionOf(weapon, attack), bodyParts: new Set(bodyParts) };
  const modded = moddedAttack(loadout, attack, { selection, moment: start });
  const { moment, totals, procTotals, stats, composition } = modded;
  const switches = switchesAt(collected, moment.stacks);
  const atHit = atHitOf(collected, library, { selection, moment });
  return {
    attack,
    totals,
    procTotals,
    dots: dotRulesOf(library, assumptions),
    stats,
    rates: attackRates(weapon, attack, stats),
    composition,
    spawns: spawnsOf(loadout.collected.spawns, library, { weapon, tags: selection.attackTags }),
    ...procsOf(loadout.collected, selection.attackTags),
    hooks: patched,
    ...(combo === undefined ? {} : { combo: moment.variables.comboTier + 1 }),
    ...sniperOf(sniper, stats.multishot.value),
    ...(switches.length === 0 ? {} : { switches }),
    ...(stance === undefined ? {} : { stance }),
    ...(atHit === undefined ? {} : { atHit }),
    assumptions,
  };
};
