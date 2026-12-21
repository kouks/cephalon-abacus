import { must } from '@abacus/data/assert';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { bringIntoView, showMe } from './view';

const scrollIntoView = vi.fn<(options: ScrollIntoViewOptions) => void>();
const scrollTo = vi.fn();

/** The margins a scroll had to keep, as it started. */
const margins: string[] = [];

beforeEach(() => {
  Element.prototype.scrollIntoView = function (this: HTMLElement, options) {
    margins.push(this.style.scrollMarginBlock);
    scrollIntoView(options as ScrollIntoViewOptions);
  };
  vi.stubGlobal('scrollTo', scrollTo);
  vi.stubGlobal('innerHeight', 1000);
  // The tutorial's bar over the foot of the screen.
  document.documentElement.style.scrollPaddingBottom = '100px';
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
  margins.length = 0;
  document.body.replaceChildren();
  document.documentElement.removeAttribute('style');
});

const lay = (selector: string, top: number, height: number) => {
  const element = must(document.querySelector<HTMLElement>(selector), selector);
  element.getBoundingClientRect = () => new DOMRect(0, top, 100, height);
  Object.defineProperties(element, {
    offsetHeight: { value: height },
    clientHeight: { value: height },
  });
  return element;
};

/** The band, stuck with 40px of it past the top of the screen: its foot is at 160px. */
const BAND = `<section data-tutorial="band" style="position: sticky; top: -40px">
  <button id="target"></button><button id="run"></button>
</section>`;

/** A page with the band and a control at a place on it. */
const page = (top: number, height: number, band = BAND) => {
  document.body.innerHTML = `${band}<button id="control"></button>`;
  lay('[data-tutorial="band"]', -40, 200);
  return lay('#control', top, height);
};

/** Between the band and the bar with 24px to spare: 184px to 876px. */
it.each([
  ['at its top', 184, 40],
  ['at its foot', 836, 40],
  ['all of it', 184, 692],
])('leaves what is in the room where it is: %s', (_, top, height) => {
  bringIntoView(page(top, height));
  expect(scrollIntoView).not.toHaveBeenCalled();
});

it.each([
  ['under the band', { top: 150, height: 40 }, 'center'],
  ['too near the band', { top: 183, height: 40 }, 'center'],
  ['under the bar', { top: 950, height: 40 }, 'center'],
  ['too near the bar', { top: 837, height: 40 }, 'center'],
  ['past the foot of the screen', { top: 3000, height: 40 }, 'center'],
  ['taller than the room', { top: 184, height: 693 }, 'start'],
])('scrolls to what is %s', (_, { top, height }, block) => {
  const control = page(top, height);
  bringIntoView(control);
  expect(scrollIntoView.mock.calls).toEqual([[{ block, behavior: 'auto' }]]);
  // The band and the spare over it, the spare alone under it; the root keeps clear of the bar.
  expect(margins).toEqual(['184px 24px']);
  expect(control.style.scrollMarginBlock).toBe('');
});

it('has the room from the top of the screen where the band goes with the page', () => {
  const control = page(24, 40, BAND.replace('sticky', 'static'));
  bringIntoView(control);
  expect(scrollIntoView).not.toHaveBeenCalled();
  lay('#control', 23, 40);
  bringIntoView(control);
  expect(margins).toEqual(['24px']);
});

it('shows what the stuck band holds where it is, but the target at the top of the page', () => {
  page(500, 40);
  bringIntoView(lay('#run', 0, 40));
  expect(scrollTo).not.toHaveBeenCalled();
  bringIntoView(lay('#target', -40, 40));
  expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ top: 0, behavior: 'auto' });
  expect(scrollIntoView).not.toHaveBeenCalled();
});

it('has a dialog’s body for the room inside it, whatever the page has over it', () => {
  document.body.innerHTML = `${BAND}<div role="dialog">
    <div id="body" style="overflow-y: auto"><button id="control"></button></div>
  </div>`;
  const body = lay('#body', 50, 400);
  Object.defineProperty(body, 'scrollHeight', { value: 900 });
  const control = lay('#control', 80, 40);
  bringIntoView(control);
  expect(scrollIntoView).not.toHaveBeenCalled();
  lay('#control', 420, 40);
  bringIntoView(control);
  expect(margins).toEqual(['24px']);
});

it('scrolls smoothly where motion is welcome', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  bringIntoView(page(3000, 40));
  expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center', behavior: 'smooth' });
});

it('shows a control the same way, and focuses it without another scroll', () => {
  const control = page(3000, 40);
  const focus = vi.spyOn(control, 'focus');
  showMe(control);
  expect(scrollIntoView).toHaveBeenCalledOnce();
  expect(focus).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
  expect(document.activeElement).toBe(control);
});
