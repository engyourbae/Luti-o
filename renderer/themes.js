// Luti'o — daftar tema (satu sumber untuk pulau, dock, dan jendela pengaturan).
// isl = warna pulau, acc = aksen/tombol, fg = teks, on = teks di atas aksen, eye = mata robot, rb = badan robot, lt = tema terang, g = tema kaca (Liquid Glass, lihat glass.css).
(() => {
  const T = [
    { id: "lutio", n: "Luti'O", isl: "#5c0c27", acc: "#f5e9d7", fg: "#fff4ea", on: "#4a0a1f", eye: "#f5e9d7", rb: "#6b0f2d" },
    { id: "lutio-malam", n: "Luti'O Malam", isl: "#3a0f1d", acc: "#ff9db8", fg: "#fff0f3", on: "#2a0610", eye: "#f5e9d7", rb: "#7a1838" },
    { id: "kaca-malam", n: "Kaca Malam", isl: "#1a2140", acc: "#8ab4ff", fg: "#f4f7ff", on: "#071027", eye: "#bcd4ff", rb: "#2f3b6e", g: 1 },
    { id: "kaca-embun", n: "Kaca Embun", isl: "#eef3fb", acc: "#2f6bff", fg: "#101626", on: "#ffffff", eye: "#2f6bff", rb: "#d9e3f5", lt: 1, g: 1 },
    { id: "kaca-senja", n: "Kaca Senja", isl: "#3d1a2c", acc: "#ff9a76", fg: "#fff3ee", on: "#2b0f08", eye: "#ffc2a8", rb: "#5c2a40", g: 1 },
    { id: "kaca-giok", n: "Kaca Giok", isl: "#0f3a36", acc: "#6ff2d0", fg: "#effffb", on: "#052520", eye: "#a8fbe8", rb: "#1f5750", g: 1 },
    { id: "kopi", n: "Kopi", isl: "#2a1a10", acc: "#ffb37a", fg: "#ffffff", on: "#111111", eye: "#ffb37a", rb: "#4a2c1a" },
    { id: "laut", n: "Laut", isl: "#06303d", acc: "#5ff0d4", fg: "#ffffff", on: "#06231f", eye: "#5ff0d4", rb: "#0f5568" },
    { id: "senja", n: "Senja", isl: "#3a1228", acc: "#ffb347", fg: "#ffffff", on: "#201000", eye: "#ffb347", rb: "#6a2444" },
    { id: "neon", n: "Neon", isl: "#1a0a3d", acc: "#3dffe0", fg: "#ffffff", on: "#021a16", eye: "#3dffe0", rb: "#33177a" },
    { id: "matcha", n: "Matcha", isl: "#15301a", acc: "#b6ee74", fg: "#f3ffe6", on: "#10200a", eye: "#b6ee74", rb: "#2c5a2a" },
    { id: "putih", n: "Putih", isl: "#f6f6f8", acc: "#2563eb", fg: "#16161a", on: "#ffffff", eye: "#1b1b20", rb: "#e4e4ea", lt: 1 },
    { id: "krem", n: "Earth Beige", isl: "#f5e9d7", acc: "#6b0f2d", fg: "#3b2a1a", on: "#fff3e6", eye: "#6b0f2d", rb: "#e3d2b8", lt: 1 },
    { id: "arc", n: "Arc Reactor", isl: "#05304a", acc: "#7cf7ff", fg: "#eafcff", on: "#00232b", eye: "#7cf7ff", rb: "#0a5a80" },
    { id: "jarvis", n: "J.A.R.V.I.S", isl: "#0b2a66", acc: "#4aa3ff", fg: "#eaf3ff", on: "#04142e", eye: "#9fd1ff", rb: "#1a4aa0" },
    { id: "biru", n: "Biru Indigo", isl: "#0d1b4a", acc: "#93b4ff", fg: "#f1f5ff", on: "#0a1538", eye: "#c7d7ff", rb: "#1e3a8a" },
    { id: "hijau", n: "Hijau Forest", isl: "#06210f", acc: "#4ade80", fg: "#eafff1", on: "#04210f", eye: "#bbf7d0", rb: "#166534" },
    { id: "teal", n: "Deep Teal", isl: "#042f2e", acc: "#2dd4bf", fg: "#e8fffb", on: "#032524", eye: "#99f6e4", rb: "#0f766e" },
    { id: "iron", n: "Iron Man", isl: "#3a0a10", acc: "#ffc83d", fg: "#fff8e6", on: "#2a1800", eye: "#ffc83d", rb: "#c4202c" },
    { id: "sakura", n: "Sakura", isl: "#4a1830", acc: "#ff9ec4", fg: "#fff0f6", on: "#2a0a18", eye: "#ffd1e3", rb: "#7d2c52" },
    { id: "ungu", n: "Ungu", isl: "#2a1050", acc: "#c4a1ff", fg: "#f6f0ff", on: "#1a0b2e", eye: "#e0ccff", rb: "#4b2390" },
    { id: "mono", n: "Mono", isl: "#000000", acc: "#ffffff", fg: "#ffffff", on: "#000000", eye: "#ffffff", rb: "#1a1a1a" }
  ];
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lum = h => { const m = /^#?([\da-f]{6})$/i.exec(h || ""); if (!m) return 0; const n = parseInt(m[1], 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
  const BG = { none: "", aurora: "radial-gradient(120% 90% at 0% 0%,rgba(80,200,255,.55),transparent 55%),radial-gradient(100% 80% at 100% 100%,rgba(160,90,255,.5),transparent 60%)",
    lotus: "radial-gradient(70% 90% at 50% 105%,rgba(80,140,255,.65),transparent 65%),radial-gradient(50% 70% at 30% 100%,rgba(150,190,255,.45),transparent 70%),radial-gradient(50% 70% at 70% 100%,rgba(120,120,255,.4),transparent 70%)",
    senja: "radial-gradient(90% 90% at 80% 0%,rgba(255,120,80,.6),transparent 60%),radial-gradient(90% 90% at 0% 100%,rgba(255,60,120,.45),transparent 60%)",
    malam: "radial-gradient(90% 100% at 50% 120%,rgba(30,70,200,.6),transparent 65%),radial-gradient(60% 60% at 15% 0%,rgba(90,60,200,.35),transparent 70%)",
    hutan: "radial-gradient(100% 90% at 100% 0%,rgba(60,200,120,.5),transparent 60%),radial-gradient(80% 80% at 0% 100%,rgba(20,120,90,.5),transparent 65%)",
    nusa: "url(wp-nusa.webp) center/cover" };
  const BGN = [["none", "Polos"], ["aurora", "Aurora"], ["lotus", "Teratai"], ["senja", "Senja"], ["malam", "Malam"], ["hutan", "Hutan"], ["nusa", "Nusa"]];
  /* terapkan tema ke elemen root: CSS variabel dihitung dari tema + aksen/mata pilihan pengguna */
  function apply(S, root = document.documentElement) {
    S = S || {};
    const t = T.find(x => x.id === (S.theme || "lutio")) || T[0], acc = /^#[\da-f]{6}$/i.test(S.accent || "") ? S.accent : t.acc, eye = /^#[\da-f]{6}$/i.test(S.eyeColor || "") ? S.eyeColor : (S.accent && /^#[\da-f]{6}$/i.test(S.accent) ? S.accent : t.eye);
    const on = acc === t.acc ? t.on : (lum(acc) > .58 ? "#101010" : "#ffffff"), st = root.style;
    st.setProperty("--isl", t.isl); st.setProperty("--acc", acc); st.setProperty("--fg", t.fg); st.setProperty("--on", on); st.setProperty("--eye", eye); st.setProperty("--rb", t.rb);
    st.setProperty("--mu", `color-mix(in srgb, ${t.fg} 58%, transparent)`); st.setProperty("--s1", `color-mix(in srgb, ${t.fg} 9%, transparent)`);
    st.setProperty("--s2", `color-mix(in srgb, ${t.fg} 16%, transparent)`); st.setProperty("--s3", `color-mix(in srgb, ${t.fg} 28%, transparent)`);
    /* Liquid Glass: aktif bila tema bertanda g atau Pengaturan > Efek kaca dinyalakan. glassLvl 20-90 (%) = kebeningan; isi pulau tidak pernah di bawah 55% agar teks tetap terbaca. */
    const gl = clamp(Number.isFinite(+S.glassLvl) && S.glassLvl !== "" && S.glassLvl != null ? +S.glassLvl : 45, 20, 90), on_ = !!(S.glass || t.g);
    // v1.6.2: keburaman kaca (glassFrost 0-100) dan kekentalan gel (glassGel 0-100). Frost menebalkan tint + kabut susu, gel menambah pendar tepi dalam yang lembut.
    const num = (v, d) => (Number.isFinite(+v) && v !== "" && v != null ? +v : d), fr = clamp(num(S.glassFrost, 60), 0, 100), gg = clamp(num(S.glassGel, 60), 0, 100);
    st.setProperty("--gfr", (fr / 100).toFixed(2)); st.setProperty("--ggel", (gg / 100).toFixed(2));
    st.setProperty("--islg", `color-mix(in srgb, ${t.isl} ${Math.round(clamp((1 - gl / 100 * .45) * 100 + (fr - 60) * .3, 52, 100))}%, transparent)`);
    root.dataset.glass = on_ ? "1" : "0";
    root.dataset.geco = S.glassEco === "always" ? "1" : "0";
    root.dataset.theme = t.id; root.dataset.lt = t.lt ? "1" : "0"; return t;
  }
  window.LTHEMES = { list: T, apply, BG, BGN, lum };
})();
