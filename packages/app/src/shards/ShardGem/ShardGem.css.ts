import { style } from '@vanilla-extract/css';

/** As tall as a Tauforged gem, so a row's labels line up whichever it has. */
export const box = style({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  flex: 'none',
  width: '16px',
  height: '28px',
});
