/**
 * The wiki's words in enemy data, in ours (ABA-162). A word with no entry is a note for a person,
 * never a guess (CLAUDE.md).
 */

/** Its `Faction`, or `FactionDamageOverride` where it has one: the faction it takes damage as. */
export const FACTIONS: Readonly<Record<string, string>> = {
  Grineer: 'grineer',
  'Kuva Grineer': 'kuva-grineer',
  Corpus: 'corpus',
  'Corpus Amalgam': 'corpus-amalgam',
  Infested: 'infested',
  'Infested Deimos': 'infested-deimos',
  Orokin: 'orokin',
  Sentient: 'sentient',
  Stalker: 'stalker',
  'The Murmur': 'murmur',
  Techrot: 'techrot',
  Scaldra: 'scaldra',
  Anarchs: 'anarchs',
  Narmer: 'narmer',
  Zariman: 'zariman',
  'Sump Dazannah': 'sump-dazannah',
  'Fornax Drowners': 'fornax-drowners',
};

/**
 * Its `Faction`: whose curves its stats grow along (scaling.json). A faction with no curve of its own
 * (Stalker, the Thrax's Unknown, Tau's two) scales on the default ones, `unaffiliated` (Module:Enemies/infobox).
 */
export const PROFILES: Readonly<Record<string, string>> = {
  Grineer: 'grineer',
  'Kuva Grineer': 'grineer',
  Corpus: 'corpus',
  'Corpus Amalgam': 'corpus',
  Infested: 'infested',
  'Infested Deimos': 'infested',
  Orokin: 'orokin',
  Sentient: 'sentient',
  Stalker: 'unaffiliated',
  'The Murmur': 'murmur',
  Techrot: 'techrot',
  Scaldra: 'scaldra',
  Anarchs: 'anarchs',
  'Sump Dazannah': 'unaffiliated',
  'Fornax Drowners': 'unaffiliated',
  Unknown: 'unaffiliated',
};

/** The profiles scaling.json has no shield curve for: an enemy of one with shields needs a person. */
export const UNSHIELDED: ReadonlySet<string> = new Set(['infested', 'murmur', 'scaldra']);

/** Its `Type`s that are bosses, which take at most 4 Cold stacks (the wiki's Cold page). */
export const BOSS_TYPES: ReadonlySet<string> = new Set([
  'Boss',
  'Field Boss',
  'Grand Boss',
  'Secret Boss',
]);

/** Its `Type`s that make it a heavy or special unit for value targeting (BIBLE §18), with bosses. */
export const HEAVY_TYPE = /heavy|assas?sin/i;

/**
 * The factions whose heads all take the critical headshot bonus, by the Enemy Body Parts page's
 * text (Grineer and Scaldra); others it gives as "most" or "much", which needs a person.
 */
export const HEADCRIT_FACTIONS: ReadonlySet<string> = new Set([
  'grineer',
  'kuva-grineer',
  'scaldra',
]);

/**
 * The factions the table lists none of, whose units in the Simulacrum have their kin's heads, 3x with
 * the headcrit (ABA-647): the Sump are Anarchs' descendants, whose heads all have both, and the
 * Drowners are Sentients, whose heads are 3x and "most can be headcrit" (Enemy Body Parts; Pavel).
 */
export const KIN_HEADED: ReadonlySet<string> = new Set(['sump-dazannah', 'fornax-drowners']);

/** "Stats apply to all variants … including Corrupted and Narmer versions" (Enemy Body Parts). */
export const VARIANT_PREFIXES: readonly string[] = ['Corrupted ', 'Narmer '];

/**
 * A Sentient's damage adaptation, the wiki's Sentient page as data (BIBLE §10, ABA-142): every
 * enemy of the faction adapts.
 */
export const ADAPTATION = {
  gates: [0.25, 0.45, 0.65, 0.8],
  resistances: [0.9, 0.8, 0.75, 0.7],
  lasting: 0.4,
  hitCap: [
    { above: 0.75, most: 0.25 },
    { above: 0.35, most: 0.2 },
    { above: 0.2, most: 0.15 },
  ],
  ignores: ['true', 'finisher', 'cinematic'],
} as const;

/**
 * The Drowners that adapt too: of these Sentients, "the only exception are the members of the Hokra
 * Brothers" (the Fornax Drowners page).
 */
export const ADAPTING_KIN = /^Hokra-/;
