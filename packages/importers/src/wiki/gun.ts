import type { LuaTable } from './lua';
import type { Notes } from './read';
import { field, listAt, lookup, numberAt, slugOf, stringAt } from './read';
import { gunAttackOf } from './gunAttack';
import { CLASSES, DOUBLED_FIRE_RATE, SLOTS } from './vocabulary';
import { zoomLevelsOf } from './zoom';

/** What a gun's mapping needs besides the wiki's entry. */
export type GunContext = {
  readonly notes: Notes;
  readonly gameVersion: string;
  /** The status each damage type procs, by the type's id. */
  readonly procs: ReadonlyMap<string, string>;
};

/** An Incarnon form's attacks join the weapon's `incarnon`, which ABA-157 maps. */
const isIncarnon = (attack: LuaTable) =>
  (stringAt(attack, 'AttackName') ?? '').startsWith('Incarnon');

/** A magazine and its reload, a reload round by round, or a battery that refills (BIBLE §4). */
const ammoOf = (gun: LuaTable, notes: Notes) => {
  const maxAmmo = numberAt(gun, 'AmmoMax');
  const shared = {
    magazine: numberAt(gun, 'Magazine'),
    ...(maxAmmo === Infinity ? {} : field('maxAmmo', maxAmmo)),
  };
  const reload = numberAt(gun, 'Reload');
  const style = stringAt(gun, 'ReloadStyle');
  if (style === undefined) return { ...shared, reloadStyle: 'magazine', reloadTime: reload };
  if (style === 'ByRound') return { ...shared, reloadStyle: 'perShell', reloadTime: reload };
  if (style !== 'Regenerate') notes.add('ReloadStyle', style);
  const regen = {
    regenRate: numberAt(gun, 'ReloadRate'),
    regenDelay: numberAt(gun, 'ReloadDelay'),
  };
  return { ...shared, reloadStyle: 'battery', ...regen };
};

/** Its tags, upper case as DE writes them; anything else ("Vectis") is a note. */
const tagsOf = (gun: LuaTable, notes: Notes) =>
  listAt(gun, 'CompatibilityTags').filter((tag): tag is string => {
    const isTag = typeof tag === 'string' && /^[A-Z][A-Z0-9_]*$/.test(tag);
    if (!isTag) notes.add('CompatibilityTags', tag);
    return isTag;
  });

const sniperComboOf = (gun: LuaTable) => {
  const minHits = numberAt(gun, 'SniperComboMin');
  const reset = numberAt(gun, 'SniperComboReset');
  return minHits === undefined || reset === undefined ? {} : { sniperCombo: { minHits, reset } };
};

const attacksOf = (gun: LuaTable, { notes, procs }: GunContext) => {
  const all = listAt(gun, 'Attacks').filter(
    (attack): attack is LuaTable => typeof attack === 'object' && attack !== null,
  );
  for (const attack of all.filter(isIncarnon)) notes.add('Attacks', stringAt(attack, 'AttackName'));
  const context = {
    notes,
    procs,
    trigger: stringAt(gun, 'Trigger'),
    spool: numberAt(gun, 'Spool'),
    siblings: all,
  };
  return all.filter((attack) => !isIncarnon(attack)).map((attack) => gunAttackOf(attack, context));
};

/** One of the wiki's guns, as our weapon (BIBLE §4); the schema checks it once overrides apply. */
export const gunOf = (gun: LuaTable, context: GunContext) => {
  const { notes } = context;
  const name = stringAt(gun, 'Name') ?? '';
  const weaponClass = lookup(CLASSES, stringAt(gun, 'Class'), { notes, at: 'Class' });
  const tags = tagsOf(gun, notes);
  const doubled = weaponClass !== undefined && DOUBLED_FIRE_RATE.includes(weaponClass);
  return {
    id: slugOf(name),
    name,
    ...field('uniqueName', stringAt(gun, 'InternalName')),
    source: `https://wiki.warframe.com/w/${(stringAt(gun, 'Link') ?? name).replaceAll(' ', '_')}`,
    gameVersion: context.gameVersion,
    slot: lookup(SLOTS, stringAt(gun, 'Slot'), { notes, at: 'Slot' }),
    class: weaponClass === undefined ? [] : [weaponClass],
    ...(tags.length === 0 ? {} : { compatTags: tags }),
    maxRank: numberAt(gun, 'MaxRank'),
    ...(doubled ? { fireRateBonusScale: 2 } : {}),
    ammo: ammoOf(gun, notes),
    ...zoomLevelsOf(gun, notes),
    ...sniperComboOf(gun),
    attacks: attacksOf(gun, context),
  };
};
