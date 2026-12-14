// Luti'o v1.6.1 — lensa kaca cair di bar tab.
//  • Lensa duduk di tab aktif. Kursor di atas bar: manik kaca lembut mengikuti kursor (hanya sorotan; pilihan tidak berpindah) dan lensa sedikit condong ke kursor.
//  • Klik 1x pada tab: lensa meluncur ke tab itu dengan pegas.
//  • Tahan lalu geser: lensa terlepas, membesar dan melar seperti gel mengikuti jari/kursor (bar ikut bergulir di tepi). Saat dilepas, lensa mendarat di tab di bawahnya (tab dipilih) dan kembali ke ukuran normal dengan pantulan kecil.
// Hanya menulis style pada dua elemen (lensa & manik) lewat satu rAF yang berhenti saat diam; tab dipilih dengan memanggil click() bawaan, jadi logika renderer.js tidak berubah.
(() => {
  "use strict";
  const tabs = document.getElementById("tabs"), sc = tabs && tabs.querySelector(".tscr"); if (!sc) return;
  const lens = document.createElement("i"), hov = document.createElement("i"), glow = document.createElement("i");
  lens.className = "lens"; lens.appendChild(glow); hov.className = "lhov"; sc.prepend(hov, lens); tabs.classList.add("lensOn");
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  class Sp { constructor(x) { this.x = this.t = x; this.v = 0; } step(dt, k, c) { const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-k * (this.x - this.t) - c * this.v) * h; this.x += this.v * h; } return Math.abs(this.v) > .05 || Math.abs(this.x - this.t) > .05; } snap() { this.x = this.t; this.v = 0; } }
  const X = new Sp(0), W = new Sp(32), S = new Sp(1), HX = new Sp(0), HO = new Sp(0);
  const act = () => sc.querySelector("button[data-t].on"), all = () => [...sc.querySelectorAll("button[data-t]")];
  let press = null, hoverX = null, holdT = 0, raf = 0, last = 0, first = true, swallow = false, hl = null, px = 0, lc = "";
  const local = cx => cx - sc.getBoundingClientRect().left + sc.scrollLeft;
  const under = cx => { const x = local(cx); let best = null, bd = 1e9; for (const b of all()) { const l = b.offsetLeft, r = l + b.offsetWidth; if (x >= l && x <= r) return b; const d = Math.min(Math.abs(x - l), Math.abs(x - r)); if (d < bd) { bd = d; best = b; } } return best; };
  const color = b => (b && b.style.getPropertyValue("--tc")) || "var(--acc)";
  const setColor = b => { const c = color(b); if (c !== lc) { lc = c; lens.style.setProperty("--lc", c); } };
  function aim() {
    const a = act();
    if (press && press.drag) {
      const w = 64, x = Math.max(0, Math.min(sc.scrollWidth - w, local(px) - w / 2)); X.t = x; W.t = w; S.t = 1.2;
      const u = under(px); if (u !== hl) { hl && hl.classList.remove("lhit"); hl = u; hl && hl.classList.add("lhit"); } setColor(u);
      const r = sc.getBoundingClientRect(); if (px < r.left + 30) sc.scrollLeft -= 8; else if (px > r.right - 30) sc.scrollLeft += 8;
    } else if (a) {
      let lean = 0; if (hoverX !== null && !press) lean = Math.max(-5, Math.min(5, (local(hoverX) - (a.offsetLeft + a.offsetWidth / 2)) * .05));
      X.t = a.offsetLeft + lean; W.t = a.offsetWidth; S.t = press && press.hold ? 1.14 : 1; setColor(a);
    }
    if (hoverX !== null && !press) { HX.t = local(hoverX) - 20; HO.t = 1; } else HO.t = 0;
  }
  function paint() {
    const sp = Math.min(.22, Math.abs(X.v) / 5200), sx = S.x + sp, sy = S.x - sp * .5, w = Math.max(24, W.x);
    lens.style.width = w.toFixed(1) + "px"; lens.style.transform = `translate3d(${X.x.toFixed(1)}px,0,0) scale(${sx.toFixed(3)},${sy.toFixed(3)})`;
    lens.style.opacity = act() || (press && press.drag) ? "1" : "0";
    hov.style.transform = `translate3d(${HX.x.toFixed(1)}px,0,0)`; hov.style.opacity = Math.max(0, Math.min(1, HO.x)).toFixed(2);
    if (hoverX !== null) { const a = act(), c = a ? X.x + W.x / 2 : 0; glow.style.setProperty("--hx", Math.max(0, Math.min(100, 50 + (local(hoverX) - c) / Math.max(30, W.x) * 100)).toFixed(0) + "%"); }
  }
  function tick(ts) {
    const dt = Math.min(.04, Math.max(0, (ts - last) / 1000)); last = ts; aim();
    if (first && act() && act().offsetWidth) { X.snap(); W.snap(); first = false; }
    if (still()) { X.snap(); W.snap(); S.snap(); HX.snap(); HO.snap(); }
    const g = press && press.drag;
    // gel: pegas ukuran lembek (sedikit bergetar), pegas posisi lebih tegas saat diseret supaya terasa menempel ke kursor
    const a = [X.step(dt, g ? 520 : 250, g ? 30 : 19), W.step(dt, 260, 20), S.step(dt, 240, 12), HX.step(dt, 420, 30), HO.step(dt, 300, 30)].some(Boolean);
    paint(); raf = (a || press || hoverX !== null) ? requestAnimationFrame(tick) : 0; if (!raf) last = 0;
  }
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };

  sc.addEventListener("pointermove", e => { hoverX = e.clientX; px = e.clientX; kick(); });
  sc.addEventListener("pointerleave", () => { if (!press) { hoverX = null; kick(); } });
  sc.addEventListener("pointerdown", e => {
    if (e.button !== 0 || !e.target.closest("button[data-t]")) return; press = { x0: e.clientX, drag: false, hold: false }; px = e.clientX; hoverX = null;
    clearTimeout(holdT); holdT = setTimeout(() => { if (press && !press.drag) { press.hold = true; lens.classList.add("grab"); kick(); } }, 120); kick();
  });
  addEventListener("pointermove", e => { if (!press) return; px = e.clientX;
    if (!press.drag && Math.abs(e.clientX - press.x0) > 5) { press.drag = true; press.hold = true; lens.classList.add("grab"); tabs.classList.add("lensDrag"); }
    kick(); }, { passive: true });
  const up = e => {
    if (!press) return; clearTimeout(holdT); const p = press; press = null; lens.classList.remove("grab"); tabs.classList.remove("lensDrag"); hl && hl.classList.remove("lhit"); hl = null;
    if (p.drag) {
      const t = under(e.clientX), cur = act(); swallow = true; setTimeout(() => { swallow = false; }, 80);
      if (t && t !== cur) { t.click(); } S.x = 1.28; S.v = 0; // mendarat: sedikit mengembang lalu kembali normal dengan pantulan
    } else { S.x = p.hold ? 1.14 : 1.08; S.v = 0; }
    hoverX = e.clientX; kick();
  };
  addEventListener("pointerup", up); addEventListener("pointercancel", up);
  sc.addEventListener("click", e => { if (swallow) { e.stopPropagation(); e.preventDefault(); } }, true);
  // tab berganti / label berubah / ukuran berubah: lensa mengejar
  new MutationObserver(kick).observe(sc, { subtree: true, attributes: true, attributeFilter: ["class"] });
  const ro = new ResizeObserver(kick); all().forEach(b => ro.observe(b)); addEventListener("resize", kick); sc.addEventListener("scroll", kick, { passive: true });
  first = true; kick();
})();
