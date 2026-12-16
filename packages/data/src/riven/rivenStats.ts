/**
 * A riven's stats, as the wiki's Riven Mods page lists them (ABA-170), and what each adds to. A
 * stat with no bucket is left out, and says so: never a guess (CLAUDE.md).
 */

/** How the game shows a stat: "+136.7%", "x1.46" (faction damage), "2.7m", "8.2s" or "24.8". */
export type Shown = 'percent' | 'multiplier' | 'amount';

export type RivenStat = {
  readonly shown: Shown;
  readonly bucket?: string;
  readonly op?: 'ADD';
  /** Once more on heavy attacks: "x2 for Heavy Attacks". */
  readonly heavyToo?: true;
  /** On the attacks with this flag alone: a slide attack's (ABA-502). */
  readonly onlyOn?: string;
  /** Only a spliced trait has it: a riven has at most one (Update 44.1). */
  readonly spliced?: true;
  /** Why a stat changes nothing here. */
  readonly leftOut?: string;
  /** Shown as −100v% where the rest show 100v% (the wiki's Riven Mods page): a riven's rolls. */
  readonly negated?: true;
};

const percent = (bucket: string, extra: Partial<RivenStat> = {}): RivenStat => ({
  shown: 'percent',
  bucket,
  ...extra,
});
const amount = (bucket: string): RivenStat => ({ shown: 'amount', bucket, op: 'ADD' });
const faction = (group: string, spliced = false): RivenStat => ({
  shown: 'multiplier',
  bucket: `damage.faction.${group}`,
  ...(spliced ? { spliced: true } : {}),
});
const unmodelled = (leftOut: string, extra: Partial<RivenStat> = {}): RivenStat => ({
  shown: 'percent',
  leftOut,
  ...extra,
});

const spliced = { spliced: true } as const;
const element = (name: string, extra: Partial<RivenStat> = {}) =>
  percent(`damage.element.${name}`, extra);

export const RIVEN_STATS = {
  damage: percent('damage.base'),
  multishot: percent('multishot'),
  critChance: percent('crit.chance'),
  critChanceHeavy: percent('crit.chance', { heavyToo: true }),
  critDamage: percent('crit.damage'),
  statusChance: percent('status.chance'),
  statusDuration: percent('status.duration'),
  fireRate: percent('fireRate'),
  attackSpeed: percent('fireRate'),
  reloadSpeed: percent('reload'),
  magazine: percent('magazine'),
  ammoMax: percent('ammoMax'),
  projectileSpeed: percent('projectileSpeed'),
  impact: percent('damage.ips.impact'),
  puncture: percent('damage.ips.puncture'),
  slash: percent('damage.ips.slash'),
  heat: element('heat'),
  cold: element('cold'),
  electricity: element('electricity'),
  toxin: element('toxin'),
  grineer: faction('grineer'),
  corpus: faction('corpus'),
  infested: faction('infested'),
  punchThrough: amount('punchThrough'),
  range: amount('range'),
  comboDuration: amount('combo.duration'),
  initialCombo: amount('combo.initial'),
  heavyEfficiency: percent('heavy.efficiency', { op: 'ADD' }),
  comboChance: percent('combo.chance', { op: 'ADD' }),
  comboGainChance: unmodelled('the chance to gain combo count', { negated: true }),
  slideCritChance: percent('crit.chance', { onlyOn: 'slide' }),
  finisherDamage: unmodelled('finishers'),
  recoil: unmodelled('recoil'),
  zoom: unmodelled('zoom'),
  blast: element('blast', spliced),
  corrosive: element('corrosive', spliced),
  gas: element('gas', spliced),
  magnetic: element('magnetic', spliced),
  radiation: element('radiation', spliced),
  viral: element('viral', spliced),
  orokin: faction('orokin', true),
  scaldra: faction('scaldra', true),
  techrot: faction('techrot', true),
  statusDamage: percent('status.damage', spliced),
  weakPointDamage: percent('weakPoint.damage', { op: 'ADD', ...spliced }),
  weakPointCritChance: percent('crit.chanceWeakPoint', spliced),
  ammoEfficiency: percent('ammoEfficiency', { op: 'ADD', negated: true, ...spliced }),
  heavyWindUp: percent('heavy.windUp', spliced),
  reloadWhileHolstered: percent('holsterReload', { op: 'ADD', ...spliced }),
  heavyDamage: percent('damage.base', { onlyOn: 'heavy', ...spliced }),
  slamDamage: percent('damage.multiplier.slam', { onlyOn: 'slam', ...spliced }),
  parryAngle: unmodelled('parry angle', spliced),
} as const satisfies Record<string, RivenStat>;

export type RivenStatId = keyof typeof RIVEN_STATS;

export const RIVEN_STAT_IDS = Object.keys(RIVEN_STATS) as readonly RivenStatId[];
