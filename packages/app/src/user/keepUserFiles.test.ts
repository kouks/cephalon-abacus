import { afterEach, describe, expect, it } from 'vitest';

import { rivenIdOf } from '@abacus/data/riven/rivenId';

import { makeEngineNow } from '@/testing/engine';
import { library } from '@/testing/library';
import { felarxRiven, userModules } from '@/testing/userRiven';

import { importUserFiles, keepUserFiles } from './keepUserFiles';
import { exportOf, loadUserFiles } from './userFiles';

afterEach(() => {
  localStorage.clear();
});

describe('keeping the user’s items (ABA-351)', () => {
  it('loads them in the engine, then keeps them in the browser as the library has them', async () => {
    const engine = makeEngineNow();
    const reply = await keepUserFiles(engine, [userModules(felarxRiven)]);
    expect(reply.status).toBe('loaded');
    expect((await engine.library()).modules.get('user:felarx-critatis')?.name).toBe(
      'Felarx Critatis',
    );
    expect(loadUserFiles(localStorage).map(({ path }) => path)).toEqual(['user/mods/mods.json']);
  });

  it('keeps nothing the engine refuses, and says why', async () => {
    const engine = makeEngineNow();
    const reply = await keepUserFiles(engine, [userModules({ ...felarxRiven, id: 'no-prefix' })]);
    expect(reply).toEqual({
      status: 'invalid',
      errors: [expect.stringContaining('user/mods/mods.json: items[0].id')],
    });
    expect(loadUserFiles(localStorage)).toEqual([]);
    expect((await engine.library()).modules.has('no-prefix')).toBe(false);
  });
});

describe('importing an export', () => {
  it('adds its items to the user’s, an old export’s rivens under the ids their stats make (ABA-509)', async () => {
    const engine = makeEngineNow();
    await keepUserFiles(engine, [userModules(felarxRiven)]);
    const other = { ...felarxRiven, id: 'user:other', description: ['+90% Critical Chance'] };
    const text = exportOf([userModules(other)]);
    const reply = await importUserFiles(engine, await engine.library(), text);
    expect(reply.status).toBe('loaded');
    const { modules } = await engine.library();
    expect([modules.has(felarxRiven.id), modules.has(rivenIdOf(other))]).toEqual([true, true]);
    expect(modules.has('user:other')).toBe(false);
  });

  it('says why a file isn’t an export, and keeps nothing', async () => {
    const engine = makeEngineNow();
    expect(await importUserFiles(engine, library, 'nope')).toEqual({
      status: 'invalid',
      errors: [expect.stringMatching(/^Not JSON: /)],
    });
    expect(loadUserFiles(localStorage)).toEqual([]);
  });
});
