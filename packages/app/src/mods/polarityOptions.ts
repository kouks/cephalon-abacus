import { createElement } from 'react';

import type { Polarity } from '@abacus/data/schema/module';

import type { Option } from '@/ui/options';

import { POLARITY_NAMES } from './polarities';
import { PolarityIcon } from './PolarityIcon/PolarityIcon';

/** A polarity as a Select's option: its mark, then its name, as the game shows it. */
export const polarityOption = (polarity: Polarity): Option => ({
  id: polarity,
  label: POLARITY_NAMES[polarity],
  icon: createElement(PolarityIcon, { polarity }),
});
