import { createVar, fallbackVar, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

import { frame } from '../PlotFrame/PlotFrame.css';

export const area = style({ position: 'relative', display: 'flex', flexDirection: 'column' });

/**
 * The rows' columns over them, so the cursor moves across the plot column alone. A view pads its
 * rows at the sides, this area among them, so the overlay takes that padding to keep the columns.
 */
export const overlay = style([
  frame,
  { position: 'absolute', inset: 0, paddingInline: 'inherit', pointerEvents: 'none' },
]);

export const plot = style({ position: 'relative', gridColumn: 2 });

export const slider = style({ position: 'absolute', inset: 0 });

/** React Aria makes the track relative, so it takes the rows' height. */
export const track = style({ height: '100%' });

/** The cursor: a line from top to bottom, ringed while the keyboard has it. */
export const thumb = style([
  focusRing,
  { top: 0, bottom: 0, width: '1px', background: theme.color.text.primary },
]);

/** No cursor while neither the pointer nor the keyboard is on the rows. */
export const hidden = style([thumb, { opacity: 0 }]);

/** Where the tooltip sits, beside the cursor toward the plot's middle. */
export const tipLeft = createVar();
export const tipRight = createVar();

export const tip = style({
  position: 'absolute',
  top: theme.space[2],
  left: fallbackVar(tipLeft, 'auto'),
  right: fallbackVar(tipRight, 'auto'),
  zIndex: 2,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.space[2],
  minWidth: '14rem',
  padding: `${theme.space[2]} ${theme.space[3]}`,
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.md,
  background: theme.color.surface.raised,
  boxShadow: `0 4px 16px ${theme.color.overlay.shadow}`,
  color: theme.color.text.primary,
  fontSize: theme.size.sm,
});

/** A group's rows, a rule over each but the first. */
export const section = style({
  display: 'flex',
  flexDirection: 'column',
  gap: '2px',
  margin: 0,
  selectors: {
    '& + &': { paddingTop: theme.space[2], borderTop: `1px solid ${theme.color.line.subtle}` },
  },
});

export const row = style({
  display: 'flex',
  justifyContent: 'space-between',
  gap: theme.space[4],
  fontVariantNumeric: 'tabular-nums',
});

export const swatch = style({
  display: 'inline-block',
  width: theme.space[2],
  height: theme.space[2],
  marginInlineEnd: theme.space[1],
  borderRadius: theme.radius.sm,
});

/** An enemy's role, in the swatch's place. */
export const role = style({
  display: 'inline-block',
  marginInlineEnd: theme.space[1],
  verticalAlign: '-1px',
});
