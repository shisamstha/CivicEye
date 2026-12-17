import { Alert, Platform } from 'react-native';

/**
 * Cross-platform alert that works reliably on iOS, Android, and Web.
 */
export function showAlert(title: string, message?: string): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}

/**
 * Cross-platform confirmation dialog that works on iOS, Android, and Web.
 */
export function confirmAlert(
  title: string,
  message: string,
  confirmText: string,
  onConfirm: () => void | Promise<void>,
): void {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (window.confirm(`${title}\n\n${message}`)) {
      void onConfirm();
    }
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: confirmText, style: 'destructive', onPress: () => void onConfirm() },
  ]);
}
