import { style } from '@vanilla-extract/css';

import { theme } from '@/theme/Theme.css';

export const strip = style({ display: 'flex', flexDirection: 'column', gap: theme.space[2] });

export const toggles = style({ display: 'flex', flexWrap: 'wrap', gap: theme.space[1] });

const glyph = style({
  position: 'absolute',
  bottom: '2px',
  color: theme.color.text.secondary,
  fontSize: theme.size.sm,
  fontWeight: theme.weight.bold,
  lineHeight: '16px',
  textAlign: 'center',
});

/** An event at a moment: its glyph centred on it. */
export const marker = style([glyph, { transform: 'translateX(-50%)' }]);

/** An event over a stretch: its glyph on a band as long as it. */
export const band = style([glyph, { background: theme.color.surface.selected }]);
