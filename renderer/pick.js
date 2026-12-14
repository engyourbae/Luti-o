// Luti'o v1.6.1 — pemilih jendela di tengah layar. Klik miniatur = tangkap jendela itu; Esc / klik di luar = batal.
(() => {
  const g = document.getElementById("g"), n = document.getElementById("n"), esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  window.pick.onInit(d => {
    if (window.LTHEMES) LTHEMES.apply(d.s, document.documentElement);
    const l = d.list || []; n.textContent = "· " + l.length;
    g.innerHTML = l.length ? l.map(w => `<button class="w" data-id="${esc(w.id)}"><img src="${w.thumb}" alt=""><span>${esc(w.name)}</span></button>`).join("") : '<div class="none">Tidak ada jendela yang bisa ditangkap.</div>';
  });
  g.addEventListener("click", e => { const b = e.target.closest("[data-id]"); if (b) window.pick.done(b.dataset.id); });
  document.getElementById("x").onclick = () => window.pick.done(null);
  addEventListener("keydown", e => { if (e.key === "Escape") window.pick.done(null); });
  document.addEventListener("pointerdown", e => { if (!e.target.closest("#box")) window.pick.done(null); });
})();
