const TZ = 'America/Argentina/Tucuman';

/** Fecha de hoy en Tucumán como AAAA-MM-DD (toISOString usa UTC y a las 21 h ya da el día siguiente). */
export const todayISO = (now = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(now);

/** "2026-12-29 14:05" en hora de Tucumán. */
export const nowStamp = (now = new Date()) =>
  `${todayISO(now)} ${new Intl.DateTimeFormat('es-AR', {
    timeZone: TZ,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(now)}`;

/** Las fechas guardadas ("2026-09-02" o "2026-09-02 14:05") en formato legible. */
export function formatDate(value?: string): string {
  const m = value?.match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}:\d{2}))?/);
  if (!m) return value ?? '';
  const [, y, mo, d, time] = m;
  const date = new Date(Number(y), Number(mo) - 1, Number(d));
  const sameYear = date.getFullYear() === new Date().getFullYear();
  const text = new Intl.DateTimeFormat('es-AR', {
    day: 'numeric',
    month: 'long',
    ...(sameYear ? {} : { year: 'numeric' }),
  }).format(date);
  return time ? `${text}, ${time}` : text;
}

/** Momento de creación: usa createdAt o la marca de tiempo que ya traen los id ("ann-1756…"). */
export const createdMs = (item: { id: string; createdAt?: number }) =>
  item.createdAt ?? Number(item.id.match(/(\d{13})/)?.[1] ?? 0);

export function relativeTime(ms: number): string {
  if (!ms) return '';
  const min = Math.round((Date.now() - ms) / 60000);
  if (min < 1) return 'Recién';
  if (min < 60) return `Hace ${min} min`;
  if (min < 60 * 24) return `Hace ${Math.round(min / 60)} h`;
  const days = Math.round(min / 1440);
  if (days < 7) return days === 1 ? 'Ayer' : `Hace ${days} días`;
  return formatDate(todayISO(new Date(ms)));
}
