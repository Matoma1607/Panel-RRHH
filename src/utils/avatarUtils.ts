/** Avatar con las iniciales de la persona, generado en el momento. */
function initialsAvatar(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = ((words[0]?.[0] ?? 'S') + (words.length > 1 ? words[words.length - 1][0] : ''))
    .toUpperCase()
    .replace(/[^A-ZÁÉÍÓÚÑÜ]/g, 'S');
  const palette = ['#1c3d34', '#3f5f55', '#7d6226', '#9a4a1f', '#35506b'];
  const color = palette[[...name].reduce((sum, ch) => sum + ch.charCodeAt(0), 0) % palette.length];
  return `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="${color}"/><text x="40" y="42" fill="#fff" font-family="Figtree Variable,system-ui,sans-serif" font-size="30" font-weight="600" text-anchor="middle" dominant-baseline="middle">${initials}</text></svg>`
  )}`;
}

/** Imágenes genéricas de versiones anteriores, que se reemplazan por las iniciales. */
const isPlaceholder = (url: string) =>
  url.startsWith('data:image/svg+xml') ||
  /unsplash\.com|images\.pexels\.com|dicebear\.com|perfil-de-avatar-hombre|depositphotos/.test(url);

export function resolveCelebrationAvatar(name: string, currentAvatar?: string): string {
  return !currentAvatar || isPlaceholder(currentAvatar) ? initialsAvatar(name) : currentAvatar;
}
