import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

import { TOUCH } from '../Control.css';

export const root = style({
  display: 'grid',
  gridTemplateColumns: '1fr auto',
  alignItems: 'center',
  columnGap: theme.space[3],
  minWidth: '200px',
  maxWidth: '320px',
});

export const output = style({ color: theme.color.text.primary, fontWeight: theme.weight.medium });

/** The track is a tall target with a thin line drawn across its middle. */
export const track = style({
  gridColumn: '1 / -1',
  position: 'relative',
  height: theme.control.sm,
  cursor: 'pointer',
  '::before': {
    content: '""',
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: '4px',
    marginTop: '-2px',
    borderRadius: '2px',
    background: theme.color.line.control,
  },
  selectors: { '&[data-disabled]': { cursor: 'not-allowed' } },
  '@media': { [TOUCH]: { height: theme.control.lg } },
});

/** React Aria sizes the fill to the track's height, so its line is drawn in its middle too. */
export const fill = style({
  '::before': {
    content: '""',
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: '4px',
    marginTop: '-2px',
    borderRadius: '2px',
    background: theme.color.accent.base,
  },
  selectors: { '&[data-disabled]::before': { background: theme.color.text.muted } },
});

export const thumb = style({
  top: '50%',
  width: '18px',
  height: '18px',
  borderRadius: '50%',
  border: `2px solid ${theme.color.surface.ground}`,
  background: theme.color.text.primary,
  selectors: {
    '&[data-hovered], &[data-dragging]': { background: theme.color.accent.hover },
    '&[data-focus-visible]': {
      outline: `${theme.focus.width} solid ${theme.color.accent.base}`,
      outlineOffset: '1px',
    },
    '&[data-disabled]': { background: theme.color.text.muted },
  },
});

export const notes = style({ gridColumn: '1 / -1' });
