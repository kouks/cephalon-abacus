import bind from './icons/bind.png';
import blast from './icons/blast.png';
import cold from './icons/cold.png';
import corrosive from './icons/corrosive.png';
import electricity from './icons/electricity.png';
import gas from './icons/gas.png';
import heat from './icons/heat.png';
import impact from './icons/impact.png';
import magnetic from './icons/magnetic.png';
import marrow from './icons/marrow.png';
import puncture from './icons/puncture.png';
import radiation from './icons/radiation.png';
import rend from './icons/rend.png';
import slash from './icons/slash.png';
import tau from './icons/tau.png';
import toxin from './icons/toxin.png';
import trueDamage from './icons/true.png';
import viral from './icons/viral.png';
import voidDamage from './icons/void.png';

/**
 * Digital Extremes' damage type marks, as the game draws them: the Warframe Wiki's
 * `Dmg*Small64.png` files, by damage type id. DE's art, used under its fan content policy
 * (NOTICE.md, ABA-236).
 */
export const DAMAGE_ICONS: Readonly<Record<string, string>> = {
  impact,
  puncture,
  slash,
  heat,
  cold,
  electricity,
  toxin,
  blast,
  corrosive,
  gas,
  magnetic,
  radiation,
  viral,
  void: voidDamage,
  tau,
  bind,
  marrow,
  rend,
  true: trueDamage,
};

/** Each status the app names, by its name, and the damage type whose mark it takes. */
const STATUS_TYPES: Readonly<Record<string, string>> = {
  Knockback: 'impact',
  Weakened: 'puncture',
  Bleed: 'slash',
  Ignite: 'heat',
  Freeze: 'cold',
  'Tesla Chain': 'electricity',
  Poison: 'toxin',
  Detonate: 'blast',
  Corrosion: 'corrosive',
  'Gas Cloud': 'gas',
  Disrupt: 'magnetic',
  Confusion: 'radiation',
  Virus: 'viral',
  'Bullet Attractor': 'void',
  'Status Chance Vulnerability': 'tau',
};

/** The damage type whose mark a status takes, by its name: Bleed's Slash. */
export const statusTypeOf = (name: string): string | undefined => STATUS_TYPES[name];

/** The words that take a mark: each damage type's name, as the game writes it, and each status's. */
const WORDS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(
    Object.keys(DAMAGE_ICONS).map((type) => [
      `${type[0]?.toUpperCase() ?? ''}${type.slice(1)}`,
      type,
    ]),
  ),
  ...STATUS_TYPES,
};

/**
 * A whole word, the longest first ("Gas Cloud" before "Gas"), but not part of a name, beside another
 * capitalised word ("Magnetic Strafe", "Molten Impact", "Blast Radius"), nor a blast's reach ("Blast
 * radius", "Blast falloff"), which isn't Blast damage.
 */
const ALTERNATIVES = Object.keys(WORDS).sort((a, b) => b.length - a.length);
const PATTERN = new RegExp(
  `(?<![A-Z][a-z]* )\\b(${ALTERNATIVES.join('|')})\\b(?! [A-Z][a-z]| radius| falloff)`,
  'g',
);

export type DamagePart = { readonly text: string; readonly type?: string };

/** A line cut where it names a damage type or a status, each such part with its type. */
export const damagePartsOf = (line: string): readonly DamagePart[] =>
  line
    .split(PATTERN)
    .filter((text) => text !== '')
    .map((text) => {
      const type = WORDS[text];
      return type === undefined ? { text } : { text, type };
    });
