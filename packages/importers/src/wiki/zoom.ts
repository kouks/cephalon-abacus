import type { LuaTable } from './lua';
import type { Notes } from './read';
import { listAt } from './read';

/** "3.5x (+40% Headshot Damage)" or "3x Zoom (…, …)": a zoom level and its bonuses. */
const ZOOM = /^(?<zoom>\d+(?:\.\d+)?)x(?: [Zz]oom)?(?: \((?<bonuses>.+)\))?$/;

/** "+35% Critical Multiplier", "-75% Fire Rate" or "+2m Punch Through". */
const BONUS = /^(?<amount>[+-]\d+(?:\.\d+)?)(?<unit>%|m) (?<stat>.+)$/;

const stacking = (bucket: string, value: number) => ({ bucket, op: 'STACKING_MULTIPLY', value });

/** A bonus's effects from its share; none for what doesn't change damage. */
const BONUSES: Readonly<Record<string, (share: number) => readonly object[]>> = {
  'Headshot Damage': (share) => [
    { ...stacking('headshot.damage', share), filter: { bodyPart: 'head' } },
  ],
  // "Additive to Vital Sense" (the Perigale's and the Rubico's pages).
  'Critical Multiplier': (share) => [stacking('crit.damage', share)],
  // "A flat +20/30/50 critical chance, applied after mods" (the Lanka's page).
  'Critical Chance': (share) => [{ bucket: 'crit.chanceFlat', op: 'ADD', value: share }],
  // "Not +100% to base damage" but to Impact, Puncture and Slash, as Fanged Fusillade (the Komorex's page).
  Damage: (share) =>
    ['impact', 'puncture', 'slash'].map((type) => stacking(`damage.ips.${type}`, share)),
  // "Additive with mods" (the Komorex's page).
  'Fire Rate': (share) => [stacking('fireRate', share)],
  Recoil: () => [],
  'Punch Through': () => [],
  // The explosion has its own radius: an attack that only this level sets off (ABA-439).
  'Explosion Radius': () => [],
};

const effectsOf = (bonus: string) => {
  const groups = BONUS.exec(bonus)?.groups;
  const rule = BONUSES[groups?.['stat'] ?? ''];
  if (groups === undefined || rule === undefined) return undefined;
  return rule(Number(groups['amount']) / (groups['unit'] === '%' ? 100 : 1));
};

/** A zoom level, or `undefined` for one with a bonus we have no rule for. */
const levelOf = (level: unknown) => {
  const groups = typeof level === 'string' ? ZOOM.exec(level)?.groups : undefined;
  if (groups?.['zoom'] === undefined) return undefined;
  const effects = (groups['bonuses']?.split(', ') ?? []).map(effectsOf);
  if (effects.includes(undefined)) return undefined;
  return { zoom: Number(groups['zoom']), effects: effects.flatMap((each) => each ?? []) };
};

/** A scoped weapon's zoom levels (BIBLE §4); one with a bonus we have no rule for is a note. */
export const zoomLevelsOf = (gun: LuaTable, notes: Notes) => {
  const levels = listAt(gun, 'Zoom').flatMap((level) => {
    const read = levelOf(level);
    if (read === undefined) notes.add('Zoom', level);
    return read === undefined ? [] : [read];
  });
  return levels.length === 0 ? {} : { zoomLevels: levels };
};
