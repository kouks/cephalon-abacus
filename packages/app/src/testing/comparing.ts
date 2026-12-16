import { addBuild, DEFAULT_BUILDS, labelBuild } from '@/shell/builds';
import { must } from '@abacus/data/assert';

import { addComparison, shownComparison, withShownBaseline } from '@/shell/comparisons';
import { comparedOnly } from '@/shell/linkFormat';

import { weaponOf } from './library';

const three = labelBuild(
  addBuild(addBuild(DEFAULT_BUILDS, weaponOf('braton')), weaponOf('soma-prime')),
  '2',
  'Viral',
);

/** A Felarx, a Braton and a Soma Prime, on a comparison of the Braton and the Soma, the Soma the baseline. */
export const comparing = withShownBaseline(addComparison(three, ['2', '3']), '3');

/** What a link carries of it: the Braton and the Soma, numbered from 1. */
export const comparingCarried = comparedOnly(comparing, must(shownComparison(comparing), 'it'));
