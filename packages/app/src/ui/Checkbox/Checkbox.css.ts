import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { TOUCH } from '../Control.css';

export const root = style({ display: 'flex', flexDirection: 'column', gap: '2px' });

/** The whole row is the target, 44px tall on a phone. */
export const button = style({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.space[2],
  minHeight: theme.control.sm,
  color: theme.color.text.primary,
  cursor: 'pointer',
  selectors: { '&[data-disabled]': { cursor: 'not-allowed', color: theme.color.text.muted } },
  '@media': { [TOUCH]: { minHeight: theme.control.lg } },
});

export const box = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flex: 'none',
  width: '18px',
  height: '18px',
  boxSizing: 'border-box',
  border: `1px solid ${theme.color.line.control}`,
  borderRadius: theme.radius.sm,
  background: theme.color.surface.ground,
  color: theme.color.accent.on,
  selectors: {
    [`${button}[data-hovered] &`]: { borderColor: theme.color.text.muted },
    [`${button}[data-selected] &`]: {
      borderColor: theme.color.accent.base,
      background: theme.color.accent.base,
    },
    [`${button}[data-focus-visible] &`]: {
      outline: `${theme.focus.width} solid ${theme.color.accent.base}`,
      outlineOffset: theme.focus.offset,
    },
    [`${button}[data-invalid] &`]: { borderColor: theme.color.feedback.danger },
    [`${button}[data-disabled] &`]: {
      borderColor: theme.color.line.strong,
      background: theme.color.surface.panel,
      color: theme.color.text.muted,
    },
  },
});

export const lead = style({ color: theme.color.text.muted, fontSize: theme.size.sm });

/** At the row's end; a block, not a flex box, which would drop the spaces around a type's mark. */
export const detail = style({
  display: 'block',
  marginInlineStart: 'auto',
  paddingInlineStart: theme.space[3],
  color: theme.color.text.secondary,
  fontSize: theme.size.md,
  whiteSpace: 'nowrap',
});

/** Notes sit under the label, past the box. */
export const notes = style({ paddingLeft: '26px' });
