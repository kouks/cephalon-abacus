import type { Sight, Step } from './step';

/** A control marked for the tutorial, where it is: `data-tutorial="mods"`. */
export const marked = (mark: string) => `[data-tutorial="${mark}"]`;

/** What a dialog hides while it is open: everything outside it. */
const HIDDEN = '[inert], [aria-hidden="true"]';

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
