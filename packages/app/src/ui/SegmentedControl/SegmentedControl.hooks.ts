import { type FocusEvent, type PointerEvent, useId, useRef } from 'react';
import type { Key } from 'react-aria-components';

import type { SegmentedControlProps } from './SegmentedControl';
import * as styles from './SegmentedControl.css';

const groupClassOf = ({ orientation, variant, isFlush }: SegmentedControlProps) => {
  if (variant === 'cards') return isFlush === true ? styles.flushCards : styles.cards;
  return orientation === 'vertical' ? styles.column : styles.group;
};

/** A button pressed while focus was outside the control, and where each box around it was scrolled. */
type Press = {
  readonly button: HTMLButtonElement;
  readonly scrolls: readonly (readonly [Element, number, number])[];
};

const scrollsAround = (from: Element) => {
  const scrolls: [Element, number, number][] = [];
  for (let box: Element | null = from; box !== null; box = box.parentElement) {
    scrolls.push([box, box.scrollLeft, box.scrollTop]);
  }
  return scrolls;
};

/**
 * React Aria's toolbar, under ToggleButtonGroup, gives focus back to the button that had it last
 * when focus comes in from outside, and focusing that scrolls it into view: pressed after the row
 * was scrolled, the cards jumped under the pointer and the press missed (ABA-419). Once that is
 * done, the button pressed takes focus again and every box is scrolled back.
 */
const usePressKept = () => {
  const press = useRef<Press | undefined>(undefined);
  return {
    onPointerDownCapture: (event: PointerEvent<HTMLElement>) => {
      const button = event.target instanceof Element ? event.target.closest('button') : null;
      const isOutside = !event.currentTarget.contains(document.activeElement);
      press.current =
        button !== null && isOutside
          ? { button, scrolls: scrollsAround(event.currentTarget) }
          : undefined;
    },
    onFocus: (event: FocusEvent<HTMLElement>) => {
      const kept = press.current;
      if (event.target !== kept?.button) return;
      press.current = undefined;
      if (document.activeElement === kept.button) return;
      for (const [box, left, top] of kept.scrolls) {
        box.scrollLeft = left;
        box.scrollTop = top;
      }
      kept.button.focus({ preventScroll: true });
    },
  };
};

/** One segment is chosen, or none where it clears; a disabled control names its reason beside it. */
export const useSegmentedControl = (props: SegmentedControlProps) => {
  const {
    label,
    value,
    onChange,
    onClear,
    disabledReason,
    orientation = 'horizontal',
    variant = 'segments',
  } = props;
  const reasonId = useId();
  const handleSelectionChange = (keys: Set<Key>) => {
    const [first] = keys;
    if (first === undefined) onClear?.();
    else onChange(String(first));
  };
  const isDisabled = disabledReason !== undefined;
  const pressKept = usePressKept();
  return {
    pressKept,
    group: {
      'aria-label': label,
      selectionMode: 'single',
      disallowEmptySelection: onClear === undefined,
      selectedKeys: value === undefined ? [] : [value],
      onSelectionChange: handleSelectionChange,
      orientation,
      ...(isDisabled && { isDisabled, 'aria-describedby': reasonId }),
    } as const,
    groupClass: groupClassOf(props),
    isCards: variant === 'cards',
    isVertical: orientation === 'vertical',
    reason: disabledReason,
    reasonId,
  };
};
