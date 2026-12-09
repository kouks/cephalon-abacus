import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const notices = style({ display: 'flex', flexDirection: 'column', gap: theme.space[4] });

export const heading = style({
  margin: `0 0 ${theme.space[2]}`,
  color: theme.color.text.muted,
  fontSize: theme.size.md,
  fontWeight: theme.weight.medium,
});

export const list = style({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
  margin: 0,
  padding: 0,
});

/** A mark before each: a warning's is amber, beside its heading, so colour isn't the only sign. */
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

export const problem = style({ '::before': { background: theme.color.feedback.warning } });

export const code = style({
  marginLeft: theme.space[2],
  color: theme.color.text.muted,
  fontSize: theme.size.sm,
});

export const none = style({ margin: 0, color: theme.color.text.muted });
