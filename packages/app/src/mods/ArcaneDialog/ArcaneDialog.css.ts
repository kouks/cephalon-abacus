import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { subhead } from '@/ui/Band.css';
import { focusRing } from '@/ui/Control.css';
import { PHONE } from '@/ui/Dialog/Dialog.css';

/** In the header beside the title; on a phone, a row of its own under it. */
export const search = style({
  width: '280px',
  '@media': { [PHONE]: { order: 1, width: '100%', paddingRight: theme.space[2] } },
});

// Past a field's usual cap, on a phone.
globalStyle(`${search} > *`, { maxWidth: 'none' });

/** The arcane that is on, apart from those it can be swapped for. */
export const inSlot = style({ marginBottom: theme.space[5] });

export const slotHead = style([subhead, { marginBottom: theme.space[2] }]);

export const slot = style({
  display: 'flex',
  alignItems: 'center',
  gap: theme.space[3],
  padding: theme.space[3],
  border: `1px solid ${theme.color.line.strong}`,
  borderRadius: theme.radius.lg,
  background: theme.color.surface.ground,
});

export const list = style({ outline: 'none' });

/** Two columns, each two rows side by side as tall as the taller; one column on a phone. */
export const group = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  gap: `${theme.space[1]} ${theme.space[4]}`,
  // The rows' own padding hangs out into the dialog's, so their hexagons line up with the heads.
  margin: `0 calc(-1 * ${theme.space[3]})`,
  selectors: { '& + &': { marginTop: theme.space[5] } },
  '@media': { [PHONE]: { gridTemplateColumns: 'minmax(0, 1fr)' } },
});

export const head = style([
  subhead,
  {
    gridColumn: '1 / -1',
    display: 'flex',
    alignItems: 'center',
    gap: theme.space[2],
    padding: `0 ${theme.space[3]} ${theme.space[1]}`,
  },
]);

export const row = style([
  focusRing,
  {
    display: 'flex',
    padding: `${theme.space[2]} ${theme.space[3]}`,
    borderRadius: theme.radius.lg,
    cursor: 'pointer',
    selectors: { '&[data-hovered], &[data-focused]': { background: theme.color.surface.hover } },
  },
]);
