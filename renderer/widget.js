// Luti'o — widget jam liquid glass (v1.6.0). 6 gaya; seret untuk memindahkan; kartu tembus pandang sehingga wallpaper tetap terlihat.
(() => {
  const W = window.widget, card = document.getElementById("card"), body = document.getElementById("body"), wrap = document.getElementById("wrap");
  const NS = 6, pad = n => String(n).padStart(2, "0"); let S = {}, style = 0, raf = 0, sig = "";
  const days = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"], mons = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"], mons3 = m => mons[m].slice(0, 3);
  const hm = (d, s) => { let h = d.getHours(); const h24 = S.clock24 !== false; if (!h24) h = h % 12 || 12; return { h: h24 ? pad(h) : String(h), m: pad(d.getMinutes()), s: pad(d.getSeconds()), ap: !h24 ? (d.getHours() < 12 ? "AM" : "PM") : "" }; };
  const ticks = () => { let t = ""; for (let i = 0; i < 60; i++) { const a = i * 6, big = i % 5 === 0; t += `<line x1="100" y1="${big ? 12 : 15}" x2="100" y2="20" stroke="rgba(255,255,255,${big ? .9 : .4})" stroke-width="${big ? 2.2 : 1}" stroke-linecap="round" transform="rotate(${a} 100 100)"/>`; } return t; };
  const TPL = [
    () => `<div class="s0"><div class="glt tm"><span id="t1"></span><span class="sc" id="t2"></span></div><div class="dt" id="dd"></div></div>`,
    () => `<div class="s1"><svg class="an" viewBox="0 0 200 200"><defs><linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="rgba(255,255,255,.55)"/></linearGradient></defs><circle cx="100" cy="100" r="94" fill="rgba(255,255,255,.05)" stroke="rgba(255,255,255,.22)" stroke-width="1"/>${ticks()}<g id="ah"><line x1="100" y1="100" x2="100" y2="54" stroke="#fff" stroke-width="6" stroke-linecap="round"/></g><g id="am"><line x1="100" y1="100" x2="100" y2="32" stroke="rgba(255,255,255,.9)" stroke-width="4" stroke-linecap="round"/></g><g id="as"><line x1="100" y1="116" x2="100" y2="26" stroke="#ff7a59" stroke-width="1.8" stroke-linecap="round"/></g><circle cx="100" cy="100" r="5" fill="#fff"/><circle cx="100" cy="100" r="2" fill="#ff7a59"/></svg></div>`,
    () => `<div class="s2"><div class="glt hh" id="t1"></div><div class="glt mm" id="t2"></div><div class="dt" id="dd"></div></div>`,
    () => `<div class="s3"><div class="pr"><i id="pr"></i></div><div class="glt tm" id="t1"></div><div class="dt" id="dd"></div></div>`,
    () => `<div class="s4"><div class="cal glt"><div class="dd" id="d1"></div><div class="mo" id="d2"></div></div><div><div class="glt tm" id="t1"></div><div class="wk" id="dd"></div></div></div>`,
    () => `<div class="s5"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="88" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="9"/><circle id="rg" cx="100" cy="100" r="88" fill="none" stroke="url(#rgr)" stroke-width="9" stroke-linecap="round" stroke-dasharray="553" stroke-dashoffset="553"/><defs><linearGradient id="rgr" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff5ea8"/><stop offset="1" stop-color="#4dffc4"/></linearGradient></defs></svg><div><div class="glt tm" id="t1"></div><div class="dt" id="dd"></div></div></div>`
  ];
  const $ = id => document.getElementById(id);
  function build() { body.className = "s" + style; body.innerHTML = TPL[style](); sig = ""; tick(); report(); }
  function tick() {
    const d = new Date(), t = hm(d), sec = S.clockSec === true;
    const set = (id, v) => { const e = $(id); if (e && e._v !== v) { e._v = v; e.textContent = v; } };
    const full = `${days[d.getDay()]}, ${d.getDate()} ${mons[d.getMonth()]}`;
    if (style === 0) { set("t1", `${t.h}:${t.m}${t.ap ? " " + t.ap : ""}`); set("t2", sec ? t.s : ""); set("dd", full); }
    else if (style === 1) { const s = d.getSeconds() + d.getMilliseconds() / 1000; $("ah").setAttribute("transform", `rotate(${((d.getHours() % 12) + d.getMinutes() / 60) * 30} 100 100)`); $("am").setAttribute("transform", `rotate(${(d.getMinutes() + s / 60) * 6} 100 100)`); $("as").setAttribute("transform", `rotate(${sec ? s * 6 : d.getSeconds() * 6} 100 100)`); $("as").style.opacity = sec ? 1 : .0; }
    else if (style === 2) { set("t1", t.h); set("t2", t.m); set("dd", `${days[d.getDay()]} · ${d.getDate()} ${mons3(d.getMonth())}`); }
    else if (style === 3) { set("t1", `${t.h}:${t.m}`); set("dd", `${days[d.getDay()]}\n${d.getDate()} ${mons[d.getMonth()]}`); $("dd").style.whiteSpace = "pre"; $("pr").style.height = ((d.getHours() * 60 + d.getMinutes()) / 1440 * 100).toFixed(1) + "%"; }
    else if (style === 4) { set("d1", String(d.getDate())); set("d2", mons3(d.getMonth()) + " " + d.getFullYear()); set("t1", `${t.h}:${t.m}`); set("dd", days[d.getDay()] + (t.ap ? " · " + t.ap : "")); }
    else if (style === 5) { set("t1", `${t.h}:${t.m}`); set("dd", `${days[d.getDay()].slice(0, 3)} ${d.getDate()} ${mons3(d.getMonth())}`); const p = sec ? (d.getSeconds() + d.getMilliseconds() / 1000) / 60 : (d.getHours() * 60 + d.getMinutes()) / 1440; $("rg").style.strokeDashoffset = (553 * (1 - p)).toFixed(1); }
    const need = (style === 1 && sec) || (style === 5 && sec) || (style === 0 && sec);
    clearTimeout(raf); raf = need ? setTimeout(() => requestAnimationFrame(tick), style === 1 || style === 5 ? 33 : 250) : setTimeout(tick, 1000 - (Date.now() % 1000) + 20);
  }
  function report() { requestAnimationFrame(() => { const cs = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--cs")) || 1; W.size({ w: Math.ceil(wrap.offsetWidth * cs), h: Math.ceil(wrap.offsetHeight * cs) }); }); /* ukuran tata letak, tidak terpengaruh animasi masuk/hover */ }
  function apply(s) {
    if (!s) return; S = s; if (window.LTHEMES) LTHEMES.apply(s, document.documentElement);
    const cs = Math.max(60, Math.min(180, +s.clockScale || 100)) / 100; document.documentElement.style.setProperty("--cs", cs);
    $("bh").textContent = s.clock24 === false ? "12" : "24"; $("bs").style.background = s.clockSec ? "rgba(255,255,255,.34)" : "";
    const ns = Math.max(0, Math.min(NS - 1, +s.clockStyle || 0)); if (ns !== style || !body.firstChild) { style = ns; build(); } else { tick(); report(); }
  }
  const put = p => { Object.assign(S, p); W.set(p); apply(S); };
  $("bp").onclick = () => put({ clockStyle: (style + NS - 1) % NS }); $("bn").onclick = () => put({ clockStyle: (style + 1) % NS });
  $("bh").onclick = () => put({ clock24: S.clock24 === false }); $("bs").onclick = () => put({ clockSec: !S.clockSec });
  $("bm").onclick = () => put({ clockScale: Math.max(60, (+S.clockScale || 100) - 10) }); $("bg").onclick = () => put({ clockScale: Math.min(180, (+S.clockScale || 100) + 10) });
  $("bx").onclick = () => put({ clockOn: false });
  /* mouse: jendela tembus klik; hanya saat kursor di kartu jendela menangkap mouse. Seret kartu untuk memindahkan. */
  const over = e => { const r = card.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top - 40 && e.clientY <= r.bottom; };
  let dragging = false, sx = 0, sy = 0, bx = 0, by = 0, ign = true;
  const ignore = v => { if (v !== ign) { ign = v; W.ignore(v); } };
  document.addEventListener("mousemove", e => { if (!dragging) ignore(!over(e)); const r = card.getBoundingClientRect(); card.style.setProperty("--ang", (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180 / Math.PI + 90).toFixed(0) + "deg"); });
  document.addEventListener("mouseleave", () => { if (!dragging) ignore(true); });
  card.addEventListener("pointerdown", async e => { if (e.button !== 0 || e.target.closest("#bar")) return; dragging = true; card.classList.add("drag"); card.setPointerCapture(e.pointerId); sx = e.screenX; sy = e.screenY; const b = await W.bounds(); bx = b ? b.x : 0; by = b ? b.y : 0; });
  card.addEventListener("pointermove", e => { if (dragging) W.move({ x: bx + (e.screenX - sx), y: by + (e.screenY - sy) }); });
  const end = () => { if (!dragging) return; dragging = false; card.classList.remove("drag"); W.moved(); };
  card.addEventListener("pointerup", end); card.addEventListener("pointercancel", end);
  W.onSettings(apply); W.get().then(apply).catch(() => {});
})();
