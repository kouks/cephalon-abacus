import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

/** A row of its column, flush with its edges: a rule under each. */
export const field = style({ borderBottom: `1px solid ${theme.color.line.subtle}` });

/** Chosen, a darker row with a thick accent bar along its edge, so it shows by shape as well as colour. */
export const option = style([
  focusRing,
  {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: theme.space[2],
    padding: `${theme.space[3]} ${theme.space[3]} ${theme.space[3]} ${theme.space[5]}`,
    cursor: 'pointer',
    selectors: {
      '&[data-hovered]': { background: theme.color.surface.hover },
      '&[data-focus-visible]': { zIndex: 1 },
      '&[data-selected]': {
        background: theme.color.surface.selected,
        boxShadow: `inset 3px 0 0 ${theme.color.accent.base}`,
      },
      '&[data-disabled]': { cursor: 'not-allowed' },
    },
  },
]);

/** Its picture draws in this colour: lit on the chosen row. */
export const picture = style({
  display: 'flex',
  flex: 'none',
  marginInlineEnd: theme.space[1],
  color: theme.color.text.muted,
});

globalStyle(`${option}[data-selected] ${picture}`, { color: theme.color.text.primary });

export const words = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[1],
  flex: 1,
  minWidth: 0,
});

export const name = style({ color: theme.color.text.primary, fontWeight: theme.weight.semibold });

globalStyle(`${option}[data-disabled] ${name}`, { color: theme.color.text.muted });

export const text = style({ color: theme.color.text.muted, fontSize: theme.size.md });

/** The chevron on to the next step, on the chosen row alone. */
export const next = style({
  display: 'flex',
  flex: 'none',
  width: '16px',
  color: theme.color.accent.text,
  visibility: 'hidden',
});

globalStyle(`${option}[data-selected] ${next}`, { visibility: 'visible' });
