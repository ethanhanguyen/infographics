/* icons.mjs — original hand-authored stroke icon set (MIT, no upstream copying).
   Style: 24x24 viewBox, stroke=currentColor, sw=2, round caps/joins, fill=none.
   Exposed as window.ICONS (name -> inner SVG) + window.icon(name, cls). */

(function () {
  const P = {
    database: '<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5"/><path d="M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
    cpu: '<rect x="6" y="6" width="12" height="12" rx="2"/><rect x="10" y="10" width="4" height="4"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/>',
    network: '<circle cx="12" cy="6" r="2.6"/><circle cx="5" cy="18" r="2.6"/><circle cx="19" cy="18" r="2.6"/><path d="M10.5 8 6.5 15.7M13.5 8l4 7.7M7.6 18h8.8"/>',
    box: '<path d="M12 2 21 7v10l-9 5-9-5V7z"/><path d="M3.5 7.5 12 12l8.5-4.5M12 12v9.5"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/><circle cx="12" cy="16" r="1.4" fill="currentColor" stroke="none"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M20 17v4H6.5a2.5 2.5 0 0 1 0-5"/>',
    diamond: '<path d="M7 3h10l4 6-9 12L3 9z"/><path d="M3 9h18M12 21 8 9l2-6M12 21l4-12-2-6"/>',
    truck: '<path d="M1 7h13v10H1zM14 10h4l4 4v3h-8z"/><circle cx="6" cy="19" r="1.8"/><circle cx="17.5" cy="19" r="1.8"/>',
    award: '<circle cx="12" cy="9" r="5.5"/><path d="m9 13.5-2 7 5-2.6 5 2.6-2-7"/><path d="m12 6.6.9 1.9 2.1.3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2-1.5-1.4 2.1-.3z"/>',
    tag: '<path d="M3 11V4a1 1 0 0 1 1-1h7l10 10-8 8L3 11z"/><circle cx="8" cy="8" r="1.4"/>',
    layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
    git: '<circle cx="6" cy="6" r="2.5"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="12" r="2.5"/><path d="M6 8.5v7M8.5 6h4a3 3 0 0 1 3 3v.5M15.5 13.7V17a3 3 0 0 1-3 3H8.5"/>',
    terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/>',
    shield: '<path d="M12 3 20 6v6c0 5-3.4 8-8 9-4.6-1-8-4-8-9V6z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/>',
    check: '<path d="m4.5 12.5 5 5L19.5 7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1"/>',
    file: '<path d="M6 2h8l4 4v16H6z"/><path d="M14 2v4h4M9 12h6M9 16h6"/>',
    chat: '<path d="M21 12a8 8 0 0 1-8 8H4l2.3-2.8A8 8 0 1 1 21 12z"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01"/>',
    search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m20 20-4.8-4.8"/>',
    coin: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v10M15.5 9.2c-.7-1-1.9-1.4-3.5-1.4-1.8 0-3 .9-3 2.2 0 2.8 7 1.5 7 4.2 0 1.4-1.4 2.3-3.5 2.3-1.8 0-3.1-.6-3.8-1.7"/>',
    key: '<circle cx="8" cy="15" r="4.5"/><path d="m11 12 9-9M17 6l2.5 2.5M14.5 8.5 17 11"/>',
    server: '<rect x="3" y="4" width="18" height="7" rx="1.5"/><rect x="3" y="13" width="18" height="7" rx="1.5"/><path d="M7 7.5h.01M7 16.5h.01"/>',
    bolt: '<path d="M13 2 4.5 13.5H11L10 22l8.5-11.5H12z"/>',
    eye: '<path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="2.8"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 6.5V12l3.5 2"/>',
    sparkles: '<path d="M12 3.5 13.8 9 19 10.8 13.8 12.6 12 18l-1.8-5.4L5 10.8 10.2 9z"/><path d="M19 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.4 3.4-5 6.5-5s5.7 1.6 6.5 5"/><circle cx="17.5" cy="9" r="2.6"/><path d="M17.8 15.2c2.1.4 3.5 1.8 4 4.3"/>',
    wrench: '<path d="M14.5 6.5a4.5 4.5 0 0 0-6 5.6L3 17.6 6.4 21l5.5-5.5a4.5 4.5 0 0 0 5.6-6L14 13l-3-3z"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>',
    plug: '<path d="M9 2v6M15 2v6M6 8h12v4a6 6 0 0 1-12 0zM12 18v4"/>',
    flag: '<path d="M5 21V4M5 4c4-2 8 2 12 0v9c-4 2-8-2-12 0"/>',
    scale: '<path d="M12 3v18M7 21h10M12 6 5 8l-3 6a3.2 3.2 0 0 0 6 0L5 8M12 6l7 2 3 6a3.2 3.2 0 0 1-6 0l3-6"/>',
    route: '<circle cx="6" cy="19" r="2.5"/><circle cx="18" cy="5" r="2.5"/><path d="M15.5 5H9a3.5 3.5 0 0 0 0 7h6a3.5 3.5 0 0 1 0 7H8.5"/>',
    brain: '<path d="M9.5 3A2.5 2.5 0 0 0 7 5.5c-2 .3-3.5 1.8-3.5 3.8 0 1 .3 1.8.9 2.5-.6.7-.9 1.5-.9 2.4A3.6 3.6 0 0 0 7 17.8c.3 1.5 1.6 2.7 3.2 2.7 1 0 1.8-.4 2.3-1V4.5c-.4-1-1.5-1.5-3-1.5z"/><path d="M14.5 3A2.5 2.5 0 0 1 17 5.5c2 .3 3.5 1.8 3.5 3.8 0 1-.3 1.8-.9 2.5.6.7.9 1.5.9 2.4a3.6 3.6 0 0 1-3.5 3.6c-.3 1.5-1.6 2.7-3.2 2.7-1 0-1.8-.4-2.3-1"/>',
    swaph: '<path d="M17 3l4 4-4 4M21 7H8M7 21l-4-4 4-4M3 17h13"/>',
    filter: '<path d="M3 5h18l-7 8v5.5L10 21v-8z"/>',
    grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5"/>',
    arrowup: '<path d="M12 20V5M5.5 11.5 12 5l6.5 6.5"/>',
    arrowright: '<path d="M4 12h15M12.5 5.5 19 12l-6.5 6.5"/>',
    flame: '<path d="M12 22a7 7 0 0 0 7-7c0-5-4-6.5-4-10 0 0-1 2.5-3 4-1-2-1.5-4-1.5-6C7 6 5 9.5 5 15a7 7 0 0 0 7 7z"/>',
    snowflake: '<path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17"/>',
  };

  window.ICONS = P;
  window.ICON_NAMES = Object.keys(P);

  window.icon = function (name, cls) {
    const body = P[name] || P.box;
    return '<span class="ic' + (cls ? " " + cls : "") + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + "</svg></span>";
  };
})();
