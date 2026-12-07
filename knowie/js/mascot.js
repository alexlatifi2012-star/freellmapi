/* ============================================================
   mascot.js — Knowie, la mascotte (SVG inline, animata in CSS)
   ============================================================ */

export function mascot(size = 64, opts = {}) {
  const { float = false, happy = false, className = '', title = '' } = opts;
  const cls = ['mascot', float ? 'mascot--float' : '', happy ? 'mascot--happy' : '', className]
    .filter(Boolean).join(' ');
  const label = title ? `<title>${title}</title>` : '';
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 128 128" fill="none" role="img" aria-hidden="${title ? 'false' : 'true'}">
  ${label}
  <defs>
    <linearGradient id="kbody" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#a78bfa"/>
      <stop offset="0.55" stop-color="#8b5cf6"/>
      <stop offset="1" stop-color="#7c3aed"/>
    </linearGradient>
    <radialGradient id="kglow" cx="0.5" cy="0.3" r="0.75">
      <stop offset="0" stop-color="#c4b5fd" stop-opacity="0.55"/>
      <stop offset="1" stop-color="#c4b5fd" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <ellipse cx="64" cy="105" rx="29" ry="6.5" fill="#000" opacity="0.18"/>
  <g class="m-body">
    <path d="M20 104 L20 58 C20 32 39 14 64 14 C89 14 108 32 108 58 L108 104
             Q99 94 90 104 Q81 114 72 104 Q63 94 54 104 Q45 114 36 104 Q27 94 20 104 Z"
          fill="url(#kbody)"/>
    <path d="M20 104 L20 58 C20 32 39 14 64 14 C89 14 108 32 108 58 L108 104
             Q99 94 90 104 Q81 114 72 104 Q63 94 54 104 Q45 114 36 104 Q27 94 20 104 Z"
          fill="url(#kglow)"/>
    <g class="m-eyes">
      <ellipse cx="49" cy="54" rx="12.5" ry="14.5" fill="#fff"/>
      <ellipse cx="79" cy="54" rx="12.5" ry="14.5" fill="#fff"/>
      <circle cx="50.5" cy="56" r="7" fill="#1b1626"/>
      <circle cx="80.5" cy="56" r="7" fill="#1b1626"/>
      <circle cx="47.5" cy="52.5" r="2.4" fill="#fff" opacity="0.95"/>
      <circle cx="77.5" cy="52.5" r="2.4" fill="#fff" opacity="0.95"/>
    </g>
    <path class="m-mouth" d="M57 78 Q64 84 71 78" stroke="#2b1f52" stroke-width="3.2" stroke-linecap="round" opacity="0.85"/>
  </g>
</svg>`;
}

export function mascotAvatar(size = 34) {
  return mascot(size, { className: 'msg-avatar' });
}
