import { expect, it, vi } from 'vitest';

import { must } from '@abacus/data/assert';

import { weaponOf } from '@/testing/library';
import { archiveTab, archivedOf } from '@/shell/archive';
import { addBuild, type Builds, DEFAULT_BUILDS } from '@/shell/builds';
import { addComparison } from '@/shell/comparisons';

import { compareActionsOf } from './comparedView';

it('opens a compared build from its column’s head, restored where it was archived (ABA-501)', () => {
  const compared = addComparison(addBuild(DEFAULT_BUILDS, weaponOf('braton')), ['1', '2']);
  const archived = { ...archiveTab(compared, '1'), selected: 'c3' };
  const onChange = vi.fn<(next: Builds) => void>();
  compareActionsOf(archived, onChange).handleOpen('1');
  const opened = must(onChange.mock.lastCall, 'the head opens a build')[0];
  expect(opened.selected).toBe('1');
  expect(archivedOf(opened)).toEqual([]);
});
