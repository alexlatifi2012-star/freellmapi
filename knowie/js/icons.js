/* ============================================================
   icons.js — set di icone inline (stroke, 24×24)
   ============================================================ */

const P = {
  home: '<path d="M4 10.6 12 4l8 6.6V20a1 1 0 0 1-1 1h-4.6v-6.3H9.6V21H5a1 1 0 0 1-1-1z"/>',
  chat: '<path d="M20.5 11.6c0 4.2-3.8 7.6-8.5 7.6-.9 0-1.8-.1-2.6-.4L4 21l1.2-3.7A7.3 7.3 0 0 1 3.5 11.6C3.5 7.4 7.3 4 12 4s8.5 3.4 8.5 7.6Z"/>',
  sparkles: '<path d="M12 3.4 13.7 8l4.6 1.7-4.6 1.7L12 16l-1.7-4.6L5.7 9.7 10.3 8z"/><path d="m18.2 15.4.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
  cards: '<rect x="6" y="8" width="13" height="13" rx="2.6"/><path d="M9.2 5h8.4A2.4 2.4 0 0 1 20 7.4v8.8"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none"/>',
  pen: '<path d="M4 20.2 8.4 19 19.7 7.7a2.3 2.3 0 0 0-3.3-3.3L5.1 15.7z"/><path d="m15.4 5.6 3.2 3.2"/>',
  settings: '<path d="M4 7.5h8.5M17 7.5h3M4 16.5h4M12.5 16.5H20"/><circle cx="14.8" cy="7.5" r="2.3"/><circle cx="10.2" cy="16.5" r="2.3"/>',
  plus: '<path d="M12 5.5v13M5.5 12h13"/>',
  send: '<path d="M12 19.5V5.5M6.4 11 12 5.4 17.6 11"/>',
  camera: '<path d="M4 8.6h3.1l1.5-2.1h6.8l1.5 2.1H20a1 1 0 0 1 1 1v8.8a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.6a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13.6" r="3.4"/>',
  image: '<rect x="3.2" y="4.5" width="17.6" height="15" rx="2.6"/><circle cx="8.6" cy="9.7" r="1.6"/><path d="m4 17.2 4.8-3.7 3.6 3.4 3-2.4 4.4 3.7"/>',
  file: '<path d="M6.5 3.2h7.2l4.3 4.3v13a1 1 0 0 1-1 1H6.5a1 1 0 0 1-1-1V4.2a1 1 0 0 1 1-1Z"/><path d="M13.5 3.4v4.4h4.4M8.5 13h7M8.5 16.4h5"/>',
  x: '<path d="m6.4 6.4 11.2 11.2M17.6 6.4 6.4 17.6"/>',
  check: '<path d="m5.2 12.6 4.4 4.4 9.2-9.6"/>',
  mic: '<rect x="9.2" y="3.2" width="5.6" height="10.6" rx="2.8"/><path d="M5.4 11.4a6.6 6.6 0 0 0 13.2 0M12 18v3"/>',
  back: '<path d="M19.5 12H4.8M10.6 5.8 4.4 12l6.2 6.2"/>',
  chevron: '<path d="m9.4 5.2 6.8 6.8-6.8 6.8"/>',
  chevronDown: '<path d="m5.4 9.2 6.6 6.6 6.6-6.6"/>',
  trash: '<path d="M4.2 6.8h15.6M9.2 6.8V4.6h5.6v2.2M6.2 6.8 7.2 20a1 1 0 0 0 1 1h7.6a1 1 0 0 0 1-1l1-13.2"/>',
  copy: '<rect x="8.4" y="8.4" width="11.8" height="11.8" rx="2.2"/><path d="M15.6 8.4V6.2a2.2 2.2 0 0 0-2.2-2.2H6.2A2.2 2.2 0 0 0 4 6.2v7.2a2.2 2.2 0 0 0 2.2 2.2h2.2"/>',
  refresh: '<path d="M4.6 12a7.4 7.4 0 0 1 12.6-5.2l2.2 2.1"/><path d="M19.6 4.4v4.6h-4.6"/><path d="M19.4 12a7.4 7.4 0 0 1-12.6 5.2l-2.2-2.1"/><path d="M4.4 19.6v-4.6h4.6"/>',
  flame: '<path d="M12 3.2s5 3.9 5 8.9a5 5 0 0 1-10 0c0-1.9 1-3.2 1-3.2s.9 1.9 1.9 1.9c0-2.9 2.1-4.9 2.1-7.6Z"/>',
  clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.4V12l3.2 2"/>',
  zap: '<path d="M13.2 3 5.6 13.6h5.6L10.4 21l7.6-10.6h-5.6z"/>',
  book: '<path d="M4.4 5.2A2.2 2.2 0 0 1 6.6 3h11.8a1 1 0 0 1 1 1v16.2a1 1 0 0 1-1 1H6.6a2.2 2.2 0 0 1-2.2-2.2z"/><path d="M4.4 17.4h13"/>',
  help: '<circle cx="12" cy="12" r="8.6"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.5-1.2 1-1.2 2"/><circle cx="12" cy="17" r=".9" fill="currentColor" stroke="none"/>',
  search: '<circle cx="10.8" cy="10.8" r="6.6"/><path d="m15.8 15.8 4 4"/>',
  key: '<circle cx="8.4" cy="12" r="4.2"/><path d="M12.6 12h8.2M17.4 12v4M20.4 12v3"/>',
  info: '<circle cx="12" cy="12" r="8.6"/><path d="M12 11v5.4"/><circle cx="12" cy="7.9" r=".95" fill="currentColor" stroke="none"/>',
  download: '<path d="M12 3.6v11.2M7.4 10.4 12 15l4.6-4.6M4.6 18.4v1.2a1 1 0 0 0 1 1h12.8a1 1 0 0 0 1-1v-1.2"/>',
  upload: '<path d="M12 15.2V4M7.4 8.6 12 4l4.6 4.6M4.6 18.4v1.2a1 1 0 0 0 1 1h12.8a1 1 0 0 0 1-1v-1.2"/>',
  moon: '<path d="M20 14.4A8.6 8.6 0 0 1 9.6 4 8.6 8.6 0 1 0 20 14.4Z"/>',
  sun: '<circle cx="12" cy="12" r="4.4"/><path d="M12 2.6v2.2M12 19.2v2.2M4.4 12H2.2M21.8 12h-2.2M6.3 6.3 4.8 4.8M19.2 19.2l-1.5-1.5M6.3 17.7l-1.5 1.5M19.2 4.8l-1.5 1.5"/>',
  eraser: '<path d="m9 20.4-4.6-4.6a1.6 1.6 0 0 1 0-2.3l8-8a1.6 1.6 0 0 1 2.3 0l4.6 4.6a1.6 1.6 0 0 1 0 2.3l-8 8z"/><path d="M8.6 20.4H20"/>',
  undo: '<path d="M4.6 9.4h9.2a5.4 5.4 0 0 1 0 10.8H8.4"/><path d="m8.6 5.2-4 4.2 4 4.2"/>',
  stop: '<rect x="6.6" y="6.6" width="10.8" height="10.8" rx="2.2"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
  play: '<path d="M8.4 5.2 19 12 8.4 18.8z"/>',
  external: '<path d="M14 4h6v6M20 4l-8.4 8.4"/><path d="M18 14.4V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h4.6"/>',
  star: '<path d="m12 3.8 2.6 5.4 5.9.8-4.3 4.1 1.1 5.9-5.3-2.9-5.3 2.9 1.1-5.9L3.5 10l5.9-.8z"/>',
  trophy: '<path d="M8 4.4h8v4.2a4 4 0 0 1-8 0z"/><path d="M8 5.6H5.2v1.6a3.2 3.2 0 0 0 3.2 3.2M16 5.6h2.8v1.6a3.2 3.2 0 0 1-3.2 3.2M12 12.8V17M8.4 20.2h7.2"/>',
};

export function icon(name, size = 20, extraClass = '') {
  const d = P[name] || P.info;
  const cls = extraClass ? ` class="${extraClass}"` : '';
  return `<svg${cls} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
}
