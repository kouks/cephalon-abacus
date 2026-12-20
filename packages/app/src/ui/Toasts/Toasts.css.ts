import { style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { focusRing } from '../Control.css';
import { footRoom } from '../FootRoom.css';

export const region = style([
  focusRing,
  {
    position: 'fixed',
    right: theme.space[4],
    // Over the tutorial's bar, not on it.
    bottom: `calc(${theme.space[4]} + ${footRoom})`,
    left: theme.space[4],
    zIndex: 200,
    display: 'flex',
    flexDirection: 'column-reverse',
    alignItems: 'flex-end',
    gap: theme.space[2],
    pointerEvents: 'none',
    borderRadius: theme.radius.lg,
  },
]);

const toast = style([
  focusRing,
  {
    display: 'flex',
    alignItems: 'flex-start',
    gap: theme.space[2],
    width: '360px',
    maxWidth: '100%',
    boxSizing: 'border-box',
    padding: `${theme.space[3]} ${theme.space[2]} ${theme.space[3]} ${theme.space[4]}`,
    border: `1px solid ${theme.color.line.strong}`,
    borderLeftWidth: '4px',
    borderRadius: theme.radius.lg,
    background: theme.color.surface.raised,
    boxShadow: `0 8px 24px ${theme.color.overlay.shadow}`,
    pointerEvents: 'auto',
  },
]);

/** The edge's colour, beside a title that says what happened, so colour isn't the only sign. */
export const tones = styleVariants({
  neutral: [toast, { borderLeftColor: theme.color.line.control }],
  success: [toast, { borderLeftColor: theme.color.feedback.success }],
  error: [toast, { borderLeftColor: theme.color.feedback.danger }],
});

export const content = style({ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1 });

export const title = style({ fontWeight: theme.weight.semibold });

export const description = style({ color: theme.color.text.secondary, fontSize: theme.size.md });
