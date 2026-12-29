// Avisos del navegador. Funcionan mientras el portal esté abierto, aunque sea en segundo plano.
// Para que lleguen con el portal cerrado hace falta un servidor que los envíe (Firebase Cloud Messaging).

export type NoticePermission = NotificationPermission | 'unsupported';

export const noticePermission = (): NoticePermission =>
  'Notification' in window && 'serviceWorker' in navigator ? Notification.permission : 'unsupported';

export const askNoticePermission = async (): Promise<NoticePermission> =>
  noticePermission() === 'unsupported' ? 'unsupported' : Notification.requestPermission();

export function registerServiceWorker() {
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}

export async function showNotice(title: string, body: string, url: string, tag: string) {
  if (noticePermission() !== 'granted') return;
  const registration = await navigator.serviceWorker.getRegistration();
  await registration?.showNotification(title, {
    body,
    tag,
    icon: '/favicon.svg',
    data: { url },
  });
}
