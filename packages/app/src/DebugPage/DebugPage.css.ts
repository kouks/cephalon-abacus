import { globalStyle, style } from '@vanilla-extract/css';

/** The debug page has no design: only what it takes to touch it, read it and fit a phone. */
export const page = style({});

globalStyle(`${page} button, ${page} [role='option']`, { minHeight: '44px' });
globalStyle(`${page} [role='listbox']`, { maxHeight: '20em', overflow: 'auto' });
globalStyle(`${page} textarea`, { maxWidth: '100%' });
globalStyle(`${page} td, ${page} th`, {
  overflowWrap: 'anywhere',
  paddingInlineEnd: '1em',
  textAlign: 'start',
});
globalStyle(`${page} pre`, { overflowWrap: 'anywhere', whiteSpace: 'pre-wrap' });
