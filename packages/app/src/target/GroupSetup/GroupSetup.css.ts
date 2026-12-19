import { globalStyle, style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';
import { box } from '@/ui/NumberField/NumberField.css';

export const setup = style({ display: 'flex', flexDirection: 'column', gap: theme.space[3] });

/** As tall as the map it stands in for. */
export const noMap = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  boxSizing: 'border-box',
  aspectRatio: '318 / 170',
  margin: 0,
  border: `1px dashed ${theme.color.line.strong}`,
  borderRadius: theme.radius.md,
  color: theme.color.text.muted,
  fontSize: theme.size.md,
});

export const pair = style({
  display: 'grid',
  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  alignItems: 'start',
  gap: theme.space[3],
});

// Each field as wide as its half, its unit at the end.
globalStyle(`${pair} ${box}`, { width: '100%' });
globalStyle(`${pair} ${box} > input`, { flex: 1 });
