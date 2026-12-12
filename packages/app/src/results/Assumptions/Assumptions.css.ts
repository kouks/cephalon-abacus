import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

/** Under what is left out, a rule between them. */
export const assumptions = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[3],
  selectors: {
    '* + &': {
      marginTop: theme.space[5],
      paddingTop: theme.space[5],
      borderTop: `1px solid ${theme.color.line.subtle}`,
    },
  },
});

export const heading = style({
  margin: 0,
  color: theme.color.text.muted,
  fontSize: theme.size.md,
  fontWeight: theme.weight.medium,
});

export const lead = style({ margin: 0, color: theme.color.text.muted, fontSize: theme.size.sm });

export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
  margin: 0,
  padding: 0,
});

/** A mark before each: an open one's is amber, and says so, so colour isn't the only sign. */
export const item = style({
  display: 'flex',
  gap: theme.space[2],
  listStyle: 'none',
  color: theme.color.text.secondary,
  '::before': {
    content: '""',
    flex: 'none',
    width: '6px',
    height: '6px',
    marginTop: '8px',
    borderRadius: '50%',
    background: theme.color.line.control,
  },
});

export const open = style({ '::before': { background: theme.color.feedback.warning } });

export const state = style({
  display: 'block',
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});

export const link = style([
  focusRing,
  { color: theme.color.text.secondary, textUnderlineOffset: '3px', borderRadius: theme.radius.sm },
]);
