type Fields = Readonly<Record<string, unknown>>;

type Rule = {
  readonly op?: string;
  /** What the line's number is over: 100 for a percentage, 1 for a flat amount. */
  readonly per?: number;
  readonly filter?: Fields;
};

const by =
  (bucket: string, { op = 'STACKING_MULTIPLY', per = 100, filter }: Rule = {}) =>
  (value: number) => ({ bucket, op, value: value / per, ...(filter ? { filter } : {}) });

/** "Increase Base …" adds to the base, before mods multiply it (the wiki's Incarnon page, 31.5.7). */
const base = (bucket: string, per = 100, filter?: Fields) =>
  by(`base.${bucket}`, { op: 'ADD', per, ...(filter ? { filter } : {}) });

/** A native Incarnon's plain "+10% Critical Chance": "added after mods as a flat value" (ABA-421). */
const flat = (bucket: string) => by(bucket, { op: 'ADD' });

export const FORM = { attackTags: ['incarnon'] };
/** A line's words, its number as `#`: "+20", "-10" or "0.4". */
const said = (words: string) =>
  new RegExp(`^${words.replace('#', String.raw`([+-]?\d+(?:\.\d+)?)`)}\\.?$`);

const DOUBLED_CRIT_MULTIPLIER = String.raw`Increase Base Critical Damage Multiplier by #x\. Effect doubles in Incarnon Form`;

/**
 * The lines a bucket says exactly, unconditional; the rest are the description alone. A base stat
 * set "to" a value, or by a share of another, or for a while, has no rule (ABA-277).
 */
const RULES: readonly (readonly [RegExp, (value: number) => Fields])[] = [
  [said('#% Reload Speed'), by('reload')],
  [
    said('#% Magazine Reloaded(?:/s| per second) when Holstered'),
    by('holsterReload', { op: 'ADD' }),
  ],
  [said('#% Projectile Speed'), by('projectileSpeed')],
  [said('#% Fire Rate'), by('fireRate')],
  [said('#% Multishot'), by('multishot')],
  [said('#% Headshot Damage'), by('headshot.damage')],
  [said('Headshots Build #% more Incarnon Transmutation charge'), by('incarnon.charge')],
  [said('Increase Base Damage by #'), base('damage', 1)],
  [said('Increase Base Critical Chance by #%'), base('critChance')],
  [said('Increase Base Critical (?:Damage )?Multiplier by #x'), base('critMultiplier', 1)],
  // Obex's, as Sybaris's below.
  [said(DOUBLED_CRIT_MULTIPLIER), base('critMultiplier', 1)],
  [said(DOUBLED_CRIT_MULTIPLIER), base('critMultiplier', 1, FORM)],
  [said('Increase Base Status(?: Chance)? by #%'), base('statusChance')],
  [
    said('Increase Base Status(?: Chance)? by #% for Incarnon Form'),
    base('statusChance', 100, FORM),
  ],
  // Sybaris's: the form takes it twice, as the wiki's Incarnon page's patch notes say it should.
  [said('Increase Base Status Chance by #% Effect doubles in Incarnon Form'), base('statusChance')],
  [
    said('Increase Base Status Chance by #% Effect doubles in Incarnon Form'),
    base('statusChance', 100, FORM),
  ],
  [said('Increase Base Magazine Capacity by #'), base('magazine', 1)],
  [said('# Base Magazine Capacity'), base('magazine', 1)],
  [said('Increase Base Ammo Capacity by #'), base('ammoMax', 1)],
  [said('# Base Multishot'), base('multishot', 1)],
  // A melee weapon's (ABA-481): its attack speed is fire rate, as Innodem's is.
  [said('#% Melee Damage'), by('damage.base')],
  [said('#% Attack Speed'), by('fireRate')],
  [said('#% Heavy Attack Wind ?[Uu]p Speed'), by('heavy.windUp')],
  [said('#% Combo Count Chance'), by('combo.chance', { op: 'ADD' })],
  [said('#% Heavy Attack Efficiency'), by('heavy.efficiency', { op: 'ADD' })],
  [said('# Initial Combo'), by('combo.initial', { op: 'ADD', per: 1 })],
  [said('#s Combo Duration'), by('combo.duration', { op: 'ADD', per: 1 })],
  [said('# Range'), by('range', { op: 'ADD', per: 1 })],
  [said('#% Critical Chance'), flat('crit.chanceFlat')],
  [said('#% Status Chance'), flat('status.chanceFlat')],
  [
    said('#% Direct Damage per Status Type affecting the target'),
    (value) => ({
      bucket: 'damage.conditionOverload',
      op: 'STACKING_MULTIPLY',
      value: { value: value / 100, times: ['statusType'] },
    }),
  ],
];

/** Only melee pages say it, and a melee weapon is always equipped while it swings. */
const MELEE_EQUIPPED = /^With Melee Weapon Equipped: /;

const effectOf = (text: string): readonly Fields[] =>
  RULES.flatMap(([rule, effect]) => {
    const found = rule.exec(text.replace(MELEE_EQUIPPED, ''))?.[1];
    return found === undefined ? [] : [effect(Number(found))];
  });

/** Each line's effect, up to one that ends in a condition ("With Dread and Hate equipped:"). */
export const effectsOf = (lines: readonly string[]): readonly Fields[] => {
  const until = lines.findIndex((line) => line.endsWith(':'));
  return lines.slice(0, until < 0 ? lines.length : until).flatMap(effectOf);
};
