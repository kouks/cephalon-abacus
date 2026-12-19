import { must } from '@abacus/data/assert';
import type { Library } from '@abacus/data/load/library';
import type { Attack } from '@abacus/data/schema/attack';
import type { Layer } from '@abacus/data/schema/damageTypeRule';
import type { Scenario } from '@abacus/data/schema/scenario';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { EnemyLeftOut, LeftOut } from '@/build/leftOut';
import { isForm, meleeFormAt } from '@/build/stats/formAmmo';
import type { CollectedSpawn, Warning } from '@/build/types';
import type { EnemyStats } from '@/enemy/scaleEnemy';
import { blastRadius } from '@/resolve/factors/landingFactor';
import { isInRange } from '@/resolve/factors/rangeFactor';
import { hasLayer } from '@/resolve/defence';
import type { Target } from '@/resolve/target';

import type { AttackMetrics } from './attackMetrics';
import { firingModes, withLinked } from './firingModes';

const leftOutOf = (attack: Attack): readonly LeftOut[] => {
  const found: readonly (readonly [LeftOut, boolean])[] = [
    ['beamRamp', attack.beam !== undefined],
    ['spoolUp', attack.spool !== undefined],
    ['incarnonCharge', attack.flags?.includes('incarnon') === true],
  ];
  return found.filter(([, isLeftOut]) => isLeftOut).map(([what]) => what);
};

/** The firing mode the result is of: the one the build asks for, or the first. */
const shownMode = ({ attackId }: Scenario['build'], weapon: Weapon): Attack => {
  const modes = firingModes(weapon);
  return modes.find(({ id }) => id === attackId) ?? must(modes[0], 'A weapon has a firing mode');
};

/** A gun the fight swaps to its form, firing its normal mode: the metrics are that mode alone. */
const isSwapping = ({ incarnonForm }: Scenario['build'], weapon: Weapon, mode: Attack) =>
  incarnonForm === true &&
  weapon.incarnon !== undefined &&
  meleeFormAt(weapon) === undefined &&
  !isForm(mode);

/**
 * What the closed form doesn't count of the firing mode shown and what it sets off: a beam's
 * ramp-up is for the timeline (ABA-26), and so are the swaps to an Incarnon form (ABA-420).
 */
const warnLeftOut = (build: Scenario['build'], weapon: Weapon): readonly Warning[] => {
  const mode = shownMode(build, weapon);
  const swaps = isSwapping(build, weapon, mode) ? (['incarnonSwaps'] as const) : [];
  return [
    ...withLinked(mode, weapon).flatMap((attack) =>
      leftOutOf(attack).map((what): Warning => ({ code: 'leftOut', attackId: attack.id, what })),
    ),
    ...swaps.map((what): Warning => ({ code: 'leftOut', attackId: mode.id, what })),
  ];
};

/** What an enemy takes off damage that isn't counted. The neutral dummy takes nothing off. */
const warnEnemy = ({ id }: Scenario['enemy'], { enemies }: Library): readonly Warning[] => {
  const enemy = enemies.get(id);
  const found: readonly (readonly [EnemyLeftOut, boolean])[] = [
    ['attenuation', enemy?.flags?.includes('hasAttenuation') === true],
  ];
  return found
    .filter(([, isLeftOut]) => isLeftOut)
    .map(([what]): Warning => ({ code: 'enemyLeftOut', enemyId: id, what }));
};

const warnAttack = ({ attackId }: Scenario['build'], weapon: Weapon): readonly Warning[] =>
  attackId === undefined || firingModes(weapon).some(({ id }) => id === attackId)
    ? []
    : [{ code: 'unknownAttack', attackId }];

const warnPart = ({ head, weakPoint: part = 'head' }: Scenario['aim'], { parts }: Target) =>
  head === 0 || parts.has(part) ? [] : [{ code: 'unknownPart', part } as const];

type Met = { readonly weapon: Weapon; readonly target: Target; readonly library: Library };

/** What of a scenario the metrics can't follow. */
export const checkMetrics = (
  { build, aim, enemy }: Scenario,
  { weapon, target, library }: Met,
): readonly Warning[] => [
  ...warnAttack(build, weapon),
  ...warnPart(aim, target),
  ...warnLeftOut(build, weapon),
  ...warnEnemy(enemy, library),
];

/** A layer the scenario names, which the enemy doesn't have at its level: the hits meet it anyway. */
export const checkLayer = (layer: Layer, stats: EnemyStats | undefined): readonly Warning[] =>
  hasLayer(layer, stats) ? [] : [{ code: 'missingLayer', layer }];

/** The firing modes that don't reach the target, and deal nothing to it. */
export const checkRange = (
  byAttack: readonly AttackMetrics[],
  distance: number,
): readonly Warning[] =>
  byAttack.flatMap(({ attackId, stats: { range } }) =>
    range === undefined || isInRange(range, distance)
      ? []
      : [{ code: 'outOfRange', attackId, range: range.value, distance } as const],
  );

/**
 * The firing modes whose procs merge into one instance on the enemy, as Heat's do: the closed form
 * counts each on its own for its ticks, where the instance lasts while procs keep coming and shares
 * one +1 (BIBLE §8, ABA-79).
 */
export const checkMerged = (
  byAttack: readonly AttackMetrics[],
  { statuses }: Pick<Library, 'statuses'>,
): readonly Warning[] =>
  byAttack
    .filter(({ composition: { procStatuses, procWeights } }) =>
      [...procStatuses].some(
        ([type, status]) =>
          (procWeights.get(type) ?? 0) > 0 && statuses.get(status)?.stacking.kind === 'merged',
      ),
    )
    .map(({ attackId }) => ({ code: 'leftOut', attackId, what: 'mergedStacks' }) as const);

/**
 * The firing modes whose procs go off, as Blast's do, with a module whose extra hits detonations set
 * off: the closed form leaves those extra hits to the fight (Xata's Whisper, ABA-86).
 */
export const checkDetonations = (
  byAttack: readonly AttackMetrics[],
  { statuses, spawns }: Pick<Library, 'statuses'> & { readonly spawns: readonly CollectedSpawn[] },
): readonly Warning[] =>
  spawns.some(({ offDetonations }) => offDetonations === true)
    ? byAttack
        .filter(({ composition: { procStatuses, procWeights } }) =>
          [...procStatuses].some(
            ([type, status]) =>
              (procWeights.get(type) ?? 0) > 0 && statuses.get(status)?.dot?.fuse !== undefined,
          ),
        )
        .map(({ attackId }) => ({ code: 'leftOut', attackId, what: 'detonationExtras' }) as const)
    : [];

/** The firing modes whose every shot lands beside the target, and nothing of it gets there. */
export const checkLanding = (
  byAttack: readonly AttackMetrics[],
  { miss = 1, missBy = 0 }: Scenario['aim'],
): readonly Warning[] =>
  byAttack.flatMap(({ attackId, shots }) => {
    const radius = Math.max(...shots.map(({ shot }) => blastRadius(shot.stats)));
    const isOff = miss === 1 && missBy > radius;
    return isOff ? [{ code: 'missesTarget', attackId, missBy, radius } as const] : [];
  });
