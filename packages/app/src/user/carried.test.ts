import { describe, expect, it } from 'vitest';

import { felarxRiven, userModules } from '@/testing/userRiven';

import { besideOwn, renamedIn, usedIn } from './carried';
import { itemsIn } from './userFiles';

/** Another riven of the same name, so of the same id, with other stats. */
const theirs = { ...felarxRiven, description: ['+90% Critical Chance'] };
const other = { ...felarxRiven, id: 'user:braton-visi', name: 'Braton Visi' };
const idsIn = (files: Parameters<typeof itemsIn>[0]) =>
  itemsIn(files).map((item) => (item as { id: string }).id);

describe('the user’s items a share link carries (ABA-286)', () => {
  it('are those its builds name, wherever they name them', () => {
    const builds = { builds: [{ slots: { 3: { moduleId: felarxRiven.id } } }] };
    expect(idsIn(usedIn(builds, [userModules(felarxRiven, other)]))).toEqual([felarxRiven.id]);
    expect(usedIn({ builds: [] }, [userModules(felarxRiven)])).toEqual([]);
  });

  it('come in beside the player’s own, one they have alike as it is', () => {
    const { files, renamed } = besideOwn([userModules(other)], [userModules(felarxRiven)]);
    expect(idsIn(files)).toEqual([other.id, felarxRiven.id]);
    expect(renamed.size).toBe(0);
    expect(besideOwn([userModules(felarxRiven)], [userModules(felarxRiven)]).renamed.size).toBe(0);
  });

  it('keep one of the player’s ids with other stats under a new id, beside theirs', () => {
    const { files, renamed } = besideOwn([userModules(felarxRiven)], [userModules(theirs)]);
    expect(renamed).toEqual(new Map([[felarxRiven.id, `${felarxRiven.id}-2`]]));
    expect(idsIn(files)).toEqual([felarxRiven.id, `${felarxRiven.id}-2`]);
  });

  it('rename an id where it is a whole string, and nowhere else', () => {
    const text = JSON.stringify({ a: 'user:x', b: 'user:x-1', c: 'user:xy' });
    expect(JSON.parse(renamedIn(text, new Map([['user:x', 'user:x-2']])))).toEqual({
      a: 'user:x-2',
      b: 'user:x-1',
      c: 'user:xy',
    });
  });
});
