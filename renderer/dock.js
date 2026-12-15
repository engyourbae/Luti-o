// Luti'o — dock v1.6.2: kaca cair 3 kolom. Kolom 1: Windows + Cari. Kolom 2: ikon aplikasi (diam, hanya memantul kecil) + titik/hitungan jendela.
// Kolom 3: Wi-Fi, suara, baterai, indikator mic/kamera, semua jendela, pengaturan. Lensa kaca meluncur mengikuti kursor dengan pegas dan melar seperti cairan.
(() => {
  const D = window.dock, dock = document.getElementById("dock"), c1 = document.getElementById("c1"), c2 = document.getElementById("c2"), c3 = document.getElementById("c3"), lens = document.getElementById("lens"),
    pv = document.getElementById("pv"), aw = document.getElementById("aw"), sp = document.getElementById("sp"), q = document.getElementById("q"), rs = document.getElementById("rs");
  const SVG = (p, x = "") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" ${x}>${p}</svg>`;
  const ICO = {
    win: '<svg viewBox="0 0 24 24"><defs><linearGradient id="wg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--acc)"/><stop offset="1" stop-color="color-mix(in srgb,var(--acc) 55%,#5aa0ff)"/></linearGradient></defs><g fill="url(#wg)"><rect x="3" y="3" width="8.2" height="8.2" rx="2"/><rect x="12.8" y="3" width="8.2" height="8.2" rx="2"/><rect x="3" y="12.8" width="8.2" height="8.2" rx="2"/><rect x="12.8" y="12.8" width="8.2" height="8.2" rx="2"/></g></svg>',
    mag: SVG('<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>'),
    wifi: l => SVG(`<path d="M2.5 9a14 14 0 0 1 19 0" opacity="${l >= 3 ? 1 : .28}"/><path d="M5.5 12.5a9.5 9.5 0 0 1 13 0" opacity="${l >= 2 ? 1 : .28}"/><path d="M8.6 16a5 5 0 0 1 6.8 0" opacity="${l >= 1 ? 1 : .28}"/><circle cx="12" cy="19.4" r="1.1" fill="currentColor"/>`),
    wifiOff: SVG('<path d="M2.5 9a14 14 0 0 1 19 0" opacity=".3"/><path d="M5.5 12.5a9.5 9.5 0 0 1 13 0" opacity=".3"/><path d="M8.6 16a5 5 0 0 1 6.8 0" opacity=".3"/><path d="M4 4l16 16"/>'),
    vol: m => SVG(`<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" fill-opacity=".25"/>${m ? '<path d="M16 9.5l5 5M21 9.5l-5 5"/>' : '<path d="M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>'}`),
    bat: (p, ac) => SVG(`<rect x="2.5" y="7" width="16" height="10" rx="2.6"/><path d="M21 10.5v3"/><rect x="4.4" y="8.9" width="${Math.max(.8, 12.2 * p / 100).toFixed(1)}" height="6.2" rx="1.2" fill="currentColor" stroke="none" ${p <= 20 && !ac ? 'style="color:#ff5d5d"' : ""}/>${ac ? '<path d="M11.4 8.2l-2.6 4h3.2l-1.2 3.6 3.4-4.6h-3.2z" fill="#fff" stroke="#10131a" stroke-width=".7"/>' : ""}`),
    task: SVG('<rect x="3" y="7" width="13.5" height="11" rx="2.6"/><path d="M7.5 4h11A2.5 2.5 0 0 1 21 6.5V15"/>'),
    gear: SVG('<path d="M4 7h9M18 7h2M4 17h3M12 17h8"/><circle cx="15.5" cy="7" r="2.3"/><circle cx="9.5" cy="17" r="2.3"/>'),
    note: '<svg class="nt" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg><svg viewBox="0 0 44 44"><circle class="b" cx="22" cy="22" r="20"/><circle class="f" cx="22" cy="22" r="20" stroke-dasharray="125.7" stroke-dashoffset="125.7"/></svg>'
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])), nrm = x => String(x || "").toLowerCase().replace(/\.exe$/, "").replace(/[^a-z0-9]/g, "");
  const hueOf = n => { let h = 0; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  let topPad = 24, ready = false, items = [], nodes = [], searchOpen = false, results = [], sel = 0, st = {}, tasksN = 0;
  const map = new Map();

  /* ---------- lensa kaca cair (v1.6.4) ----------
     Selama kursor di atas dock, lensa mengikuti kursor. Saat kursor pergi, ia kembali ke aplikasi aktif (atau tetap di tombol terakhir), jadi tidak pernah hilang.
     Saat tombol ditahan lalu digeser:
     selama ditahan lensa membesar seperti gel kaca dan ikut kursor; saat dilepas ia mengempis dan mendarat di tombol terdekat, dan di situlah tombolnya dijalankan. */
  class Sp { constructor(x) { this.x = this.t = x; this.v = 0; } step(h) { const a = -330 * (this.x - this.t) - 17 * this.v; this.v += a * h; this.x += this.v * h; } get live() { return Math.abs(this.v) > .5 || Math.abs(this.x - this.t) > .3; } }
  class SpK extends Sp { step(h) { const a = -260 * (this.x - this.t) - 11 * this.v; this.v += a * h; this.x += this.v * h; } get live() { return Math.abs(this.v) > .02 || Math.abs(this.x - this.t) > .004; } }
  const L = { x: new Sp(0), y: new Sp(0), w: new Sp(40), h: new Sp(40), k: new SpK(1), on: false, raf: 0, last: 0, tgt: null, hold: false };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const rectOf = (el, extra = 0) => { const r = el.getBoundingClientRect(), d = dock.getBoundingClientRect(), pad = (el.classList.contains("wide") ? 3 : 5) + extra; return { x: r.left - d.left - pad, y: r.top - d.top - pad, w: r.width + pad * 2, h: r.height + pad * 2 }; };
  const kick = () => { if (!L.raf) { L.last = performance.now(); L.raf = requestAnimationFrame(lensTick); } };
  function setHold(on) { L.hold = on; L.k.t = on ? 1.3 : 1; lens.classList.toggle("hold", on); }
  function lensGo(el, o = {}) {
    if (!el) { L.tgt = null; setHold(false); if (L.on) { L.on = false; lens.classList.remove("on"); } return; }
    const g = rectOf(el, o.hold ? 2 : 0); L.tgt = el; L.x.t = g.x; L.y.t = g.y; L.w.t = g.w; L.h.t = g.h; setHold(!!o.hold);
    if (!L.on || o.jump) { L.x.x = g.x; L.y.x = g.y; L.w.x = g.w * .8; L.h.x = g.h * .8; L.x.v = L.y.v = L.w.v = L.h.v = 0; L.k.x = .86; L.k.v = 0; L.on = true; lens.classList.add("on"); }
    kick();
  }
  function lensTick(ts) {
    const dt = Math.min(.034, (ts - L.last) / 1000); L.last = ts; const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n;
    for (let i = 0; i < n; i++) { L.x.step(h); L.y.step(h); L.w.step(h); L.h.step(h); L.k.step(h); }
    const vx = Math.abs(L.x.v), st = Math.min(.3, vx / 2300), sx = L.k.x * (1 + st), sy = L.k.x * (1 - st * .5);
    lens.style.width = Math.max(10, L.w.x) + "px"; lens.style.height = Math.max(10, L.h.x) + "px"; lens.style.transform = `translate3d(${L.x.x.toFixed(2)}px,${L.y.x.toFixed(2)}px,0) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
    lens.style.setProperty("--lr", Math.min(28, Math.max(10, L.h.x / 2.1)).toFixed(1) + "px");
    if (L.x.live || L.y.live || L.w.live || L.h.live || L.k.live) L.raf = requestAnimationFrame(lensTick); else L.raf = 0;
  }
  let curX = null, lastEl = null, selEl = null, restT = 0, press = null, swallow = false;
  const usable = e => e && e.isConnected && !e.hidden;
  const restTarget = () => (usable(selEl) ? selEl : nodes.find(n => n._it && n._it.fg && n._it.run && !n._it.min && !n._it.music) || (usable(lastEl) ? lastEl : nodes[0] || null));
  function follow(cx) {
    const u = elAtX(cx); if (!u) return; if (!L.on) lensGo(u);
    const g = rectOf(u), d = dock.getBoundingClientRect(); lastEl = L.tgt = u; L.w.t = g.w; L.h.t = g.h; L.y.t = g.y; L.x.t = clamp(cx - d.left - g.w / 2, -8, d.width - g.w + 8); kick();
  }
  const lensRest = () => { if (press) return; if (curX !== null) return follow(curX); const t = restTarget(); if (t) lensGo(t); else lensGo(null); };
  const lensLeave = () => { if (curX === null) return; curX = null; selEl = null; lensRest(); };
  const selLater = ms => { clearTimeout(restT); restT = setTimeout(() => { if (!press) { selEl = null; lensRest(); } }, ms); };

  /* ---------- kolom 1 dan 3 ---------- */
  const btn = (id, html, title, fn, cls = "") => { const b = document.createElement("div"); b.className = "bt " + cls; b.id = id; b.title = title; b.innerHTML = html; if (fn) b.onclick = fn; return b; };
  const bStart = btn("bStart", ICO.win, "Mulai (Windows)", () => D.act("start")), bSearch = btn("bSearch", ICO.mag, "Cari (Windows) · Shift+klik: cari aplikasi Luti'o", e => (e.shiftKey ? (searchOpen ? closeSearch() : openSearch()) : D.act("search")));
  bSearch.oncontextmenu = e => { e.preventDefault(); searchOpen ? closeSearch() : openSearch(); };
  c1.append(bStart, bSearch);
  const privs = document.createElement("div"); privs.className = "privs";
  const bWifi = btn("bWifi", ICO.wifiOff, "Wi-Fi", () => D.act("wifi")), bVol = btn("bVol", ICO.vol(false), "Suara · klik: bisukan", () => D.act("vol")), bBat = btn("bBat", "", "Baterai", () => D.act("bat"), "wide"),
    bTask = btn("bTask", ICO.task, "Semua jendela yang terbuka", () => toggleAll()), bSet = btn("bSet", ICO.gear, "Pengaturan Luti'o", () => D.act("settings"));
  c3.append(privs, bWifi, bVol, bBat, bTask, bSet);
  function drawStatus() {
    const s = st || {}, lvl = s.wifi === false ? -1 : s.net || s.wifi ? 3 : 0;
    bWifi.innerHTML = lvl < 0 || (!s.net && !s.wifi) ? ICO.wifiOff : ICO.wifi(lvl); bWifi.classList.toggle("off", lvl <= 0); bWifi.title = s.wifi === false ? "Wi-Fi mati" : s.ssid ? "Wi-Fi: " + s.ssid : s.net ? "Tersambung" : "Tidak tersambung";
    bVol.innerHTML = ICO.vol(!!s.vmute || s.vol === 0); bVol.classList.toggle("off", !!s.vmute); bVol.title = s.vmute ? "Suara dibisukan · klik: nyalakan" : "Suara " + (s.vol ?? "") + "% · klik: bisukan";
    bBat.hidden = s.bat === undefined; if (s.bat !== undefined) { bBat.innerHTML = ICO.bat(s.bat, !!s.ac) + `<span class="tx">${s.bat}%</span>`; bBat.title = "Baterai " + s.bat + "%" + (s.ac ? " · mengisi" : ""); }
    privs.innerHTML = (s.mic ? '<i class="pri m" title="Mikrofon dipakai"></i>' : "") + (s.cam ? '<i class="pri c" title="Kamera dipakai"></i>' : "");
    bTask.innerHTML = ICO.task + (tasksN > 1 ? `<span class="nb">${tasksN}</span>` : "");
  }

  /* ---------- kolom 2: ikon aplikasi ---------- */
  function fill(n, it) { const sig = it.icon ? "i" + it.icon.length : "l" + it.letter; if (n._sig === sig) return; n._sig = sig; n.innerHTML = (it.icon ? `<img src="${it.icon}" alt="">` : `<div class="lt" style="background:linear-gradient(145deg,hsl(${it.hue} 55% 46%),hsl(${(it.hue + 40) % 360} 55% 32%))">${esc(it.letter)}</div>`) + '<div class="dots"></div>'; }
  function make(it) {
    const d = document.createElement("div"); d.className = "ic";
    if (it.music) { d.classList.add("mus"); d.innerHTML = ICO.note; d.onclick = () => D.music(); d.title = "Musik"; }
    else { d.onclick = () => { if (d._it.n > 1) return showPv(d, true); D.click(d._it.key); d.classList.remove("launch"); void d.offsetWidth; d.classList.add("launch"); }; d.oncontextmenu = e => { e.preventDefault(); D.ctx(d._it.key); }; }
    return d;
  }
  function dotsOf(n, fg) { const k = Math.min(3, n); return Array.from({ length: k }, (_, i) => `<i class="${fg && i === 0 ? "f" : ""}"></i>`).join(""); }
  function render(list) {
    items = list; const seen = new Set(), out = []; tasksN = 0;
    items.forEach(it => {
      if (it.sep) { const s = document.createElement("div"); s.className = "vs thin"; s.style.margin = "0 3px"; s.style.height = "24px"; out.push(s); return; }
      let n = map.get(it.key); if (!n) { n = make(it); map.set(it.key, n); if (ready) { n.classList.add("enter"); setTimeout(() => n.classList.remove("enter"), 700); } }
      n._it = it; n.title = it.name + (it.n > 1 ? ` · ${it.n} jendela` : ""); seen.add(it.key); out.push(n);
      if (!it.music) { fill(n, it); n.classList.toggle("on", !!it.run); n.classList.toggle("min", !!it.min); const dt = n.querySelector(".dots"); if (dt) { const h = it.run ? dotsOf(it.n || 1, it.fg) : ""; if (dt._h !== h) { dt._h = h; dt.innerHTML = h; } }
        let nb = n.querySelector(".nb"); if (it.n > 1) { if (!nb) { nb = document.createElement("span"); nb.className = "nb"; n.appendChild(nb); } if (nb.textContent !== String(it.n)) nb.textContent = it.n; } else if (nb) nb.remove(); }
      tasksN += it.n || 0;
    });
    for (const [k, n] of map) if (!seen.has(k)) { n.remove(); map.delete(k); }
    const cur = [...c2.children]; if (cur.length !== out.length || out.some((n, i) => n !== cur[i])) c2.replaceChildren(...out);
    nodes = out.filter(n => n._it); ready = true; drawStatus(); lensRest();
  }

  /* ---------- gerak kursor: zona sentuh, lensa, pratinjau ---------- */
  const inRect = (e, r, m = 6) => r && e.clientX >= r.left - m && e.clientX <= r.right + m && e.clientY >= r.top - m && e.clientY <= r.bottom + m;
  const shown = el => el.style.display === "flex";
  let pvTimer = 0, pvFor = "", awOpen = false, awT = 0;
  document.addEventListener("mousemove", e => {
    const r = dock.getBoundingClientRect(), pr = shown(pv) ? pv.getBoundingClientRect() : null, ar = awOpen ? aw.getBoundingClientRect() : null;
    const inDock = e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - topPad && e.clientY <= r.bottom + 6;
    const inPv = !!pr && e.clientX >= pr.left - 6 && e.clientX <= pr.right + 6 && e.clientY >= pr.top - 6 && e.clientY <= r.top, inAw = !!ar && inRect(e, ar, 4);
    if (awOpen) { if (inAw || inDock || press) { clearTimeout(awT); awT = 0; } else if (!awT) awT = setTimeout(() => { awT = 0; closeAll(); }, 1400); } // panel semua jendela menutup sendiri bila kursor menjauh
    const t = inDock && !press ? [...dock.querySelectorAll(".ic,.bt")].find(x => { if (x.hidden) return false; const b = x.getBoundingClientRect(); return e.clientX >= b.left - 3 && e.clientX <= b.right + 3 && e.clientY >= b.top - 8 && e.clientY <= b.bottom + 8; }) : null;
    if (inDock && !inPv && !inAw) { if (!press) { curX = e.clientX; follow(curX); } } else lensLeave();
    if (inPv || inAw) { clearTimeout(pvTimer); return; }
    hoverPv(t);
  });
  document.addEventListener("mouseleave", () => { lensLeave(); clearTimeout(pvTimer); pvTimer = setTimeout(hidePv, 350); });
  const hidePv = () => { pv.style.display = "none"; pvFor = ""; };
  function hoverPv(n) {
    if (!n || !n._it || !n._it.run || n._it.music) { clearTimeout(pvTimer); if (shown(pv)) pvTimer = setTimeout(hidePv, 380); return; }
    if (n._it.key === pvFor) { clearTimeout(pvTimer); return; }
    clearTimeout(pvTimer); pvTimer = setTimeout(() => showPv(n, false), 260);
  }
  const winCards = list => list.map(w => `<div class="pc" data-id="${w.h}">${w.thumb ? `<img src="${w.thumb}" alt="">` : `<i class="th">${w.min ? "Diminimalkan" : "Memuat…"}</i>`}<span>${esc(w.title)}</span><button class="x" data-x="${w.h}" title="Tutup jendela">✕</button></div>`).join("");
  async function showPv(n, fromClick) {
    const it = n._it; if (!it) return; const my = (showPv.seq = (showPv.seq || 0) + 1);
    // v1.6.2: daftar jendela (judul) tampil seketika; miniatur menyusul begitu siap (desktopCapturer lambat)
    const list0 = await D.wins0(it.key); if (my !== showPv.seq) return; if (!list0.length) return hidePv(); closeAll();
    pv.innerHTML = `<div class="ph"><span>${esc(it.name)} · ${list0.length} jendela</span></div><div class="row">${winCards(list0)}</div><div class="pf"><button class="pb" data-new="${esc(it.key)}">Jendela baru</button><button class="pb dg" data-all="${esc(it.key)}">Tutup ${list0.length > 1 ? "semua" : "jendela"}</button></div>`;
    pv.style.display = "flex"; pvFor = it.key; pv._key = it.key; placePop(pv, n);
    D.wins(it.key).then(list => { if (my !== showPv.seq || pv._key !== it.key || !shown(pv)) return; list.forEach(w => { const c = pv.querySelector(`.pc[data-id="${w.h}"]`); if (c && w.thumb) { const th = c.querySelector("i.th"); if (th) th.replaceWith(Object.assign(document.createElement("img"), { src: w.thumb, alt: "" })); } }); pv.querySelectorAll("i.th").forEach(t => { if (t.textContent === "Memuat…") t.textContent = "Tanpa pratinjau"; }); }).catch(() => {});
  }
function placePop(p, n) { const d = dock.getBoundingClientRect(), b = n.getBoundingClientRect(), w = p.getBoundingClientRect().width; p.style.bottom = Math.round(innerHeight - d.top + 12) + "px"; p.style.left = Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 - w / 2)) + "px"; p.style.right = "auto"; }
  pv.addEventListener("click", e => {
    const x = e.target.closest("[data-x]"); if (x) { e.stopPropagation(); const card = x.closest(".pc"); D.closeWin(x.dataset.x); if (card) { card.style.transition = "transform .3s,opacity .3s"; card.style.opacity = "0"; card.style.transform = "scale(.8)"; setTimeout(() => card.remove(), 280); } setTimeout(() => { if (!pv.querySelector(".pc")) hidePv(); else refreshPv(); }, 900); return; }
    const a = e.target.closest("[data-all]"); if (a) { D.closeAll(a.dataset.all); hidePv(); return; }
    const nw = e.target.closest("[data-new]"); if (nw) { D.newWin(nw.dataset.new); hidePv(); return; }
    const c = e.target.closest(".pc"); if (c) { D.focus(c.dataset.id); hidePv(); }
  });
  async function refreshPv() { if (!pv._key || !shown(pv)) return; const n = nodes.find(x => x._it.key === pv._key); if (n) showPv(n); }

  /* semua jendela (kolom 3): dikelompokkan per aplikasi, tutup satu atau semua */
  async function toggleAll() { if (awOpen) return closeAll(); hidePv(); closeSearch(); awOpen = true; await drawAll(true); if (!awOpen) return; aw.style.display = "flex"; placeAw(); drawAll(false); }
  // v1.6.2: panel semua jendela selalu di tengah layar (sebelumnya mengikuti tombol sehingga terpotong di sisi kanan)
  function placeAw() { const d = dock.getBoundingClientRect(), w = aw.getBoundingClientRect().width; aw.style.bottom = Math.round(innerHeight - d.top + 12) + "px"; aw.style.right = "auto"; aw.style.left = Math.max(8, Math.round((innerWidth - w) / 2)) + "px"; aw._ph = 0; }
  async function drawAll(fast) {
    const g = await (fast ? D.allWins0() : D.allWins()); if (!awOpen) return; let total = 0; g.forEach(x => (total += x.wins.length));
    aw.innerHTML = `<div class="gt"><span>Semua jendela terbuka · ${total}</span><button class="pb dg" data-closeeach="1">Tutup semuanya</button></div><div id="aws">${g.length ? g.map(x => `<div style="margin-bottom:10px"><div class="gt"><div class="ri" style="background:${x.icon ? "none" : `hsl(${x.hue} 50% 40%)`}">${x.icon ? `<img src="${x.icon}" alt="">` : esc(x.letter)}</div><span>${esc(x.name)} · ${x.wins.length}</span><button class="pb dg" data-all="${esc(x.key)}">Tutup semua</button></div><div class="row">${x.wins.map(w => `<div class="pc" data-id="${w.h}">${w.thumb ? `<img src="${w.thumb}" alt="">` : `<i class="th">${w.min ? "Diminimalkan" : fast ? "Memuat…" : "Tanpa pratinjau"}</i>`}<span>${esc(w.title)}</span><button class="x" data-x="${w.h}" title="Tutup jendela">✕</button></div>`).join("")}</div></div>`).join("") : '<div class="empty">Tidak ada jendela yang terbuka.</div>'}</div>`;
    aw._all = g; if (aw.style.display === "flex") placeAw();
  }
  function closeAll() { if (!awOpen) return; awOpen = false; clearTimeout(awT); awT = 0; aw.style.display = "none"; }
  aw.addEventListener("click", e => {
    const x = e.target.closest("[data-x]"); if (x) { e.stopPropagation(); const card = x.closest(".pc"); D.closeWin(x.dataset.x); if (card) { card.style.transition = "transform .3s,opacity .3s"; card.style.opacity = "0"; card.style.transform = "scale(.8)"; setTimeout(() => card.remove(), 280); } setTimeout(() => awOpen && drawAll(), 1000); return; }
    const a = e.target.closest("[data-all]"); if (a) { D.closeAll(a.dataset.all); setTimeout(() => awOpen && drawAll(), 1100); return; }
    if (e.target.closest("[data-closeeach]")) { (aw._all || []).forEach(g => D.closeAll(g.key)); setTimeout(() => awOpen && drawAll(), 1200); return; }
    const c = e.target.closest(".pc"); if (c) { D.focus(c.dataset.id); closeAll(); }
  });
  document.addEventListener("mousedown", e => { if (awOpen && !aw.contains(e.target) && !bTask.contains(e.target)) closeAll(); if (shown(pv) && !pv.contains(e.target)) hidePv(); });

  /* ---------- pencarian aplikasi Luti'o ---------- */
  function openSearch() { closeAll(); hidePv(); clearTimeout(focT); searchOpen = true; sp.classList.add("open"); D.focusable(true); D.ignore(false); q.value = ""; results = []; drawRes(); setTimeout(() => q.focus(), 60); }
  let focT = 0;
  function closeSearch() { if (!searchOpen) return; searchOpen = false; sp.classList.remove("open"); q.blur(); D.ignore(true); focT = setTimeout(() => { if (!searchOpen) D.focusable(false); }, 350); } // focusable dilepas sesaat kemudian supaya klik yang menutup pencarian tidak hilang (dulu perlu klik 2x)
  function drawRes() {
    if (!q.value.trim()) { rs.innerHTML = '<div class="hint">Ketik nama aplikasi, tekan Enter untuk membuka. Klik "Sematkan" untuk menaruhnya di dock.</div>'; return; }
    if (!results.length) { rs.innerHTML = '<div class="hint">Tidak ada aplikasi yang cocok.</div>'; return; }
    rs.innerHTML = results.map((r, i) => `<div class="r ${i === sel ? "sel" : ""}" data-i="${i}"><div class="ri" id="ri${i}" style="background:hsl(${hueOf(r.name)} 50% 40%)">${esc(r.name.charAt(0).toUpperCase())}</div><span>${esc(r.name)}</span><button data-p="${i}">Sematkan</button></div>`).join("");
    results.forEach((r, i) => D.icon(r.id).then(u => { const e = document.getElementById("ri" + i); if (u && e && results[i] === r) { e.style.background = "none"; e.innerHTML = `<img src="${u}" alt="">`; } }).catch(() => {}));
  }
  let qT = 0, qSeq = 0;
  q.addEventListener("input", () => { clearTimeout(qT); qT = setTimeout(async () => { const my = ++qSeq, t = q.value; const r = t.trim() ? await D.search(t) : []; if (my !== qSeq) return; results = r; sel = 0; drawRes(); }, 90); });
  q.addEventListener("keydown", e => {
    if (e.key === "Escape") return closeSearch();
    if (e.key === "ArrowDown") { sel = Math.min(results.length - 1, sel + 1); drawRes(); e.preventDefault(); } else if (e.key === "ArrowUp") { sel = Math.max(0, sel - 1); drawRes(); e.preventDefault(); }
    else if (e.key === "Enter" && results[sel]) { D.launchApp(results[sel].id); closeSearch(); }
  });
  rs.addEventListener("click", e => { const p = e.target.closest("button[data-p]"); if (p) { const r = results[+p.dataset.p]; D.pinApp({ id: r.id, name: r.name }); p.textContent = "Tersemat ✓"; return; } const r = e.target.closest(".r"); if (r) { D.launchApp(results[+r.dataset.i].id); closeSearch(); } });
  addEventListener("blur", () => { if (searchOpen) setTimeout(() => { if (!document.hasFocus()) closeSearch(); }, 120); });

  /* ---------- data ---------- */
  D.onItems(render);
  D.onFail(key => { const n = map.get(key); if (n) { n.classList.remove("fail"); void n.offsetWidth; n.classList.add("fail"); } });
  D.onBounce(key => { const k = String(key || "").toLowerCase().replace(/[^a-z0-9]/g, ""); nodes.forEach(n => { const it = n._it, nm = nrm(it.exe || it.name); if (!it.music && nm.length >= 3 && k.includes(nm)) { n.classList.remove("bounce"); void n.offsetWidth; n.classList.add("bounce"); } }); });
  D.onMedia(m => { const f = nodes[0] && nodes[0].querySelector(".f"); if (f) f.style.strokeDashoffset = 125.7 * (1 - (m.dur ? Math.min(1, m.pos / m.dur) : 0)); });
  D.onStatus(s => { st = s || {}; drawStatus(); }); D.status().then(s => { st = s || {}; drawStatus(); }).catch(() => {});
  const theme = s => { if (window.LTHEMES) LTHEMES.apply(s, document.documentElement); if (!s) return; document.documentElement.dataset.dglass = "1";
    const db = s.hideTaskbar ? 0 : 6, res = Math.max(78, Math.min(240, +s.reservePx || 84)); document.documentElement.style.setProperty("--db", db + "px"); document.documentElement.style.setProperty("--rs", res + "px"); document.body.classList.toggle("rsv", s.dockReserve !== false);
    topPad = s.dockReserve !== false ? Math.max(6, Math.min(40, res - 66 - db)) : 24; };
  D.onSettings(theme); D.get().then(theme).catch(() => {}); D.onList(() => D.list().then(render));
  document.documentElement.dataset.dglass = "1"; drawStatus(); D.list().then(render);

  /* ---------- v1.6.2: panel tidak bertumpuk, tekan-tahan-geser lensa, seret file ke ikon, zona sentuh ---------- */
  const closePanels = except => { if (except !== "pv") hidePv(); if (except !== "aw") closeAll(); if (except !== "sp") closeSearch(); };
  D.onDismiss && D.onDismiss(() => { hidePv(); closeAll(); }); // aplikasi di depan berganti: panel jendela ditutup (pencarian punya penutup sendiri saat kehilangan fokus)
  const elAtX = x => { let best = null, bd = 1e9; for (const b of dock.querySelectorAll(".ic,.bt")) { if (b.hidden) continue; const r = b.getBoundingClientRect(), cx = (r.left + r.right) / 2, o = x < r.left ? r.left - x : x > r.right ? x - r.right : 0, dd = o * 1000 + Math.abs(x - cx); if (dd < bd) { bd = dd; best = b; } } return best; };
  dock.addEventListener("click", e => { if (swallow && !e.manual) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  dock.addEventListener("pointerdown", e => {
    if (e.button !== 0) return; const b = e.target.closest(".ic,.bt"); if (!b || b.hidden) return;
    closePanels(b === bTask ? "aw" : b === bSearch ? "sp" : ""); // klik tombol lain: panel lain langsung hilang, fokus ke tombol baru
    press = { el: b, x: e.clientX, y: e.clientY, moved: false, under: b }; D.ignore(false); clearTimeout(restT); selEl = b; lensGo(b, { hold: true });
  }, true);
  document.addEventListener("pointermove", e => {
    if (!press) return; if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) < 5) return; press.moved = true; hidePv();
    const u = elAtX(e.clientX) || press.el; press.under = u; const g = rectOf(u, 2), d = dock.getBoundingClientRect();
    L.w.t = g.w; L.h.t = g.h; L.y.t = g.y; L.x.t = clamp(e.clientX - d.left - g.w / 2, -8, d.width - g.w + 8); L.tgt = u; kick();
  });
  const endPress = cancel => {
    if (!press) return; const p = press; press = null; D.ignore(!searchOpen);
    if (cancel) { selEl = null; lensRest(); return; }
    const t = p.moved ? p.under : p.el; selEl = t; lensGo(t); // mengempis dan mendarat di tombol
    if (p.moved) { swallow = true; setTimeout(() => (swallow = false), 60); const ev = new MouseEvent("click", { bubbles: true, cancelable: true }); ev.manual = true; t.dispatchEvent(ev); } // tombol pindah/jalan baru saat dilepas
    if (t.classList.contains("bt") || t._it && t._it.music) selLater(1300); else selLater(2200);
  };
  document.addEventListener("pointerup", () => endPress(false)); document.addEventListener("pointercancel", () => endPress(true)); addEventListener("blur", () => endPress(true));
  // seret file dari Explorer ke ikon aplikasi = buka dengan aplikasi itu
  let dropEl = null;
  const hasFiles = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes("Files");
  const dropOn = e => { const b = elAtX(e.clientX), ok = b && b._it && !b._it.music && b.classList.contains("ic"); return ok ? b : null; };
  dock.addEventListener("dragover", e => { if (!hasFiles(e)) return; e.preventDefault(); const b = dropOn(e); e.dataTransfer.dropEffect = b ? "copy" : "none"; if (b !== dropEl) { dropEl = b; dock.querySelectorAll(".ic.dropt").forEach(x => x.classList.remove("dropt")); if (b) { b.classList.add("dropt"); lensGo(b, { hold: true }); } else lensRest(); } });
  dock.addEventListener("dragleave", e => { if (!dock.contains(e.relatedTarget)) { dropEl = null; dock.querySelectorAll(".ic.dropt").forEach(x => x.classList.remove("dropt")); lensRest(); } });
  dock.addEventListener("drop", e => {
    if (!hasFiles(e)) return; e.preventDefault(); const b = dropOn(e); dropEl = null; dock.querySelectorAll(".ic.dropt").forEach(x => x.classList.remove("dropt"));
    const files = [...e.dataTransfer.files].map(f => D.pathOf(f)).filter(Boolean);
    if (b && files.length) { D.drop(b._it.key, files); selEl = b; lensGo(b); selLater(2000); b.classList.remove("launch"); void b.offsetWidth; b.classList.add("launch"); } else lensRest();
  });
  document.addEventListener("dragover", e => { if (hasFiles(e)) e.preventDefault(); }); document.addEventListener("drop", e => { if (hasFiles(e) && !dock.contains(e.target)) e.preventDefault(); });
  // zona sentuh dikirim ke proses utama (dock tembus klik di luar zona ini; tetap menerima file yang diseret)
  let rk = "";
  function pushRects() {
    const d = dock.getBoundingClientRect(), out = [{ x: d.left - 4, y: d.top - topPad, w: d.width + 8, h: d.height + topPad + 14 }];
    if (shown(pv)) { const r = pv.getBoundingClientRect(); out.push({ x: r.left, y: r.top, w: r.width, h: Math.max(r.height, d.top - r.top) }); }
    if (awOpen && shown(aw)) { const r = aw.getBoundingClientRect(); out.push({ x: r.left, y: r.top, w: r.width, h: Math.max(r.height, d.top - r.top) }); }
    if (searchOpen) { const r = sp.getBoundingClientRect(); out.push({ x: r.left, y: r.top, w: r.width, h: Math.max(r.height, d.top - r.top) }); }
    const o = out.map(r => ({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) })), k = JSON.stringify(o); if (k !== rk) { rk = k; D.rects(o); }
  }
  setInterval(pushRects, 90); pushRects(); addEventListener("resize", () => { pushRects(); lensRest(); });
})();
