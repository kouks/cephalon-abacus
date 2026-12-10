import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

/** A row of its group, which draws the border: a rule above each but the first. */
export const field = style({
  selectors: { '& + &': { borderTop: `1px solid ${theme.color.line.strong}` } },
});

/** Chosen, a thick accent bar along its edge, so it shows by shape as well as colour. */
export const option = style([
  focusRing,
  {
    position: 'relative',
    display: 'flex',
    flexDirection: 'column',
    gap: theme.space[1],
    padding: theme.space[3],
    cursor: 'pointer',
    selectors: {
      '&[data-hovered]': { background: theme.color.surface.hover },
      '&[data-focus-visible]': { zIndex: 1 },
      '&[data-selected]': {
        background: theme.color.surface.hover,
        boxShadow: `inset 3px 0 0 ${theme.color.accent.base}`,
      },
      '&[data-disabled]': { cursor: 'not-allowed' },
    },
  },
]);

// Inside the group's rounded border: the first and last rows' backgrounds follow its corners.
const inner = `calc(${theme.radius.md} - 1px)`;
globalStyle(`${field}:first-child > ${option}`, {
  borderStartStartRadius: inner,
  borderStartEndRadius: inner,
});
globalStyle(`${field}:last-child > ${option}`, {
  borderEndStartRadius: inner,
  borderEndEndRadius: inner,
});

export const name = style({ color: theme.color.text.primary, fontWeight: theme.weight.semibold });

export const text = style({ color: theme.color.text.muted, fontSize: theme.size.md });
