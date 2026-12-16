import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { importRivens, rivensFile } from './importRivens';

const root = path.resolve(import.meta.dirname, '../../../../..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');

const source = read('packages/importers/wiki/rivenMods.wiki');
const options = { source, gameVersion: '44.1.4.1' };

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

  it('note a row whose Effect no stat has, or that sits in the other table', () => {
    const changed = source
      .replace('\n| [[Multishot]]\n', '\n| [[Luck]]\n')
      .replace('\n| [[Zoom]]\n', '\n| [[Ammo Efficiency]]\n');
    expect(importRivens({ ...options, source: changed }).notes).toEqual([
      'Luck: no stat has this Effect',
      'Ammo Efficiency: ammoEfficiency in the other table',
    ]);
  });

  it('throws where the page has no table of coefficients, or other columns', () => {
    const renamed = source.replace('Spliced attribute base', 'Spliced base');
    expect(() => importRivens({ ...options, source: renamed })).toThrow(/has no table/);
    const columns = source.replaceAll('!! Archgun !!', '!! Arch-gun !!');
    expect(() => importRivens({ ...options, source: columns })).toThrow(/columns/);
  });
});
