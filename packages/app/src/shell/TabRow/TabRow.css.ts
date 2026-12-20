import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

const PHONE = 'screen and (max-width: 40rem)';

/** On one row but on a phone, where `tabsOverIn` reads that it wraps and shows every tab. */
const row = style({
  display: 'flex',
  alignItems: 'center',
  '@media': { [PHONE]: { flexWrap: 'wrap' } },
});

export const nav = style([row, { position: 'relative', gap: theme.space[2] }]);

/** A kind's tabs and the button that adds one. */
export const group = style([
  row,
  {
    flexShrink: 0,
    rowGap: theme.space[1],
    '@media': { [PHONE]: { flexShrink: 1 } },
  },
]);

const rule = `1px solid ${theme.color.line.strong}`;

/**
 * The comparisons, straight after the builds, ruled off from them, where they are found at a
 * glance (at the nav's end they were missed); under them on a phone.
 */
export const comparisons = style([
  group,
  {
    paddingInlineStart: theme.space[2],
    borderInlineStart: rule,
    '@media': {
      [PHONE]: {
        flex: '1 1 100%',
        paddingInlineStart: 0,
        paddingBlockStart: theme.space[1],
        borderInlineStart: 'none',
        borderBlockStart: rule,
      },
    },
  },
]);

/** The archive's button, at the nav's end (ABA-490). */
export const archive = style({ marginInlineStart: 'auto' });

/** Each tab has the space after it (NavTab), so the row's width is the sum of theirs. */
export const list = style([
  row,
  { rowGap: theme.space[1], margin: 0, padding: 0, listStyle: 'none' },
]);
