import {
  Button,
  Text,
  UNSTABLE_Toast as Toast,
  UNSTABLE_ToastContent as ToastContent,
  UNSTABLE_ToastRegion as ToastRegion,
} from 'react-aria-components';

import { button } from '../Button/Button.css';
import { Icon } from '../Icon/Icon';
import { toasts } from '../toasts';
import * as styles from './Toasts.css';

/**
 * Where `showToast` messages appear, once per app: a landmark screen readers announce each toast
 * from, and F6 reaches. Each toast has a button to dismiss it.
 */
export const Toasts = () => (
  <ToastRegion queue={toasts} className={styles.region}>
    {({ toast }) => (
      <Toast toast={toast} className={styles.tones[toast.content.tone ?? 'neutral']}>
        <ToastContent className={styles.content}>
          <Text slot="title" className={styles.title}>
            {toast.content.title}
          </Text>
          {toast.content.description !== undefined && (
            <Text slot="description" className={styles.description}>
              {toast.content.description}
            </Text>
          )}
        </ToastContent>
        <Button
          slot="close"
          aria-label="Dismiss"
          className={button({ variant: 'ghost', isIconOnly: true })}
        >
          <Icon name="close" />
        </Button>
      </Toast>
    )}
  </ToastRegion>
);
