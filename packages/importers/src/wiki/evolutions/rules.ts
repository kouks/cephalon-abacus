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

const whileImpaled = (effect: (value: number) => Fields) => (value: number) => ({
  ...effect(value),
  condition: { trigger: 'whileImpaled', target: 'self' },
});

export const FORM = { attackTags: ['incarnon'] };
/** A line's words, its number as `#`: "+20", "-10" or "0.4", in any case ("Headshot damage"). */
const said = (words: string) =>
  new RegExp(`^${words.replace('#', String.raw`([+-]?\d+(?:\.\d+)?)`)}\\.?$`, 'i');

/** An element's bonus: Neurotoxin's "+70% Toxin" (ABA-484). */
const ELEMENTS = ['Heat', 'Cold', 'Electricity', 'Toxin'].map(
  (element) => [said(`#% ${element}`), by(`damage.element.${element.toLowerCase()}`)] as const,
);

const DOUBLED_CRIT_MULTIPLIER = String.raw`Increase Base Critical Damage Multiplier by #x\. Effect doubles in Incarnon Form`;

/**
 * The sentences a bucket says exactly, once their condition, seconds and stacks are read
 * (`lines.ts`); the rest are the description alone. A base stat set "to" a value, or by a share of
 * another, has no rule (ABA-277).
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
  // Ruvox's, "multiplicative to all other attack speed buffs" (its page, ABA-485).
  [said('#% Max Melee Attack Speed'), by('fireRate', { op: 'MULTIPLY' })],
  [said('#% Slam Radius'), by('aoeRadius', { filter: { attackTags: ['slam'] } })],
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
  // What the conditional lines say (ABA-484).
  [said('#% Ammo Efficiency'), by('ammoEfficiency', { op: 'ADD' })],
  [said('# Punch Through'), by('punchThrough', { op: 'ADD', per: 1 })],
  [said('Punch Through #'), by('punchThrough', { op: 'ADD', per: 1 })],
  [said('#% Damage'), by('damage.base')],
  [said('#% Critical Damage'), by('crit.damage')],
  [
    said('x# Critical Damage'),
    (value) => ({ bucket: 'crit.damageFinal', op: 'MULTIPLY', value: value - 1 }),
  ],
  [said('#% Status Damage'), by('status.damage')],
  [said('# Multishot'), base('multishot', 1)],
  [said('Fire Rate by #%'), by('fireRate')],
  // As Arcane Pistoleer's: a shot spends no ammo.
  [/^Infinite Ammo\.?$/i, () => ({ bucket: 'ammoCost', op: 'MULTIPLY', value: -1 })],
  // Ruvox's, on the enemies its form's heavy slam impales (ABA-485).
  [
    said('Impaled enemies are #% more vulnerable to Status Chance'),
    whileImpaled(flat('status.chanceFlat')),
  ],
  [
    said('#% Heavy Attack Efficiency for 20s when impaling 5 or more enemies'),
    whileImpaled(by('heavy.efficiency', { op: 'ADD' })),
  ],
  ...ELEMENTS,
];

/** The effects of a line or a sentence, each rule's that reads it whole: none where none does. */
export const statEffects = (text: string): readonly Fields[] =>
  RULES.flatMap(([rule, effect]) => {
    const found = rule.exec(text);
    return found === null ? [] : [effect(Number(found[1] ?? 0))];
  });
