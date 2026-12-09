import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

/** A card; chosen, a thick accent border, so it shows by shape as well as colour. */
export const option = style([
  focusRing,
  {
    display: 'flex',
    flexDirection: 'column',
    gap: theme.space[1],
    padding: theme.space[3],
    border: `1px solid ${theme.color.line.strong}`,
    borderRadius: theme.radius.md,
    background: theme.color.surface.raised,
    cursor: 'pointer',
    selectors: {
      '&[data-hovered]': { background: theme.color.surface.hover },
      '&[data-selected]': {
        borderColor: theme.color.accent.base,
        boxShadow: `inset 0 0 0 1px ${theme.color.accent.base}`,
      },
      '&[data-disabled]': { borderStyle: 'dashed', background: 'none', cursor: 'not-allowed' },
    },
  },
]);

export const name = style({ color: theme.color.text.primary, fontWeight: theme.weight.semibold });

export const text = style({ color: theme.color.text.muted, fontSize: theme.size.md });
