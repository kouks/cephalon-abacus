import type { LuaTable } from './lua';
import type { Mapped } from './overrides';
import type { Notes } from './read';
import { slotPolaritiesOf } from './polarity';
import { field, listAt, lookup, numberAt, slugAt, slugOf, stringAt } from './read';
import { gunAttackOf } from './gunAttack';
import { gunFormOf, isFormAttack } from './incarnon';
import { AFTER_CHARGE, CLASSES, DOUBLED_FIRE_RATE, SLOTS } from './vocabulary';
import { valenceOf } from './valence';
import { zoomLevelsOf } from './zoom';

/** What a gun's mapping needs besides the wiki's entry. */
export type GunContext = {
  readonly notes: Notes;
  readonly gameVersion: string;
  /** The status each damage type procs, by the type's id. */
  readonly procs: ReadonlyMap<string, string>;
};

/** A magazine and its reload, a reload round by round, or a battery that refills (BIBLE §4). */
const ammoOf = (gun: LuaTable, notes: Notes) => {
  const maxAmmo = numberAt(gun, 'AmmoMax');
  const shared = {
    magazine: numberAt(gun, 'Magazine'),
    // 0: no reserve, as on a battery or an exalted gun, so the magazine refills for ever (ABA-434).
    ...(maxAmmo === Infinity || maxAmmo === 0 ? {} : field('maxAmmo', maxAmmo)),
  };
  const reload = numberAt(gun, 'Reload');
  const style = stringAt(gun, 'ReloadStyle');
  if (style === undefined) return { ...shared, reloadStyle: 'magazine', reloadTime: reload };
  if (style === 'ByRound') return { ...shared, reloadStyle: 'perShell', reloadTime: reload };
  if (style !== 'Regenerate') notes.add('ReloadStyle', style);
  const regen = {
    regenRate: numberAt(gun, 'ReloadRate'),
    // The cycle empties it, and some wait longer from empty (Basmu, Shedu: their pages, ABA-434).
    regenDelay: numberAt(gun, 'ReloadDelayEmpty') ?? numberAt(gun, 'ReloadDelay'),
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

/**
 * What follows a charged shot, by the wiki's Fire Rate page: a bow reloads, its magazine one arrow,
 * and the rest wait their fire delay, but where `AFTER_CHARGE` names the gun. A bow's Incarnon form
 * fires from its gauge, so it waits its fire delay too (ABA-278).
 */
const afterChargeOf = (gun: LuaTable, isForm: boolean) => {
  const name = stringAt(gun, 'Name') ?? '';
  if (name in AFTER_CHARGE) return AFTER_CHARGE[name];
  return stringAt(gun, 'Class') === 'Bow' && !isForm ? 'reload' : 'fireDelay';
};

/** Its attacks, and its Incarnon form's apart (ABA-157). */
const attacksOf = (gun: LuaTable, { notes, procs }: GunContext) => {
  const all = listAt(gun, 'Attacks').filter(
    (attack): attack is LuaTable => typeof attack === 'object' && attack !== null,
  );
  const context = {
    notes,
    procs,
    trigger: stringAt(gun, 'Trigger'),
    spool: numberAt(gun, 'Spool'),
    siblings: all,
  };
  const form = all.filter((attack) => isFormAttack(attack, all));
  // The form's notes apart, as a form left out takes them with it (weaponFiles, ABA-252).
  const formNotes: Notes = { add: (key, value) => notes.add(`Incarnon.${key}`, value) };
  const mapped = (attacks: readonly LuaTable[], into: Notes, isForm = false) => {
    const afterCharge = afterChargeOf(gun, isForm);
    return attacks.map((attack) => gunAttackOf(attack, { ...context, notes: into, afterCharge }));
  };
  return {
    attacks: mapped(
      all.filter((attack) => !form.includes(attack)),
      notes,
    ),
    ...gunFormOf(gun, { form, attacks: mapped(form, formNotes, true) }),
  };
};

/** One of the wiki's guns, as our weapon (BIBLE §4); the schema checks it once overrides apply. */
export const gunOf = (gun: LuaTable, context: GunContext): Mapped => {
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
    ...field('family', slugAt(gun, 'Family')),
    maxRank: numberAt(gun, 'MaxRank'),
    ...valenceOf(gun),
    ...(doubled ? { fireRateBonusScale: 2 } : {}),
    ...slotPolaritiesOf(gun, notes),
    ammo: ammoOf(gun, notes),
    ...zoomLevelsOf(gun, notes),
    ...sniperComboOf(gun),
    ...attacksOf(gun, context),
  };
};
