// Pasipot logo mark: a passport-photo frame (crop marks, head and shoulders) with a check badge.
// Source of truth for favicon.svg and the inline header/footer logos; PNG icons are rendered from it
// by scripts/brand/render-icons.py.
export function mark({ id = 'pm', tile = '#12304a', badge = '#6d4dff', rx = 15, scale = 1, size } = {}) {
  const s = scale, o = 32 * (1 - s); // shrink the artwork towards the centre (for maskable icons)
  const art = `<g clip-path="url(#${id})"><g transform="translate(${o} ${o}) scale(${s})">
<g fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" opacity=".6"><path d="M11 20v-6.5a2.5 2.5 0 0 1 2.5-2.5H20"/><path d="M44 11h6.5a2.5 2.5 0 0 1 2.5 2.5V20"/></g>
<ellipse cx="32" cy="27" rx="9.6" ry="11.6" fill="#fff"/>
<path d="M12.5 64c0-11 8.5-17.5 19.5-17.5S51.5 53 51.5 64v40h-39z" fill="#fff"/>
<circle cx="48" cy="48" r="12.5" fill="${badge}" stroke="${tile}" stroke-width="4"/>
<path d="M42.6 48.2l3.7 3.7 7.2-7.4" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
</g></g>`;
  const dims = size ? ` width="${size}" height="${size}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"${dims}><defs><clipPath id="${id}"><rect width="64" height="64" rx="${rx}"/></clipPath></defs><rect width="64" height="64" rx="${rx}" fill="${tile}"/>${art}</svg>`;
}
