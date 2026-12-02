// Atol — dock: ikon membesar dengan pegas, titik app terbuka, cincin lagu, ikon meloncat saat ada notifikasi.
(() => {
  const D = window.dock, el = document.getElementById("dock"), BASE = 40, GAP = 8, PAD = 13;
  class Spr { constructor(x) { this.x = this.t = x; this.v = 0; } step(dt) { const n = Math.max(1, Math.ceil(dt / .004)), h = dt / n; for (let i = 0; i < n; i++) { this.v += (-300 * (this.x - this.t) - 22 * this.v) * h; this.x += this.v * h; } return Math.abs(this.v) > .02 || Math.abs(this.x - this.t) > .02; } }
  let items = [], nodes = [], sp = [], raf = 0, last = 0, procs = [], media = { pos: 0, dur: 0 }, mx = null;
  const ID = x => (x.exe || "").toLowerCase();
  async function build() {
    items = await D.list(); el.innerHTML = ""; nodes = []; sp = [];
    const mk = it => { const d = document.createElement("div"); d.className = "ic" + (it.music ? " mus" : "");
      if (it.music) d.innerHTML = `♪<svg viewBox="0 0 44 44"><circle class="b" cx="22" cy="22" r="20"/><circle class="f" cx="22" cy="22" r="20" stroke-dasharray="125.7" stroke-dashoffset="125.7"/></svg>`;
      else d.innerHTML = `<img src="${it.icon}" alt="">`;
      d.title = it.name; d.onclick = () => it.music ? D.music() : D.launch(it.id); el.appendChild(d); nodes.push(d); sp.push(new Spr(BASE)); };
    items.forEach((it, i) => { mk(it); if (it.music && items.length > 1) { const s = document.createElement("div"); s.className = "sep"; el.appendChild(s); } });
    paint(); fit(); status();
  }
  const paint = () => nodes.forEach((n, i) => { n.style.width = n.style.height = sp[i].x + "px"; });
  let lw = 0; const fit = () => requestAnimationFrame(() => { const w = Math.ceil(el.getBoundingClientRect().width) + 140; if (Math.abs(w - lw) > 3) { lw = w; D.size(w, 150); } });
  const status = () => nodes.forEach((n, i) => n.classList.toggle("on", !items[i].music && procs.includes(ID(items[i]))));
  const tick = ts => { const dt = Math.min(.04, (ts - last) / 1000); last = ts; const a = sp.map(s => s.step(dt)).some(Boolean); paint(); fit(); raf = a ? requestAnimationFrame(tick) : 0; };
  const kick = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  document.addEventListener("mousemove", e => {
    const r = el.getBoundingClientRect(), over = e.clientX >= r.left - 6 && e.clientX <= r.right + 6 && e.clientY >= r.top - 40 && e.clientY <= r.bottom + 6;
    D.ignore(!over);
    nodes.forEach((n, i) => { const b = n.getBoundingClientRect(), c = b.left + b.width / 2; sp[i].t = over && items[i] ? BASE * (1 + .8 * Math.exp(-(((e.clientX - c) / 70) ** 2))) : BASE; }); kick();
  });
  document.addEventListener("mouseleave", () => { sp.forEach(s => (s.t = BASE)); kick(); D.ignore(true); });
  D.onProcs(p => { procs = p; status(); });
  D.onBounce(key => nodes.forEach((n, i) => { if (items[i] && !items[i].music && key.toLowerCase().includes(ID(items[i]))) { n.classList.remove("bounce"); void n.offsetWidth; n.classList.add("bounce"); } }));
  D.onMedia(m => { media = m; const f = nodes[0]?.querySelector(".f"); if (f) f.style.strokeDashoffset = 125.7 * (1 - (m.dur ? Math.min(1, m.pos / m.dur) : 0)); });
  D.onList(build); D.ignore(true); build();
})();
