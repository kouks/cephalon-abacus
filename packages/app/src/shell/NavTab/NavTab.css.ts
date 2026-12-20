import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

/** A tab and its actions, side by side, outlined where a tab dropped would land. */
export const item = style({
  flex: 'none',
  display: 'flex',
  alignItems: 'center',
  marginInlineEnd: theme.space[1],
  borderRadius: theme.radius.sm,
  outline: `${theme.focus.width} dashed transparent`,
  selectors: {
    '&[data-drop-target]': { outlineColor: theme.color.accent.base },
    '&[data-dragging]': { opacity: 0.5 },
    // Out of sight and of the row, from the nav's corner, where its width can't scroll the page.
    '&[data-over]': {
      position: 'absolute',
      insetBlockStart: 0,
      insetInlineStart: 0,
      width: 'max-content',
      visibility: 'hidden',
    },
  },
});

/** A long label, a comparison's of every build's name, is cut (ABA-616). */
export const name = style({
  maxWidth: '12rem',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
});
