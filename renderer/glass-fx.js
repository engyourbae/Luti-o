// Luti'o — Liquid Glass bagian 3: kilau mengikuti kursor, sapuan kilau saat halaman pulau berganti, dan mode hemat performa otomatis.
// Dipakai di pulau (index.html) dan dock (dock.html). Hanya menulis variabel CSS (--mx/--my/--mo) dan atribut data-gauto; semua gambar dikerjakan glass.css / glass-dock.css.
(() => {
  "use strict";
  const R = document.documentElement, el = document.getElementById("isl") || document.getElementById("dock"), A = window.atol;
  if (!el) return;
  let raf = 0, px = 0, py = 0, eco = "auto", fs = false, low = false;
  // aktif hanya bila kaca menyala dan mode hemat tidak sedang berlaku
  const on = () => (R.dataset.glass === "1" || R.dataset.dglass === "1") && R.dataset.geco !== "1" && R.dataset.gauto !== "1";
  const paint = () => {
    raf = 0; const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
    const inside = on() && px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;
    el.style.setProperty("--mx", ((px - r.left) / r.width * 100).toFixed(1) + "%");
    el.style.setProperty("--my", ((py - r.top) / r.height * 100).toFixed(1) + "%");
    el.style.setProperty("--mo", inside ? "1" : "0");
    // v1.5.8: arah kilau pelangi = sudut dari pusat elemen ke kursor (conic-gradient berputar mengikuti cahaya)
    el.style.setProperty("--ang", (Math.atan2(py - (r.top + r.height / 2), px - (r.left + r.width / 2)) * 180 / Math.PI + 90).toFixed(0) + "deg");
  };
  addEventListener("pointermove", e => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
  R.addEventListener("pointerleave", () => { el.style.setProperty("--mo", "0"); });
  addEventListener("blur", () => { el.style.setProperty("--mo", "0"); });

  /* hemat performa otomatis (Pengaturan > Tampilan > Hemat performa kaca = Otomatis): layar penuh, baterai <= 20% tanpa charger, atau mode mini */
  const recalc = () => {
    const mini = document.body.classList.contains("mini"), auto = eco === "auto" && (fs || low || mini);
    if (auto) R.dataset.gauto = "1"; else delete R.dataset.gauto;
    if (!on()) el.style.setProperty("--mo", "0");
  };
  new MutationObserver(recalc).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  if (A) {
    A.get && A.get().then(s => { eco = (s && s.glassEco) || "auto"; recalc(); }).catch(() => {});
    A.onSettings && A.onSettings(s => { eco = (s && s.glassEco) || "auto"; recalc(); });
    A.onFs && A.onFs(v => { fs = !!v; recalc(); });
    A.onSys && A.onSys(d => { if (d && d.bat !== undefined) { const l = d.bat <= 20 && !d.ac; if (l !== low) { low = l; recalc(); } } });
  }

  /* sapuan kilau satu kali setiap kali sebuah halaman pulau (kapsul, panel, alert, OSD, charger) mulai tampil */
  if (el.id === "isl") {
    const t0 = Date.now();
    const sweep = () => { if (!on() || Date.now() - t0 < 1500) return; el.classList.remove("gsw"); void el.offsetWidth; el.classList.add("gsw"); };
    const mo = new MutationObserver(ms => { for (const m of ms) if (m.target.classList.contains("on") && !(m.oldValue || "").split(" ").includes("on")) { sweep(); break; } });
    document.querySelectorAll(".pg").forEach(p => mo.observe(p, { attributes: true, attributeFilter: ["class"], attributeOldValue: true }));
    el.addEventListener("animationend", e => { if (e.animationName === "gsweep") el.classList.remove("gsw"); });
  }
})();
