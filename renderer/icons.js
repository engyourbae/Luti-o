// Luti'o — set ikon SVG buatan sendiri (garis 1.8, ujung bulat). Dipakai pulau & jendela pengaturan.
(() => {
  const P = {
    music: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>',
    timer: '<circle cx="12" cy="13.5" r="7"/><path d="M12 9.5v4l2.5 1.5M9.5 3h5"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a6.8 6.8 0 0 0 10.5 10.5z"/>',
    shelf: '<path d="M3.5 13.5l2.2-7.5h12.6l2.2 7.5v5.5h-17z"/><path d="M3.5 13.5h4.5l1.5 2.5h5l1.5-2.5h4.5"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>',
    clip: '<rect x="5" y="4.5" width="14" height="17" rx="2.5"/><path d="M9 4.5V3.5h6v1M8.5 11h7M8.5 15h5"/>',
    spark: '<path d="M11 3.5l1.8 5.2L18 10.5l-5.2 1.8L11 17.5l-1.8-5.2L4 10.5l5.2-1.8z"/><path d="M18.5 16l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    capture: '<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3"/>',
    gear: '<circle cx="12" cy="12" r="3.2"/><circle cx="12" cy="12" r="8" stroke-dasharray="3.4 2.6"/>',
    prev: '<path fill="currentColor" stroke="none" d="M6.5 5h2.2v14H6.5zM19 5.6v12.8L9.8 12z"/>',
    next: '<path fill="currentColor" stroke="none" d="M15.3 5h2.2v14h-2.2zM5 5.6v12.8L14.2 12z"/>',
    play: '<path fill="currentColor" stroke="none" d="M8 5.5v13l11-6.5z"/>',
    pause: '<path fill="currentColor" stroke="none" d="M7 5h3.6v14H7zM13.4 5H17v14h-3.6z"/>',
    shift: '<path d="M4 8h13M13 4l4 4-4 4M20 16H7M11 12l-4 4 4 4"/>',
    minus: '<path d="M5 12h14"/>', plus: '<path d="M12 5v14M5 12h14"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    drop: '<path d="M12 3.5c3.5 4.3 6 7.3 6 10.5a6 6 0 0 1-12 0c0-3.2 2.5-6.2 6-10.5z"/>',
    reset: '<path d="M5 12a7 7 0 1 0 2.2-5.1M5 4.5v4h4"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    box: '<rect x="4.5" y="4.5" width="15" height="15" rx="4.5"/>',
    boxon: '<rect x="4.5" y="4.5" width="15" height="15" rx="4.5" fill="currentColor" fill-opacity=".18"/><path d="M8.5 12.3l2.5 2.5 4.6-5"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
    volume: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
    micoff: '<path d="M9 5.5V6a3 3 0 0 1 6 0v5M15 12.5A3 3 0 0 1 9 11M5.5 11.5a6.5 6.5 0 0 0 10.2 5.3M18.5 11.5a6.4 6.4 0 0 1-.5 2.5M12 18v3M4 4l16 16"/>',
    camoff: '<path d="M15.5 12.5v-2l5-3v9l-3-1.8M9.5 6.5h3a3 3 0 0 1 3 3M3.5 9.5v5a3 3 0 0 0 3 3h6a3 3 0 0 0 2.6-1.5M4 4l16 16"/>',
    mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
    battery: '<rect x="3" y="7.5" width="16" height="9" rx="2.5"/><path d="M21.5 10.5v3M6.5 11v2"/>',
    headphones: '<path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2"/><rect x="3.5" y="13.5" width="4" height="6" rx="1.8"/><rect x="16.5" y="13.5" width="4" height="6" rx="1.8"/>',
    download: '<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>',
    warn: '<path d="M12 4l9 15.5H3z"/><path d="M12 10v4M12 17v.2"/>',
    calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
    rain: '<path d="M12 4a8.5 8.5 0 0 0-8.5 8.5h17A8.5 8.5 0 0 0 12 4zM12 12.5V18a2 2 0 0 0 4 0"/>',
    eye: '<path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
    mail: '<rect x="3.5" y="5.5" width="17" height="13" rx="3"/><path d="M4.5 8l7.5 5.5L19.5 8"/>',
    screen: '<rect x="3.5" y="5" width="17" height="11.5" rx="2.5"/><path d="M9 20h6M12 16.5V20"/>',
    appwin: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9h17"/>',
    hist: '<path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5"/><path d="M4 4v4.5h4.5M12 8v4.5l3 1.8"/>',
    area: '<rect x="4" y="4" width="16" height="16" rx="3" stroke-dasharray="3.5 3"/>',
    rec: '<circle cx="12" cy="12" r="6.5" fill="currentColor" stroke="none"/>',
    caps: '<path d="M12 4l7 8h-4v5H9v-5H5zM9 20h6"/>',
    cam: '<rect x="3.5" y="6.5" width="12" height="11" rx="3"/><path d="M15.5 10.5l5-3v9l-5-3"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    trash: '<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    palette: '<path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.5 0 2-1 1.4-2.1-.6-1.2.1-2.4 1.6-2.4H17a3.5 3.5 0 0 0 3.5-3.5C20.5 7 16.8 3.5 12 3.5z"/><circle cx="8" cy="11" r="1" fill="currentColor"/><circle cx="11" cy="7.5" r="1" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1" fill="currentColor"/>',
    pointer: '<path d="M6 4l12 6.5-5 1.6-1.6 5z"/>',
    apps: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
    robot: '<rect x="4.5" y="7" width="15" height="11" rx="4"/><path d="M12 7V4M9 12v1.5M15 12v1.5"/>',
    dock: '<rect x="3" y="14.5" width="18" height="5.5" rx="2.8"/><rect x="6.5" y="8" width="3.2" height="3.2" rx="1"/><rect x="10.4" y="6" width="3.2" height="5.2" rx="1"/><rect x="14.3" y="8" width="3.2" height="3.2" rx="1"/>',
    walk: '<circle cx="13.5" cy="4.5" r="1.9"/><path d="M12.5 8.5L9.5 11l-.8 3.5M12.5 8.5l3 2.8 3 .4M12.5 8.5l-.6 5 3.2 3 .4 4.5M11.9 13.5l-3.2 3.4-2.2 3.1"/>',
    bell: '<path d="M6 17.5V11a6 6 0 0 1 12 0v6.5l1.5 1.5h-15zM10 21h4"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.8v.2"/>',
    bolt: '<path d="M13 2.5L5 13.5h6l-1 8 8-11h-6z"/>',
    arrowl: '<path d="M15 5l-7 7 7 7"/>',
    flag: '<path d="M6 21V4M6 5h11l-2 3.5L17 12H6"/>',
    wifi: '<path d="M2.5 9.5a14 14 0 0 1 19 0M5.5 13a9.5 9.5 0 0 1 13 0M8.6 16.4a5 5 0 0 1 6.8 0"/><circle cx="12" cy="19.5" r=".9" fill="currentColor"/>',
    bluetooth: '<path d="M7 7.5l10 9-5 4.5V3l5 4.5-10 9"/>',
    note: '<path d="M6 3.5h9l4 4V20.5H6z"/><path d="M14.5 3.5v4.5H19M9 12h7M9 15.5h5"/>',
    cal: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M8 13.5h2M12 13.5h2M8 16.5h2"/>',
    ctl: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    arrow: '<path d="M9 5l7 7-7 7"/>'
  };
  const IC = (n, s = 18) => `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${P[n] || ""}</svg>`;
  IC.has = n => n in P;
  // fase bulan: f = bagian terang (0..1), waxing = membesar
  IC.phase = (f, waxing, s = 16) => {
    const rx = Math.abs(1 - 2 * f) * 8, sweep = f < .5 ? 0 : 1;
    const lit = f < .02 ? "" : f > .98 ? '<circle cx="12" cy="12" r="8" fill="currentColor" stroke="none"/>' : `<path fill="currentColor" stroke="none" d="M12 4A8 8 0 0 1 12 20A${rx.toFixed(2)} 8 0 0 ${sweep} 12 4Z"${waxing ? "" : ' transform="translate(24 0) scale(-1 1)"'}/>`;
    return `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="8"/>${lit}</svg>`;
  };
  window.IC = IC;
})();
