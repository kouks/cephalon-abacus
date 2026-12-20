import { style } from '@vanilla-extract/css';

/**
 * Stuck to the foot of the screen, under it in the page, so it never covers the last of it. Over a
 * dialog and its scrim, under the toasts.
 */
export const tutorial = style({ position: 'sticky', bottom: 0, zIndex: 150 });
