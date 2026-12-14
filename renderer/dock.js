// Luti'o — dock: ikon membesar dengan pegas; berisi app dari taskbar Windows + app yang sedang terbuka (hilang saat ditutup); pencarian app.
(() => {
  const D = window.dock, el = document.getElementById("dock"), pv = document.getElementById("pv"), sp = document.getElementById("sp"), q = document.getElementById("q"), rs = document.getElementById("rs"), BASE = 40;
  class Spr { constructor(x) { this.x = this.t = x; this.v = 0; } step(dt) { const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-300 * (this.x - this.t) - 22 * this.v) * h; this.x += this.v * h; } return Math.abs(this.v) > .02 || Math.abs(this.x - this.t) > .02; } }
  const MAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>';
  const NOTE = '<svg class="nt" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/></svg><svg viewBox="0 0 44 44"><circle class="b" cx="22" cy="22" r="20"/><circle class="f" cx="22" cy="22" r="20" stroke-dasharray="125.7" stroke-dashoffset="125.7"/></svg>';
  let downN = null, searchWasOpen = false, pvBlock = null, hoverKey = "", topPad = 24, ready = false, items = [], nodes = [], raf = 0, last = 0, media = { pos: 0, dur: 0 }, searchOpen = false, results = [], sel = 0;
  const map = new Map(), esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c])), nrm = x => String(x || "").toLowerCase().replace(/\.exe$/, "").replace(/[^a-z0-9]/g, "");
  const badge = (name, hue, letter) => `<div class="lt" style="background:linear-gradient(145deg,hsl(${hue} 55% 46%),hsl(${(hue + 40) % 360} 55% 32%))">${esc(letter)}</div>`;
  function fill(n, it) { const sig = it.icon ? "i" + it.icon.length : "l" + it.letter; if (n._sig === sig) return; n._sig = sig; n.innerHTML = it.icon ? `<img src="${it.icon}" alt="">` : badge(it.name, it.hue, it.letter); }
  function make(it) {
    const d = document.createElement("div"); d.className = "ic"; d._sp = new Spr(BASE);
    // v1.6.1: aksi dijalankan pada pointerup yang pointerdown-nya di ikon yang sama (bukan "click"): "click" bisa hilang bila jendela dock kehilangan fokus/ukuran berubah di antara tekan dan lepas (penyebab harus klik 2x)
    let act;
    if (it.music) { d.classList.add("mus"); d.innerHTML = NOTE; act = () => D.music(); d.title = "Musik"; }
    else if (it.search) { d.classList.add("srch"); d.innerHTML = MAG; act = () => (searchWasOpen ? closeSearch() : openSearch()); d.title = "Cari aplikasi"; }
    else { act = () => D.click(d._it.key); d.oncontextmenu = e => { e.preventDefault(); hidePv(); D.ctx(d._it.key); }; }
    d.addEventListener("pointerdown", e => { if (e.button === 0) downN = d; });
    d.addEventListener("pointerup", e => { if (e.button === 0 && downN === d) { downN = null; act(); } });
    return d;
  }
  function render(list) {
    items = [{ search: true, key: "search", name: "Cari" }, ...list]; const seen = new Set(), out = [];
    items.forEach(it => { if (it.sep) { const s = document.createElement("div"); s.className = "sep"; out.push(s); return; }
      let n = map.get(it.key); if (!n) { n = make(it); map.set(it.key, n); if (ready) n.classList.add("enter"); setTimeout(() => n.classList.remove("enter"), 700); }
      n._it = it; n.title = it.name; if (!it.music && !it.search) { fill(n, it); n.classList.toggle("on", !!it.run); } seen.add(it.key); out.push(n); });
    for (const [k, n] of map) if (!seen.has(k)) { n.remove(); map.delete(k); }
    { const cur = [...el.children]; if (cur.length !== out.length || out.some((n, i) => n !== cur[i])) el.replaceChildren(...out); } nodes = out.filter(n => n._it); ready = true; paint(); kick();
  }
  const paint = () => nodes.forEach(n => { const v = n._sp.x; n.style.width = n.style.height = v + "px"; n.style.setProperty("--sz", v + "px"); });
  const tick = ts => { const dt = Math.min(.04, (ts - last) / 1000); last = ts; const a = nodes.map(n => n._sp.step(dt)).some(Boolean); paint(); raf = a ? requestAnimationFrame(tick) : 0; };
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const inRect = (e, r, m = 6) => e.clientX >= r.left - m && e.clientX <= r.right + m && e.clientY >= r.top - m && e.clientY <= r.bottom + m;
  document.addEventListener("mousemove", e => {
    const r = el.getBoundingClientRect(), pr = pv.style.display === "flex" ? pv.getBoundingClientRect() : null, sr = searchOpen ? sp.getBoundingClientRect() : null;
    const inPv = !!pr && e.clientX >= pr.left - 6 && e.clientX <= pr.right + 6 && e.clientY >= pr.top - 6 && e.clientY <= r.top, inSp = !!sr && inRect(e, sr, 4);
    const over = inPv || inSp || (e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - topPad && e.clientY <= r.bottom + 6);
    hoverIcon(e, inPv); D.ignore(!over); mag(e.clientX, over && !inSp);
  });
  const mag = (x, on) => { nodes.forEach(n => { const b = n.getBoundingClientRect(), c = b.left + b.width / 2; n._sp.t = on ? BASE * (1 + .8 * Math.exp(-(((x - c) / 70) ** 2))) : BASE; }); kick(); };
  /* v1.6.1: seret file dari Explorer ke ikon aplikasi = buka file itu dengan aplikasinya (jalur file diambil lewat webUtils di preload) */
  let dropN = null; const setDrop = n => { if (n === dropN) return; if (dropN) dropN.classList.remove("dropt"); dropN = n; if (n) n.classList.add("dropt"); };
  const iconAt = x => nodes.find(n => { const b = n.getBoundingClientRect(); return x >= b.left - 4 && x <= b.right + 4; });
  const dragOk = e => e.dataTransfer && [...(e.dataTransfer.types || [])].includes("Files");
  document.addEventListener("dragover", e => { if (!dragOk(e)) return; e.preventDefault(); hidePv(); const r = el.getBoundingClientRect(), n = e.clientY >= r.top - 40 ? iconAt(e.clientX) : null, ok = n && !n._it.music && !n._it.search;
    e.dataTransfer.dropEffect = ok ? "copy" : "none"; setDrop(ok ? n : null); mag(e.clientX, true); });
  document.addEventListener("dragleave", e => { if (!e.relatedTarget) { setDrop(null); mag(0, false); } });
  document.addEventListener("drop", e => { if (!dragOk(e)) return; e.preventDefault(); const n = dropN; setDrop(null); mag(0, false);
    if (!n) return; const files = [...e.dataTransfer.files].map(f => D.pathOf(f)).filter(Boolean); if (files.length) D.drop(n._it.key, files); });
  /* kotak dock dilaporkan ke proses utama (untuk membuka tangkapan mouse saat drag, lihat main.js dock:rect) */
  let rectKey = "", rectT = 0;
  const sendRect = () => { const r = el.getBoundingClientRect(); if (!r.width) return; const o = { x: r.left - 12, y: r.top - 34, w: r.width + 24, h: r.height + 34 + 8 }, k = [o.x, o.y, o.w, o.h].map(Math.round).join(); if (k === rectKey) return; rectKey = k; D.rect(o); };
  const askRect = () => { clearTimeout(rectT); rectT = setTimeout(sendRect, rectKey ? 150 : 0); };
  new ResizeObserver(askRect).observe(el); addEventListener("resize", askRect);
  /* v1.6.1: tekan di mana pun di luar kotak cari/pratinjau = tutup keduanya SEKARANG, lalu aksi ikon yang ditekan berjalan; tidak ada lagi jendela kecil bertimpa atau perlu klik 2x */
  document.addEventListener("pointerdown", e => {
    const ic = e.target.closest && e.target.closest(".ic"); searchWasOpen = searchOpen;
    if (!e.target.closest("#pv")) { clearTimeout(pvTimer); hidePv(); if (ic) pvBlock = ic; }
    if (searchOpen && !e.target.closest("#sp") && !(ic && ic.classList.contains("srch"))) closeSearch();
  }, true);
  document.addEventListener("mouseleave", () => { nodes.forEach(n => (n._sp.t = BASE)); kick(); if (!searchOpen) D.ignore(true); clearTimeout(pvTimer); pvTimer = setTimeout(hidePv, 300); });
  /* pratinjau jendela */
  let pvTimer = 0, pvFor = "";
  const hidePv = () => { pv.style.display = "none"; pvFor = ""; };
  function hoverIcon(e, inPv) {
    if (inPv) { clearTimeout(pvTimer); return; }
    const n = nodes.find(x => { const b = x.getBoundingClientRect(); return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top - 6 && e.clientY <= b.bottom + 6; });
    hoverKey = n ? n._it.key : "";
    if (n && n === pvBlock) return;            // baru diklik: tidak ada pratinjau sampai kursor meninggalkan ikon ini
    if (pvBlock && n !== pvBlock) pvBlock = null;
    if (searchOpen || !n || !n._it.run || n._it.music || n._it.search) { clearTimeout(pvTimer); if (pv.style.display === "flex" && !n && !searchOpen) pvTimer = setTimeout(hidePv, 350); else hidePv(); return; }
    if (n._it.key === pvFor) { clearTimeout(pvTimer); return; }
    hidePv();                                  // pindah ke ikon lain: pratinjau lama hilang saat itu juga, tidak menunggu yang baru
    clearTimeout(pvTimer); pvTimer = setTimeout(async () => {
      const list = await D.preview(n._it.exe); if (!list.length || hoverKey !== n._it.key || searchOpen || pvBlock === n) return hidePv();
      pv.innerHTML = list.map(w => `<div class="pc" data-id="${w.id}">${w.thumb ? `<img src="${w.thumb}" alt="">` : "<i></i>"}<span>${esc(w.title)}</span></div>`).join("");
      pv.style.display = "flex"; pvFor = n._it.key; const b = n.getBoundingClientRect(), w = pv.getBoundingClientRect().width;
      pv.style.left = Math.max(8, Math.min(innerWidth - w - 8, b.left + b.width / 2 - w / 2)) + "px";
    }, 450);
  }
  pv.addEventListener("click", e => { const c = e.target.closest(".pc"); if (c) { D.focus(c.dataset.id); hidePv(); } });
  /* pencarian aplikasi */
  const hueOf = n => { let h = 0; for (const c of String(n)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  function openSearch() { searchOpen = true; sp.classList.add("open"); D.focusable(true); D.ignore(false); q.value = ""; results = []; drawRes(); setTimeout(() => q.focus(), 60); }
  function closeSearch() { if (!searchOpen) return; searchOpen = false; sp.classList.remove("open"); q.blur(); D.focusable(false); D.ignore(true); }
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
  /* data */
  D.onItems(render);
  D.onBounce(key => { const k = String(key || "").toLowerCase(); nodes.forEach(n => { const it = n._it, nm = nrm(it.exe || it.name); if (!it.music && !it.search && nm.length >= 3 && k.replace(/[^a-z0-9]/g, "").includes(nm)) { n.classList.remove("bounce"); void n.offsetWidth; n.classList.add("bounce"); } }); });
  D.onMedia(m => { const f = nodes[1] && nodes[1].querySelector(".f"); if (f) f.style.strokeDashoffset = 125.7 * (1 - (m.dur ? Math.min(1, m.pos / m.dur) : 0)); });
  // dock menempel di tepi bawah layar bila taskbar disembunyikan (--db 0), selain itu 6px di atas taskbar.
  // topPad = tinggi zona sambutan di atas dock: dibatasi pada celah antara dock dan batas ruang kerja (reservePx), supaya zona ini tidak menangkap klik di konten aplikasi
  const theme = s => { if (window.LTHEMES) LTHEMES.apply(s, document.documentElement); if (!s) return;
    const db = s.hideTaskbar ? 0 : 6, res = Math.max(72, Math.min(240, +s.reservePx || 84)); document.documentElement.style.setProperty("--db", db + "px"); document.documentElement.style.setProperty("--rs", res + "px"); document.body.classList.toggle("rsv", s.dockReserve !== false);
    topPad = s.dockReserve !== false ? Math.max(6, Math.min(40, res - 60 - db)) : 24; };
  D.onSettings(theme); D.get().then(theme).catch(() => {}); D.onList(() => D.list().then(render));
  D.ignore(true); D.list().then(render);
})();
