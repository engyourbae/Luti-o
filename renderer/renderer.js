/* Luti'o — antarmuka pulau (final). Pegas untuk ukuran; semua tab, notifikasi, rapat, sistem, robot, i18n. */
(() => {
  "use strict";
  const A = window.atol, $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), pad = n => String(n).padStart(2, "0");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let S = {}, lang = "id";
  const L = s => (lang === "en" && window.EN[s]) || s;
  // tulis innerHTML hanya bila isinya berubah: menulis ulang isi yang sama membuat ikon/teks berkedip (Glitter)
  const setHtml = (e, h) => { if (e && e._h !== h) { e._h = h; e.innerHTML = h; } };
  const today = () => new Date().toDateString(), isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  /* ---------- pegas ---------- */
  // v1.2.0: pegas "critically damped" bentuk tertutup (tanpa integrasi numerik): tidak pernah overshoot, tidak ada langkah mundur/snap mendadak, kecepatan tetap kontinu saat target berganti di tengah animasi.
  class Spr { constructor(x, w = 20) { this.x = this.t = x; this.v = 0; this.w = w; }
    step(dt) { if (dt > 0) { const w = this.w, d = this.x - this.t, e = Math.exp(-w * dt), b = this.v + w * d; this.x = this.t + (d + b * dt) * e; this.v = (this.v - w * b * dt) * e; }
      if (Math.abs(this.v) > 25 || Math.abs(this.x - this.t) > 1) return true; /* v1.5.7: berhenti saat sisa < 1 px (sudah di bawah kuantisasi layar), tanpa ekor merayap */ this.x = this.t; this.v = 0; return false; } }
  const isl = $("#isl"), sw = new Spr(170), sh = new Spr(36), sr = new Spr(18); let raf = 0, last = 0;
  const radii = () => { const r = sr.x, t = S.shape === "notch" ? 0 : r; return `${t}px ${t}px ${r}px ${r}px`; };
  // ukuran pulau dibulatkan ke kelipatan 2 piksel PERANGKAT: tengah pulau selalu jatuh di piksel bulat, jadi isi (teks/ikon) tidak bergeser 0,5 px tiap frame (sumber "goyang")
  const snap = v => { const q = 2 / Math.max(.5, (window.devicePixelRatio || 1) * zoom()); return Math.round(v / q) * q; };
  // v1.5.2: notch = SATU siluet. Satu path SVG (#nsh) menggambar badan + telinga cekung kiri/kanan + sudut bawah melengkung halus (kurva kubik berkelanjutan, ala Apple), dihitung dari ukuran pegas yang sama dengan pulau, jadi selalu ikut animasi, ukuran mini, zoom, dan posisi kiri/kanan. #clip dipotong dengan bentuk badan yang sama.
  isl.insertAdjacentHTML("afterbegin", '<svg id="nsh" aria-hidden="true"><path d=""/></svg>');
  const nPath = isl.querySelector("#nsh path"), clipEl = $("#clip"), bgEl = $("#bgimg"); let nKey = "";
  const notchFit = mv => { // v1.5.6: mv = pulau sedang beranimasi; potongan isi (#clip) cukup border-radius selama bergerak, path penuh dipasang saat berhenti
    if (S.shape !== "notch") { if (nKey) { nKey = ""; clipEl.style.clipPath = ""; ["clipPath", "left", "top", "right", "bottom"].forEach(q => (bgEl.style[q] = "")); } return; }
    const w = snap(Math.max(sw.x, 8)), h = snap(Math.max(sh.x, 8)), bc = document.body.classList, eL = !bc.contains("pos-left"), eR = !bc.contains("pos-right");
    // o: siluet menembus 3px ke atas tepi layar (jendela memotongnya), jadi ujung telinga tidak pernah menipis menjadi celah di atas, di DPI/skala berapa pun.
    // Ey/Ex: telinga makin besar mengikuti tinggi pulau (sampai 34px) dan lebih lebar daripada tinggi (1,45x), sehingga lengkung cekung sisi atas notch jelas terlihat dan mulus seperti notch Apple.
    const rr = Math.max(0, Math.min(sr.x * 1.3, w / 2, h * .6)), Ey = Math.max(3, Math.min(34, h * .42, h - rr)), Ex = Ey * 1.45, k = .7, c = .6, o = 3, f = n => +n.toFixed(2);
    const key = [w, h, rr, eL, eR].map(x => typeof x === "number" ? f(x) : x).join();
    if (key === nKey && !mv) return; nKey = mv ? "" : key;
    // satu generator path untuk semua lapisan (dx, dy = geseran koordinat), jadi isi, latar pulau, dan potongan isi memakai lengkung yang persis sama
    const sil = (dx, dy, body) => {
      const P = (x, y) => f(x + dx) + " " + f(y + dy);
      const bot = `L ${P(0, h - rr)} C ${P(0, h - rr + rr * c)} ${P(rr - rr * c, h)} ${P(rr, h)} L ${P(w - rr, h)} C ${P(w - rr + rr * c, h)} ${P(w, h - rr + rr * c)} ${P(w, h - rr)}`;
      if (body) return `M ${P(0, -o)} L ${P(0, 0)} ${bot} L ${P(w, -o)} Z`;
      return (eL ? `M ${P(-Ex, -o)} C ${P(-Ex + k * Ex, -o)} ${P(0, Ey - k * (Ey + o))} ${P(0, Ey)} ` : `M ${P(0, -o)} L ${P(0, 0)} `) + bot + (eR ? ` L ${P(w, Ey)} C ${P(w, Ey - k * (Ey + o))} ${P(w + Ex - k * Ex, -o)} ${P(w + Ex, -o)} Z` : ` L ${P(w, -o)} Z`);
    };
    nPath.setAttribute("d", sil(0, 0));
    clipEl.style.clipPath = mv ? "" : `path("${sil(0, 0, true)}")`;
    // latar pulau (Aurora, Nusa, dll) ikut siluet penuh: kotaknya diperlebar ke area telinga lalu dipotong dengan bentuk yang sama (bukan hanya badan), supaya telinga tidak lebih gelap/beda dari badan
    bgEl.style.left = f(-Ex) + "px"; bgEl.style.right = f(-Ex) + "px"; bgEl.style.top = -o + "px"; bgEl.style.bottom = "0px";
    bgEl.style.clipPath = `path("${sil(Ex, o)}")`;
  };
  const tick = ts => { const dt = last ? Math.min(.05, Math.max(0, (ts - last) / 1000)) : 0; last = ts; const a = [sw, sh, sr].map(s => s.step(dt)).some(Boolean);
    isl.style.width = snap(Math.max(sw.x, 8)) + "px"; isl.style.height = snap(Math.max(sh.x, 8)) + "px"; isl.style.borderRadius = radii(); notchFit(a); report(); if (a) raf = requestAnimationFrame(tick); else { raf = 0; last = 0; } };
  // lebar halaman kapsul digenapkan supaya tengahnya bulat (translate -50% tidak jatuh di setengah piksel)
  const goto = (w, h) => { if (mode === "pill") { pgs.pill.style.setProperty("--pw", Math.ceil(w / 2) * 2 + "px"); pgs.pill.style.setProperty("--ph", Math.ceil(h / 2) * 2 + "px"); } sw.t = w; sh.t = h; sr.t = Math.min(h / 2, 26); if (!raf) { last = 0; raf = requestAnimationFrame(tick); } report(); };
  // v1.5.7: mode buka "Klik" (S.openMode): saat disentuh kapsul hanya membesar sedikit (peek), klik baru membuka penuh
  const robotPoke = () => { try { [$("#rb"), $("#miniEyes")].forEach(e => e && e.classList.toggle("poke", peek)); } catch {} };
  let peek = false; const pillGo = () => goto(pw() + (peek ? 14 : 0), ph() + (peek ? 6 : 0));
  const zoom = () => (S.sizeEff || S.size || 100) / 100;
  /* laporkan kotak pulau ke proses utama: jendela transparan tembus klik, hanya kotak ini yang menangkap mouse */
  let lastR = "", tabHold = false;
  const report = () => { if (tabHold) { if (lastR !== "H") { lastR = "H"; A.rect({ x: 0, y: 0, w: 9999, h: 9999 }); } return; } const r0 = isl.getBoundingClientRect(), z = zoom(), f = r0.width / Math.max(sw.x, 8), k = z !== 1 && Math.abs(f - 1) < Math.abs(f - z) ? z : 1, r = { left: r0.left * k, top: r0.top * k, width: r0.width * k, height: r0.height * k }, gone = document.body.classList.contains("gone"), gx = Math.max(1, sw.t / Math.max(sw.x, 8)), gy = Math.max(1, sh.t / Math.max(sh.x, 8)), bc = document.body.classList, dw = r.width * (gx - 1); /* v1.5.2: saat membesar, kotak sentuh langsung seukuran tujuan (bukan ukuran sementara) agar hover tidak lepas di tengah animasi */ r.width += dw; r.left -= bc.contains("pos-left") ? 0 : bc.contains("pos-right") ? dw : dw / 2; r.height *= gy; const kk = gone ? "0" : [r.left, r.top, r.width, r.height].map(Math.round).join(","); if (kk === lastR) return; lastR = kk; A.rect(gone ? { x: 0, y: 0, w: 0, h: 0 } : { x: r.left, y: r.top, w: r.width, h: r.height }); };

  /* ---------- mode: pill / alert / open ---------- */
  const pgs = { pill: $("#pgPill"), alert: $("#pgAlert"), osd: $("#pgOsd"), chg: $("#pgChg"), open: $("#pgOpen") };
  const TH = { music: 214, time: 214, rem: 252, water: 204, day: 336, cal: 262, prayer: 240, shelf: 240, phone: 410, clip: 262, note: 230, ask: 300, cap: 172, style: 300, ctl: 304, musicNL: 136 }; // musicNL: tab Musik tanpa area lirik (214 - 78 lirik - 10 jarak + sedikit napas)
  const TABS = [["music", "music", "Musik"], ["time", "timer", "Waktu"], ["rem", "eye", "Pengingat"], ["water", "drop", "Minum"], ["day", "sun", "Hari"], ["cal", "cal", "Kalender"], ["prayer", "moon", "Sholat"], ["shelf", "shelf", "Shelf"], ["phone", "phone", "HP"], ["clip", "clip", "Klip"], ["note", "note", "Catatan"], ["ask", "spark", "Tanya"], ["cap", "capture", "Tangkap"], ["style", "palette", "Gaya"], ["ctl", "ctl", "Kontrol"], ["set", "gear", "Setelan"]];
  // v1.5.5 bagian 1: bar navigasi bawah gaya ReyLand; tab aktif jadi pil berlabel dengan warna sendiri
  const TCOL = { music: "#f472b6", time: "#f59e0b", rem: "#a855f7", water: "#22d3ee", day: "#ef4444", cal: "#fb7185", prayer: "#22c55e", shelf: "#38bdf8", phone: "#a78bfa", clip: "#fbbf24", note: "#facc15", ask: "#c084fc", cap: "#14b8a6", style: "#e879f9", ctl: "#94a3b8" };
  let appMode = "normal", fsMode = false, ddCloseAll = () => {}, pillKind = "";
  let pillH = 36; // v1.5.3: mode kecil = aturan per aplikasi "Kecil" ATAU mode tampil global "Diperkecil" (S.vis = "mini"); ukuran dari S.miniSize (40-150%)
  const miniOn = () => appMode === "mini" || S.vis === "mini", mz = () => Math.max(40, Math.min(150, +S.miniSize || 100)) / 100;
  const pw = () => (miniOn() ? Math.max(24, Math.round(58 * mz())) : pillW), ph = () => (miniOn() ? Math.max(10, Math.round(20 * mz())) : pillH);
  let mode = "pill", tab = "music", alertTimer = 0, closeTimer = 0, shrinkTimer = 0, pillW = 170, dragging = false, alertLiveFlag = false, lastLive = false;
  const winSize = () => {}; // jendela berukuran tetap: hanya CSS yang beranimasi
  const show = m => { mode = m; document.body.classList.toggle("on-pill", m === "pill"); Object.entries(pgs).forEach(([k, p]) => p.classList.toggle("on", k === m));
    // v1.6.0: notifikasi bertombol (adzan, aplikasi, pembaruan) memberi tahu proses utama agar tetap tampil dan bisa diklik walau ada aplikasi layar penuh
    const lv = m === "alert" && alertLiveFlag; if (lv !== lastLive) { lastLive = lv; try { A.alertLive(lv); } catch {} } };
  let closedAt = 0;
  function toPill() { peek = false; robotPoke(); ddCloseAll(); if (mode === "open") closedAt = Date.now(); show("pill"); pillGo(); clearTimeout(shrinkTimer); }
  function openIsl(t) {
    clearTimeout(closeTimer); clearTimeout(shrinkTimer); clearTimeout(alertTimer);
    if (mode === "open" && (!t || t === tab) && t !== "ask") return; // v1.5.2: sudah terbuka di tab yang sama, jangan ulang animasi halaman
    if (t) tab = t; show("open"); setTab(tab);
  }
  // v1.5.7: animasi pindah tab dirombak. Urutan: (1) isi tab dirender SEBELUM tampil (tidak ada kerja DOM / geser isi saat animasi), (2) bar tab bergeser lewat tween 180 ms sendiri (bukan scroll-behavior smooth yang lanjut bergerak setelah pulau berhenti), (3) pegas ukuran + fade halaman dimulai bersamaan dan selesai bersamaan.
  let scRaf = 0, tabPress = null, tabSwallow = false;
  function scrollTab(t) {
    const bt = $(`.tabs button[data-t="${t}"]`), sc = bt && bt.parentElement; if (!sc || !sc.classList.contains("tscr")) return;
    const to = Math.max(0, bt.offsetLeft - (sc.clientWidth - 110) / 2), from = sc.scrollLeft; cancelAnimationFrame(scRaf); if (Math.abs(to - from) < 2) return;
    const t0 = performance.now(), st = ts => { const k = Math.min(1, (ts - t0) / 180); sc.scrollLeft = from + (to - from) * (1 - Math.pow(1 - k, 3)); if (k < 1) scRaf = requestAnimationFrame(st); }; scRaf = requestAnimationFrame(st);
  }
  function renderTab(t) {
    if (t === "cal") { cSel = new Date(); cView = new Date(cSel.getFullYear(), cSel.getMonth(), 1); renderCalTab(); } if (t === "ctl") loadCtl(); if (t === "note") renderNotes(); if (t === "phone") loadGal();
    document.querySelectorAll(".pane.hist,.pane.winp").forEach(p => p.classList.remove("hist", "winp")); if (t === "clip") renderClip(); if (t === "shelf") renderShelf(); if (t === "prayer") { pKey = ""; pAnim = true; renderPrayer(); } if (t === "day") renderDay(); if (t === "style") renderStyle(); if (t === "rem") renderRem(); if (t === "water") renderWater();
  }
  // v1.6.0: lensa kaca cair di bawah tab aktif: pegas kurang teredam (membal) dan melar mengikuti kecepatan, tepinya berpelangi
  class JS_ { constructor(x) { this.x = this.t = x; this.v = 0; } step(dt) { const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-320 * (this.x - this.t) - 17 * this.v) * h; this.x += this.v * h; } } get live() { return Math.abs(this.v) > .4 || Math.abs(this.x - this.t) > .25; } }
  class JK_ extends JS_ { step(dt) { const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-250 * (this.x - this.t) - 10 * this.v) * h; this.x += this.v * h; } } get live() { return Math.abs(this.v) > .02 || Math.abs(this.x - this.t) > .004; } } // v1.6.2: pegas skala gel (lebih membal)
  const TL = { x: new JS_(0), w: new JS_(40), k: new JK_(1), raf: 0, last: 0, ready: false };
  function paintLens() { const ln = $(".tlens"); if (!ln) return; const st = Math.min(.22, Math.abs(TL.x.v) / 3200), k = TL.k.x, sx = k * (1 + st), sy = k * (1 - st * .45); ln.style.width = Math.max(16, TL.w.x) + "px"; ln.style.transform = `translate3d(${TL.x.x.toFixed(2)}px,0,0) scale(${sx.toFixed(3)},${sy.toFixed(3)})`; }
  function lensTick(ts) { const dt = Math.min(.034, (ts - TL.last) / 1000); TL.last = ts; TL.x.step(dt); TL.w.step(dt); TL.k.step(dt); paintLens(); TL.raf = TL.x.live || TL.w.live || TL.k.live ? requestAnimationFrame(lensTick) : 0; }
  function lensTab(jump) {
    const bt = $(".tabs .tscr button.on"), ln = $(".tlens"); if (!ln) return; if (!bt) { ln.classList.remove("on"); return; }
    if (tabPress) return; ln.style.setProperty("--lc", bt.style.getPropertyValue("--tc") || "var(--acc)"); TL.x.t = bt.offsetLeft; TL.w.t = bt.offsetWidth;
    if (jump || !TL.ready) { TL.x.x = TL.x.t; TL.w.x = TL.w.t; TL.x.v = TL.w.v = 0; TL.ready = true; paintLens(); ln.classList.add("on"); return; }
    ln.classList.add("on"); if (!TL.raf) { TL.last = performance.now(); TL.raf = requestAnimationFrame(lensTick); }
  }
  function setTab(t) {
    tab = t; $$(".tabs button[data-t]").forEach(b => b.classList.toggle("on", b.dataset.t === t)); lensTab();
    // v1.6.2: matahari (tab Hari) dan bulan (tab Sholat) terbit dari sisi timur ke posisinya setiap tab dibuka
    if (t === "day" || t === "prayer") { const bt = $(`.tabs button[data-t="${t}"]`); if (bt) { bt.classList.remove("rise"); void bt.offsetWidth; bt.classList.add("rise"); setTimeout(() => bt.classList.remove("rise"), 1100); } }
    scrollTab(t); renderTab(t);
    $$(".pane").forEach(p => p.classList.toggle("on", p.dataset.t === t));
    goto(560, 44 + (t === "music" ? musicH() : TH[t]));
    if (t === "ask") setTimeout(() => { A.focus(); $("#aIn").focus(); }, 350);
  }
  const pinned = () => /INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || "") && isl.contains(document.activeElement);
  const scheduleClose = () => { clearTimeout(closeTimer); closeTimer = setTimeout(() => { if (pinned() || dragging) return scheduleClose(); if (mode === "open") toPill(); }, 650); };
  /* hover ditentukan proses utama (jendela tembus klik), kirim sinyal masuk/keluar */
  let inside = false;
  A.onHover(v => { inside = v;
    if (S.openMode === "click") { if (mode === "pill") { if (!fsMode && peek !== v) { peek = v; pillGo(); robotPoke(); } } else if (v) clearTimeout(closeTimer); else if (mode === "open") scheduleClose(); return; }
    if (v) { clearTimeout(closeTimer); if (mode === "pill" && !fsMode) { const w = 380 - (Date.now() - closedAt); if (w > 0) setTimeout(() => { if (inside && mode === "pill" && !fsMode) openIsl(); }, w); /* v1.5.2: baru menutup, tunggu animasi selesai lalu buka hanya bila kursor masih di atasnya */ else openIsl(); } } else if (mode === "open") scheduleClose(); });
  document.addEventListener("pointerdown", e => { if (e.button === 0 && S.openMode === "click" && mode === "pill" && !(rec && e.target.closest && e.target.closest("#pillTxt"))) { peek = false; openIsl(); } }, true);
  window.addEventListener("blur", () => { const a = document.activeElement; if (a && a !== document.body) a.blur(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && mode !== "pill") { if (document.activeElement) document.activeElement.blur(); toPill(); } });

  let adz = null;
  function beep() { try { const ac = new AudioContext(); [660, 880].forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.value = .0001; o.connect(g); g.connect(ac.destination);
    const t0 = ac.currentTime + i * .18; g.gain.exponentialRampToValueAtTime(.12, t0 + .02); g.gain.exponentialRampToValueAtTime(.0001, t0 + .3); o.start(t0); o.stop(t0 + .32); }); setTimeout(() => { try { ac.close(); } catch {} }, 900); } catch {} }
  const alEl = $(".al");
  const setIco = k => { const e = $("#alIco"); e.style.backgroundImage = ""; e.classList.remove("img"); if (/^data:image/.test(k)) { e.innerHTML = ""; e.style.backgroundImage = `url(${k})`; e.classList.add("img"); } else if (IC.has(k)) e.innerHTML = IC(k, 20); else e.textContent = k; };
  let alertGo = null;
  /* notify(ico, judul, isi, ms, {tombol}, opsi {quiet, expand}) */
  function notify(ico, title, sub, ms = 6000, btn, o = {}) {
    clearTimeout(alertTimer); setIco(ico); alertGo = o.go || null; alertLiveFlag = !!(btn || o.go); alEl.classList.toggle("go", !!alertGo); $("#alT").textContent = title; $("#alS").textContent = sub || ""; alEl.classList.remove("ex");
    const b = $("#alBtn"); b.hidden = !btn; if (btn) { b.textContent = L(btn.t); b.onclick = () => { btn.f(); }; }
    if (mode !== "open") { show("alert"); goto(400, 72); lastR = ""; report(); alertTimer = setTimeout(() => { if (mode === "alert") toPill(); }, ms); }
    if (!o.quiet) beep();
  }
  pgs.alert.addEventListener("pointerenter", () => { clearTimeout(alertTimer); if (!alEl.classList.contains("ex") && $("#alS").textContent.length > 70) { alEl.classList.add("ex"); goto(400, 132); } });
  pgs.alert.addEventListener("pointerleave", () => { alertTimer = setTimeout(() => mode === "alert" && toPill(), 2500); });
  pgs.alert.addEventListener("click", e => { if (e.target.closest("button")) return; if (alertGo) { const f = alertGo; alertGo = null; f(); toPill(); } else openIsl(); });
  const toast = (ico, t, sub) => notify(ico, t, sub || "", 1800, null, { quiet: true });
  /* OSD volume/kecerahan di pulau: ikon + bar persen (transform saja). Tidak tampil saat pulau terbuka (slider di tab sudah menunjukkan nilainya). */
  function osd(kind, pct, muted) {
    if (S.osdOn === false || mode === "open") return; pct = clamp(Math.round(+pct || 0), 0, 100);
    const el = $("#osd"), ik = kind === "bri" ? "sun" : muted || pct === 0 ? "mute" : "volume", oi = $("#osdI");
    el.classList.toggle("mut", !!muted); $("#osdB").style.transform = `scaleX(${muted ? 0 : pct / 100})`; $("#osdN").textContent = muted ? "0" : pct;
    if (osdKey !== ik) { osdKey = ik; oi.innerHTML = IC(ik, 22); oi.classList.remove("pop"); void oi.offsetWidth; oi.classList.add("pop"); }
    if (mode !== "osd") { clearTimeout(alertTimer); clearTimeout(chgT); show("osd"); goto(300, 52); }
    clearTimeout(osdT); osdT = setTimeout(() => { if (mode === "osd") { osdKey = ""; toPill(); } }, 2200);
  }
  /* animasi charger: "plug" = kabel dicolokkan, "full" = baterai penuh. Warna ikut tema/aksen (--acc). */
  let cntRaf = 0;
  function chargeAnim(kind, pct) {
    if (S.chargeAnim === false || mode === "open") return; const full = kind === "full", f = $("#chgF"), p = clamp(Math.round(pct), 0, 100);
    $("#chg").classList.toggle("full", full); $("#chgL").textContent = L(full ? "Baterai penuh" : "Mengisi daya");
    f.style.transition = "none"; f.style.transform = "scaleX(0)"; void f.offsetWidth; f.style.transition = ""; f.style.transform = `scaleX(${p / 100})`;
    cancelAnimationFrame(cntRaf); const t0 = performance.now(), el = $("#chgP"), step = ts => { const k = clamp((ts - t0) / 900, 0, 1); el.textContent = Math.round(p * (1 - Math.pow(1 - k, 3))) + "%"; if (k < 1) cntRaf = requestAnimationFrame(step); }; cntRaf = requestAnimationFrame(step);
    clearTimeout(alertTimer); clearTimeout(osdT); clearTimeout(chgT); show("chg"); goto(320, 84);
    chgT = setTimeout(() => { if (mode === "chg") toPill(); }, full ? 3800 : 3000);
  }

  /* ---------- tab bar ---------- */
  $$(".pane").forEach(p => (p.style.height = TH[p.dataset.t] + "px"));
  const tabBtn = ([k, i, l]) => `<button data-t="${k}" title="${l}" style="--tc:${TCOL[k] || "var(--acc)"}">${IC(i, 17)}<span>${l}</span></button>`;
  $("#tabs").innerHTML = `<button class="tnav" data-d="-1" title="◀">${IC("arrowl", 13)}</button><div class="tscr"><i class="tlens"><i class="dsp"></i><i class="rim"></i></i>${TABS.filter(t => t[0] !== "set").map(tabBtn).join("")}</div>${tabBtn(TABS[TABS.length - 1])}<button class="tnav" data-d="1" title="▶">${IC("arrowl", 13)}</button>`;
  $("#tabs").addEventListener("click", e => { if (tabSwallow) return; const b = e.target.closest("button"); if (!b) return; if (b.dataset.d) { $(".tscr").scrollBy({ left: 170 * +b.dataset.d }); return; } if (b.dataset.t === "set") { A.openSettings(); return; } setTab(b.dataset.t); });
  /* v1.6.2: lensa tab "mendarat" di tab aktif dan tidak ikut kursor. Klik 1x = lensa pindah. Tahan lalu geser = lensa membesar seperti gel kaca dan ikut kursor; saat dilepas ia mengempis, mendarat di tab terdekat, dan di situ tab berpindah. */
  (() => {
    const sc = $(".tscr"); if (!sc) return; let timer = 0, lx = 0;
    const btns = () => $$(".tabs .tscr button[data-t]"), nearest = x => { let b = null, d = 1e9; btns().forEach(q => { const c = q.offsetLeft + q.offsetWidth / 2, dd = Math.abs(x - c); if (dd < d) { d = dd; b = q; } }); return b; };
    const local = cx => cx - sc.getBoundingClientRect().left + sc.scrollLeft;
    const kick = () => { if (!TL.raf) { TL.last = performance.now(); TL.raf = requestAnimationFrame(lensTick); } };
    const follow = () => {
      if (!tabPress || !tabPress.moved) return; const r = sc.getBoundingClientRect(); if (lx < r.left + 26) sc.scrollLeft -= 7; else if (lx > r.right - 26) sc.scrollLeft += 7;
      const px = local(lx), u = nearest(px) || tabPress.btn; tabPress.under = u; const w = u.offsetWidth + 6; TL.w.t = w; TL.x.t = Math.max(-4, Math.min(sc.scrollWidth - w + 4, px - w / 2)); kick();
    };
    sc.addEventListener("pointerdown", e => {
      if (e.button !== 0) return; const b = e.target.closest("button[data-t]"); if (!b) return;
      tabPress = { btn: b, x: e.clientX, moved: false, under: b }; lx = e.clientX; tabHold = true; lastR = ""; report(); dragging = true;
      const ln = $(".tlens"); if (ln) { ln.style.setProperty("--lc", b.style.getPropertyValue("--tc") || "var(--acc)"); ln.classList.add("on", "hold"); } TL.ready = true;
      TL.x.t = b.offsetLeft; TL.w.t = b.offsetWidth; TL.k.t = 1.32; kick(); clearInterval(timer); timer = setInterval(follow, 16);
    });
    document.addEventListener("pointermove", e => { if (!tabPress) return; lx = e.clientX; if (!tabPress.moved && Math.abs(e.clientX - tabPress.x) < 5) return; tabPress.moved = true; follow(); });
    const end = cancel => {
      if (!tabPress) return; const p = tabPress; tabPress = null; clearInterval(timer); tabHold = false; dragging = false; lastR = ""; report(); TL.k.t = 1; const ln = $(".tlens"); if (ln) ln.classList.remove("hold");
      const t = cancel ? null : (p.moved ? p.under : p.btn);
      if (p.moved) { tabSwallow = true; setTimeout(() => (tabSwallow = false), 80); }
      if (t) { if (t.dataset.t === tab) lensTab(); else setTab(t.dataset.t); } else lensTab();
    };
    document.addEventListener("pointerup", () => end(false)); document.addEventListener("pointercancel", () => end(true)); window.addEventListener("blur", () => end(true));
  })();

  /* ---------- sistem: caps, volume, kecerahan, mic, kamera, baterai, rapat ---------- */
  let sys = {}, first = true, lastPlug = 0, fullShown = false, osdT = 0, chgT = 0, osdKey = "", meet = null, batWarn = 0, volHold = 0, vLoc = 0, mLoc = false, wheelAcc = 0; // volHold: sesaat setelah mengubah volume sendiri, nilai dari sistem yang basi tidak boleh menimpa UI
  let meetPrev = null, mtg = { mic: "", cam: "" }, mtgBusy = 0;
  const MEETS = [[/^zoom$/i, /zoom meeting|zoom workplace/i, "Zoom"], [/teams/i, /meeting|rapat|\| microsoft teams/i, "Teams"], [/chrome|msedge|firefox|brave|opera/i, /meet - |google meet/i, "Meet"]];
  A.onSys(d => {
    const p = sys; if (d.key) volHold = 0; else if (performance.now() < volHold) d = { ...d, vol: vLoc, vmute: mLoc }; /* d.key = dari tombol fisik volume: jangan ditahan, OSD harus tampil */ sys = d; syncVol(); if (tab === "ctl" && mode === "open") drawCtl();
    if (!first && S.osdOn !== false) {
      if (p.caps !== undefined && d.caps !== p.caps) toast("caps", L(d.caps ? "Caps Lock menyala" : "Caps Lock mati"));
      if (p.vol !== undefined && (d.vol !== p.vol || d.vmute !== p.vmute)) osd("vol", d.vmute ? 0 : d.vol, !!d.vmute);
      if (p.bri !== undefined && d.bri !== undefined && d.bri !== p.bri) osd("bri", d.bri);
      if (S.chargeAnim !== false && p.ac !== undefined && d.ac !== undefined && d.bat !== undefined) {
        if (!p.ac && d.ac && Date.now() - lastPlug > 4000) { lastPlug = Date.now(); if (d.bat >= 100) { fullShown = true; chargeAnim("full", 100); } else { fullShown = false; chargeAnim("plug", d.bat); } }
        else if (d.ac && d.bat >= 100 && !fullShown) { fullShown = true; chargeAnim("full", 100); }
      }
      if (!d.ac || (d.bat !== undefined && d.bat < 100)) fullShown = false;
      if (p.micmute !== undefined && d.micmute !== p.micmute && d.micmute !== null) toast("mic", L(d.micmute ? "Mic bisu" : "Mic menyala"));
      if (S.batOn !== false && d.bat !== undefined && !d.ac) { const lv = d.bat <= 10 ? 10 : d.bat <= 20 ? 20 : 0; if (lv && batWarn !== lv) { batWarn = lv; notify("battery", `${L("Baterai lemah")} ${d.bat}%`, L("Colokkan charger"), 7000); } if (!lv) batWarn = 0; }
      if (d.ac) batWarn = 0;
    }
    if (first) fullShown = !!d.ac && d.bat >= 100;
    first = false;
    meet = null; for (const w of d.win ? [].concat(d.win) : []) { const [n, t] = [w.split("|")[0], w.slice(w.indexOf("|") + 1)]; const m = MEETS.find(x => x[0].test(n) && x[1].test(t)); if (m) { meet = m[2]; break; } }
    if (meet !== meetPrev) { meetPrev = meet; mtg = { mic: "", cam: "" }; if (meet) setTimeout(meetSync, 1200); }
    pillKey = ""; renderPill(); robot();
  });
  /* ---------- mata hidup (v1.2.0 bagian 2) ----------
     Satu mesin untuk robot (#rb) dan mata mode mini (#miniEyes). Status = atribut data-ex / data-bl / data-slow (CSS di style.css; hanya transform/opacity).
     Eyes.set(nama) memaksa ekspresi; Eyes.lock(true) = kondisi tetap (rec/angry/hot/sleepy/musik ms-*) mengalahkan ekspresi acak.
     Eyes.gaze(x,y) / Eyes.follow(on) disiapkan untuk Bagian 3 (mata mengikuti kursor). */
  const Eyes = (() => {
    const EX = [["neutral", 36], ["lookl", 11], ["lookr", 11], ["think", 7], ["smile", 12], ["happy", 8], ["angry", 3], ["tired", 6], ["surprised", 6], ["dot", 5]]; // bobot: diam paling sering
    const HOLD = { lookl: [900, 1800], lookr: [900, 1800], think: [1500, 2600], smile: [2500, 4500], happy: [1800, 3200], angry: [1400, 2400], tired: [3200, 5500], surprised: [900, 1400], dot: [1100, 2200] };
    const rnd = (a, b) => a + Math.random() * (b - a), els = () => [$("#rb"), $("#miniEyes")].filter(Boolean);
    let cur = "neutral", blinking = false, locked = false, folw = false, tEx = 0, tBl = 0, tSc = 0, gx = 0, gy = 0, sx = 0, sy = 0, ox = 0, oy = 0, raf = 0, lt = 0;
    const attr = (k, v) => els().forEach(e => e.setAttribute(k, v));
    /* v1.2.11 (tahap 2): satu loop rAF menghaluskan (ease, berbasis waktu) gabungan arah kursor (gx,gy) + lirikan kecil acak (sx,sy); berhenti sendiri saat diam. */
    function draw(t) {
      raf = 0; const dt = Math.min(48, lt ? t - lt : 16.7); lt = t; const k = 1 - Math.pow(1 - .17, dt / 16.7), tx = gx + sx, ty = gy + sy;
      ox += (tx - ox) * k; oy += (ty - oy) * k; const done = Math.abs(tx - ox) < .015 && Math.abs(ty - oy) < .015; if (done) { ox = tx; oy = ty; lt = 0; }
      const X = Math.round(ox * 8) / 8, Y = Math.round(oy * 8) / 8; els().forEach(e => { e.style.setProperty("--fx", X + "px"); e.style.setProperty("--fy", Y + "px"); });
      if (!done) raf = requestAnimationFrame(draw);
    }
    const go = () => { if (!raf) raf = requestAnimationFrame(draw); };
    function saccade() { // micro-saccade: lirikan kecil acak, kadang kembali setengah jalan; tidak aktif saat kondisi tetap / menguap / tersembunyi
      clearTimeout(tSc);
      tSc = setTimeout(() => {
        const r = $("#rb");
        if (!locked && !document.hidden && cur !== "yawn" && cur !== "happy" && !(r && r.matches(".sleepy,.ms-eq"))) {
          const a = Math.random() * 6.283, m = rnd(.3, .9) * (folw ? .5 : 1); sx = Math.cos(a) * m; sy = Math.sin(a) * m * .6; go();
          if (Math.random() < .5) setTimeout(() => { sx *= .25; sy *= .25; go(); }, rnd(260, 650));
        } else if (sx || sy) { sx = sy = 0; go(); }
        saccade();
      }, rnd(700, 2600));
    }
    const paint = n => { cur = n; attr("data-ex", locked ? "" : n); attr("data-slow", !locked && (n === "tired" || n === "yawn") ? "1" : "0"); };
    const pick = () => { let r = Math.random() * EX.reduce((a, x) => a + x[1], 0); for (const [n, w] of EX) { if ((r -= w) < 0) return n; } return "neutral"; };
    const next = () => { clearTimeout(tEx); tEx = setTimeout(rand, rnd(2500, 8000)); };
    const run = (steps, i = 0) => { clearTimeout(tEx); if (locked) return; if (i >= steps.length) { paint("neutral"); return next(); } paint(steps[i][0]); if (i === 0 && Math.random() < .35) setTimeout(() => blink(), 60); tEx = setTimeout(() => run(steps, i + 1), steps[i][1]); };
    const hold = n => rnd(...HOLD[n]);
    function seq(n) {
      if (n === "lookl" || n === "lookr") { const o = n === "lookl" ? "lookr" : "lookl"; return Math.random() < .4 ? [[n, hold(n)], [o, hold(o)]] : [[n, hold(n)]]; } // kadang kiri lalu kanan
      if (n === "tired") return Math.random() < .45 ? [[n, hold(n) * .6], ["yawn", 1100], [n, 900]] : [[n, hold(n)]];                              // sesekali menguap
      return [[n, hold(n)]];
    }
    function rand() { if (locked || document.hidden) return next(); let n = pick(); if (folw && (n === "lookl" || n === "lookr" || n === "think")) n = "neutral"; if (n === "neutral") return next(); run(seq(n)); }
    const canBlink = () => { const r = $("#rb"); return !document.hidden && cur !== "happy" && cur !== "yawn" && cur !== "dot" && !(r && r.matches(".sleepy,.ms-happy,.ms-eq")); };
    function blink(slowReq) { // data-bl: 1 = kedip normal (~260 ms), 2 = kedip lambat/ngantuk (~440 ms). Animasinya (CSS blk1/blk2): kelopak atas turun & bawah naik ke tengah, tertutup sesaat, lalu membuka lagi.
      if (blinking || !canBlink()) return; blinking = true; const slow = slowReq || cur === "tired"; attr("data-bl", slow ? "2" : "1"); if (Eyes.onBlink) Eyes.onBlink(slow);
      setTimeout(() => { attr("data-bl", "0"); blinking = false; }, slow ? 470 : 290);
    }
    function loopBlink() { // interval acak; kadang ganda, kadang lambat
      clearTimeout(tBl);
      tBl = setTimeout(() => {
        const q = Math.random(); blink(q > .94);
        if (cur !== "tired" && q < .14) setTimeout(() => blink(), rnd(380, 520));
        loopBlink();
      }, cur === "tired" ? rnd(3500, 8000) : rnd(2200, 6500));
    }
    return {
      start() { paint("neutral"); attr("data-bl", "0"); next(); loopBlink(); saccade(); },
      set(n, ms) { clearTimeout(tEx); if (locked) return; run(ms ? [[n, ms]] : [[n, HOLD[n] ? hold(n) : 2000]]); },
      lock(on) { on = !!on; if (on === locked) return; locked = on; clearTimeout(tEx); if (on) paint("neutral"); else { paint("neutral"); next(); } },
      follow(on) { folw = !!on; },
      gaze(x, y) { gx = x; gy = y; go(); },
      get cur() { return cur; }
    };
  })();

  /* ---------- idle tubuh robot (v1.2.12, tahap 3) ----------
     Satu loop rAF menulis var --bx/--by/--br/--bsx/--bsy ke #rb dan #miniEyes; CSS memakainya lewat properti translate/rotate/scale
     (terpisah dari `transform`/`animation` milik ms-*, jadi tidak bentrok). Napas, goyang kecil, squish saat kedip, sesekali melonjak/menoleh.
     Saat gaya musik ms-* aktif, idle diredam ke 0 (ms-* yang bergerak); sleepy = napas lambat & dalam; rec/angry/hot = napas kecil saja. */
  const Body = (() => {
    const rnd = (a, b) => a + Math.random() * (b - a), els = () => [$("#rb"), $("#miniEyes")].filter(Boolean), TAU = 6.2832;
    const v = { x: 0, y: 0, r: 0, sx: 1, sy: 1 }, ev = { hop: 0, hopT: 0, tilt: 0, tiltT: 0, sq: 0, sqT: 0 }; let raf = 0, lt = 0, tE = 0, amp = 1, ph = 0, ph2 = 0;
    const R = [() => document.hidden || document.body.classList.contains("gone")];
    const mode = () => { const r = $("#rb"); if (!r) return "off"; if (/\bms-/.test(r.className)) return "off"; if (r.classList.contains("sleepy")) return "sleepy"; if (r.matches(".rec,.angry,.hot")) return "calm"; return "idle"; };
    const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    function frame(t) {
      raf = 0; if (R[0]()) { lt = 0; return loop(); }
      const dt = Math.min(48, lt ? t - lt : 16.7); lt = t; const m = mode(), tgt = m === "off" ? 0 : m === "calm" ? .45 : 1, ka = 1 - Math.pow(1 - .08, dt / 16.7);
      amp += (tgt - amp) * ka; const sl = m === "sleepy";
      ph += dt / (sl ? 4200 : 3100) * TAU; ph2 += dt / (sl ? 7600 : 5200) * TAU;
      const br = Math.sin(ph), sw = Math.sin(ph2);
      let hop = 0, tilt = 0, sq = 0;
      if (ev.hopT) { const k = Math.min(1, (t - ev.hopT) / 520); hop = Math.sin(k * Math.PI) * ev.hop * (1 - k * .25); sq += k < .18 ? (k / .18) * .22 : k > .82 ? Math.sin((k - .82) / .18 * Math.PI) * .12 : 0; if (k >= 1) ev.hopT = 0; }
      if (ev.tiltT) { const k = Math.min(1, (t - ev.tiltT) / 1500); tilt = Math.sin(k * Math.PI) * ev.tilt * (k < .5 ? 1 : 1); if (k >= 1) ev.tiltT = 0; }
      if (ev.sqT) { const k = Math.min(1, (t - ev.sqT) / 190); sq += Math.sin(k * Math.PI) * ev.sq; if (k >= 1) ev.sqT = 0; }
      const A = amp, tx = sw * .5 * A, ty = (-br * .55 - hop * 2.4) * A * (sl ? 1.2 : 1), tr = (sw * 1.1 + tilt * 4.5) * A, tsy = 1 + (br * .035 - sq) * A, tsx = 1 + (-br * .02 + sq * .6) * A;
      const q = (a, b) => Math.round(a * b) / b, kk = 1 - Math.pow(1 - .35, dt / 16.7);
      v.x += (tx - v.x) * kk; v.y += (ty - v.y) * kk; v.r += (tr - v.r) * kk; v.sx += (tsx - v.sx) * kk; v.sy += (tsy - v.sy) * kk;
      els().forEach(e => { const s = e.style; s.setProperty("--bx", q(v.x, 16) + "px"); s.setProperty("--by", q(v.y, 16) + "px"); s.setProperty("--br", q(v.r, 16) + "deg"); s.setProperty("--bsx", q(v.sx, 1000)); s.setProperty("--bsy", q(v.sy, 1000)); });
      loop();
    }
    const loop = () => { if (!raf) raf = requestAnimationFrame(frame); };
    function event() { // sesekali melonjak kecil atau menoleh miring; tidak saat kondisi tetap / musik / tersembunyi
      clearTimeout(tE);
      tE = setTimeout(() => {
        if (mode() === "idle" && !R[0]()) { const now = performance.now(); if (Math.random() < .45) { ev.hop = rnd(.7, 1.1); ev.hopT = now; } else { ev.tilt = (Math.random() < .5 ? -1 : 1) * rnd(.6, 1); ev.tiltT = now; } }
        event();
      }, rnd(5000, 11000));
    }
    Eyes.onBlink = slow => { if (mode() === "off") return; ev.sq = slow ? .05 : .09; ev.sqT = performance.now(); };
    return { start() { loop(); event(); } };
  })();
  /* ---------- mata mengikuti kursor (v1.2.0 bagian 3) ----------
     main.js mengirim posisi kursor (koordinat jendela, DIP) lewat A.onCursor. Pergeseran pupil dibatasi +-3 px, di-smooth dengan rAF (EMA);
     digambar lewat properti `translate` (tanpa transisi CSS -> tanpa dobel-smoothing). rAF berhenti sendiri saat mata sudah diam. */
  const Follow = (() => {
    const MAX = 3; let cur = null;
    const hidden = () => document.hidden || document.body.classList.contains("gone");
    const blocked = () => { const r = $("#rb"); return !!(r && r.matches(".sleepy,.ms-eq")); };
    function aim() {
      if (!S.eyeFollow || !cur || hidden() || blocked()) return Eyes.gaze(0, 0);
      const el = document.body.classList.contains("mini") ? $("#miniEyes") : $("#rb"); let r = el && el.getBoundingClientRect();
      if (!r || !r.width) r = isl.getBoundingClientRect();
      const z = zoom(), dx = cur.x / z - (r.left + r.width / 2), dy = cur.y / z - (r.top + r.height / 2), d = Math.hypot(dx, dy) || 1, f = Math.min(1, d / 140) * MAX;
      Eyes.gaze(dx / d * f, dy / d * f * .8);
    }
    return {
      pos(p) { cur = p; if (S.eyeFollow) aim(); },
      sync() { Eyes.follow(!!S.eyeFollow); aim(); } // dipanggil saat opsi / mode mata berubah
    };
  })();
  A.onCursor(p => Follow.pos(p));
  const MSTY = ["dance", "eq", "phones", "happy", "pulse"], hsh = t => { let h = 0; for (const c of String(t || "")) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  function robot() {
    const rb = $("#rb"), mini = $("#miniEyes"), h = new Date().getHours(); let m = "", ms = "";
    if (rec) m = "rec"; else if (sys.bat !== undefined && sys.bat < 20 && !sys.ac) m = "angry"; else if ((sys.cpu || 0) > 85) m = "hot"; else if (media.playing) m = "music"; else if (h < 5) m = "sleepy";
    if (m === "music") { const st = S.robotMusic || "auto"; const v = st === "auto" ? MSTY[hsh(media.title) % MSTY.length] : st === "off" ? "" : st; if (v) ms = " ms-" + v; }
    rb.className = "rb " + m + ms + (S.pillMode === "robot" && pillKind === "robot" ? " big" : ""); mini.className = "meyes " + m + ms; if (peek) { rb.classList.add("poke"); mini.classList.add("poke"); }
    Eyes.lock(!!m && !(m === "music" && !ms)); Follow.sync(); // kondisi tetap mengalahkan ekspresi acak (musik tanpa gaya ms-* tidak mengunci)
  }

  /* ---------- pill ---------- */
  const measure = document.createElement("span"); measure.style.cssText = "position:absolute;visibility:hidden;left:-999px;top:0;font:600 13px 'Segoe UI Variable','Segoe UI',system-ui,sans-serif;font-variant-numeric:tabular-nums;line-height:1.25"; document.body.appendChild(measure);
  let pillKey = "", pillSig = "", pillSt = null, dl = null, rec = null, lastTxt = "";
  const mm = s => `${pad(Math.floor(s / 60))}:${pad(Math.floor(s % 60))}`;
  const mb = b => b > 1e6 ? (b / 1e6).toFixed(1) + " MB" : Math.round(b / 1e3) + " KB";
  function renderPill() {
    let ic = "", txt = "", wrap = false, kind = ""; const pm = S.pillMode || "auto", d0 = new Date(), clk = `${pad(d0.getHours())}:${pad(d0.getMinutes())}`;
    const lyr = lyrOn() && media.playing && !lrcPlain && lrc[li] ? lrc[li].s : ""; // lirik mati: cabang "lyr" tidak pernah dipilih, kapsul = ikon musik + judul
    // v1.5.2: musik/lirik di kapsul dipakai bersama oleh semua isi kapsul. Otomatis memilihnya lewat urutan prioritas; "Luti'o saja", "Luti'o + jam", dan "Jam saja"
    // menampilkannya selama lagu diputar dan aturan lirik hidup ("Tampilkan lirik" + "Lirik di kapsul", atau musik saat layar penuh); tanpa musik tampil sesuai pilihannya.
    const mus = () => { ic = "music"; if (lyr && (S.lyrPill !== false || fsMode)) { kind = "lyr"; txt = lyr; measure.style.whiteSpace = "normal"; measure.style.maxWidth = "330px"; measure.textContent = lyr; wrap = measure.getBoundingClientRect().height > 24; } else { kind = "music"; txt = media.title.length > 26 ? media.title.slice(0, 25) + "…" : media.title; } };
    if (rec) { kind = "rec"; ic = "rec"; txt = "REC " + mm((Date.now() - rec.t0) / 1000); }
    else if (pm !== "auto" && media.playing && media.title && lyrOn() && (S.lyrPill !== false || fsMode)) mus();
    else if (pm === "robot") kind = "robot";
    else if (pm === "robotclock" || pm === "clock") { kind = "clk"; txt = clk; }
    else if (meet && S.meetOn !== false) { kind = "meet"; txt = `${L("Rapat")} · ${meet}`; }
    else if (T.run) { kind = "timer"; ic = "timer"; txt = mm(T.mode === "stop" ? T.el : T.left); }
    else if (dl) { kind = "dl"; ic = "download"; txt = `${dl.name.length > 18 ? dl.name.slice(0, 17) + "…" : dl.name} · ${mb(dl.size)}`; }
    else if (media.playing && media.title) mus();
    else { const n = nextPrayer(), ms = n.d.getTime() - Date.now(); if (ms < 3600000 && S.prayOn !== false) { kind = "pray"; ic = "moon"; txt = `${L(n.n)} ${rel(ms)}`; } else { kind = "clk"; txt = clk; } }
    const showMic = !!meet && S.meetOn !== false && pm === "auto", dm = S.dotsOn !== false && sys.mic, dc = S.dotsOn !== false && sys.cam, robotOn = S.robotOn !== false && pm !== "clock";
    drawMeet(showMic);
    setHtml($("#dots"), (dm ? '<i class="m" title="Mikrofon"></i>' : "") + (dc ? '<i class="c" title="Kamera"></i>' : ""));
    $("#rb").hidden = !robotOn; pillKind = kind; $("#rb").classList.toggle("big", S.pillMode === "robot" && kind === "robot");
    // st = "kerangka" kapsul (ikon, mode, mic, titik, robot); berubah -> bangun ulang + fade. Hanya teks berubah (jam, timer) -> cukup ganti teks, ikon tidak disentuh.
    const st = [kind, ic, wrap, showMic, !!dm, !!dc, robotOn, !!sys.micmute, pm, mtg.mic, mtg.cam, !!sys.vmute].join("|"), k = st + "|" + txt; if (k === pillSig) return; pillSig = k; pillKey = k;
    const el = $("#pillTxt"); el.classList.toggle("wrap", wrap); let fade = false;
    if (st !== pillSt || !el._t) { fade = pillSt !== null; el.innerHTML = ic ? `<span class="pi${ic === "rec" ? " red" : ""}">${IC(ic, 14)}</span>` : ""; el._t = document.createTextNode(txt); el.appendChild(el._t); }
    else { el._t.nodeValue = txt; fade = kind === "lyr" && txt !== lastTxt; }
    pillSt = st; lastTxt = txt;
    if (fade) { el.classList.remove("swap"); void el.offsetWidth; el.classList.add("swap"); }
    measure.style.whiteSpace = wrap ? "normal" : "nowrap"; measure.style.maxWidth = wrap ? "330px" : "none"; measure.style.textAlign = "center"; measure.textContent = txt;
    const tw = txt ? Math.ceil(measure.getBoundingClientRect().width) : 0, th = txt ? Math.ceil(measure.getBoundingClientRect().height) : 0;
    pillW = Math.round(clamp(tw + 40 + (robotOn ? (kind === "robot" ? 44 : 34) : 0) + (ic ? 22 : 0) + (showMic ? 84 : 0) + (dm ? 12 : 0) + (dc ? 12 : 0), 64, 440) / 2) * 2;
    pillH = wrap ? clamp(th + 18, 36, 68) : 36; if (mode === "pill") pillGo();
  }
  // v1.6.0: kontrol rapat (mic, video, audio) langsung dari pulau
  function drawMeet(show) {
    const micOff = mtg.mic ? mtg.mic === "muted" : !!sys.micmute, camOff = mtg.cam === "off", spkOff = !!sys.vmute; $("#mtgBtns").hidden = !show;
    const set = (id, off, a, b, sz) => { const e = $(id); e.classList.toggle("off", off); setHtml(e, IC(off ? b : a, sz)); };
    set("#pillMic", micOff, "mic", "micoff", 12); set("#pillCam", camOff, "cam", "camoff", 12); set("#pillSpk", spkOff, "volume", "mute", 12);
    set("#mMic", micOff, "mic", "micoff", 15); set("#mCam", camOff, "cam", "camoff", 15); set("#mSpk", spkOff, "volume", "mute", 15);
    $("#meetRow").classList.toggle("on", !!meet); $("#meetLbl").textContent = meet ? `${L("Rapat")} · ${meet}` : L("Rapat (tidak ada rapat aktif)");
  }
  async function meetSync() { if (!meet || Date.now() < mtgBusy) return; try { const r = await A.meetCtl({ act: "state" }); if (r && r.ok && Date.now() >= mtgBusy) { mtg = { mic: r.mic || mtg.mic, cam: r.cam || mtg.cam }; renderPill(); } } catch {} }
  setInterval(() => { if (meet === "Zoom") meetSync(); }, 6000);
  async function meetAct(act) {
    if (!meet) return; mtgBusy = Date.now() + 2500; let r = null; try { r = await A.meetCtl({ act }); } catch {}
    if (r && r.ok) { if (r.via === "uia") mtg = { mic: r.mic || mtg.mic, cam: r.cam || mtg.cam }; else if (act === "mic") mtg.mic = r.mic || (mtg.mic === "muted" ? "live" : "muted"); else mtg.cam = mtg.cam === "off" ? "on" : "off";
      if (act === "mic") toast(mtg.mic === "muted" ? "micoff" : "mic", L(mtg.mic === "muted" ? "Mic bisu" : "Mic menyala")); else toast(mtg.cam === "off" ? "camoff" : "cam", L(mtg.cam === "off" ? "Video mati" : "Video menyala")); }
    else toast("mic", L("Kontrol rapat gagal")); pillKey = ""; renderPill();
  }
  const spkToggle = () => { const m = !sys.vmute; sys.vmute = m; A.vmuteSet(m); pillKey = ""; renderPill(); };
  [["#pillMic", () => meetAct("mic")], ["#pillCam", () => meetAct("cam")], ["#pillSpk", spkToggle], ["#mMic", () => meetAct("mic")], ["#mCam", () => meetAct("cam")], ["#mSpk", spkToggle]].forEach(([id, fn]) => { $(id).onclick = e => { e.stopPropagation(); fn(); }; });
  setInterval(() => { if (rec || T.run) renderPill(); }, 1000);
  // gestur: scroll = volume, klik dua kali = putar/jeda
  pgs.pill.addEventListener("wheel", e => {
    e.preventDefault(); wheelAcc += e.deltaY; const n = Math.trunc(wheelAcc / 30); if (!n) return; wheelAcc -= n * 30;
    const v = clamp((sys.vmute ? 0 : (sys.vol ?? 30)) - n * 2, 0, 100); volSet(v); osd("vol", v, v === 0);
  }, { passive: false });
  pgs.pill.addEventListener("dblclick", () => A.mediaCmd("playpause"));

  /* ---------- musik & lirik ---------- */
  let media = { title: "", artist: "", playing: false, pos: 0, dur: 0 }, mPos = 0, mTs = 0, lrc = [], lrcKey = "", li = -2, lrcPlain = false, lyrExtra = 0, lyrInfo = { n: 0, i: 0 };
  const localPos = () => mPos + (media.playing ? (performance.now() - mTs) / 1000 : 0);
  // baris kosong di LRC = penanda jeda; tiap baris punya "en" (kapan berhenti dinyanyikan) supaya intro/jeda/instrumental tidak menahan baris lama
  const parseLrc = t => {
    const all = t.split("\n").flatMap(l => { const m = [...l.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)], tx = l.replace(/\[[^\]]*\]/g, "").trim(); return m.map(x => ({ t: +x[1] * 60 + +x[2], s: tx })); }).sort((a, b) => a.t - b.t), out = [];
    all.forEach((x, k) => {
      if (!x.s) return; const nx = all.slice(k + 1).find(y => y.t > x.t + .01), est = Math.max(3.5, Math.min(9, x.s.length * .11 + 3)); let en;
      if (nx && !nx.s) en = nx.t; else if (nx) en = nx.t - x.t > 9 ? x.t + Math.min(est, nx.t - x.t - 2.5) : nx.t + 1; else en = x.t + est;
      out.push({ t: x.t, s: x.s, en: Math.max(en, x.t + 1.5) });
    });
    return out;
  };
  const off = () => (S.lyrOff || {})[lrcKey] || 0;
  const drawOff = () => ($("#mOff").innerHTML = `${IC("shift", 13)} ${off() >= 0 ? "+" : ""}${off().toFixed(1)}s`);
  const fillR = e => e.style.setProperty("--p", ((e.value - e.min) / (e.max - e.min) * 100) + "%");
  // lirik mati (S.lyrOn === false): area lirik disembunyikan, tinggi tab Musik = TH.musicNL; ukuran selalu lewat goto()/applyMusicSize() (tanpa loncat)
  const lyrOn = () => S.lyrOn !== false, musicH = () => (lyrOn() ? TH.music + lyrExtra : TH.musicNL);
  function applyMusicSize() { const pn = $('.pane[data-t="music"]'); pn.classList.toggle("nolyr", !lyrOn()); pn.style.height = musicH() + "px"; if (mode === "open" && tab === "music") goto(560, 44 + musicH()); }
  /* lirik gaya Spotify: area TETAP (tinggi mengikuti pengaturan ukuran lirik), baris aktif selalu di tengah, bergeser dengan transform.
     Tinggi maksimum (160%): 44 + 214 + 129 = 387 < BASE_H 560, jadi tidak terpotong pada ukuran pulau berapa pun (jendela ikut diskalakan). */
  const lyrLF = () => 24 * clamp((+S.lyrSize || 100) / 100, .7, 1.6), lyrH = () => Math.round(lyrLF() * 1.46 * 3.7);
  function fitLyr(pi) {
    if (!lyrOn()) { if (lyrExtra) lyrExtra = 0; applyMusicSize(); return; }
    const box = $("#lyrBox"), ps = $$("#lyrBox p"), wrap = $("#lyrWrap"), H = lyrH();
    wrap.style.setProperty("--lf", lyrLF() + "px"); wrap.style.height = H + "px"; wrap.classList.toggle("plainw", lrcPlain);
    if (H - 78 !== lyrExtra || wrap.parentNode.classList.contains("nolyr")) { lyrExtra = H - 78; applyMusicSize(); }
    if (!ps.length || lrcPlain) { box.style.transform = ""; return; }
    const cur = ps[clamp(pi ?? li, 0, ps.length - 1)]; let hh = cur.offsetHeight; if (li >= 0 && hh > H * .8 && !cur.classList.contains("sm")) { cur.classList.add("sm"); hh = cur.offsetHeight; } // baris sangat panjang: huruf diperkecil agar muat
    const ty = hh > H * .7 ? H * .14 - cur.offsetTop : H / 2 - (cur.offsetTop + hh / 2);
    box.style.transform = `translateY(${Math.round(ty)}px)`;
  }
  /* saat tidak ada lirik (memuat, tidak ditemukan, intro, jeda, instrumental): animasi not + judul lagu, bukan area kosong */
  function setIdle(st) {
    const w = $("#lyrWrap"), on = !!st; w.classList.toggle("idle", on); if (!on) return;
    $("#lyrIdleT").textContent = media.title || L("Tidak ada musik");
    $("#lyrIdleS").textContent = st === "load" ? L("Memuat lirik…") : st === "none" ? L("Lirik tidak ditemukan") : st === "gap" ? media.artist || "" : "";
  }
  function setActive(i, pi) { // i = indeks baris yang sedang dinyanyikan, -1 = belum/tidak ada
    li = i; $$("#lyrBox p").forEach((p, j) => { const d = Math.abs(j - i); p.className = i < 0 ? "" : d === 0 ? "cur" : d === 1 ? "nb" : ""; });
    setIdle(i < 0 ? "gap" : ""); fitLyr(pi ?? i);
  }
  async function loadLyr(key) {
    if (!lyrOn()) return; // lirik dimatikan: tidak ada permintaan jaringan
    const skip = (S.lyrBad || {})[key] || 0, m = media; let r;
    try { r = await A.lyrics({ title: m.title, artist: m.artist, dur: m.dur, skip }); } catch { r = null; }
    if (key !== lrcKey || !lyrOn()) return; r = r || { lrc: "", plain: "", n: 0, i: 0 }; lyrInfo = r; lrc = parseLrc(r.lrc || ""); lrcPlain = false; li = -2;
    if (lrc.length) { $("#lyrBox").innerHTML = lrc.map((l, i) => `<p data-i="${i}">${esc(l.s)}</p>`).join(""); setIdle("gap"); }
    else if (r.plain) { lrcPlain = true; $("#lyrBox").innerHTML = r.plain.split("\n").filter(x => x.trim()).slice(0, 60).map(x => `<p class="plain">${esc(x)}</p>`).join(""); setIdle(""); }
    else { $("#lyrBox").innerHTML = ""; setIdle("none"); }
    $("#lyrBad").style.opacity = r.n > 1 ? 1 : .4; pillKey = ""; renderPill(); fitLyr();
  }
  let mediaMiss = 0;
  A.onMedia(m => {
    if (!m.title && media.title && ++mediaMiss < 4) return; if (m.title) mediaMiss = 0;
    const key = m.title + "|" + m.artist, changed = key !== lrcKey, wasPl = media.playing, lp = localPos(); media = m;
    if (changed || wasPl !== !!m.playing || Math.abs(lp - m.pos) > 1.2) { mPos = m.pos; mTs = performance.now(); }
    $("#mTitle").textContent = m.title || L("Tidak ada musik"); $("#mArtist").textContent = m.title ? m.artist : L("Putar lagu di Spotify, YouTube, dll."); setHtml($("#mPlay"), IC(m.playing ? "pause" : "play", 18));
    if (changed) { lrcKey = key; lrc = []; li = -2; lrcPlain = false; $("#lyrBox").innerHTML = ""; drawOff(); setIdle(m.title ? "load" : "nomedia"); fitLyr(); if (m.title) loadLyr(key); }
    else if (!m.title) setIdle("nomedia");
    pillKey = ""; renderPill(); robot();
  });
  $$("[data-m]").forEach(b => b.onclick = () => A.mediaCmd(b.dataset.m));
  $("#lyrBox").addEventListener("click", e => { const p = e.target.closest("p[data-i]"); if (p) A.seek(lrc[+p.dataset.i].t - off()); });
  const bump = d => { if (!lrcKey) return; S.lyrOff = { ...(S.lyrOff || {}), [lrcKey]: Math.round((off() + d) * 10) / 10 }; A.set({ lyrOff: S.lyrOff }); drawOff(); li = -2; };
  $("#offM").onclick = () => bump(-.5); $("#offP").onclick = () => bump(.5);
  $("#lyrBad").onclick = () => { if (!lrcKey) return; if (lyrInfo.n <= 1) return toast("flag", L("Tidak ada lirik lain")); S.lyrBad = { ...(S.lyrBad || {}), [lrcKey]: ((S.lyrBad || {})[lrcKey] || 0) + 1 }; A.set({ lyrBad: S.lyrBad }); toast("flag", `${L("Lirik lain")} ${((S.lyrBad[lrcKey]) % lyrInfo.n) + 1}/${lyrInfo.n}`); lrc = []; $("#lyrBox").innerHTML = ""; setIdle("load"); loadLyr(lrcKey); };
  /* volume: ubah di UI seketika (optimistic) lalu kirim ke proses audio; nilai dari sistem tidak menimpa selama ~0,9 dtk */
  const volSet = v => { v = clamp(Math.round(v), 0, 100); vLoc = v; mLoc = false; volHold = performance.now() + 900; sys.vol = v; sys.vmute = false; A.vol(v); syncVol(); };
  const muteSet = () => { const m = !sys.vmute; vLoc = sys.vol ?? 0; mLoc = m; volHold = performance.now() + 900; sys.vmute = m; syncVol(); A.ctlSet({ vmute: m }); };
  let vDrag = false; const vR = $("#vRange"); vR.addEventListener("pointerdown", () => (vDrag = true)); ["pointerup", "pointercancel", "blur"].forEach(ev => addEventListener(ev, () => (vDrag = false)));
  vR.addEventListener("input", () => { fillR(vR); $("#vTxt").textContent = vR.value; volSet(+vR.value); });
  $("#vMute").onclick = muteSet;
  function syncVol() {
    if (sys.vol === undefined) return; const v = sys.vmute ? 0 : sys.vol;
    if (!vDrag) { vR.value = v; fillR(vR); } $("#vTxt").textContent = v; setHtml($("#vMute"), IC(sys.vmute || sys.vol === 0 ? "mute" : "volume", 14));
    const c = $("#cVol"); if (c) { if (!cDrag) { c.value = v; fillR(c); } $("#cVolT").textContent = v; }
  }
  setInterval(() => {
    const pos = localPos(), q = pos + off() + .25;
    $("#mBar").style.transform = `scaleX(${media.dur ? clamp(pos / media.dur, 0, 1) : 0})`; if (mode === "open" && tab === "music") $("#mTime").textContent = media.dur ? `${mm(pos)} / ${mm(media.dur)}` : "";
    if (!lrc.length || lrcPlain) return; let i = -1; for (let k = 0; k < lrc.length; k++) if (lrc[k].t <= q) i = k; else break;
    const ai = i >= 0 && q >= lrc[i].en ? -1 : i; // jeda/instrumental: lirik lama tidak ditahan
    if (ai !== li) { setActive(ai, ai < 0 ? Math.min(i + 1, lrc.length - 1) : ai); pillKey = ""; renderPill(); }
  }, 200);

  /* ---------- waktu: timer / stopwatch / pomodoro ---------- */
  const T = { mode: "timer", total: 25 * 60, left: 25 * 60, el: 0, end: 0, t0: 0, run: false, phase: "focus" };
  let focusMode = false;
  const PRES = { timer: [5, 10, 25, 45], pomo: [25, 50], stop: [] };
  const tPre = () => { $("#tPre").innerHTML = PRES[T.mode].map(m => `<button class="b ghost" data-min="${m}">${m} ${L("mnt")}</button>`).join(""); $("#tCustom").hidden = T.mode === "stop"; };
  const TC = 2 * Math.PI * 58;
  const tDraw = () => {
    const stop = T.mode === "stop", v = stop ? T.el : T.left, ring = $("#tRing"), brk = T.mode === "pomo" && T.phase === "break"; $("#tNum").textContent = mm(v);
    // cincin: timer/pomodoro = sisa waktu (penuh lalu menyusut); stopwatch = putaran satu menit
    const frac = stop ? (T.el % 60) / 60 : T.total ? Math.max(0, Math.min(1, T.left / T.total)) : 0;
    ring.style.strokeDasharray = TC; ring.style.strokeDashoffset = TC * (1 - frac); ring.style.stroke = brk ? "#22c55e" : "var(--acc)";
    $("#tLbl").textContent = L(stop ? "Stopwatch" : T.mode === "pomo" ? (brk ? "Istirahat" : "Fokus") : "Timer"); $("#tStart").textContent = L(T.run ? "Jeda" : "Mulai");
  };
  const tSet = m => { T.total = T.left = m * 60; T.run = false; focusMode = false; tDraw(); renderPill(); };
  $("#tMode").onclick = e => { const b = e.target.closest("button"); if (!b) return; T.mode = b.dataset.v; $$("#tMode button").forEach(x => x.classList.toggle("on", x === b)); T.run = false; focusMode = false; T.phase = "focus"; T.el = 0;
    if (T.mode === "pomo") tSet(S.pomo || 25); else if (T.mode === "timer") tSet(25); tPre(); tDraw(); };
  $("#tPre").onclick = e => { const b = e.target.closest("button"); if (b) tSet(+b.dataset.min); };
  $("#tCustom").onchange = e => { const v = +e.target.value; if (v > 0) tSet(v); };
  $("#tStart").onclick = () => {
    if (T.run) { T.run = false; focusMode = false; }
    else { if (T.mode === "stop") T.t0 = Date.now() - T.el * 1000; else { if (T.left <= 0) T.left = T.total; T.end = Date.now() + T.left * 1000; } T.run = true; focusMode = T.mode === "pomo" && T.phase === "focus"; }
    tDraw(); renderPill();
  };
  $("#tReset").onclick = () => { T.run = false; focusMode = false; T.el = 0; T.left = T.total; tDraw(); renderPill(); };
  setInterval(() => {
    if (!T.run) return;
    if (T.mode === "stop") { T.el = (Date.now() - T.t0) / 1000; tDraw(); return; }
    T.left = Math.max(0, (T.end - Date.now()) / 1000); tDraw();
    if (T.left > 0) return; T.run = false;
    if (T.mode === "pomo") { const wasFocus = T.phase === "focus"; T.phase = wasFocus ? "break" : "focus"; notify("timer", L(wasFocus ? "Sesi fokus selesai" : "Istirahat selesai"), L(wasFocus ? "Istirahat" : "Fokus") + " 5 " + L("mnt"), 8000);
      T.total = T.left = (wasFocus ? 5 : S.pomo || 25) * 60; T.end = Date.now() + T.left * 1000; T.run = true; focusMode = !wasFocus; }
    else { notify("timer", L("Waktu habis"), `Timer ${Math.round(T.total / 60)} ${L("mnt")} ${L("selesai")}`, 8000); focusMode = false; }
    tDraw(); renderPill();
  }, 250);

  /* ---------- jadwal sholat (offline, Kemenag) ---------- */
  const CITIES = { Jakarta: [-6.2088, 106.8456], Bandung: [-6.9175, 107.6191], Surabaya: [-7.2575, 112.7521], Semarang: [-6.9667, 110.4167], Yogyakarta: [-7.7956, 110.3695], Medan: [3.5952, 98.6722], Palembang: [-2.9761, 104.7754], Makassar: [-5.1477, 119.4327], Pontianak: [-0.0263, 109.3425], Banjarmasin: [-3.3186, 114.5944], Balikpapan: [-1.2379, 116.8529], Denpasar: [-8.6705, 115.2126], Manado: [1.4748, 124.8421], Padang: [-0.9471, 100.4172], Pekanbaru: [0.5071, 101.4478], Batam: [1.0456, 104.0305], Bandar_Lampung: [-5.3971, 105.2668], Malang: [-7.9666, 112.6326], Aceh: [5.5483, 95.3238], Jayapura: [-2.5337, 140.7181], Kuala_Lumpur: [3.139, 101.6869], Mataram: [-8.5833, 116.1167], Kupang: [-10.1772, 123.607], Ambon: [-3.6954, 128.1814], Samarinda: [-0.5022, 117.1536] };
  const dtr = d => d * Math.PI / 180, rtd = r => r * 180 / Math.PI, sin = d => Math.sin(dtr(d)), cos = d => Math.cos(dtr(d)), tan = d => Math.tan(dtr(d));
  const fix = (a, b) => { a -= b * Math.floor(a / b); return a < 0 ? a + b : a; };
  function sunPos(jd) { const D = jd - 2451545, g = fix(357.529 + .98560028 * D, 360), q = fix(280.459 + .98564736 * D, 360), Lg = fix(q + 1.915 * sin(g) + .02 * sin(2 * g), 360), e = 23.439 - 3.6e-7 * D, RA = rtd(Math.atan2(cos(e) * sin(Lg), cos(Lg))) / 15; return { decl: rtd(Math.asin(sin(e) * sin(Lg))), eq: q / 15 - fix(RA, 24) }; }
  function prayerTimes(date, lat, lng) {
    const tz = -date.getTimezoneOffset() / 60; let y = date.getFullYear(), m = date.getMonth() + 1; const d = date.getDate();
    if (m <= 2) { y--; m += 12; } const a = Math.floor(y / 100), b = 2 - a + Math.floor(a / 4), jd0 = Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + b - 1524.5 - lng / 360;
    const mid = t => fix(12 - sunPos(jd0 + t).eq, 24);
    const ang = (an, t, ccw) => { const dc = sunPos(jd0 + t).decl, x = (-sin(an) - sin(dc) * sin(lat)) / (cos(dc) * cos(lat)); return mid(t) + (ccw ? -1 : 1) * rtd(Math.acos(clamp(x, -1, 1))) / 15; };
    const asr = t => { const dc = sunPos(jd0 + t).decl; return ang(-rtd(Math.atan(1 / (1 + tan(Math.abs(lat - dc))))), t); };
    let t = { f: 5, r: 6, d: 12, a: 13, s: 18, i: 18 }; for (const k in t) t[k] /= 24;
    for (let n = 0; n < 2; n++) t = { f: ang(20, t.f, true) / 24, r: ang(.833, t.r, true) / 24, d: mid(t.d) / 24, a: asr(t.a) / 24, s: ang(.833, t.s) / 24, i: ang(18, t.i) / 24 };
    const off = tz - lng / 15, ih = 2 / 60, o = {}; [["f", "Subuh", ih], ["r", "Terbit", -ih], ["d", "Dzuhur", ih], ["a", "Ashar", ih], ["s", "Maghrib", ih], ["i", "Isya", ih]].forEach(([k, n, x]) => { o[n] = t[k] * 24 + off + x; });
    return o;
  }
  const fmtH = h => { h = fix(h, 24); let hh = Math.floor(h), mi = Math.round((h - hh) * 60); if (mi === 60) { hh = (hh + 1) % 24; mi = 0; } return `${pad(hh)}:${pad(mi)}`; };
  const prayDay = () => { const c = CITIES[S.city] || CITIES.Jakarta, now = new Date(); return Object.entries(prayerTimes(now, S.lat ?? c[0], S.lng ?? c[1])).map(([n, h]) => { const d = new Date(now); d.setHours(0, 0, 0, 0); d.setTime(d.getTime() + h * 3600000); return { n, d, h }; }); };
  function nextPrayer() { const now = Date.now(), day = prayDay().filter(x => x.n !== "Terbit"), nx = day.find(x => x.d.getTime() > now); return nx || { n: day[0].n, d: new Date(day[0].d.getTime() + 864e5), h: day[0].h }; }
  const rel = ms => { const m = Math.max(0, Math.round(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)}j ${m % 60}m` : `${m} ${L("mnt")}`; };
  // v1.5.5 bagian 1: Sholat bergaya langit siang-malam (busur matahari terbit-maghrib, busur bulan malam, penanda tiap waktu sholat)
  let pKey = "";
  const hexMix = (a, b, t) => { const q = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = q(a), B = q(b); return "#" + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, "0")).join(""); };
  const smooth = x => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
  let pAnim = false, skyRaf = 0, skyInfo = null;
  const f1 = n => +n.toFixed(1);
  // v1.6.0: matahari = garis solid DI ATAS garis horizon (terbit sampai maghrib), bulan = garis putus-putus DI BAWAH horizon (maghrib sampai terbit); satu benda saja tampil sesuai waktu, titik di tiap waktu sholat
  function skySvg(day, nx, nowFh) {
    const W = 528, H = 150, HZ = 82, AS = 60, AM = 40, fh = d => d.getHours() + d.getMinutes() / 60, X = t => 10 + t / 24 * 508;
    const tb = day.find(x => x.n === "Terbit"), mg = day.find(x => x.n === "Maghrib"), r = tb ? fh(tb.d) : 6, m = mg ? fh(mg.d) : 18;
    const sunY = t => HZ - AS * Math.sin(Math.PI * (t - r) / (m - r)), moonY = t => { const u = t >= m ? t : t + 24; return HZ + AM * Math.sin(Math.PI * (u - m) / (r + 24 - m)); };
    const yAt = t => (t >= r && t <= m ? sunY(t) : moonY(t)), isDay = nowFh >= r && nowFh <= m;
    const pts = (a, b, fn) => { const o = []; for (let t = a; t < b - 1e-6; t += .25) o.push({ t, x: X(t), y: fn(t) }); o.push({ t: b, x: X(b), y: fn(b) }); return o; };
    const dp = p => p.map((q, i) => (i ? "L" : "M") + f1(q.x) + " " + f1(q.y)).join("");
    const act = isDay ? pts(r, Math.max(r + .01, nowFh), sunY) : nowFh >= m ? pts(m, Math.max(m + .01, nowFh), moonY) : pts(0, Math.max(.01, nowFh), moonY);
    skyInfo = { act, isDay };
    const dayF = clamp(smooth((nowFh - r + .4) / .8) - smooth((nowFh - m + .4) / .8), 0, 1), warm = 4 * dayF * (1 - dayF);
    let acc = (getComputedStyle(document.documentElement).getPropertyValue("--acc") || "").trim(); if (!/^#[\da-f]{6}$/i.test(acc)) acc = "#7aa2ff";
    const top = hexMix(hexMix(hexMix("#0a1450", "#3a8ee6", dayF), "#c06a9a", warm * .35), acc, .1), bot = hexMix(hexMix(hexMix("#2845c8", "#a8dcff", dayF), "#ff9a5a", warm * .55), acc, .12);
    let seed = 7; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const stars = Array.from({ length: 22 }, () => `<circle cx="${f1(rnd() * W)}" cy="${f1(rnd() * 70 + 6)}" r="${f1(rnd() * .9 + .5)}" fill="#fff" opacity="${f1((1 - dayF) * (.4 + rnd() * .5))}"/>`).join("");
    const dots = day.map(x => { const t = fh(x.d), isNx = x.n === nx.n && x.n !== "Terbit", fut = t > nowFh, rad = x.n === "Terbit" ? 3 : 3.8;
      return `${isNx ? `<circle class="pnx" cx="${f1(X(t))}" cy="${f1(yAt(t))}" r="8" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.6"/>` : ""}<circle class="pd" data-t="${f1(t)}" cx="${f1(X(t))}" cy="${f1(yAt(t))}" r="${rad}" fill="#fff" opacity="${fut ? .55 : 1}"/>`; }).join("");
    const bx = X(nowFh), by = yAt(nowFh);
    const body = isDay ? `<circle r="22" fill="url(#psg)"/><circle r="9" fill="#ffe27a"/>`
      : `<circle r="22" fill="url(#pmg)"/><mask id="pmk"><rect x="-20" y="-20" width="40" height="40" fill="#fff"/><circle cx="4.6" cy="-3.6" r="7.8" fill="#000"/></mask><circle r="9.2" fill="#f6f2dc" mask="url(#pmk)"/>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="psk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset="1" stop-color="${bot}"/></linearGradient><radialGradient id="psg"><stop offset="0" stop-color="#ffd966" stop-opacity=".9"/><stop offset="1" stop-color="#ffd966" stop-opacity="0"/></radialGradient><radialGradient id="pmg"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
      <rect width="${W}" height="${H}" fill="url(#psk)"/>${stars}<rect y="${HZ}" width="${W}" height="${H - HZ}" fill="#000" opacity=".3"/><line x1="0" x2="${W}" y1="${HZ}" y2="${HZ}" stroke="#fff" stroke-opacity=".5"/>
      <path d="${dp(pts(r, m, sunY))}" fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="2" stroke-linecap="round"/>
      <path d="${dp(pts(m, 24, moonY))}${dp(pts(0, r, moonY))}" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.8" stroke-dasharray="1.5 5.5" stroke-linecap="round"/>
      <path id="pTrav" d="${dp(act)}" fill="none" stroke="${isDay ? "#ffe27a" : "#cdd8ff"}" stroke-width="3" stroke-linecap="round" stroke-opacity=".95"/>${dots}
      <g id="pBody" transform="translate(${f1(bx)} ${f1(by)})"><g class="bob">${body}</g></g></svg>`;
  }
  // animasi buka tab: benda langit meluncur dari titik awal fase (terbit / maghrib / tengah malam) ke posisi sekarang; garis terang mengikuti dan tiap titik waktu sholat menyala saat dilewati
  function runSkyAnim() {
    cancelAnimationFrame(skyRaf); const inf = skyInfo, svg = $("#pSky svg"); if (!inf || !svg || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const act = inf.act, cum = [0]; for (let i = 1; i < act.length; i++) cum.push(cum[i - 1] + Math.hypot(act[i].x - act[i - 1].x, act[i].y - act[i - 1].y));
    const L_ = cum[cum.length - 1]; if (L_ < 4) return;
    const body = svg.querySelector("#pBody"), trav = svg.querySelector("#pTrav"), dots = [...svg.querySelectorAll(".pd")], t0a = act[0].t, t1a = act[act.length - 1].t;
    const lenAtT = t => { let i = 1; while (i < act.length - 1 && act[i].t < t) i++; const a = act[i - 1], b = act[i], k = b.t === a.t ? 0 : (t - a.t) / (b.t - a.t); return cum[i - 1] + (cum[i] - cum[i - 1]) * Math.max(0, Math.min(1, k)); };
    const dl = dots.map(d => { const t = +d.dataset.t; return t >= t0a - 1e-6 && t <= t1a + 1e-6 ? lenAtT(t) : -1; });
    trav.style.strokeDasharray = L_; trav.style.strokeDashoffset = L_; dots.forEach((d, i) => { if (dl[i] >= 0) { d.style.opacity = "0"; d.style.transform = "scale(.2)"; } });
    const at = d => { let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const a = act[i - 1], b = act[i], seg = cum[i] - cum[i - 1], k = seg ? (d - cum[i - 1]) / seg : 0; return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k }; };
    const t0 = performance.now(), DUR = 2000, ease = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
    body.setAttribute("transform", `translate(${f1(act[0].x)} ${f1(act[0].y)})`);
    const step = ts => { const k = Math.min(1, (ts - t0) / DUR), d = L_ * ease(k), p = at(d); body.setAttribute("transform", `translate(${f1(p.x)} ${f1(p.y)})`); trav.style.strokeDashoffset = L_ - d;
      dots.forEach((el, i) => { if (dl[i] >= 0 && !el._lit && d >= dl[i] - .5) { el._lit = 1; el.style.opacity = ""; el.style.transform = ""; el.classList.add("lit"); } });
      if (k < 1) skyRaf = requestAnimationFrame(step); };
    skyRaf = requestAnimationFrame(step);
  }
  function renderPrayer() {
    const day = prayDay(), nx = nextPrayer(), now = Date.now(), nd = new Date(), tom = nx.d.toDateString() !== nd.toDateString();
    const cur = [...day].reverse().find(x => x.n !== "Terbit" && x.d.getTime() <= now), sec = Math.floor(Math.max(0, nx.d.getTime() - now) / 1000), hh = Math.floor(sec / 3600), mm = Math.floor(sec % 3600 / 60);
    const cd = lang === "en" ? (hh ? `${hh}h ${mm}m left` : `${mm}m ${sec % 60}s left`) : (hh ? `${hh}j ${mm}m lagi` : `${mm}m ${sec % 60}d lagi`);
    const key = [nd.toDateString(), Math.floor(now / 6e4), S.city, lang, tom, nx.n, day.map(x => x.h).join()].join("|");
    if (key !== pKey) { pKey = key; cancelAnimationFrame(skyRaf); let hj = ""; try { hj = new Intl.DateTimeFormat((lang === "en" ? "en" : "id") + "-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }).format(nd); } catch {}
      $("#pSky").innerHTML = skySvg(day, nx, nd.getHours() + nd.getMinutes() / 60) + `<div class="pt">${L(nx.n)}${tom ? " · " + L("besok") : ""} ${fmtH(nx.h)}</div><div class="pt pr" id="pCd"></div><div class="ps">${(S.city || "Jakarta").replace("_", " ")}${hj ? " · " + hj : ""}</div>`;
      if (pAnim) { pAnim = false; runSkyAnim(); }
      $("#pList").innerHTML = day.map(x => { const past = x.d.getTime() <= now, isNx = !tom && x.n === nx.n && x.n !== "Terbit"; return `<div class="pc ${past ? "past" : ""} ${cur && cur.n === x.n ? "cur" : ""} ${isNx ? "next" : ""}"><small>${L(x.n)}</small><b>${fmtH(x.h)}</b></div>`; }).join(""); }
    const c = $("#pCd"); if (c) c.textContent = cd;
  }
  const adzFile = () => S.adzanFile || S.adzanDefault || "";
  function playAdzan() { if (adzFile()) { try { adz = new Audio("file:///" + adzFile().replace(/\\/g, "/")); adz.onended = () => { adz = null; if (mode === "alert") toPill(); }; adz.play(); return true; } catch {} } beep(); return false; }
  const stopAdzan = () => { try { adz && adz.pause(); } catch {} adz = null; toPill(); };
  const fired = {};
  setInterval(() => {
    const now = Date.now();
    for (const x of prayDay()) { if (x.n === "Terbit") continue; const diff = x.d.getTime() - now, k = x.n + x.d.toDateString();
      if (diff <= 0 && diff > -45000 && !fired[k]) { fired[k] = 1; if (media.playing) A.mediaCmd("playpause"); const has = adzFile(); notify("moon", `${L("Waktu")} ${L(x.n)}`, `${L("Saatnya sholat")} · ${fmtH(x.h)}`, has ? 60000 : 20000, has ? { t: "Hentikan", f: stopAdzan } : null, { quiet: !!has, go: has ? stopAdzan : null }); if (has) playAdzan(); }
      if (diff <= 300000 && diff > 295000 && !fired[k + "p"]) { fired[k + "p"] = 1; notify("moon", `${L(x.n)} ${L("5 menit lagi")}`, fmtH(x.h), 6000); } }
    // pengingat tugas
    const hm = `${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`;
    (S.todos || []).forEach(t => { const k = "td" + t.id + today(); if (t.time === hm && !t.done && (!t.date || t.date === isoOf(new Date())) && !fired[k]) { fired[k] = 1; notify("check", t.text, t.time, 9000); } });
    if (mode === "open" && tab === "prayer") renderPrayer(); renderPill();
  }, 1000);

  /* ---------- hari: tugas, minum, cuaca, libur, widget ---------- */
  let wx = null, hols = [];
  const wxText = L;
  function water() { const w = S.water || {}; return w.d === today() ? w.ml : 0; }
  const setWater = ml => { S.water = { d: today(), ml: Math.max(0, ml) }; A.set({ water: S.water }); renderDay(); };
  $("#dWid").parentElement.addEventListener("click", e => { const b = e.target.closest("[data-w]"); if (!b) return; b.dataset.w === "reset" ? setWater(0) : setWater(water() + +b.dataset.w); });
  const saveTodos = () => { A.set({ todos: S.todos }); renderDay(); };
  const addTodo = () => { const t = $("#tdIn").value.trim(); if (!t) return; S.todos = [...(S.todos || []), { id: Date.now(), text: t, time: $("#tdTime").value, done: false }]; $("#tdIn").value = ""; $("#tdTime").value = ""; saveTodos(); };
  $("#tdAdd").onclick = addTodo; $("#tdIn").addEventListener("keydown", e => e.key === "Enter" && addTodo());
  $("#tdList").addEventListener("click", e => { const it = e.target.closest(".item"); if (!it) return; const i = (S.todos || []).findIndex(t => t.id === +it.dataset.id); if (i < 0) return;
    if (e.target.closest(".x")) S.todos.splice(i, 1); else S.todos[i].done = !S.todos[i].done; saveTodos(); });
  const moon = () => { const age = (((Date.now() - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % 29.530588 + 29.530588) % 29.530588, ill = Math.round((1 - Math.cos(2 * Math.PI * age / 29.530588)) / 2 * 100);
    return `${IC.phase(ill / 100, age < 14.77, 15)} ${ill}%`; };
  function renderDay() {
    renderCal();
    const now = new Date(), loc = lang === "en" ? "en-GB" : "id-ID", iso = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    $("#dDate").textContent = now.toLocaleDateString(loc, { weekday: "long", day: "numeric", month: "long" });
    const h = hols.find(x => x.d === iso), nx = hols.find(x => x.d > iso);
    $("#dHol").textContent = h ? `${L("Libur")}: ${h.n}` : nx ? `${nx.n} · ${new Date(nx.d + "T00:00").toLocaleDateString(loc, { day: "numeric", month: "short" })}` : "";
    $("#dWx").innerHTML = wx ? `<b>${wx.temp}°</b>${L(wx.text)} · ${wx.lo}–${wx.hi}°` : "";
    const td = (S.todos || []).filter(t => !t.date || t.date <= iso); $("#tdList").innerHTML = td.length ? td.map(t => `<div class="item ${t.done ? "done" : ""}" data-id="${t.id}"><span class="ck">${IC(t.done ? "boxon" : "box", 16)}<em>${esc(t.text)}</em></span><small>${t.time || ""}</small><button class="x">${IC("x", 12)}</button></div>`).join("") : `<div class="small">${L("Belum ada tugas")}</div>`;
    const ml = water(), g = S.waterGoal || 2000; $("#wBar").style.transform = `scaleX(${clamp(ml / g, 0, 1)})`; $("#wTxt").textContent = `${ml} / ${g} ml`; renderWater();
    const tz = [["London", "Europe/London"], ["New York", "America/New_York"], ["Tokyo", "Asia/Tokyo"]];
    $("#dWid").innerHTML = tz.map(([n, z]) => `<div><small>${n}</small><b>${new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: z }).format(now)}</b></div>`).join("") + `<div><small>${L("Fase bulan")}</small><b>${moon()}</b></div>` + cdW(now) + (sys.bat !== undefined ? `<div><small>${L("Baterai")}</small><b>${sys.bat}%${sys.ac ? " ⚡" : ""}</b></div>` : "");
  }
  const cdW = now => { const c = { name: S.cdName, date: S.cdDate }; if (!c.date) return ""; const d = Math.ceil((new Date(c.date + "T00:00") - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5); return `<div><small>${esc(c.name || L("Hitung mundur"))}</small><b>${d > 0 ? d + " " + L("hari") : d === 0 ? L("Hari ini!") : L("Lewat")}</b></div>`; };
  let rainAt = 0;
  async function loadWx() { wx = await A.weather(); if (wx && wx.rainIn >= 0 && wx.rainIn <= 45 && Date.now() - rainAt > 3600000) { rainAt = Date.now(); notify("rain", L("Hujan sebentar lagi"), `~${wx.rainIn} ${L("menit lagi")}`, 8000); } if (tab === "day") renderDay(); }
  const holY = {};
  async function loadHol(y = new Date().getFullYear()) { if (holY[y]) return; holY[y] = 1; const l = await A.holidays(y); hols = [...hols.filter(h => !String(h.d).startsWith(y + "-")), ...l]; if (tab === "cal" && mode === "open") renderCalTab(); }
  /* v1.5.5 bagian 3: pengingat minum (jam aktif & ukuran gelas dari setelan) */
  const savS = o => { Object.assign(S, o); A.set(o); };
  const wCup = () => (S.waterCup > 0 ? S.waterCup : 140), wFrom = () => (S.waterFrom ?? 8), wTo = () => (S.waterTo ?? 21), fL = ml => String(Number((ml / 1000).toFixed(2)));
  const preview = (...a) => { if (mode === "open") { toPill(); setTimeout(() => notify(...a), 450); } else notify(...a); };
  const waterBtn = () => ({ t: `+${wCup()} ml`, f: () => { setWater(water() + wCup()); toPill(); } });
  const waterNote = () => `${L("Sudah")} ${water()} / ${S.waterGoal || 2000} ml`;
  let waterT = 0; const waterFire = () => { const h = new Date().getHours(); if (h >= wFrom() && h < wTo() && water() < (S.waterGoal || 2000)) notify("drop", L("Minum dulu"), waterNote(), 9000, waterBtn(), { quiet: S.waterSnd === false }); };
  const waterReset = () => { clearInterval(waterT); if (S.waterMin > 0) waterT = setInterval(waterFire, S.waterMin * 60000); };
  function renderWater() {
    const ml = water(), g = S.waterGoal || 2000, k = clamp(ml / g, 0, 1), on = S.waterMin > 0, n = on ? Math.max(1, Math.floor((wTo() - wFrom()) * 60 / S.waterMin)) : 0;
    $("#wCupF").style.transform = `scaleY(${k})`; $("#wBig").innerHTML = `${fL(ml)}<u>L</u>`; $("#wSub").textContent = `${L("dari")} ${fL(g)} L · ${Math.round(k * 100)}%`; $("#wGo").textContent = `+${wCup()} ml`;
    const w = $("#wOn"); w.textContent = L(on ? "Aktif" : "Mati"); w.classList.toggle("on", on);
    $("#wNote").textContent = n ? `${n} ${L("kali sehari, sekitar")} ${Math.max(10, Math.round(g / n / 10) * 10)} ml` : L("Pengingat mati");
    $("#wTg").textContent = fL(g) + "L"; $("#wFr").textContent = `${pad(wFrom())}.00`; $("#wTo").textContent = `${pad(wTo())}.00`; $("#wEv").textContent = on ? `${S.waterMin} ${L("mnt")}` : L("Mati"); $("#wSnd").classList.toggle("on", S.waterSnd !== false);
  }
  $("#wGo").onclick = () => setWater(water() + wCup());
  $("#wOn").onclick = () => { S.waterMin > 0 ? savS({ waterMin: 0, waterMinBak: S.waterMin }) : savS({ waterMin: S.waterMinBak || 60 }); waterReset(); renderWater(); };
  $("#wTest").onclick = () => preview("drop", L("Minum dulu"), waterNote(), 9000, waterBtn(), { quiet: S.waterSnd === false });
  $("#wSnd").onclick = () => { savS({ waterSnd: S.waterSnd === false }); renderWater(); };
  $("#wSet").addEventListener("click", e => { const b = e.target.closest("button[data-d]"); if (!b) return; const k = b.closest("[data-s]").dataset.s, d = +b.dataset.d;
    if (k === "goal") savS({ waterGoal: clamp((S.waterGoal || 2000) + 250 * d, 500, 6000) }); else if (k === "from") savS({ waterFrom: clamp(wFrom() + d, 0, wTo() - 1) });
    else if (k === "to") savS({ waterTo: clamp(wTo() + d, wFrom() + 1, 24) }); else if (k === "ev") savS({ waterMin: clamp((S.waterMin || 0) + 15 * d, 0, 240) });
    waterReset(); renderWater(); renderDay(); });

  /* ---------- agenda iCal ---------- */
  let cal = [];
  const fmtEv = e => { const d = new Date(e.start), t0 = new Date(); t0.setHours(0, 0, 0, 0); const day = Math.floor((d - t0) / 864e5), loc = lang === "en" ? "en-GB" : "id-ID";
    return (day <= 0 ? "" : day === 1 ? (lang === "en" ? "Tomorrow " : "Besok ") : d.toLocaleDateString(loc, { weekday: "short", day: "numeric" }) + " ") + (e.all ? (lang === "en" ? "All day" : "Seharian") : `${pad(d.getHours())}:${pad(d.getMinutes())}`); };
  const renderCal = () => { $("#dCal").innerHTML = cal.slice(0, 4).map(e => `<div class="item"><span class="ck">${IC("calendar", 15)}<em>${esc(e.title)}</em></span><small>${fmtEv(e)}</small></div>`).join(""); };
  async function loadCal() { if (!S.icalUrl) { cal = []; return renderCal(); } const r = await A.calGet(); cal = (r.ev || []).filter(e => e.end > Date.now()); renderCal(); }
  setInterval(() => { const now = Date.now(); cal.forEach(e => { if (e.all) return; const d = e.start - now, k = "ev" + e.start + e.title;
    if (d > 0 && d <= 600000 && !fired[k]) { fired[k] = 1; notify("calendar", e.title, `${Math.max(1, Math.round(d / 60000))} ${L("menit lagi")}`, 12000); } }); }, 5000);
  setInterval(loadCal, 10 * 60000);

  /* ---------- istirahat mata ---------- */
  const REM = { eye: { k: "eyeMin", s: "eyeSnd", ic: "eye", t: "Pengingat istirahat mata", ch: [0, 20, 30, 45, 60], tc: "#a855f7" }, sit: { k: "sitMin", s: "sitSnd", ic: "walk", t: "Pengingat duduk terlalu lama", ch: [0, 30, 45, 60, 90], tc: "#fb923c" } };
  const remAt = { eye: 0, sit: 0 }, remT = { eye: 0, sit: 0 };
  function remFire(id, test) {
    const q = { quiet: S[REM[id].s] === false };
    if (id === "eye") { if (!test && focusMode) return; notify("eye", L("Istirahat mata"), L("Lihat objek jauh selama 20 detik"), test ? 8000 : 20000, null, q); }
    else { if (!test && (focusMode || meet)) return; notify("walk", L("Sudah lama duduk"), L("Berdiri dan jalan dulu"), test ? 8000 : 15000, null, q); }
  }
  function remReset(id) { const m = S[REM[id].k] || 0; clearInterval(remT[id]); remAt[id] = 0; if (m > 0) { remAt[id] = Date.now() + m * 60000; remT[id] = setInterval(() => { remAt[id] = Date.now() + m * 60000; remFire(id); if (tab === "rem" && mode === "open") renderRem(); }, m * 60000); } }
  const eyeReset = () => remReset("eye"), sitReset = () => remReset("sit");
  function renderRem() {
    $("#remBox").innerHTML = Object.entries(REM).map(([id, r]) => {
      const m = S[r.k] || 0, snd = S[r.s] !== false, d = remAt[id] ? new Date(remAt[id]) : null;
      return `<div class="rmc" data-id="${id}" style="--tc:${r.tc}"><div class="rmh">${IC(r.ic, 19)}<b>${L(r.t)}</b><small>${m ? `${m} ${L("menit")}` : L("Mati")}</small></div>
        <div class="rmch">${r.ch.map(v => `<button class="rc ${m === v ? "on" : ""}" data-v="${v}">${v ? `${v} ${L("menit")}` : L("Mati")}</button>`).join("")}</div>
        <div class="rma"><button class="rbell ${snd ? "on" : ""}" data-a="snd">${IC("bell", 14)}${L(snd ? "Alarm menyala" : "Alarm mati")}</button><small>${d ? `${L("Berikutnya")} ${pad(d.getHours())}.${pad(d.getMinutes())}` : ""}</small><button class="b ghost sm" data-a="test">${L("Coba sekarang")}</button></div></div>`;
    }).join("");
  }
  $("#remBox").addEventListener("click", e => { const b = e.target.closest("button"), box = b && b.closest(".rmc"); if (!box) return; const id = box.dataset.id, r = REM[id];
    if (b.dataset.v !== undefined) { savS({ [r.k]: +b.dataset.v }); remReset(id); renderRem(); }
    else if (b.dataset.a === "snd") { savS({ [r.s]: S[r.s] === false }); renderRem(); }
    else if (b.dataset.a === "test") { if (mode === "open") { toPill(); setTimeout(() => remFire(id, true), 450); } else remFire(id, true); } });

  /* ---------- shelf ---------- */
  let shelf = []; const base = p => p.split(/[\\/]/).pop();
  const saveShelf = () => { A.set({ shelf }); A.shelfSet(shelf); renderShelf(); };
  function renderShelf() { $("#shList").innerHTML = shelf.map((p, i) => `<div class="item" draggable="true" data-i="${i}" title="${L("Seret keluar ke jendela lain")}"><span>${esc(base(p))}</span><button class="x" data-x="${i}">${IC("x", 12)}</button></div>`).join(""); }
  $("#shList").addEventListener("dragstart", e => { const it = e.target.closest(".item"); if (!it) return; e.preventDefault(); A.shelfDrag(shelf[+it.dataset.i]); });
  $("#shList").addEventListener("click", e => { const x = e.target.closest("[data-x]"); if (x) { shelf.splice(+x.dataset.x, 1); saveShelf(); } else { const it = e.target.closest(".item"); it && A.openPath(shelf[+it.dataset.i]); } });
  document.addEventListener("dragenter", e => { if ([...(e.dataTransfer?.types || [])].includes("Files")) { dragging = true; openIsl(tab === "phone" ? "phone" : "shelf"); } });
  document.addEventListener("dragover", e => { e.preventDefault(); (tab === "phone" ? $("#phSend") : $("#shDrop")).classList.add("over"); });
  document.addEventListener("dragleave", e => { if (!e.relatedTarget) { $("#shDrop").classList.remove("over"); $("#phSend").classList.remove("over"); dragging = false; scheduleClose(); } });
  document.addEventListener("drop", e => { e.preventDefault(); dragging = false; $("#shDrop").classList.remove("over"); $("#phSend").classList.remove("over");
    const ps = [...(e.dataTransfer?.files || [])].map(f => A.pathOf(f)).filter(Boolean); if (ps.length) { if (tab === "phone") phSendFiles(ps); else { shelf = [...new Set([...ps, ...shelf])].slice(0, 20); saveShelf(); } } scheduleClose(); });

  /* ---------- HP ---------- */
  let phoneOn = false;
  $("#phBtn").onclick = async () => {
    if (phoneOn) { A.phoneStop(); phoneOn = false; phOutDraw([]); $("#qr").hidden = true; $("#phUrl").textContent = ""; $("#phBtn").textContent = L("Nyalakan"); return; }
    const r = await A.phoneStart(); phoneOn = true; $("#qr").src = r.qr; $("#qr").hidden = false; $("#phUrl").textContent = r.url; $("#phBtn").textContent = L("Matikan");
  };
  A.onPhone(d => { if (d.kind === "diambil") return notify("phone", L("HP mengambil file"), d.name, 4000); if (d.kind === "file") { phL = [d, ...phL.filter(x => x.path !== d.path)].slice(0, 14); drawGal(); } else { const l = $("#phLog"); l.innerHTML = `${IC("clip", 13)} ${esc(d.name)}<br>` + l.innerHTML; } notify(d.thumb || "phone", L(d.kind === "file" ? "File dari HP diterima" : "Teks dari HP disalin"), d.name, 5000, d.path ? { t: "Buka", f: () => A.openPath(d.path) } : null); });

  /* ---------- kalender ---------- */
  let cView = new Date(new Date().getFullYear(), new Date().getMonth(), 1), cSel = new Date();
  const todoOn = (t, iso) => (t.date ? t.date === iso : iso === isoOf(new Date()));
  function renderCalTab() {
    const loc = lang === "en" ? "en-GB" : "id-ID", y = cView.getFullYear(), mo = cView.getMonth(), tIso = isoOf(new Date()), sIso = isoOf(cSel); loadHol(y);
    $("#cTitle").textContent = cView.toLocaleDateString(loc, { month: "long", year: "numeric" });
    $("#cDow").innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => `<span>${new Date(2024, 0, 1 + i).toLocaleDateString(loc, { weekday: "short" }).slice(0, 3)}</span>`).join("");
    const off0 = (new Date(y, mo, 1).getDay() + 6) % 7, st = new Date(y, mo, 1 - off0); let h = "";
    for (let i = 0; i < 42; i++) { const d = new Date(st.getFullYear(), st.getMonth(), st.getDate() + i), iso = isoOf(d), hol = hols.some(x => x.d === iso) || d.getDay() === 0;
      const ev = cal.some(e => isoOf(new Date(e.start)) === iso), td = (S.todos || []).some(t => !t.done && todoOn(t, iso));
      h += `<div class="cc ${d.getMonth() !== mo ? "o" : ""} ${hol ? "h" : ""} ${iso === tIso ? "t" : ""} ${iso === sIso ? "s" : ""}" data-d="${iso}">${d.getDate()}${ev || td ? `<span class="dt">${ev ? "<i></i>" : ""}${td ? "<i></i>" : ""}</span>` : ""}</div>`; }
    $("#cGrid").innerHTML = h; renderSel();
  }
  function renderSel() {
    const loc = lang === "en" ? "en-GB" : "id-ID", iso = isoOf(cSel), hol = hols.find(x => x.d === iso), isT = iso === isoOf(new Date());
    let hj = ""; try { hj = new Intl.DateTimeFormat((lang === "en" ? "en" : "id") + "-u-ca-islamic-umalqura", { day: "numeric", month: "long", year: "numeric" }).format(cSel); } catch {}
    const n = cal.filter(e => isoOf(new Date(e.start)) === iso).length + (S.todos || []).filter(t => !t.done && todoOn(t, iso)).length;
    $("#cHero").innerHTML = `<b class="cn">${cSel.getDate()}</b><div class="cm"><b>${cSel.toLocaleDateString(loc, { weekday: "long" })}</b><small>${cSel.toLocaleDateString(loc, { month: "long", year: "numeric" })}</small><small>${esc(hj)}</small>${hol ? `<em class="chl">${L("Libur")}: ${esc(hol.n)}</em>` : ""}</div><span class="cbd ${isT ? "t" : ""}">${isT ? L("Hari ini") : ""}${isT && n ? " · " : ""}${n ? n + " " + L("agenda") : ""}</span>`;
    $("#cToday").style.visibility = isT && cView.getMonth() === cSel.getMonth() && cView.getFullYear() === cSel.getFullYear() ? "hidden" : "visible";
    const ev = cal.filter(e => isoOf(new Date(e.start)) === iso).map(e => `<div class="item"><span class="ck">${IC("calendar", 14)}<em>${esc(e.title)}</em></span><small>${fmtEv(e)}</small></div>`).join("");
    const td = (S.todos || []).filter(t => todoOn(t, iso)).map(t => `<div class="item ${t.done ? "done" : ""}" data-id="${t.id}"><span class="ck">${IC(t.done ? "boxon" : "box", 15)}<em>${esc(t.text)}</em></span><small>${t.time || ""}</small><button class="x">${IC("x", 12)}</button></div>`).join("");
    $("#cList").innerHTML = ev + td || `<div class="small">${L("Tidak ada agenda")}</div>`;
  }
  $("#cGrid").addEventListener("click", e => { const c = e.target.closest(".cc"); if (!c) return; const [y, m, d] = c.dataset.d.split("-").map(Number); cSel = new Date(y, m - 1, d); if (m - 1 !== cView.getMonth()) cView = new Date(y, m - 1, 1); renderCalTab(); });
  $("#cPrev").onclick = () => { cView = new Date(cView.getFullYear(), cView.getMonth() - 1, 1); renderCalTab(); }; $("#cNext").onclick = () => { cView = new Date(cView.getFullYear(), cView.getMonth() + 1, 1); renderCalTab(); };
  $("#cToday").onclick = () => { cSel = new Date(); cView = new Date(cSel.getFullYear(), cSel.getMonth(), 1); renderCalTab(); };
  const addCalTodo = () => { const t = $("#cIn").value.trim(); if (!t) return; S.todos = [...(S.todos || []), { id: Date.now(), text: t, time: "", date: isoOf(cSel), done: false }]; $("#cIn").value = ""; saveTodos(); };
  $("#cAdd").onclick = addCalTodo; $("#cIn").addEventListener("keydown", e => { if (e.key === "Enter") addCalTodo(); });
  $("#cList").addEventListener("click", e => { const it = e.target.closest(".item[data-id]"); if (!it) return; const i = (S.todos || []).findIndex(t => t.id === +it.dataset.id); if (i < 0) return; if (e.target.closest(".x")) S.todos.splice(i, 1); else S.todos[i].done = !S.todos[i].done; saveTodos(); });

  /* ---------- catatan cepat ---------- */
  const saveNotes = () => { A.set({ notes: S.notes }); renderNotes(); };
  function renderNotes() { const n = S.notes || []; $("#nList").innerHTML = n.length ? n.map((x, i) => `<div class="item" data-i="${i}" title="${L("Klik untuk menyalin")}"><span>${esc(x.text)}</span><button class="x">${IC("x", 12)}</button></div>`).join("") : `<div class="small">${L("Belum ada catatan")}</div>`; }
  const addNote = () => { const t = $("#nIn").value.trim(); if (!t) return; S.notes = [{ id: Date.now(), text: t }, ...(S.notes || [])].slice(0, 60); $("#nIn").value = ""; saveNotes(); };
  $("#nAdd").onclick = addNote; $("#nIn").addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || !e.shiftKey)) { e.preventDefault(); addNote(); } });
  $("#nList").addEventListener("click", e => { const it = e.target.closest(".item"); if (!it) return; const i = +it.dataset.i; if (e.target.closest(".x")) { S.notes.splice(i, 1); saveNotes(); } else { A.clipCopy(S.notes[i].text); toast("clip", L("Tersalin")); } });

  /* ---------- kontrol cepat (seperti taskbar) ---------- */
  let ctl = {}, cDrag = false, ctlT = 0; const thr = (f, ms = 120) => { let t = 0, last; return v => { last = v; if (!t) t = setTimeout(() => { t = 0; f(last); }, ms); }; };
  // gabungkan data dari proses utama; nilai saturasi/hangat yang baru saja digeser di UI dipertahankan agar tidak "loncat balik"
  const mergeCtl = n => { const keep = ctlT && performance.now() - ctlT < 2000, a = ctl.sat, b = ctl.warm; ctl = { ...ctl, ...n }; if (keep) { ctl.sat = a; ctl.warm = b; } };
  async function loadCtl() { mergeCtl((await A.ctlBase()) || {}); drawCtl(); mergeCtl((await A.ctlGet()) || {}); drawCtl(); }
  function drawCtl() {
    const set = (id, v, t) => { const e = $(id); if (!cDrag && v !== undefined) { e.value = v; fillR(e); } if (t) $(t).textContent = v === undefined ? "–" : v; };
    syncVol(); const bri = sys.bri ?? ctl.bri; set("#cBri", bri, "#cBriT"); $("#cBri").disabled = bri === undefined; set("#cSat", ctl.sat ?? S.sat ?? 100, "#cSatT"); set("#cWarm", ctl.warm ?? S.warm ?? 0, "#cWarmT");
    const tg = (id, on, sub) => { $(id).classList.toggle("on", !!on); $(id + "S").textContent = sub; };
    tg("#tWifi", ctl.wifi, ctl.wifi === null || ctl.wifi === undefined ? L("Tidak tersedia") : ctl.wifi ? (ctl.ssid || L("Nyala")) : L("Mati")); tg("#tBt", ctl.bt, ctl.bt === null || ctl.bt === undefined ? L("Tidak tersedia") : ctl.bt ? L("Nyala") : L("Mati"));
    const dk = sys.dark ?? ctl.dark; tg("#tDark", dk, dk ? L("Gelap") : L("Terang")); tg("#tMic", sys.micmute, sys.micmute ? L("Bisu") : L("Aktif"));
    setHtml($("#ctlBat"), sys.bat !== undefined ? `${IC("bolt", 13)} ${L("Baterai")} ${sys.bat}% · ${sys.ac ? L("mengisi") : L("memakai baterai")}` : "");
  }
  [["#cVol", v => volSet(+v)], ["#cBri", thr(v => A.ctlSet({ bri: +v }))], ["#cSat", thr(v => A.ctlSet({ sat: +v }), 150)], ["#cWarm", thr(v => A.ctlSet({ warm: +v }), 150)]].forEach(([id, f]) => { const e = $(id); e.addEventListener("pointerdown", () => (cDrag = true)); e.addEventListener("input", () => { fillR(e); $(id + "T").textContent = e.value; if (id === "#cSat") { ctl.sat = +e.value; ctlT = performance.now(); } else if (id === "#cWarm") { ctl.warm = +e.value; ctlT = performance.now(); } f(e.value); }); });
  ["pointerup", "pointercancel", "blur"].forEach(ev => addEventListener(ev, () => { cDrag = false; }));
  $("#cVolB").onclick = muteSet;
  const flip = (k, id) => { $(id).onclick = () => { ctl[k] = !ctl[k]; drawCtl(); A.ctlSet({ [k]: ctl[k] }); setTimeout(loadCtl, 1800); }; }; flip("wifi", "#tWifi"); flip("bt", "#tBt");
  $("#tDark").onclick = () => { const d = !(sys.dark ?? ctl.dark); ctl.dark = d; sys.dark = d; drawCtl(); A.ctlSet({ dark: d }); }; $("#tMic").onclick = () => A.micMute(!sys.micmute);

  /* ---------- galeri kiriman HP + pratinjau ---------- */
  /* ---------- laptop -> HP (v1.5.0) ---------- */
  function phOutDraw(l) { const o = $("#phOut"); l = l || []; phOutN = l.length; phCount(); o.innerHTML = l.length ? L("Tersedia di HP") + ": " + l.slice(0, 3).map(x => `<span class="oc" title="${esc(x.name)}"><span>${x.kind === "teks" ? "“" + esc(x.name) + "”" : esc(x.name)}</span><b data-u="${x.id}">×</b></span>`).join("") + (l.length > 3 ? " +" + (l.length - 3) : "") : ""; }
  async function phEnsure() { if (!phoneOn) await $("#phBtn").onclick(); }
  async function phSendFiles(paths) { await phEnsure(); const r = paths && paths.length ? await A.phoneSend(paths.map(p => ({ kind: "file", path: p }))) : await A.phonePickSend(); if (!r) return; phOutDraw(r.list); if (r.added) notify("phone", L("Siap diambil di HP"), L("Buka tautan Luti'o di HP lalu lihat bagian Dari laptop"), 5000); }
  $("#phSendF").onclick = () => phSendFiles([]);
  $("#phSendTx").onclick = async () => { const t = $("#phTx").value; if (!t.trim()) return; await phEnsure(); const r = await A.phoneSend([{ kind: "teks", text: t }]); $("#phTx").value = ""; if (r) phOutDraw(r.list); };
  $("#phTx").addEventListener("keydown", e => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $("#phSendTx").click(); } });
  $("#phOut").addEventListener("click", async e => { const b = e.target.closest("[data-u]"); if (b) phOutDraw(await A.phoneUnsend(b.dataset.u)); });
  A.onWhatsNew(d => notify("spark", `Luti'o v${d.v}`, L(d.t || "Baru: kirim file & teks dari laptop ke HP, pulau selalu di atas jendela lain"), 10000));
  let phL = [], phSel = null, phOutN = 0, phConfirm = 0;
  // v1.5.6: hapus riwayat kirim HP (per item lewat ×, semua lewat tombol; file aslinya di disk TIDAK dihapus)
  function phCount() { const n = phL.filter(e => e.kind === "file").length, b = $("#phClr"); $("#phCnt").textContent = n || phOutN ? `${n} ${L("diterima")} · ${phOutN} ${L("terkirim")}` : ""; b.hidden = !n && !phOutN; b.textContent = L(phConfirm ? "Yakin hapus semua?" : "Hapus riwayat"); b.classList.toggle("warn", !!phConfirm); }
  $("#phClr").onclick = async () => {
    if (!phConfirm) { phConfirm = setTimeout(() => { phConfirm = 0; phCount(); }, 3000); phCount(); return; }
    clearTimeout(phConfirm); phConfirm = 0; phL = (await A.phoneLogClear()) || []; phOutDraw(await A.phoneOutClear()); $("#phLog").innerHTML = ""; drawGal();
  };
  async function loadGal() { phL = (await A.phoneLog()) || []; drawGal(); A.phoneOut().then(phOutDraw); }
  function drawGal() { const f = phL.filter(e => e.kind === "file"); phCount(); $("#phGal").innerHTML = f.length ? f.map((e, i) => `<div class="gi" data-i="${i}" title="${esc(e.name)}"><button class="gx" data-x="${i}" title="${L("Hapus dari riwayat")}">×</button>${e.thumb ? `<img src="${e.thumb}" alt="">` : `<i>${esc((e.name.split(".").pop() || "file").slice(0, 5).toUpperCase())}</i>`}<span>${esc(e.name)}</span></div>`).join("") : `<small>${L("Belum ada foto/file dari HP.")}</small>`; }
  $("#phGal").addEventListener("click", async e => { const g = e.target.closest(".gi"); if (!g) return;
    if (e.target.closest(".gx")) { const it = phL.filter(x => x.kind === "file")[+g.dataset.i]; if (it) { phL = (await A.phoneLogDel(it.path)) || []; drawGal(); } return; } const it = phL.filter(x => x.kind === "file")[+g.dataset.i]; if (!it) return; phSel = it; const big = it.thumb ? await A.imgPreview(it.path) : ""; if (!big) return A.openPath(it.path); $("#phImg").src = big || it.thumb; $("#phPrev").hidden = false; });
  $("#phClose").onclick = () => ($("#phPrev").hidden = true); $("#phOpen").onclick = () => { if (phSel) A.openPath(phSel.path); };

  let clip = [];
  // v1.5.4: tiap item punya tombol Salin dan Hapus; klik teks tetap menyalin; "Hapus semua" meminta klik kedua (3 detik) sebagai konfirmasi
  let clConfirm = 0;
  const renderClip = () => {
    const off = S.clipOn === false, all = $("#clAll"); $("#clCount").textContent = off || !clip.length ? "" : `${clip.length} ${L("salinan")}`;
    all.hidden = off || !clip.length; all.textContent = clConfirm ? L("Yakin hapus semua?") : L("Hapus semua"); all.classList.toggle("warn", !!clConfirm);
    $("#clList").innerHTML = off ? `<div class="small">${L("Riwayat clipboard mati. Nyalakan di Pengaturan.")}</div>` : clip.length ? clip.map((t, i) => `<div class="item" data-i="${i}" title="${L("Klik untuk menyalin")}"><span>${esc(t.replace(/\s+/g, " ").slice(0, 90))}</span><button class="b ghost sm" data-a="cp">${L("Salin")}</button><button class="x" data-a="del" title="${L("Hapus")}">${IC("trash", 14)}</button></div>`).join("") : `<div class="small">${L("Salin sesuatu, riwayatnya muncul di sini.")}</div>`;
  };
  $("#clList").addEventListener("click", async e => {
    const it = e.target.closest(".item"); if (!it) return; const t = clip[+it.dataset.i]; if (t === undefined) return;
    if (e.target.closest('[data-a="del"]')) { clip = await A.clipDel(t); renderClip(); return; }
    A.clipCopy(t); toast("clip", L("Tersalin"));
  });
  $("#clAll").addEventListener("click", async () => {
    if (!clConfirm) { clConfirm = setTimeout(() => { clConfirm = 0; renderClip(); }, 3000); renderClip(); return; }
    clearTimeout(clConfirm); clConfirm = 0; clip = await A.clipClear(); renderClip();
  });
  A.onClip(l => { clip = l; if (tab === "clip") renderClip(); });

  /* ---------- notifikasi Windows ---------- */
  // ikon situs untuk notifikasi web (satu ikon per situs, bukan ikon/huruf browser)
  const WCOL = { WhatsApp: "#25d366", Telegram: "#2aabee", Messenger: "#0a7cff", Facebook: "#1877f2", Instagram: "#e1306c", Discord: "#5865f2", Gmail: "#ea4335", Outlook: "#0a64ad", Slack: "#611f69", Teams: "#5059c9", X: "#111111", Kalender: "#4285f4" };
  const webIco = name => { const c = WCOL[name] || "#6b6bff", g = name === "WhatsApp" ? '<path d="M32 13a19 19 0 0 0-16.4 28.6L13 51l9.7-2.5A19 19 0 1 0 32 13z" fill="none" stroke="#fff" stroke-width="3.6" stroke-linejoin="round"/><path d="M25.5 24c-1 2-.6 5 2.4 8.6s6 4.6 8 4.2c1.3-.3 2.4-1.5 2.4-2.6l-3.6-1.8-1.7 1.6c-1.6-.7-3.7-2.7-4.6-4.4l1.4-1.6-1.5-3.8c-1 0-2.6.4-2.8 1.8z" fill="#fff"/>' : `<text x="32" y="43" text-anchor="middle" font-family="Segoe UI,Arial,sans-serif" font-weight="700" font-size="34" fill="#fff">${esc(name.charAt(0).toUpperCase())}</text>`;
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="15" fill="${c}"/>${g}</svg>`); };
  A.onNotif(n => {
    if (focusMode || S.notifOn === false) return;
    const all = `${n.title}\n${n.body}`, otp = /(?:kode|code|otp|verifikasi|verification|pin|passcode)\D{0,30}(\d{4,8})|(\d{4,8})\D{0,30}(?:adalah kode|is your|kode)/i.exec(all), code = otp && (otp[1] || otp[2]);
    const ico = (n.app || "?").trim().charAt(0).toUpperCase(), pv = S.notifPriv || "full", app = String(n.app || "").replace(/desktop$/i, "");
    const go = n.appId && S.notifOpen !== false ? () => A.notifOpen(n.appId, n.app, n.web) : null, btn = n.appId ? { t: L("Buka"), f: () => { A.notifOpen(n.appId, n.app, n.web); toPill(); } } : null;
    if (code && S.otpOn !== false && pv === "full") notify("mail", `${L("Kode")} ${code}`, `${n.app} · ${n.title}`, 12000, { t: L("Salin"), f: () => { A.clipCopy(code); toPill(); } });
    else {
      const title = pv === "app" ? app : n.title || app, sub = pv === "full" ? `${app}${n.body ? " · " + n.body : ""}` : pv === "sender" ? `${app} · ${L("Pesan baru")}` : L("Notifikasi baru");
      notify(n.web ? webIco(n.web.name) : ico, title, sub, 7000, btn, { expand: pv === "full", go });
      if (n.appId && !n.web) A.appIcon(n.appId).then(u => { if (u && $("#alT").textContent === title) setIco(u); }).catch(() => {});
    }
  });
  A.onBt(d => S.notifOn !== false && notify("headphones", `${d.name} ${L("tersambung")}`, `${L("Baterai")} ${d.battery}%`, 5000));
  A.onDl(d => { if (d.done) { dl = null; notify("download", L("Unduhan selesai"), d.name, 6000); } else if (d.none) { if (dl) { dl = null; pillKey = ""; renderPill(); } } else { dl = d; renderPill(); } });
  addEventListener("offline", () => notify("warn", L("Internet terputus"), "", 5000)); addEventListener("online", () => { notify("check", L("Internet kembali"), "", 3000); loadWx(); });

  /* ---------- tanya, terjemah, hitung, kurs ---------- */
  const aIn = $("#aIn"), aOut = $("#aOut"); let chat = [], lastAns = "";
  /* v1.5.2: <select> bawaan memunculkan daftar sebagai jendela sistem terpisah di luar pulau; saat kursor masuk ke daftar itu,
     pulau dianggap ditinggalkan (jendela pulau tembus klik, pemeriksaan hover, urutan jendela) sehingga daftar muncul sebentar lalu hilang.
     Diganti dropdown buatan yang seluruhnya berada di dalam kotak pulau: tetap terhitung "di dalam", tidak ada jendela sistem. <select> asli
     tetap jadi sumber nilai (aMode.value, aLang.value, onchange) dan disembunyikan. */
  const ddMake = sel => {
    const w = document.createElement("div"), b = document.createElement("button"), l = document.createElement("div");
    w.className = "dd"; b.type = "button"; b.className = "in sm ddb"; l.className = "ddl"; l.hidden = true; l.setAttribute("role", "listbox");
    sel.classList.add("native"); sel.after(w); w.append(b, l);
    const sync = () => { w.hidden = sel.hidden; b.innerHTML = `<span>${esc(sel.selectedOptions[0]?.textContent || "")}</span><i>▾</i>`; };
    const close = () => { l.hidden = true; b.classList.remove("open"); };
    const open = () => { ddCloseAll(); l.innerHTML = [...sel.options].map((o, i) => `<button type="button" role="option" data-i="${i}" class="${i === sel.selectedIndex ? "on" : ""}">${esc(o.textContent)}</button>`).join(""); l.hidden = false; b.classList.add("open"); const on = l.querySelector(".on"); if (on) l.scrollTop = Math.max(0, on.offsetTop - 40); };
    b.addEventListener("click", e => { e.stopPropagation(); l.hidden ? open() : close(); });
    l.addEventListener("click", e => { e.stopPropagation(); const o = e.target.closest("[data-i]"); if (!o) return; sel.selectedIndex = +o.dataset.i; sel.dispatchEvent(new Event("change", { bubbles: true })); sync(); close(); b.focus(); });
    new MutationObserver(sync).observe(sel, { attributes: true, attributeFilter: ["hidden"], childList: true, subtree: true, characterData: true });
    sel.addEventListener("change", sync); sync(); return { close, sync };
  };
  const ddAll = [ddMake($("#aMode")), ddMake($("#aLang"))];
  ddCloseAll = () => ddAll.forEach(d => d.close());
  document.addEventListener("pointerdown", e => { if (!e.target.closest(".dd")) ddCloseAll(); }, true);
  document.addEventListener("keydown", e => { if (e.key === "Escape") ddCloseAll(); });
  window.addEventListener("blur", () => ddCloseAll());
  $("#aMode").onchange = e => { $("#aLang").hidden = e.target.value !== "tr"; aIn.placeholder = L(e.target.value === "tr" ? "Tempel teks untuk diterjemahkan…" : "Tanya Luti'o…"); };
  // v1.5.3: terjemahan ke bahasa non-Latin disertai pengejaan huruf Latin dan lafal ala Indonesia (bisa dimatikan di Pengaturan > Penyedia AI)
  const SPELL = { Jepang: "Romaji", Mandarin: "Pinyin (dengan tanda nada)", Arab: "Transliterasi Latin", Korea: "Romanisasi (Revised Romanization)", Rusia: "Transliterasi Latin", Thai: "Transliterasi Latin (RTGS)", Hindi: "Transliterasi Latin" };
  const trPrompt = (lg, q) => SPELL[lg] && S.trSpell !== false ? `Terjemahkan teks berikut ke bahasa ${lg}. Balas persis dengan format ini, tanpa penjelasan lain:\n${lg}: (terjemahan dalam aksara asli)\n${SPELL[lg].split(" (")[0]}: (pengejaan ${SPELL[lg]} dalam huruf Latin)\nLafal: (cara membaca dengan ejaan Indonesia agar mudah diucapkan, suku kata dipisah tanda hubung)\nBila teks lebih dari satu kalimat atau baris, ulangi tiga baris itu untuk tiap kalimat atau baris.\n\nTeks:\n${q}` : `Terjemahkan teks berikut ke bahasa ${lg}. Balas hanya hasil terjemahannya.\n\n${q}`;
  const stream = r => { const w = r.split(/(\s+)/); let n = 0; aOut.textContent = ""; const id = setInterval(() => { n += 4; aOut.textContent = w.slice(0, n).join(""); if (n >= w.length) clearInterval(id); }, 28); };
  aIn.addEventListener("keydown", async e => {
    if (e.key !== "Enter" || e.shiftKey) return; e.preventDefault(); const q = aIn.value.trim(); if (!q) return; const tr = $("#aMode").value === "tr";
    if (!tr) {
      if (/^[\d\s+\-*/().%^]+$/.test(q) && /[+\-*/^%]/.test(q)) { try { const v = Function(`"use strict";return (${q.replace(/\^/g, "**")})`)(); return (aOut.textContent = `= ${+v.toFixed(8)}`); } catch {} }
      const c = /^([\d.]+)\s*([a-z]{3})\s*(?:to|ke|in|=|>)\s*([a-z]{3})$/i.exec(q);
      if (c) { aOut.textContent = L("Sedang berpikir…"); const v = await A.convert(+c[1], c[2], c[3]); return (aOut.textContent = v == null ? L("Gagal") : `${c[1]} ${c[2].toUpperCase()} = ${v.toLocaleString(lang === "en" ? "en-US" : "id-ID", { maximumFractionDigits: 2 })} ${c[3].toUpperCase()}`); }
    }
    aOut.textContent = L("Sedang berpikir…"); { const v = $("#aVia"); if (v) v.textContent = ""; }
    const r = await A.ai(tr ? trPrompt($("#aLang").value, q) : [...chat.slice(-8), { r: "user", t: `${q}\n\n(Jawab ringkas dalam bahasa yang sama dengan pertanyaan.)` }], !tr);
    if (!tr && r !== "NOKEY" && !String(r).startsWith("ERR ")) { chat.push({ r: "user", t: q }, { r: "model", t: r }); aIn.value = ""; } lastAns = r === "NOKEY" || String(r).startsWith("ERR ") ? "" : r;
    if (r !== "NOKEY" && !String(r).startsWith("ERR ")) A.aiLast().then(i => { const v = $("#aVia"); if (v && i) v.textContent = `${L("via")} ${i.prov} · ${i.model}`; askLogPut({ m: tr ? "tr" : "ask", q, a: String(r), via: i ? `${i.prov} · ${i.model}` : "" }); }).catch(() => askLogPut({ m: tr ? "tr" : "ask", q, a: String(r), via: "" })); else { const v = $("#aVia"); if (v) v.textContent = ""; }
    stream(r === "NOKEY" ? L("Isi kunci AI dulu di Pengaturan: Gemini (aistudio.google.com) atau Groq (console.groq.com), keduanya gratis.") : r.startsWith("ERR ") ? L("Gagal") + ": " + r.slice(4) : r);
  });
  $("#aCopy").onclick = () => { if (lastAns) { A.clipCopy(lastAns); toast("clip", L("Tersalin")); } }; $("#aNew").onclick = () => { chat = []; lastAns = ""; aOut.textContent = ""; aIn.value = ""; aIn.focus(); };

  /* ---------- riwayat Tanya-jawab (v1.5.5 bagian 4): lihat, cari, buka ulang, hapus per item / semua ---------- */
  let askH = [], ahConfirm = 0;
  const askLogPut = it => A.askLogAdd(it).then(l => { askH = l; if ($("#aHist").offsetParent) renderAskHist(); }).catch(() => {});
  const fdt = t => { const d = new Date(t); return d.toLocaleDateString(lang === "en" ? "en-US" : "id-ID", { day: "numeric", month: "short" }) + " " + d.toLocaleTimeString(lang === "en" ? "en-US" : "id-ID", { hour: "2-digit", minute: "2-digit" }); };
  function renderAskHist() {
    const f = $("#ahQ").value.trim().toLowerCase(), l = f ? askH.filter(x => (x.q + " " + x.a).toLowerCase().includes(f)) : askH, all = $("#ahAll");
    $("#ahCount").textContent = askH.length ? `${l.length}${f ? " / " + askH.length : ""} ${L("riwayat")}` : "";
    all.hidden = !askH.length; all.textContent = ahConfirm ? L("Yakin hapus semua?") : L("Hapus semua"); all.classList.toggle("warn", !!ahConfirm);
    $("#ahList").innerHTML = l.length ? l.map(x => `<div class="item" data-id="${x.id}" title="${L("Buka")}"><div><b>${x.m === "tr" ? "🌐 " : ""}${esc(x.q.replace(/\s+/g, " ").slice(0, 80))}</b><em>${esc(x.a.replace(/\s+/g, " ").slice(0, 100))}</em><small>${fdt(x.t)}</small></div><button class="b ghost sm" data-a="cp">${L("Salin")}</button><button class="x" data-a="del" title="${L("Hapus")}">${IC("trash", 14)}</button></div>`).join("") : `<div class="small">${L(askH.length ? "Tidak ada yang cocok." : "Belum ada riwayat. Pertanyaan dan jawabanmu tersimpan di sini.")}</div>`;
  }
  const askPane = () => $('.pane[data-t="ask"]');
  const askHistOpen = async on => { askPane().classList.toggle("hist", on); if (on) { askH = await A.askLogGet(); $("#ahQ").value = ""; ahConfirm = 0; renderAskHist(); $("#ahQ").focus(); } };
  $("#aHistBtn").onclick = () => askHistOpen(true); $("#ahBack").onclick = () => askHistOpen(false); $("#ahQ").oninput = renderAskHist;
  $("#ahList").addEventListener("click", async e => {
    const it = e.target.closest(".item"); if (!it) return; const x = askH.find(y => y.id === it.dataset.id); if (!x) return;
    if (e.target.closest('[data-a="del"]')) { askH = await A.askLogDel(x.id); renderAskHist(); return; }
    if (e.target.closest('[data-a="cp"]')) { A.clipCopy(x.a); toast("clip", L("Tersalin")); return; }
    $("#aMode").value = x.m; $("#aLang").hidden = x.m !== "tr"; aIn.value = x.q; lastAns = x.a; aOut.textContent = x.a; const v = $("#aVia"); if (v) v.textContent = x.via ? `${L("via")} ${x.via}` : ""; askHistOpen(false);
  });
  $("#ahAll").addEventListener("click", async () => {
    if (!ahConfirm) { ahConfirm = setTimeout(() => { ahConfirm = 0; renderAskHist(); }, 3000); renderAskHist(); return; }
    clearTimeout(ahConfirm); ahConfirm = 0; askH = await A.askLogClear(); renderAskHist();
  });
  A.onAsk(() => openIsl("ask")); A.onMusic(() => openIsl("music"));

  /* ---------- tangkap & rekam ---------- */
  let recorder = null;
  async function startRec() {
    try {
      const st = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: true }), chunks = [];
      recorder = new MediaRecorder(st, { mimeType: "video/webm;codecs=vp9", videoBitsPerSecond: 6e6 }); rec = { t0: Date.now() };
      recorder.ondataavailable = e => e.data.size && chunks.push(e.data);
      recorder.onstop = async () => { st.getTracks().forEach(t => t.stop()); rec = null; const f = await A.recSave(await new Blob(chunks, { type: "video/webm" }).arrayBuffer());
        $("#recBtn span").textContent = L("Rekam layar"); pillKey = ""; renderPill(); robot(); notify("rec", L("Rekaman disimpan"), f, 7000, f ? { t: "Buka", f: () => A.openPath(f) } : null); };
      recorder.start(1000); $("#recBtn span").textContent = L("Hentikan rekaman"); pillKey = ""; robot(); toPill();
    } catch { rec = null; }
  }
  $("#recBtn").closest(".capg").addEventListener("click", async e => {
    const b = e.target.closest("[data-c]"); if (!b) return; const c = b.dataset.c;
    if (c === "rec") return rec ? recorder.stop() : startRec();
    if (c === "win") { const l = await A.capWins(); $("#cwList").innerHTML = l.length ? l.map(w => `<button data-id="${esc(w.id)}"><img src="${w.thumb}" alt=""><span>${esc(w.name)}</span></button>`).join("") : `<div class="small">${L("Tidak ada jendela yang bisa ditangkap.")}</div>`; $('.pane[data-t="cap"]').classList.add("winp"); return; }
    toPill(); await new Promise(r => setTimeout(r, 400));
    if (c === "full") { const f = await A.capFull(); notify("screen", L(f ? "Tangkapan layar tersalin" : "Gagal"), f ? "Pictures\\Lutio" : "", 4500, f ? { t: "Buka", f: () => A.openPath(f) } : null); }
    if (c === "area") { const f = await A.capArea(); if (f) notify("area", L("Tangkapan layar tersalin"), "Pictures\\Lutio", 4500, { t: "Buka", f: () => A.openPath(f) }); }
    if (c === "ocr") { const t = await A.capOcr(); if (t !== null) notify("Aa", L(t ? "Teks tersalin" : "Tidak ada teks"), (t || "").slice(0, 120), 5000); }
  });
  $("#cwBack").onclick = () => $('.pane[data-t="cap"]').classList.remove("winp");
  $("#cwList").addEventListener("click", async e => {
    const b = e.target.closest("[data-id]"); if (!b) return; $('.pane[data-t="cap"]').classList.remove("winp"); toPill(); await new Promise(r => setTimeout(r, 400));
    const f = await A.capWin(b.dataset.id); notify("screen", L(f ? "Tangkapan layar tersalin" : "Gagal"), f ? "Pictures\\Lutio" : "", 4500, f ? { t: "Buka", f: () => A.openPath(f) } : null);
  });
  $("#pillTxt").addEventListener("click", () => { if (rec) recorder.stop(); });

  /* ---------- tab Gaya (v1.5.5 bagian 2): pilih tema, latar pulau, efek kaca langsung dari panel ---------- */
  function renderStyle() {
    const th = LTHEMES.list, cur = S.theme || "lutio", bg = S.bgImg || "none";
    $("#stName").textContent = (th.find(x => x.id === cur) || th[0]).n;
    $("#stThemes").innerHTML = th.map(t => `<button class="sw ${t.id === cur ? "on" : ""}" data-th="${t.id}" title="${esc(t.n)}" style="--c1:${t.isl};--c2:${hexMix(t.isl, t.rb, .55)};--c3:${t.acc}"></button>`).join("");
    $("#stBg").innerHTML = LTHEMES.BGN.map(([v, n]) => `<button class="wp ${v === bg ? "on" : ""}" data-bg="${v}"><span style="background:${(LTHEMES.BG[v] || "var(--s2)")};background-size:cover"></span><em>${L(n)}</em></button>`).join("");
    const gl = !!(S.glass || (th.find(x => x.id === cur) || {}).g); $("#stGlass").classList.toggle("on", gl); $("#stGlassS").textContent = L(gl ? "Nyala" : "Mati");
  }
  const putStyle = p => { Object.assign(S, p); A.set(p); applyStyle(); renderStyle(); };
  $("#stThemes").addEventListener("click", e => { const b = e.target.closest("[data-th]"); if (b) putStyle({ theme: b.dataset.th, accent: "", eyeColor: "" }); });
  $("#stBg").addEventListener("click", e => { const b = e.target.closest("[data-bg]"); if (b) putStyle({ bgImg: b.dataset.bg }); });
  $("#stGlass").onclick = () => putStyle({ glass: !S.glass });

  /* ---------- gaya, bahasa, sinkron dengan jendela pengaturan ---------- */
  function applyStyle() {
    const b = document.body.classList;
    const th = LTHEMES.apply(S); b.toggle("lt", !!th.lt); b.toggle("notch", S.shape === "notch"); const bg = LTHEMES.BG[S.bgImg || "none"] || ""; $("#bgimg").style.background = bg; b.toggle("bg", !!bg); robot();
    b.toggle("pos-left", S.pos === "left"); b.toggle("pos-right", S.pos === "right");
    b.toggle("gone", S.vis === "activity" && !isActive() || S.vis === "hidden");
    b.toggle("mini", miniOn()); document.documentElement.style.setProperty("--ms", mz());
    document.documentElement.style.setProperty("--z", zoom()); isl.style.borderRadius = radii(); notchFit(); lastR = ""; report();
  }
  const isActive = () => mode !== "pill" || !!(media.playing || T.run || rec || meet || dl || sys.mic || sys.cam || fsMode);
  setInterval(() => { const g = S.vis === "activity" && !isActive() || S.vis === "hidden"; if (g !== document.body.classList.contains("gone")) { document.body.classList.toggle("gone", g); lastR = ""; report(); } }, 400);
  function applyLang() {
    document.documentElement.lang = lang;
    const walk = el => { for (const c of el.children) { if (c.children.length === 0 && c.childNodes.length && c.tagName !== "SCRIPT") { if (c._i === undefined) c._i = c.textContent; if (c._i.trim() && !c.id.startsWith("d") ) c.textContent = L(c._i); } else walk(c); } };
    $$(".pane, .row, label, .capg, .seg").forEach(walk);
    $$("[placeholder]").forEach(e => { e._p = e._p ?? e.placeholder; e.placeholder = L(e._p); });
    $$(".tabs button[data-t]").forEach(b => { const t = TABS.find(x => x[0] === b.dataset.t); if (t) { b.title = L(t[2]); const sp = b.querySelector("span"); if (sp) sp.textContent = L(t[2]); } }); tPre(); tDraw(); pillKey = ""; renderPill(); lensTab(true); renderDay(); renderPrayer(); renderClip(); renderShelf(); renderNotes(); renderRem(); if (tab === "cal") renderCalTab(); if (tab === "style") renderStyle();
  }
  // saat opsi lirik berubah: mati = kosongkan & batalkan; hidup = muat lirik lagu yang sedang diputar (loadLyr(lrcKey))
  function lyrToggled() {
    lrc = []; li = -2; lrcPlain = false; lyrInfo = { n: 0, i: 0 }; $("#lyrBox").innerHTML = "";
    if (!lyrOn()) { lyrExtra = 0; applyMusicSize(); return; }
    setIdle(media.title ? "load" : "nomedia"); fitLyr(); if (media.title && lrcKey) loadLyr(lrcKey);
  }
  A.onSettings(n => {
    const o = S; if (JSON.stringify(o) === JSON.stringify(n)) return; S = n; if (["aiName", "aiUser", "aiIdentity", "aiRules"].some(k => (o[k] || "") !== (n[k] || ""))) chat = []; if ((o.lyrOn !== false) !== lyrOn()) lyrToggled(); if ((S.lang || "id") !== lang) { lang = S.lang || "id"; applyLang(); }
    applyStyle(); if (tab === "style" && mode === "open") renderStyle(); if (o.eyeFollow !== S.eyeFollow) Follow.sync(); if (o.lyrSize !== S.lyrSize) fitLyr(); if (o.eyeMin !== S.eyeMin) eyeReset(); if (o.sitMin !== S.sitMin) sitReset(); if (["waterMin", "waterFrom", "waterTo"].some(k => o[k] !== S[k])) waterReset(); if (mode === "open" && tab === "rem") renderRem(); if (o.icalUrl !== S.icalUrl) loadCal(); if (o.city !== S.city) { renderPrayer(); loadWx(); }
    pillKey = ""; renderPill(); renderDay(); renderClip();
    if ((o.vis !== S.vis || o.miniSize !== S.miniSize) && mode === "pill") pillGo();
  });
  A.onAppMode(m => { appMode = m; applyStyle(); pillKey = ""; if (mode === "pill") pillGo(); renderPill(); });
  A.onFs(v => { fsMode = v; if (v && mode !== "pill") toPill(); pillKey = ""; renderPill(); applyStyle(); });
  A.onAlertStop(() => { stopAdzan(); if (mode === "alert") toPill(); });
  A.onAdzanTest(() => { if (adz) { try { adz.pause(); } catch {} adz = null; } else playAdzan(); });
  let updKey = "";
  A.onUpdate(u => {
    const key = u.state + (u.version || ""); if (!["ready", "available", "manual"].includes(u.state) || key === updKey) return; updKey = key;
    if (u.state === "ready") notify("download", L("Pembaruan siap"), `Luti'o v${u.version}`, 20000, { t: "Pasang & mulai ulang", f: () => A.updInstall() });
    else if (u.state === "available") notify("download", L("Pembaruan tersedia"), `Luti'o v${u.version}`, 15000, { t: "Unduh", f: () => { A.updDownload(); toPill(); } });
    else notify("download", L("Pembaruan tersedia"), `Luti'o v${u.version} · ${L("Buka Pengaturan → Tentang")}`, 12000, { t: "Buka", f: () => { A.openSettings("tentang"); toPill(); } });
  });
  const adzFileBase = () => (S.adzanFile || "").split(/[\\/]/).pop();

  /* ---------- mulai ---------- */
  const loadIcons = () => $$("[data-ic]").forEach(e => { e.innerHTML = IC(e.dataset.ic, +e.dataset.s || 16); });
  (async () => {
    S = await A.get(); lang = S.lang || "id"; loadIcons(); $("#mPlay").innerHTML = IC("play", 18); drawOff();
    shelf = S.shelf || []; A.shelfSet(shelf); clip = await A.clipGet(); applyStyle(); eyeReset(); sitReset(); waterReset(); tPre(); tDraw(); loadWx(); loadHol(); loadCal(); setInterval(loadWx, 15 * 60000);
    if (lang !== "id") applyLang(); setIdle("nomedia"); fitLyr(); renderPill(); pillGo(); show("pill"); report(); Eyes.start(); Body.start(); Follow.sync();
  })();
})();
