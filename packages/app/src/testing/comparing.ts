import { COMPARE } from '@/shell/buildTabs';
import { addBuild, DEFAULT_BUILDS, labelBuild } from '@/shell/builds';
import { withBaseline, withCompared } from '@/shell/compared';

import { weaponOf } from './library';

const three = labelBuild(
  addBuild(addBuild(DEFAULT_BUILDS, weaponOf('braton')), weaponOf('soma-prime')),
  '2',
  'Viral',
);

/** A Felarx, a Braton and a Soma Prime on Compare: the Felarx not compared, the Soma the baseline. */
export const comparing = {
  ...withBaseline(withCompared(three, '1', false), '3'),
  selected: COMPARE,
};
