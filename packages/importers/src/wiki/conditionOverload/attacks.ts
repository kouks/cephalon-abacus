import type { Mapped } from '../overrides';
import { formAttacksOf } from '../overrides';
import type { Notes } from '../read';
import type { CatalogRow, GunCOMode } from './catalog';

type Fields = Readonly<Record<string, unknown>>;

/** The page's words for an attack, as the wiki's weapon data names it. */
const SAME_AS: Readonly<Record<string, string>> = {
  'incarnon mode': 'incarnon form',
  'incarnon form radial attack': 'incarnon form aoe',
  'charged attack': 'charged shot',
  'uncharged attack': 'uncharged shot',
  'main-fire': 'normal attack',
  'alternate fire': 'alt-fire',
  'heavy attack projectile': 'heavy attack',
  'heavy attack 1 daggers': 'heavy attack',
  'heavy attack 2 daggers': 'second heavy attack',
  'heavy attack wave 1': 'heavy attack',
  'heavy attack wave 2': 'second heavy attack',
  'thrown glaive': 'heavy attack',
};

/** Its name, a heavy attack's later hit by its first's (Stropha's second shot, ABA-471). */
const nameOf = (attack: Fields) =>
  String(attack['name'])
    .toLowerCase()
    .replace(/ (second|third|fourth|fifth|sixth) hit$/, '');

const isAoE = (attack: Fields) =>
  Array.isArray(attack['flags']) && attack['flags'].includes('isAoE');

/**
 * The attacks a row is about, among the form's where it names the form: those of its name, or the
 * wiki data's name for it, or else the one attack of its kind, AoE or not.
 */
const matching = (pool: readonly Fields[], { attack, kind }: CatalogRow): readonly Fields[] => {
  const words = attack.toLowerCase();
  const names = new Set([words, SAME_AS[words] ?? words]);
  const named = pool.filter((each) => names.has(nameOf(each)));
  if (named.length > 0) return named;
  const isArea = kind?.toLowerCase() === 'aoe';
  const ofKind = pool.filter((each) => isAoE(each) === isArea);
  return ofKind.length === 1 ? ofKind : [];
};

const withMode = (list: readonly Fields[], ids: ReadonlySet<unknown>, mode: GunCOMode) =>
  list.map((attack) => (ids.has(attack['id']) ? { ...attack, gunCOMode: mode } : attack));

/** One row on the weapon: its attacks given its mode, or a note of why none could be. */
const withRow = (weapon: Mapped, row: CatalogRow, notes: Notes): Mapped => {
  const { mode } = row;
  if (typeof mode === 'object' && 'problem' in mode) {
    notes.add('conditionOverload', `${row.attack}: ${mode.problem}`);
    return weapon;
  }
  const isForm = row.attack.toLowerCase().includes('incarnon');
  const form = formAttacksOf(weapon);
  const found = matching(isForm ? form : weapon.attacks, row);
  if (found.length === 0) {
    notes.add('conditionOverload', `${row.attack}: no attack matches`);
    return weapon;
  }
  const ids = new Set(found.map((attack) => attack['id']));
  if (!isForm) return { ...weapon, attacks: withMode(weapon.attacks, ids, mode) };
  const incarnon = { ...(weapon['incarnon'] as Fields), attacks: withMode(form, ids, mode) };
  return { ...weapon, incarnon };
};

/**
 * A weapon with the way each of its attacks the page's catalog lists takes Condition Overload's
 * bonuses (`gunCOMode`), and a note for each row that matches none of its attacks.
 */
export const withGunCO = (weapon: Mapped, rows: readonly CatalogRow[], notes: Notes): Mapped =>
  rows
    .filter(({ weapons }) => weapons.includes(String(weapon['name'])))
    .reduce((each, row) => withRow(each, row, notes), weapon);
