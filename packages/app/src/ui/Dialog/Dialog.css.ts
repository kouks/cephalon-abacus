import { keyframes, style, styleVariants } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { MOTION, TOUCH } from '../Control.css';
import { footRoom } from '../FootRoom.css';

export const PHONE = 'screen and (max-width: 40rem)';

const fade = keyframes({ from: { opacity: 0 } });

const rise = keyframes({ from: { opacity: 0, transform: 'translateY(8px) scale(0.98)' } });

export const overlay = style({
  position: 'fixed',
  inset: 0,
  zIndex: 100,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: theme.space[6],
  // Clear of the tutorial's bar, which stays on top of it.
  paddingBottom: `calc(${theme.space[6]} + ${footRoom})`,
  background: theme.color.overlay.scrim,
  '@media': {
    [MOTION]: {
      selectors: {
        '&[data-entering]': { animation: `${fade} ${theme.motion.fast} ease-out` },
        '&[data-exiting]': { animation: `${fade} ${theme.motion.fast} ease-in reverse` },
      },
    },
    [TOUCH]: {
      padding: theme.space[2],
      paddingBottom: `calc(${theme.space[2]} + ${footRoom})`,
    },
  },
});

const modal = style({
  display: 'flex',
  maxWidth: '100%',
  maxHeight: '100%',
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.panel,
  boxShadow: `0 16px 48px ${theme.color.overlay.shadow}`,
  overflow: 'hidden',
  '@media': {
    [MOTION]: {
      selectors: {
        '&[data-entering]': { animation: `${rise} ${theme.motion.slow} ${theme.motion.ease}` },
      },
    },
  },
});

/**
 * A form fits the medium; two columns of fields, the wide (the Melee dialog's); a table and its
 * filters, the large; the target dialog's columns, the widest.
 */
export const modals = styleVariants({
  md: [modal, { width: '560px' }],
  wide: [modal, { width: '760px' }],
  lg: [modal, { width: '1080px', height: '760px' }],
  xl: [modal, { width: '1440px', height: '820px' }],
});

export const dialog = style({
  display: 'flex',
  flexDirection: 'column',
  flex: 1,
  minWidth: 0,
  outline: 'none',
});

/** On a phone, what doesn't fit beside the title goes under it: the arcane dialog's search. */
export const header = style({
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[3],
  padding: `${theme.space[3]} ${theme.space[3]} ${theme.space[3]} ${theme.space[5]}`,
  borderBottom: `1px solid ${theme.color.line.default}`,
  '@media': { [PHONE]: { flexWrap: 'wrap' } },
});

export const title = style({
  flex: 1,
  margin: 0,
  fontFamily: theme.font.display,
  fontSize: theme.size.lg,
  fontWeight: theme.weight.semibold,
});

/** A title with a detail beside it, which takes the room between it and the buttons. */
export const named = style([title, { flex: 'none' }]);

export const detail = style({
  flex: 1,
  minWidth: 0,
  margin: 0,
  color: theme.color.text.secondary,
});

export const body = style({ flex: 1, overflow: 'auto', padding: theme.space[5] });

export const flush = style([body, { padding: 0 }]);

export const footer = style({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'flex-end',
  gap: theme.space[2],
  padding: `${theme.space[3]} ${theme.space[5]}`,
  borderTop: `1px solid ${theme.color.line.default}`,
});

export const footNote = style({ flex: '1 1 12rem', minWidth: 0 });
