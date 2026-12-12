import type { Attack } from '@abacus/data/schema/attack';
import type { Weapon } from '@abacus/data/schema/weapon';

import type { Composition } from './composition/composeDamage';
import type { Moment } from './contributions';
import type { AttackStats } from './stats/attackStats';
import { modStat } from './stats/moddedStat';
import type { BucketTotals } from './totalBuckets';
import type { Collected } from './types';

const READS_ATTACK = /^(aoeRadius|magazine|statusChanceOf:)/;

/** Whether an effect scales with what the attack comes to, so the attack is built twice. */
export const readsAttack = ({ effects }: Collected): boolean =>
  effects.some(({ times }) => times.some((name) => READS_ATTACK.test(name)));

const radiusOf = ({ aoe }: Attack) => aoe?.radius ?? 0;

/** Its own explosion's radius, or else the widest of the explosions it sets off. */
const baseRadius = ({ attacks }: Weapon, { aoe, linkedAttacks = [] }: Attack) =>
  aoe?.radius ??
  Math.max(0, ...attacks.filter(({ id }) => linkedAttacks.includes(id)).map(radiusOf));

/** Each type's share of the damage, as the arsenal shows it, times the status chance. */
const statusChances = ({ types }: Composition, statusChance: number) => {
  const total = [...types.values()].reduce((sum, { ratio }) => sum + ratio, 0);
  const shareOf = (ratio: number) => (total === 0 ? 0 : (ratio / total) * statusChance);
  return new Map([...types].map(([type, { ratio }]) => [type, shareOf(ratio)] as const));
};

type First = {
  readonly weapon: Weapon;
  readonly attack: Attack;
  readonly totals: BucketTotals;
  readonly stats: AttackStats;
  readonly composition: Composition;
};

/** The moment with what a first build of the attack came to (BIBLE §13). */
export const withAttack = (moment: Moment, first: First): Moment => {
  const { weapon, attack, totals, stats, composition } = first;
  const radius = baseRadius(weapon, attack);
  const attackVariables = {
    aoeRadius: radius === 0 ? 0 : modStat(totals, radius, ['aoeRadius']).value,
    magazine: stats.magazine?.value ?? 0,
    statusChanceOf: statusChances(composition, stats.statusChance.value),
  };
  return { ...moment, variables: { ...moment.variables, attack: attackVariables } };
};
