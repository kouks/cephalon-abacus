import { globalStyle } from '@vanilla-extract/css';

import { theme } from './Theme.css';

globalStyle('body', {
  margin: 0,
  background: theme.color.surface.ground,
  color: theme.color.text.primary,
  fontFamily: theme.font.body,
  fontSize: theme.size.base,
  lineHeight: theme.leading.normal,
  fontVariantNumeric: 'tabular-nums',
});

globalStyle('::selection', { background: theme.color.accent.base, color: theme.color.accent.on });

globalStyle('a', { color: theme.color.accent.text, textUnderlineOffset: '3px' });
globalStyle('a:hover', { color: theme.color.accent.hover });
