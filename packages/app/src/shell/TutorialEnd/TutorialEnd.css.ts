import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { subhead } from '@/ui/Band.css';
import { PHONE } from '@/ui/Dialog/Dialog.css';

const PAD = `${theme.space[2]} ${theme.space[4]}`;

/** On a phone, room for "None in 20 s" twice on a line. */
const NARROW = { [PHONE]: { paddingInline: theme.space[3] } };

const RULE = `1px solid ${theme.color.line.default}`;

export const table = style({
  width: '100%',
  border: RULE,
  borderRadius: theme.radius.lg,
  borderSpacing: 0,
  fontVariantNumeric: 'tabular-nums',
  overflow: 'hidden',
});

export const head = style([
  subhead,
  {
    padding: PAD,
    background: theme.color.surface.raised,
    textAlign: 'right',
    '@media': NARROW,
  },
]);

export const cell = style({
  padding: PAD,
  borderTop: RULE,
  color: theme.color.text.secondary,
  textAlign: 'right',
  whiteSpace: 'nowrap',
  '@media': NARROW,
});

export const name = style([
  cell,
  { fontWeight: theme.weight.regular, textAlign: 'left', whiteSpace: 'normal' },
]);

export const yours = style([
  cell,
  {
    color: theme.color.accent.text,
    fontFamily: theme.font.display,
    fontSize: theme.size.lg,
    fontWeight: theme.weight.bold,
  },
]);

export const parts = style({
  display: 'flex',
  flexWrap: 'wrap',
  gap: `${theme.space[2]} ${theme.space[5]}`,
  margin: `${theme.space[5]} 0 0`,
  padding: 0,
  color: theme.color.text.secondary,
  listStyle: 'none',
});

export const part = style({ display: 'flex', alignItems: 'center', gap: theme.space[1] });

export const tick = style({ display: 'flex', color: theme.color.feedback.success });

export const nextHead = style({ margin: `${theme.space[6]} 0 ${theme.space[2]}` });

export const next = style({ display: 'flex', flexDirection: 'column', gap: theme.space[2] });

globalStyle(`${next} > button`, { justifyContent: 'flex-start' });

export const note = style({ color: theme.color.text.muted, fontSize: theme.size.md });
