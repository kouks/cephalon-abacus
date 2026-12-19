import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { focusRing } from '@/ui/Control.css';

export const lane = style({ position: 'absolute', inset: 0 });

/** The slider's track leaves the pointer to the lane under it. */
export const track = style({ height: '100%', pointerEvents: 'none' });

/** A kill: its mark centred on it, and how many more beside it, clear of the focus ring. */
export const mark = style({
  position: 'absolute',
  top: '50%',
  transform: 'translate(-6px, -50%)',
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
});

export const more = style({
  color: theme.color.text.secondary,
  fontSize: theme.size.xs,
  lineHeight: 1,
});

/** The slider's thumb, around the mark it is on. */
export const thumb = style([
  focusRing,
  { top: '50%', width: '12px', height: '12px', borderRadius: theme.radius.sm },
]);
