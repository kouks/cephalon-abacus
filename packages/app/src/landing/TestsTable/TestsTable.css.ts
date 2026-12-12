import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { subhead } from '@/ui/Band.css';
import { focusRing } from '@/ui/Control.css';

export const tests = style({ background: theme.color.surface.ground });

export const head = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: `${theme.space[1]} ${theme.space[4]}`,
  padding: `${theme.space[3]} ${theme.space[5]}`,
  borderBottom: `1px solid ${theme.color.line.default}`,
});

export const title = style([subhead, { color: theme.color.text.secondary }]);

export const summary = style({
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  color: theme.color.text.secondary,
  fontSize: theme.size.md,
});

export const check = style({ display: 'flex', color: theme.color.accent.text });

/** The table keeps its columns on a phone, and scrolls sideways there, by keyboard too. */
export const scroll = style({
  overflowX: 'auto',
  outline: 'none',
  selectors: {
    '&:focus-visible': {
      outline: `${theme.focus.width} solid ${theme.color.accent.base}`,
      outlineOffset: `calc(-1 * ${theme.focus.width})`,
    },
  },
});

export const table = style({ minWidth: '560px' });

/** A test's id and its reading stay on one line. */
export const nowrap = style({ whiteSpace: 'nowrap' });

/** A test's T-number, to its issue. */
export const link = style([
  focusRing,
  { color: theme.color.accent.text, textUnderlineOffset: '3px', borderRadius: theme.radius.sm },
]);
