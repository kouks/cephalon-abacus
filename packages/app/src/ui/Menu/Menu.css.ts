import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { item } from '../OptionList/OptionList.css';

/** An item's icon before its label, muted until the item is focused (ABA-501). */
export const icon = style({
  display: 'flex',
  color: theme.color.text.muted,
  selectors: { [`${item}[data-focused] &`]: { color: 'inherit' } },
});

/** What deletes: its label and icon in the danger colour, on a faint red while focused. */
export const danger = style([
  item,
  {
    color: theme.color.feedback.danger,
    selectors: {
      '&[data-focused]': {
        background: theme.color.surface.danger,
        color: theme.color.feedback.danger,
      },
    },
  },
]);

globalStyle(`${danger} ${icon}`, { color: 'inherit' });

/** The rule between groups of items, which have no heading. */
export const rule = style({
  height: '1px',
  margin: `${theme.space[1]} 0`,
  border: 0,
  background: theme.color.line.strong,
});
