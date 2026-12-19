/** The statuses the damage types proc, with the wiki's stacks and durations, and Microwave. */
import type { DamageType } from '@abacus/data/schema/damageType';

/** The status each type procs, as damageTypes.json has it. */
export const PROCS: Readonly<Partial<Record<DamageType, string>>> = {
  impact: 'knockback',
  puncture: 'weakened',
  slash: 'bleed',
  heat: 'ignite',
  cold: 'freeze',
  electricity: 'tesla-chain',
  toxin: 'poison',
  blast: 'detonate',
  corrosive: 'corrosion',
  gas: 'gas-cloud',
  magnetic: 'disrupt',
  radiation: 'confusion',
  viral: 'virus',
  void: 'bullet-attractor',
  tau: 'status-vulnerability',
  bind: 'bind',
  marrow: 'marrow',
  rend: 'rend',
};

type Made = { readonly duration?: number; readonly stacking: object } & Readonly<
  Record<string, unknown>
>;

const status = (id: string, { duration, ...rest }: Made) => ({
  id,
  name: id,
  source: 'https://wiki.warframe.com/w/Status_Effect',
  gameVersion: '44.1.4.1',
  ...(duration === undefined ? {} : { duration }),
  confidence: 'W',
  ...rest,
});

/** An effect worth `first` at one stack and `more` for each after it. */
const effect = (bucket: string, op: string, [first, more]: readonly [number, number]) => ({
  bucket,
  op,
  first,
  more,
});

/** How a DoT ticks: what it deals as, and the element of the same name that raises it, except Slash's. */
const ticks = (coefficient: number, delay: number, type: string) => ({
  coefficient,
  delay,
  dealsAs: type,
  ...(type === 'cinematic' ? {} : { scaledBy: type }),
});

const capped = (most: number) => ({ kind: 'capped', most });
const INDEPENDENT = { kind: 'independent' };

export const STATUS_ITEMS = [
  status('knockback', { duration: 6, stacking: capped(5) }),
  status('weakened', {
    duration: 10,
    stacking: capped(5),
    effects: [{ ...effect('crit.chanceFlat', 'ADD', [0.05, 0.05]), scope: ['direct'] }],
  }),
  status('bleed', { duration: 6, stacking: INDEPENDENT, dot: ticks(0.35, 1, 'cinematic') }),
  status('ignite', {
    duration: 6,
    stacking: { kind: 'merged' },
    dot: { ...ticks(0.5, 1, 'heat'), ticksTogether: true },
    effects: [
      {
        ...effect('enemy.armor', 'MULTIPLY', [-0.5, 0]),
        ramp: { steps: 4, every: 0.5, back: 1.5 },
      },
    ],
  }),
  status('freeze', {
    duration: 6,
    stacking: capped(10),
    overguardMost: 4,
    effects: [{ ...effect('crit.damageFlat', 'ADD', [0.1, 0.05]), atMost: 1, scope: ['direct'] }],
  }),
  status('tesla-chain', {
    duration: 6,
    stacking: INDEPENDENT,
    dot: { ...ticks(0.5, 0, 'electricity'), reach: 3, ticksTogether: true },
  }),
  status('poison', { duration: 6, stacking: INDEPENDENT, dot: ticks(0.5, 1, 'toxin') }),
  status('detonate', {
    duration: 1.5,
    stacking: INDEPENDENT,
    dot: {
      coefficient: 0.3,
      delay: 0,
      dealsAs: 'blast',
      fuse: { goesOffAt: 10, burst: 3, reach: 5 },
    },
  }),
  status('corrosion', {
    duration: 8,
    stacking: capped(10),
    effects: [effect('enemy.armor', 'MULTIPLY', [-0.26, -0.06])],
  }),
  status('gas-cloud', {
    duration: 6,
    stacking: capped(10),
    dot: {
      ...ticks(0.5, 0, 'gas'),
      reach: 3,
      grows: { perStack: 0.3, upTo: 6 },
      lingers: true,
      ticksTogether: true,
    },
  }),
  status('disrupt', {
    duration: 6,
    stacking: capped(10),
    effects: [effect('enemy.shield', 'STACKING_MULTIPLY', [1, 0.25])],
    onBreak: { layers: ['overguard', 'shield'], proc: 'tesla-chain', tickPerStack: 1 / 240 },
  }),
  status('confusion', { duration: 12, stacking: capped(10) }),
  status('virus', {
    duration: 6,
    stacking: capped(10),
    effects: [effect('enemy.health', 'STACKING_MULTIPLY', [1, 0.25])],
  }),
  status('bullet-attractor', { duration: 3, stacking: INDEPENDENT }),
  status('status-vulnerability', {
    duration: 8,
    stacking: capped(10),
    effects: [effect('enemy.status', 'STACKING_MULTIPLY', [0.1, 0.1])],
  }),
  status('bind', { duration: 8, stacking: capped(10) }),
  status('marrow', { duration: 8, stacking: capped(8) }),
  status('rend', { duration: 8, stacking: capped(10) }),
  status('microwave', { stacking: INDEPENDENT }),
  status('lifted', { duration: 1, perComboTier: 1, stacking: capped(1) }),
];
