import { style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { accent, FOOT_HEIGHT, rule } from '../ModCard/ModCard.css';

const row = style({ display: 'flex', gap: theme.space[1] });

export const rows = styleVariants({
  set: [row, { marginBottom: '2px' }],
  /** Centred in the strip under the rule, which RankStep shares. */
  rank: [
    row,
    {
      alignItems: 'center',
      height: FOOT_HEIGHT,
      margin: `${theme.space[2]} ${theme.space[3]} 0`,
      borderTop: `1px solid ${rule}`,
    },
  ],
  arcane: [row, { marginTop: theme.space[1] }],
});

const mark = style({
  transform: 'rotate(45deg)',
  boxSizing: 'border-box',
  border: `1px solid ${accent}`,
  selectors: { '&[data-on]': { background: accent } },
});

export const marks = styleVariants({ dot: '6px', pip: '5px' }, (size) => [
  mark,
  { width: size, height: size },
]);
