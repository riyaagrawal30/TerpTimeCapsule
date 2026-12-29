// "Are you sure?" questions and short messages that work on phones and in the browser.
// Owner: Theeksha. Anyone can use these. React Native's Alert does nothing on the web, so use
// these instead of Alert.alert.

import { Alert, Platform } from 'react-native';

type ConfirmOptions = {
  title: string;
  message?: string;
  /** The button that goes ahead, for example "Delete". */
  confirmLabel: string;
  /** Shows the button in red on iPhone, for actions that can't be undone. */
  destructive?: boolean;
};

/** Asks a yes/no question. Resolves true if the person chose to go ahead. */
export function confirmAction({ title, message, confirmLabel, destructive }: ConfirmOptions): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(message ? `${title}\n\n${message}` : title));
  }
  return new Promise((resolve) => {
    Alert.alert(
      title,
      message,
      [
        { text: 'Cancel', style: 'cancel', onPress: () => resolve(false) },
        { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    );
  });
}

/** Shows a short message with an OK button. */
export function showMessage(title: string, message?: string): void {
  if (Platform.OS === 'web') {
    window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}
