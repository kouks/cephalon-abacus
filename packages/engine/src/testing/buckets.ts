/** The buckets of the test library: the real ones the tests name, scoped as buckets.json has them. */
import { bucket, family, libraryFile } from '@abacus/data/testing/fixtures';

import { ELEMENTS } from './damageTypes';

const stat = (id: string, change: object = {}) => ({ ...bucket, id, stage: 'stats', ...change });

const members = (id: string, ...types: readonly string[]) => ({
  ...bucket,
  id,
  scope: { direct: 1, aoe: 1 },
  members: types,
});

/** Every bucket the build tests name, as buckets.json has them. */
export const buckets = libraryFile(
  'buckets.json',
  { ...bucket, scope: { direct: 1, proc: 1, aoe: 1 } },
  { ...family, scope: { direct: 1, proc: 2, extraHit: 2, aoe: 1 } },
  { ...bucket, id: 'damage.multiplier', scope: { direct: 1, proc: 1, aoe: 1 }, members: 'any' },
  { ...bucket, id: 'damage.final', op: 'MULTIPLY', scope: { direct: 1, aoe: 1 }, members: 'any' },
  { ...bucket, id: 'damage.overguard', op: 'MULTIPLY', scope: { direct: 1, aoe: 1 } },
  { ...bucket, id: 'base.damage', scope: { direct: 1, proc: 1, aoe: 1 }, op: 'ADD' },
  ...['base.critChance', 'base.critMultiplier'].map((id) =>
    stat(id, { scope: { direct: 1, proc: 1, aoe: 1 }, op: 'ADD' }),
  ),
  ...['base.statusChance', 'base.multishot'].map((id) =>
    stat(id, { scope: { direct: 1, aoe: 1 }, op: 'ADD' }),
  ),
  ...['base.magazine', 'base.ammoMax'].map((id) => stat(id, { scope: {}, op: 'ADD' })),
  stat('weakPoint.damage', { scope: { direct: 1 }, op: 'ADD', bodyPart: 'weakPoint' }),
  stat('headshot.damage', { scope: { direct: 1, aoe: 1 }, bodyPart: 'head' }),
  stat('bodyshot.damage', { scope: { direct: 1, proc: 2 }, bodyPart: 'body' }),
  members('damage.ips', 'impact', 'puncture', 'slash'),
  { ...bucket, id: 'damage.ipsFromBase', scope: { direct: 1, aoe: 1 } },
  { ...bucket, id: 'damage.conditionOverload', scope: { direct: 1, proc: 1, aoe: 1, extraHit: 1 } },
  { ...members('damage.element', ...ELEMENTS, 'tau'), scope: { direct: 1, proc: 1, aoe: 1 } },
  members('damage.elementNoCombine', ...ELEMENTS),
  stat('multishot', { scope: { direct: 1, aoe: 1 } }),
  stat('crit.chance', { scope: { direct: 1, proc: 1, aoe: 1 } }),
  stat('crit.chanceCombo', { scope: { direct: 1, aoe: 1 } }),
  stat('crit.chanceWeakPoint', { scope: { direct: 1 }, bodyPart: 'weakPoint' }),
  stat('crit.chanceFlat', { scope: { direct: 1, aoe: 1 }, op: 'ADD' }),
  stat('crit.chanceHeadshot', { scope: { direct: 1 }, bodyPart: 'head' }),
  stat('crit.chanceLeast', { scope: { direct: 1, aoe: 1 }, op: 'ADD' }),
  stat('crit.damage', { scope: { direct: 1, proc: 1, aoe: 1 } }),
  stat('crit.damageFlat', { scope: { direct: 1, aoe: 1 }, op: 'ADD' }),
  stat('crit.damageFinal', { scope: { direct: 1, aoe: 1 }, op: 'MULTIPLY' }),
  { ...bucket, id: 'crit.enhance', scope: { direct: 1, aoe: 1 }, op: 'ADD', stage: 'crit' },
  stat('status.chance', { scope: { direct: 1 } }),
  stat('status.chanceCombo', { scope: { direct: 1, aoe: 1 } }),
  { ...bucket, id: 'status.damage', scope: { proc: 1 }, stage: 'proc' },
  { ...bucket, id: 'status.damageOf', scope: { proc: 1 }, stage: 'proc', members: 'any' },
  stat('status.duration', { scope: { proc: 1 } }),
  ...[
    ...['fireRate', 'fireRate.undoubled', 'status.chanceFlat', 'magazine', 'ammoMax', 'reload'],
    ...['punchThrough', 'range', 'projectileSpeed', 'aoeRadius'],
  ].map((id) => stat(id, { scope: {} })),
  stat('ammoEfficiency', { scope: {}, op: 'ADD', max: 0.75 }),
  stat('ammoCost', { scope: {}, op: 'MULTIPLY' }),
  stat('holsterReload', { scope: {}, op: 'ADD' }),
  stat('falloffDistance', { scope: {} }),
  ...['aoeRadiusFlat', 'bounces', 'statusSpread', 'statusSpread.cold', 'statusSpreadRadius'].map(
    (id) => stat(id, { scope: {}, op: 'ADD' }),
  ),
  ...['initial', 'duration', 'chance', 'onCast', 'perSecond'].map((id) =>
    stat(`combo.${id}`, { scope: {}, op: 'ADD', stage: 'combo' }),
  ),
  ...['tennokai.enabled', 'tennokai.window', 'tennokai.every'].map((id) =>
    stat(id, { scope: {}, op: 'ADD', stage: 'combo' }),
  ),
  stat('combo.onStatus', { scope: {}, op: 'ADD', stage: 'combo', members: 'any' }),
  ...['status.most', 'status.held'].map((id) =>
    stat(id, { scope: {}, op: 'ADD', stage: 'target', members: 'any' }),
  ),
  stat('armor.shatter', { scope: {}, op: 'ADD' }),
  stat('armor.wear', { scope: {}, op: 'ADD' }),
  stat('tennokai.chance', { scope: {}, stage: 'combo' }),
  stat('tennokai.windUp', { scope: {} }),
  stat('heavy.efficiency', { scope: {}, op: 'ADD', stage: 'combo', max: 0.9 }),
  stat('heavy.windUp', { scope: {} }),
  {
    ...members('enemy', 'armor', 'damage', 'health', 'shield', 'shield-capacity', 'status'),
    scope: {},
    stage: 'target',
    op: 'MULTIPLY',
  },
);
