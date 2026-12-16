import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { importRivens, rivensFile } from './importRivens';

const root = path.resolve(import.meta.dirname, '../../../../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

/** The version the library was written at, which its import must give again. */
const { gameVersion } = JSON.parse(read('packages/data/library/rivens.json')) as {
  gameVersion: string;
};

const source = read('packages/importers/wiki/rivenMods.wiki');
const options = { source, gameVersion };

describe('the library’s riven stats (ABA-342)', () => {
  it('are what data:rivens writes from the page at its pinned revision', () => {
    expect(rivensFile(options).file).toEqual(JSON.parse(read('packages/data/library/rivens.json')));
  });

  it('place every row of both tables, a spliced trait’s in the spliced table', () => {
    expect(importRivens(options).notes).toEqual([]);
  });

  it('roll a shared row’s gun stat on guns alone, and its melee stat on melee (ABA-469)', () => {
    const kinds = new Map(
      importRivens(options).traits.map(({ id, coefficients }) => [id, Object.keys(coefficients)]),
    );
    const guns = ['rifle', 'shotgun', 'pistol', 'archgun'];
    expect([kinds.get('critChance'), kinds.get('fireRate')]).toEqual([guns, guns]);
    expect([kinds.get('critChanceHeavy'), kinds.get('attackSpeed')]).toEqual([
      ['melee'],
      ['melee'],
    ]);
    expect(kinds.get('critDamage')).toEqual([...guns, 'melee']);
  });

  it('read b as the page says: rank 8 ÷ 90, a percentage ÷ 9000, the curses negative (ABA-491)', () => {
    const coefficients = new Map(
      importRivens(options).traits.map(({ id, coefficients }) => [id, coefficients]),
    );
    expect(coefficients.get('impact')).toMatchObject({ rifle: 0.02, melee: 0.02 });
    expect(coefficients.get('corpus')).toMatchObject({ rifle: 0.005 });
    expect(coefficients.get('comboDuration')).toEqual({ melee: 0.09 });
    expect(coefficients.get('recoil')).toMatchObject({ rifle: -0.01 });
    expect(coefficients.get('ammoEfficiency')).toMatchObject({ rifle: -0.005 });
  });

  it('note a row whose Effect no stat has, or that sits in the other table', () => {
    const changed = source
      .replace('left" | [[Multishot]]\n', 'left" | [[Luck]]\n')
      .replace('left" | [[Zoom]]\n', 'left" | [[Ammo Efficiency]]\n');
    expect(importRivens({ ...options, source: changed }).notes).toEqual([
      'Luck: no stat has this Effect',
      'Ammo Efficiency: ammoEfficiency in the other table',
    ]);
  });

  it('throws where the page has no table of coefficients, or other columns', () => {
    const renamed = source.replace('Traits and their base values', 'Traits');
    expect(() => importRivens({ ...options, source: renamed })).toThrow(/has no table/);
    const columns = source.replaceAll('!! Archgun !!', '!! Arch-gun !!');
    expect(() => importRivens({ ...options, source: columns })).toThrow(/columns/);
  });
});
