import { MOTION } from '@/ui/Control.css';

import { marked } from './page';

/** A stretch of the screen that shows a control, by the edges it is to be between. */
type Room = { readonly top: number; readonly bottom: number };

/** Clear of the room's edges, so that the ring and most of its glow are in it too. */
const SPARE = 24;

const FOCUSABLE =
  'a[href], button:enabled, input:enabled, [tabindex]:not([tabindex="-1"], :disabled)';

const px = (length: string) => Number.parseFloat(length) || 0;

/** The band over the build, where it sticks to the top of the page: not on a narrow screen. */
const stuckBand = () => {
  const band = document.querySelector<HTMLElement>(marked('band'));
  return band !== null && getComputedStyle(band).position === 'sticky' ? band : undefined;
};

/** The screen under the stuck band and above the tutorial's bar. */
const screenRoom = (bandFoot: number): Room => ({
  top: bandFoot + SPARE,
  bottom:
    window.innerHeight - px(getComputedStyle(document.documentElement).scrollPaddingBottom) - SPARE,
});

/** Each box that scrolls it: a dialog's body, a table's. */
const scrollersOf = (element: HTMLElement) => {
  const rooms: Room[] = [];
  for (let box = element.parentElement; box !== null; box = box.parentElement) {
    if (box.scrollHeight <= box.clientHeight) continue;
    if (!/auto|scroll/.test(getComputedStyle(box).overflowY)) continue;
    const { top, bottom } = box.getBoundingClientRect();
    rooms.push({ top: top + SPARE, bottom: bottom - SPARE });
  }
  return rooms;
};

/** Smooth where motion is welcome. jsdom has no matchMedia. */
const behaviorNow = () =>
  typeof window.matchMedia === 'function' && window.matchMedia(MOTION).matches ? 'smooth' : 'auto';

/** To the middle of its room, or where it is taller, its top to the room's; nowhere if it's inside. */
const scrollInto = (element: HTMLElement, rooms: readonly Room[], bandFoot: number) => {
  const { top, bottom } = element.getBoundingClientRect();
  if (rooms.every((room) => top >= room.top && bottom <= room.bottom)) return;
  const isTaller = rooms.some((room) => bottom - top > room.bottom - room.top);
  // The scroll reads it as it starts: it needn't stay.
  element.style.scrollMarginBlock = `${String(bandFoot + SPARE)}px ${String(SPARE)}px`;
  element.scrollIntoView({ block: isTaller ? 'start' : 'center', behavior: behaviorNow() });
  element.style.scrollMarginBlock = '';
};

/**
 * Scrolls a control into view, clear of the band and the bar, unless it is there already. What the
 * band holds is there while it sticks, but for the target, which only the page's top shows.
 */
export const bringIntoView = (element: HTMLElement) => {
  const band = stuckBand();
  if (band?.contains(element) === true) {
    if (element.getBoundingClientRect().top < 0)
      window.scrollTo({ top: 0, behavior: behaviorNow() });
    return;
  }
  const scrollers = scrollersOf(element);
  // Nothing of the page is over a dialog, which keeps clear of the bar.
  if (element.closest('[role="dialog"]') !== null) {
    scrollInto(element, scrollers, 0);
    return;
  }
  const bandFoot = band === undefined ? 0 : band.offsetHeight + px(getComputedStyle(band).top);
  scrollInto(element, [...scrollers, screenRoom(bandFoot)], bandFoot);
};

/** The first thing to press in it, or itself where it is only there to read. */
const focusableIn = (element: HTMLElement) => {
  const control = element.matches(FOCUSABLE) ? element : element.querySelector(FOCUSABLE);
  if (control instanceof HTMLElement) return control;
  element.tabIndex = -1;
  return element;
};

/** Brings it into view, and focuses it, or the first thing to press in it. */
export const showMe = (element: HTMLElement) => {
  bringIntoView(element);
  focusableIn(element).focus({ preventScroll: true });
};
