import type { Sight, Step } from './step';

/** A control marked for the tutorial, where it is: `data-tutorial="mods"`. */
export const marked = (mark: string) => `[data-tutorial="${mark}"]`;

/** What a dialog hides while it is open: everything outside it. */
const HIDDEN = '[inert], [aria-hidden="true"]';

const FOCUSABLE =
  'a[href], button:enabled, input:enabled, [tabindex]:not([tabindex="-1"], :disabled)';

/** Tells when what the steps look for may have come, gone or been hidden by a dialog. */
export const watchPage = (onChange: () => void) => {
  const observer = new MutationObserver(onChange);
  observer.observe(document.body, {
    childList: true,
    subtree: true,
    attributeFilter: ['data-tutorial', 'aria-expanded', 'aria-hidden', 'inert'],
  });
  return () => {
    observer.disconnect();
  };
};

export const isOnPage = (selector: string) => document.querySelector(selector) !== null;

export const isHidden = (element: Element) => element.closest(HIDDEN) !== null;

/** The control a step means now: the innermost one on the page. */
export const targetOf = ({ ring }: Step) =>
  ring.flatMap((selector) => document.querySelector<HTMLElement>(selector) ?? [])[0];

/**
 * Presses the first of these the page has, as the player would: what it opens, opens, and gives the
 * focus back to it as it closes.
 */
export const press = (marks: readonly string[]) => {
  const [button] = marks.flatMap(
    (mark) => document.querySelector<HTMLButtonElement>(marked(mark)) ?? [],
  );
  button?.focus();
  button?.click();
};

/** What has been there and isn't now is gone, until it comes back. */
export const sightAfter = (was: Sight, isThere: boolean): Sight => {
  if (isThere) return 'there';
  return was === 'unseen' ? 'unseen' : 'gone';
};

/** To the middle of the screen. */
const scrollTo = (element: HTMLElement) => {
  let from: number;
  // Until it moves no more: what is in a band stuck to the top moves with the page at first.
  do {
    from = window.scrollY;
    element.scrollIntoView({ block: 'center' });
  } while (window.scrollY !== from);
};

/** The first thing to press in it, or itself where it is only there to read. */
const focusableIn = (element: HTMLElement) => {
  const control = element.matches(FOCUSABLE) ? element : element.querySelector(FOCUSABLE);
  if (control instanceof HTMLElement) return control;
  element.tabIndex = -1;
  return element;
};

/** Scrolls to it, or to its first control where it is as tall as the screen, and focuses that. */
export const showMe = (element: HTMLElement) => {
  const control = focusableIn(element);
  scrollTo(element.offsetHeight > window.innerHeight / 2 ? control : element);
  control.focus({ preventScroll: true });
};
