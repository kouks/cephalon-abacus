import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

export const header = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: `${theme.space[2]} ${theme.space[6]}`,
  minHeight: '72px',
});

export const brand = style([
  focusRing,
  {
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    minHeight: theme.control.lg,
    borderRadius: theme.radius.sm,
    textDecoration: 'none',
  },
]);

export const mark = style({ flex: 'none', display: 'block' });

const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const rod = style({ ...line, stroke: theme.color.line.control, strokeWidth: 3 });

export const frame = style({ ...line, stroke: theme.color.text.primary, strokeWidth: 7 });

export const bead = style({ fill: theme.color.accent.base });

export const name = style({
  fontFamily: theme.font.display,
  fontWeight: theme.weight.semibold,
  fontSize: '20px',
  lineHeight: theme.leading.tight,
  letterSpacing: '.01em',
  whiteSpace: 'nowrap',
  color: theme.color.text.primary,
});

export const first = style({ color: theme.color.text.muted });

export const version = style({ fontSize: '1rem', color: theme.color.text.muted });
