/**
 * Notification transport (Phase 5 prep).
 *
 * Rule-based notification *content* lives in the domain layer. This module is
 * the delivery boundary: in-app today, Web Notifications where permitted, and
 * push via a service worker later.
 */
export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof Notification === 'undefined') return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  try {
    const result = await Notification.requestPermission();
    return result === 'granted';
  } catch {
    return false;
  }
}

export function showBrowserNotification(title: string, body: string): void {
  if (
    typeof Notification === 'undefined' ||
    Notification.permission !== 'granted'
  )
    return;
  try {
    new Notification(title, {
      body,
      icon: '/icons/icon-192.png',
      silent: true,
    });
  } catch {
    /* ignore — notifications are best-effort */
  }
}
