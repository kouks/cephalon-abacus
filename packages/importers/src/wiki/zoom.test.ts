import { describe, expect, it } from 'vitest';

import { luaModule } from './lua';
import type { LuaTable } from './lua';
import type { Note } from './read';
import { notesFor } from './read';
import { zoomLevelsOf } from './zoom';

const levelsOf = (...zoom: readonly string[]) => {
  const notes: Note[] = [];
  const list = zoom.map((each) => JSON.stringify(each)).join(', ');
  const gun = luaModule(`return { Zoom = { ${list} } }`) as LuaTable;
  const read = zoomLevelsOf(gun, notesFor('Gun', notes));
  return { levels: read.zoomLevels ?? [], notes: notes.map(({ value }) => value) };
};

const stacking = (bucket: string, value: number) => ({ bucket, op: 'STACKING_MULTIPLY', value });

describe('a sniper’s zoom levels (ABA-439)', () => {
  it.each([
    [
      '3.5x (+40% Headshot Damage)',
      [{ ...stacking('headshot.damage', 0.4), filter: { bodyPart: 'head' } }],
    ],
    ['3.5x (+35% Critical Multiplier)', [stacking('crit.damage', 0.35)]],
    ['8x (+50% Critical Chance)', [{ bucket: 'crit.chanceFlat', op: 'ADD', value: 0.5 }]],
    [
      '3.5x Zoom (+100% Damage, +3.5m Explosion Radius, -75% Fire Rate)',
      [
        stacking('damage.ips.impact', 1),
        stacking('damage.ips.puncture', 1),
        stacking('damage.ips.slash', 1),
        stacking('fireRate', -0.75),
      ],
    ],
    ['2x Zoom (-50% Recoil, +2m Punch Through)', []],
    ['4.0x', []],
  ])('reads "%s"', (zoom, effects) => {
    const { levels, notes } = levelsOf(zoom);
    expect(notes).toEqual([]);
    expect(levels).toEqual([{ zoom: Number.parseFloat(zoom), effects }]);
  });

  it('notes a level with a bonus it has no rule for, and keeps the rest', () => {
    const { levels, notes } = levelsOf('2x (+20% Critical Chance, +1m Reload)', '4x');
    expect(notes).toEqual(['"2x (+20% Critical Chance, +1m Reload)"']);
    expect(levels).toEqual([{ zoom: 4, effects: [] }]);
  });
});
