/* Luti'o — mesin pulau (pegas), cerita gulir, dock, tema. Ditulis dari nol, tanpa dependensi. */
(() => {
  "use strict";
  const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  let lang = (navigator.language || "id").startsWith("en") ? "en" : "id";
  try { const s = localStorage.getItem("lutio-lang"); if (s) lang = s; } catch (e) {}
  const t = () => T[lang], V = () => T[lang].v;

  /* ---------- pegas ---------- */
  class Spr {
    constructor(x, k = 230, d = 20) { this.x = this.t = x; this.v = 0; this.k = k; this.d = d; }
    step(dt) {
      const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n;
      for (let i = 0; i < n; i++) { this.v += (-this.k * (this.x - this.t) - this.d * this.v) * h; this.x += this.v * h; }
      return Math.abs(this.v) > 0.02 || Math.abs(this.x - this.t) > 0.02;
    }
    snap() { this.x = this.t; this.v = 0; }
  }

  /* ---------- isi pulau ---------- */
  const qr = () => {
    let s = "", r = 7;
    const f = (x, y) => (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
    for (let y = 0; y < 21; y++) for (let x = 0; x < 21; x++) {
      let on = ((x * 7 + y * 13 + x * y) % 5) < 2;
      if (f(x, y)) { const lx = x % 14 % 7, ly = y % 14 % 7; on = lx === 0 || ly === 0 || lx === 6 || ly === 6 || (lx > 1 && lx < 5 && ly > 1 && ly < 5); if ((x > 13 && y < 7)) { const a = x - 14, b = y; on = a === 0 || b === 0 || a === 6 || b === 6 || (a > 1 && a < 5 && b > 1 && b < 5); } }
      if (on) s += `<rect x="${x}" y="${y}" width="1" height="1"/>`;
    }
    return `<svg viewBox="0 0 21 21" fill="#111" shape-rendering="crispEdges">${s}</svg>`;
  };
  const ring = (off) => `<svg class="ring" viewBox="0 0 44 44"><circle class="bg" cx="22" cy="22" r="18"/><circle class="fg" cx="22" cy="22" r="18" transform="rotate(-90 22 22)" stroke-dasharray="113.1" stroke-dashoffset="${off}"/></svg>`;
  const timers = new WeakMap();
  const later = (pg, fn, ms, every) => {
    const id = every ? setInterval(fn, ms) : setTimeout(fn, ms);
    (timers.get(pg) || timers.set(pg, []).get(pg)).push([id, every]);
  };
  const clear = (pg) => { (timers.get(pg) || []).forEach(([id, e]) => (e ? clearInterval(id) : clearTimeout(id))); timers.set(pg, []); };
  const type = (pg, el, text, speed, done) => {
    let i = 0; el.textContent = "";
    const go = () => { i++; el.textContent = text.slice(0, i); if (i < text.length) later(pg, go, speed); else done && done(); };
    later(pg, go, speed);
  };

  const STATES = {
    idle: { w: 150, h: 34,
      html: v => `<div class="mini"><span class="dotp"></span>${v.idle}</div>` , pad: 0 },
    music: { w: 380, h: 168,
      html: v => `<div class="row"><div class="ico">♪</div><div class="grow"><b>${v.song}</b><small>${v.artist}</small></div><div class="eq"><i></i><i></i><i></i><i></i></div></div>
        <div class="lyr"><div>${v.lyr.map(l => `<p>${l}</p>`).join("")}</div></div><div class="bar"><i></i></div>`,
      enter(pg) {
        const box = $(".lyr div", pg), ps = $$("p", box); let i = 0;
        const show = () => { ps.forEach((p, j) => p.classList.toggle("cur", j === i)); box.style.transform = `translateY(${-(i - 1) * 26}px)`; };
        ps.forEach((p, j) => (p.onclick = () => { i = j; show(); }));
        show(); later(pg, () => { i = (i + 1) % ps.length; show(); }, 1700, true);
      } },
    ask: { w: 430, h: 166,
      html: v => `<small>Ctrl + Alt + ␣</small><div class="q"></div><div class="ans"></div>`,
      enter(pg) {
        const q = $(".q", pg), a = $(".ans", pg), v = V(); a.innerHTML = ""; q.classList.add("caret");
        type(pg, q, v.askq, 38, () => {
          q.classList.remove("caret"); a.innerHTML = `<div class="think"><i></i><i></i><i></i></div>`;
          later(pg, () => {
            const words = v.aska.split(" "); let n = 0; a.innerHTML = ""; a.classList.add("caret");
            later(pg, () => { n++; a.textContent = words.slice(0, n).join(" "); if (n >= words.length) { a.classList.remove("caret"); } }, 55, true);
          }, 900);
        });
      } },
    translate: { w: 450, h: 158,
      html: v => `<div class="row"><small>${v.trfrom}</small><small>→</small><small>${v.trto}</small></div>
        <div class="cols"><div class="s"></div><div class="r" style="color:var(--acc)"></div></div>`,
      enter(pg) {
        const v = V(), s = $(".s", pg), r = $(".r", pg); r.textContent = "";
        type(pg, s, v.trsrc, 28, () => type(pg, r, v.trres, 45));
      } },
    prayer: { w: 370, h: 84,
      html: v => `<div class="row">${ring(34)}<div class="grow"><b>${v.prayer} · 17:49</b><small>${v.prayerin}</small></div><div class="eq"><i></i><i></i><i></i></div></div>` },
    timer: { w: 290, h: 74,
      html: v => `<div class="row">${ring(20)}<div class="tnum">24:59</div><button class="btn2 acc" type="button">${v.pause}</button></div>`,
      enter(pg) {
        const num = $(".tnum", pg), btn = $("button", pg), fg = $(".fg", pg), v = V(); let sec = 25 * 60 - 1, run = true;
        const draw = () => { num.textContent = `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`; fg.style.strokeDashoffset = 113.1 * (1 - sec / 1500); };
        btn.onclick = () => { run = !run; btn.textContent = run ? v.pause : v.resume; btn.classList.toggle("acc", run); };
        draw(); later(pg, () => { if (run && sec > 0) { sec--; draw(); } }, 1000, true);
      } },
    shelf: { w: 400, h: 150,
      html: v => `<small>${v.shelf}</small><div class="files">${v.files.map(f => `<div class="file">${f}</div>`).join("")}</div><div class="drop">${v.shelfhint}</div>` },
    phone: { w: 410, h: 118,
      html: v => `<div class="row"><div class="qr">${qr()}</div><div class="grow" style="gap:8px"><b>${v.phone}</b><small>${v.phonesend}</small><div class="prog"><i></i></div></div></div>` },
    meet: { w: 370, h: 76,
      html: v => `<div class="row"><button class="mic" type="button" aria-label="mic">●</button><div class="grow"><b>${v.meet}</b><small class="ms">${v.meeton}</small></div><span class="cam"></span><span class="cam o"></span></div>`,
      enter(pg) {
        const m = $(".mic", pg), s = $(".ms", pg), v = V();
        m.onclick = () => { const off = m.classList.toggle("off"); s.textContent = off ? v.meetoff : v.meeton; };
      } },
    otp: { w: 390, h: 112,
      html: v => `<div class="row"><div class="ico">✉</div><div class="grow"><b>${v.otp}</b><small>${v.otpmsg}</small></div></div><div class="row"><div class="otp grow">482 913</div><button class="btn2 acc" type="button">${v.copy}</button></div>`,
      enter(pg) { const b = $("button", pg), v = V(); b.onclick = () => { b.textContent = v.copied + " ✓"; later(pg, () => (b.textContent = v.copy), 1600); }; } },
    eye: { w: 380, h: 100,
      html: v => `<div class="row"><div class="robot"><i></i><i></i></div><div class="grow"><b>${v.eye}</b><small>${v.eyesub}</small></div></div>` },
    capture: { w: 400, h: 128,
      html: v => `<small>${v.capsz}</small><div class="selbox"><i></i></div><div class="row"><span class="dotp"></span><small>${v.cap}</small></div>` }
  };
  const ORDER = ["idle", "music", "ask", "translate", "prayer", "timer", "shelf", "phone", "meet", "otp", "eye", "capture"];

  /* ---------- mesin pulau ---------- */
  function mountIsland(scr, isl, startId = "idle") {
    const wrap = isl.parentElement;
    const sw = new Spr(STATES[startId].w), sh = new Spr(STATES[startId].h), sr = new Spr(17, 260, 24), sn = new Spr(0, 200, 22);
    let cur = null, raf = 0, last = 0, pages = {}, mult = 1;
    const api = { get cur() { return cur; }, notch: false };
    const apply = () => {
      const r = sr.x, top = r * (1 - clamp(sn.x, 0, 1));
      isl.style.width = sw.x + "px"; isl.style.height = sh.x + "px";
      isl.style.borderRadius = `${top}px ${top}px ${r}px ${r}px`;
      wrap.style.top = `calc(${14 * (1 - clamp(sn.x, 0, 1))}px * var(--k))`;
    };
    const tick = ts => {
      const dt = Math.min(0.04, (ts - last) / 1000); last = ts;
      const a = [sw, sh, sr, sn].map(s => s.step(dt)).some(Boolean);
      apply(); raf = a ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => { if (reduce) { [sw, sh, sr, sn].forEach(s => s.snap()); apply(); return; } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const build = () => {
      isl.innerHTML = ""; pages = {};
      ORDER.forEach(id => {
        const s = STATES[id], pg = document.createElement("div");
        pg.className = "pg"; pg.style.width = s.w + "px"; pg.style.height = s.h + "px";
        if (s.pad === 0) pg.style.padding = "0"; pg.innerHTML = s.html(V()); isl.appendChild(pg); pages[id] = pg;
      });
    };
    api.set = (id, force) => {
      if (id === cur && !force) return;
      if (cur && pages[cur]) { pages[cur].classList.remove("on"); clear(pages[cur]); }
      cur = id; const s = STATES[id];
      sw.t = s.w; sh.t = s.h; sr.t = Math.min(s.h / 2, 26);
      pages[id].classList.add("on"); s.enter && s.enter(pages[id]); kick();
    };
    api.rebuild = () => { const c = cur; if (c && pages[c]) clear(pages[c]); build(); cur = null; api.set(c || startId, true); };
    api.setNotch = on => { api.notch = on; sn.t = on ? 1 : 0; kick(); };
    api.setMult = m => { mult = m; fit(); };
    const fit = () => { const w = scr.clientWidth; scr.style.setProperty("--k", (clamp(w / 720, 0.72, 1.05) * mult).toFixed(3)); };
    new ResizeObserver(fit).observe(scr); fit();
    build(); apply(); cur = null; api.set(startId, true); sw.snap(); sh.snap(); sr.snap(); apply();
    return api;
  }

  /* ---------- dock ---------- */
  const DOCK = [["#ffb347", "#ff5a36"], ["#5ff0d4", "#0f6b66"], ["#a58cff", "#5b4bd6"], ["#ff8fb1", "#e63a7a"], ["#8ec5ff", "#2d6cdf"], ["#ffe27a", "#ff9f1c"]];
  function mountDock(dock, base) {
    dock.innerHTML = DOCK.map((c, i) => `<div class="ic ${i < 3 ? "open" : ""}" style="background:linear-gradient(135deg,${c[0]},${c[1]})"></div>`).join("");
    const ics = $$(".ic", dock), gap = 8, pad = 12, n = ics.length;
    const sp = ics.map(() => new Spr(base, 300, 22)); let raf = 0, last = 0;
    const apply = () => ics.forEach((el, i) => { const s = sp[i].x; el.style.width = el.style.height = s + "px"; });
    const tick = ts => { const dt = Math.min(0.04, (ts - last) / 1000); last = ts; const a = sp.map(s => s.step(dt)).some(Boolean); apply(); raf = a ? requestAnimationFrame(tick) : 0; };
    const kick = () => { if (reduce) { sp.forEach(s => s.snap()); apply(); return; } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    dock.parentElement.addEventListener("pointermove", e => {
      const r = dock.getBoundingClientRect(), restW = n * base + (n - 1) * gap + 2 * pad, left = r.left + r.width / 2 - restW / 2, x = e.clientX - left;
      const near = Math.abs(e.clientY - (r.top + r.height / 2)) < 90;
      ics.forEach((_, i) => { const c = pad + i * (base + gap) + base / 2; sp[i].t = near ? base * (1 + 0.85 * Math.exp(-(((x - c) / 62) ** 2))) : base; });
      kick();
    });
    dock.parentElement.addEventListener("pointerleave", () => { sp.forEach(s => (s.t = base)); kick(); });
    apply();
  }

  /* ---------- halaman ---------- */
  const heroScr = $("#heroScr"), hero = mountIsland(heroScr, $("#heroIsl"), "idle");
  const chipsEl = $("#heroChips");
  const renderChips = () => {
    chipsEl.innerHTML = ORDER.map(id => `<button type="button" data-id="${id}" aria-pressed="${hero.cur === id}">${t()["st_" + id]}</button>`).join("");
  };
  const mark = () => $$("button", chipsEl).forEach(b => b.setAttribute("aria-pressed", b.dataset.id === hero.cur));
  let hold = 0, hovering = false;
  chipsEl.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; hero.set(b.dataset.id); mark(); hold = Date.now() + 14000; });
  const seq = ["idle", "music", "otp", "timer", "prayer", "phone", "meet", "eye"]; let si = 0;
  $("#heroIsl").addEventListener("pointerenter", () => { hovering = true; if (hero.cur === "idle") { hero.set("music"); mark(); } });
  $("#heroIsl").addEventListener("pointerleave", () => { hovering = false; hold = Date.now() + 3000; });
  setInterval(() => { if (hovering || Date.now() < hold || document.hidden || reduce) return; si = (si + 1) % seq.length; hero.set(seq[si]); mark(); }, 3800);
  setTimeout(() => { hero.set("music"); mark(); si = 1; }, 900);
  mountDock($("#heroDock"), 30);
  mountDock($("#bigDock"), 44);

  /* story */
  const STORY = ["music", "ask", "translate", "prayer", "timer", "shelf", "phone", "meet", "otp", "eye", "capture"];
  const storyEl = $(".story"); storyEl.style.setProperty("--n", STORY.length);
  const story = mountIsland($("#storyScr"), $("#storyIsl"), "music");
  const cap = $("#cap"), dots = $("#dots"); let sIdx = -1, capTimer = 0;
  dots.innerHTML = STORY.map(() => "<i></i>").join("");
  const drawCap = () => { const id = STORY[sIdx]; $("h3", cap).textContent = t()[`c_${id}_t`]; $("p", cap).textContent = t()[`c_${id}_p`]; };
  const setStory = i => {
    if (i === sIdx) return; const first = sIdx < 0; sIdx = i; story.set(STORY[i]);
    $$("i", dots).forEach((d, j) => d.classList.toggle("on", j === i));
    if (first) return drawCap();
    cap.classList.add("sw"); clearTimeout(capTimer); capTimer = setTimeout(() => { drawCap(); cap.classList.remove("sw"); }, 220);
  };
  const onScroll = () => {
    const r = storyEl.getBoundingClientRect(), span = r.height - innerHeight;
    const p = clamp(-r.top / span, 0, 0.9999); setStory(Math.floor(p * STORY.length));
  };
  addEventListener("scroll", onScroll, { passive: true }); addEventListener("resize", onScroll); onScroll();
  dots.addEventListener("click", e => {
    const i = $$("i", dots).indexOf(e.target); if (i < 0) return;
    const top = storyEl.offsetTop, span = storyEl.offsetHeight - innerHeight; scrollTo({ top: top + span * ((i + 0.5) / STORY.length), behavior: "smooth" });
  });

  /* tampilan */
  const lookScr = $("#lookScr"), look = mountIsland(lookScr, $("#lookIsl"), "music");
  const THEMES = { kopi: ["#e6b98a", "#2c1a12"], laut: ["#5ff0d4", "#0b3d5c"], senja: ["#ffb347", "#6a1b5a"], neon: ["#3dffe0", "#ff3fb4"] };
  const swEl = $("#swTheme");
  const renderSw = () => { swEl.innerHTML = Object.keys(THEMES).map(k => `<button type="button" data-k="${k}" title="${t().th[k]}" aria-label="${t().th[k]}" aria-pressed="${lookScr.dataset.theme === k}" style="background:linear-gradient(135deg,${THEMES[k][0]},${THEMES[k][1]})"></button>`).join(""); };
  swEl.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; lookScr.dataset.theme = b.dataset.k; renderSw(); });
  $("#segShape").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; $$("#segShape button").forEach(x => x.setAttribute("aria-pressed", x === b)); look.setNotch(b.dataset.v === "notch"); });
  $("#size").addEventListener("input", e => { $("#sizeOut").textContent = e.target.value + "%"; look.setMult(e.target.value / 100); });
  const lseq = ["music", "otp", "timer", "eye"]; let li = 0;
  $("#lookIsl").addEventListener("click", () => { li = (li + 1) % lseq.length; look.set(lseq[li]); });

  /* fitur + faq */
  const renderGrid = () => {
    const f = t().f;
    $("#grid").innerHTML = ["g1", "g2", "g3", "g4", "g5"].map(g => `<div class="card ${g === "g3" ? "wide" : ""}"><h3>${t()[g]}</h3><ul>${f[g].map(x => `<li>${x}</li>`).join("")}</ul></div>`).join("");
  };
  const renderFaq = () => { $("#faqList").innerHTML = t().q.map(q => `<details><summary>${q[0]}</summary><p>${q[1]}</p></details>`).join(""); };

  /* unduh */
  const REPO = (window.LUTIO || {}).repo; $$(".dl").forEach(a => { a.href = REPO ? `https://github.com/${REPO}/releases/latest` : "#pasang"; });
  /* langsung unduh installer rilis terbaru; jika gagal (offline / batas API), tetap ke halaman rilis */
  if (REPO) fetch(`https://api.github.com/repos/${REPO}/releases/latest`).then(r => r.ok ? r.json() : null).then(j => {
    const as = (j && j.assets) || [], x = as.find(a => /^Lutio-Setup-.*\.exe$/i.test(a.name));
    if (x) $$(".dl").forEach(a => { a.href = x.browser_download_url; });
  }).catch(() => {});

  /* bahasa */
  const applyLang = () => {
    document.documentElement.lang = lang;
    $$("[data-t]").forEach(el => { el.textContent = t()[el.dataset.t]; });
    $$(".lang button").forEach(b => b.setAttribute("aria-pressed", b.dataset.l === lang));
    renderChips(); renderSw(); renderGrid(); renderFaq();
    hero.rebuild(); story.rebuild(); look.rebuild(); if (sIdx >= 0) drawCap();
    document.title = lang === "id" ? "Luti'o — pulau kecil di atas layar Windows" : "Luti'o — a tiny island on top of your Windows screen";
  };
  $(".lang").addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; lang = b.dataset.l; try { localStorage.setItem("lutio-lang", lang); } catch (x) {} applyLang(); });
  applyLang();
})();
