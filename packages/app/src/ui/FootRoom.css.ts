import { createVar, globalStyle } from '@vanilla-extract/css';

/** How much of the screen's foot the tutorial's bar covers, as it measures itself: none without it. */
export const footRoom = createVar();

// What is scrolled to or focused stops above the bar, not under it.
globalStyle(':root', { vars: { [footRoom]: '0px' }, scrollPaddingBottom: footRoom });
