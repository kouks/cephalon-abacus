import { style } from '@vanilla-extract/css';

/** As tall as the text it sits in, on its line, as the game sets it. */
export const icon = style({
  width: '1.25em',
  height: '1.25em',
  flex: 'none',
  verticalAlign: '-0.3em',
  marginInlineEnd: '0.15em',
});
