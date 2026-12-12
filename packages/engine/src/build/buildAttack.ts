import type { Attack } from '@abacus/data/schema/attack';
import type { BodyPart } from '@abacus/data/schema/effect';
import type { StanceHit } from '@abacus/data/schema/stance';

import type { Assumptions } from '@/assumptions';
import type { Patched } from '@/hooks/patchAttack';
import type { ProcHooks } from '@/hooks/procHooks';
import { patchAttack } from '@/hooks/patchAttack';

import type { Composition } from './composition/composeDamage';
import { momentOf } from './combo';
import { switchesAt } from './conditionals';
import { composeDamage } from './composition/composeDamage';
import type { Moment } from './contributions';
import type { DotRule } from './dotRules';
import { dotRulesOf } from './dotRules';
import { procsOf } from './inflicts';
import type { Loadout } from './loadout';
import type { Spawn } from './spawns';
import { spawnsOf } from './spawns';
import { perStatusTypeOf } from './statusTypes';
import { selectionOf } from './selectEffects';
import { stanceBonuses } from './stanceHit';
import { sniperOf } from './sniperCombo';
import type { AttackRates } from './stats/attackRates';
import { attackRates } from './stats/attackRates';
import type { AttackStats } from './stats/attackStats';
import { attackStats } from './stats/attackStats';
import type { BucketTotals } from './totalBuckets';
import { contributionsTo, sumBuckets } from './totalBuckets';
import type { Contribution, Inflict, Switched } from './types';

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
  /** The combo multiplier its hits are at (BIBLE §12). Absent: not a melee weapon. */
  readonly combo?: number;
  /** The shot combo's multiplier its hits are at (BIBLE §4). Absent: no shot combo. */
  readonly sniperCombo?: number;
  /** The build's switches, at the stacks it was built with (BIBLE §13). Absent: it has none. */
  readonly switches?: readonly Switched[];
  /** The stance hit it is (BIBLE §12). Absent: none, as an extra hit of its own type has. */
  readonly stance?: StanceHit | undefined;
  /** What each status type on the target adds to its buckets (BIBLE §5). Absent: nothing. */
  readonly perStatusType?: readonly Contribution[];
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

/** The stance the build swings, as the source of its hits' bonuses. */
const stanceOf = ({ build, library }: Loadout) => {
  const id = build.stance?.id ?? '';
  return { id, name: library.stances.get(id)?.name ?? id };
};

/** Phase A (BIBLE §3): everything about an attack that doesn't depend on its target. */
export const buildAttack = (loadout: Loadout, given: Attack, where: Where = {}): BuiltAttack => {
  const { build, library, weapon, collected, combo, sniper, stance, assumptions } = loadout;
  const { attack, patched } = patchAttack(given, hooksAt(weapon, where));
  const { bodyParts = [], moment = momentOf(collected, combo) } = where;
  const selection = { ...selectionOf(weapon, attack), bodyParts: new Set(bodyParts) };
  const contributions = [
    ...contributionsTo(collected, library, { selection, moment }),
    ...stanceBonuses(stance, stanceOf(loadout)),
  ];
  const totals = sumBuckets(contributions, library);
  const forProcs = { selection: { ...selection, scope: 'proc' as const }, moment };
  const procTotals = sumBuckets(contributionsTo(collected, library, forProcs), library);
  const stats = attackStats(weapon, attack, { totals, procTotals, assumptions });
  const switches = switchesAt(collected, moment.stacks);
  const perStatusType = perStatusTypeOf(collected, library, { selection, moment });
  return {
    attack,
    totals,
    procTotals,
    dots: dotRulesOf(library, assumptions),
    stats,
    rates: attackRates(weapon, attack, stats),
    composition: composeDamage(weapon, attack, {
      build,
      library,
      contributions,
      totals,
      assumptions,
    }),
    spawns: spawnsOf(loadout.collected.spawns, library, weapon),
    ...procsOf(loadout.collected),
    hooks: patched,
    ...(combo === undefined ? {} : { combo: moment.variables.comboTier + 1 }),
    ...sniperOf(sniper, stats.multishot.value),
    ...(switches.length === 0 ? {} : { switches }),
    ...(stance === undefined ? {} : { stance }),
    ...(perStatusType.length === 0 ? {} : { perStatusType }),
    assumptions,
  };
};
