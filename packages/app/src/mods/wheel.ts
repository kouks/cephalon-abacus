/** What a sideways scroll box has: where it is, and how far it goes. */
type Box = {
  readonly scrollLeft: number;
  readonly scrollWidth: number;
  readonly clientWidth: number;
};

type Wheel = { readonly deltaX: number; readonly deltaY: number; readonly deltaMode: number };

/** A line of a wheel that scrolls by lines (Firefox's `deltaMode` 1), in pixels. */
const LINE = 16;

/**
 * Where a vertical wheel takes a sideways scroll box, down going right; none where the wheel is
 * sideways already, or the box is at the end it goes toward, so the page scrolls instead.
 */
export const wheeledLeft = (box: Box, wheel: Wheel): number | undefined => {
  if (Math.abs(wheel.deltaY) <= Math.abs(wheel.deltaX)) return undefined;
  const delta = wheel.deltaMode === 1 ? wheel.deltaY * LINE : wheel.deltaY;
  const end = box.scrollWidth - box.clientWidth;
  if ((delta < 0 && box.scrollLeft <= 0) || (delta > 0 && box.scrollLeft >= end - 1)) {
    return undefined;
  }
  return Math.min(end, Math.max(0, box.scrollLeft + delta));
};
