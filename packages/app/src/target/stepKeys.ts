import type { KeyboardEvent } from 'react';

const SIBLING = { ArrowRight: 'nextElementSibling', ArrowLeft: 'previousElementSibling' } as const;

/** Where focus lands in a column: what is chosen in it, or else the first thing that takes it. */
const CHOSEN = '[aria-checked="true"], input:checked, [aria-selected="true"]';
const FOCUSABLE = 'input:not([disabled]), button:not([disabled]), [tabindex="0"]';

const isTyping = (target: EventTarget) =>
  target instanceof HTMLInputElement && target.type !== 'radio' && target.value !== '';

/** The left or right arrow alone, where it isn't moving a search's caret. */
const isColumnKey = (
  event: KeyboardEvent<HTMLElement>,
): event is KeyboardEvent<HTMLElement> & { key: keyof typeof SIBLING } =>
  (event.key === 'ArrowRight' || event.key === 'ArrowLeft') &&
  !(event.altKey || event.ctrlKey || event.metaKey) &&
  !isTyping(event.target);

/**
 * Moves focus to the column beside by the left and right arrows, before the column's own controls
 * see them: React Aria's lists stop a key's propagation. Not while typing in a search.
 */
export const moveBetweenColumns = (event: KeyboardEvent<HTMLElement>) => {
  if (!isColumnKey(event)) return;
  const column = event.currentTarget[SIBLING[event.key]];
  if (column === null) return;
  const target =
    column.querySelector<HTMLElement>(CHOSEN) ?? column.querySelector<HTMLElement>(FOCUSABLE);
  if (target === null) return;
  event.preventDefault();
  event.stopPropagation();
  target.focus();
};
