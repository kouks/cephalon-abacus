import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** A tab and its actions, side by side, outlined where a tab dropped would land. */
export const item = style({
  display: 'flex',
  alignItems: 'center',
  borderRadius: theme.radius.sm,
  outline: `${theme.focus.width} dashed transparent`,
  selectors: {
    '&[data-drop-target]': { outlineColor: theme.color.accent.base },
    '&[data-dragging]': { opacity: 0.5 },
  },
});

/** The word an archived tab opened carries, muted beside its name. */
export const archived = style({
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.regular,
});
