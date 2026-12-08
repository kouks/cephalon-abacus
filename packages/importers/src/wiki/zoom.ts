import type { LuaTable } from './lua';
import type { Notes } from './read';
import { listAt } from './read';

/** "3.5x (+40% Headshot Damage)" or "3x Zoom (…)": a zoom level and the one bonus we have a rule for. */
const ZOOM =
  /^(?<zoom>\d+(?:\.\d+)?)x(?: [Zz]oom)?(?: \(\+(?<pct>\d+(?:\.\d+)?)% Headshot Damage\))?$/;

const headshotDamage = (pct: number) => ({
  bucket: 'headshot.damage',
  op: 'STACKING_MULTIPLY',
  value: pct / 100,
  filter: { bodyPart: 'head' },
});

/** A scoped weapon's zoom levels (BIBLE §4); one with another bonus is a note. */
export const zoomLevelsOf = (gun: LuaTable, notes: Notes) => {
  const levels = listAt(gun, 'Zoom').flatMap((level) => {
    const groups = typeof level === 'string' ? ZOOM.exec(level)?.groups : undefined;
    if (groups?.['zoom'] === undefined) {
      notes.add('Zoom', level);
      return [];
    }
    const effects = groups['pct'] === undefined ? [] : [headshotDamage(Number(groups['pct']))];
    return [{ zoom: Number(groups['zoom']), effects }];
  });
  return levels.length === 0 ? {} : { zoomLevels: levels };
};
