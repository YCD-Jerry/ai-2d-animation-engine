// Shared cut-paper toolkit for the Snow White shots. Every frame is a pure function of t.
// A shot sets window.LOOK ("paper" | "grey") and calls Paper.init(canvas) before drawing.
const Paper = (() => {
  const S = { SW: 1920, SH: 1080, LOOK: "paper" };
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const seg = (t, a, b) => clamp((t - a) / (b - a));
  const sineIO = x => 0.5 - 0.5 * Math.cos(Math.PI * x);
  const expoOut = x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);
  const quintIO = x => x < .5 ? 16 * x ** 5 : 1 - Math.pow(-2 * x + 2, 5) / 2;
  function spring(x, zeta, f) {
    if (x <= 0) return 0;
    const w = 2 * Math.PI * f, wd = w * Math.sqrt(1 - zeta * zeta);
    return 1 - Math.exp(-zeta * w * x) * (Math.cos(wd * x) + (zeta * w / wd) * Math.sin(wd * x));
  }
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  let ctx;
  function init(cv, look) {
    S.LOOK = look; ctx = cv.getContext("2d");
    S.W = cv.width = innerWidth; S.H = cv.height = innerHeight;
    S.K = Math.min(S.W / S.SW, S.H / S.SH); S.OX = (S.W - S.SW * S.K) / 2; S.OY = (S.H - S.SH * S.K) / 2;
    if (look === "paper") {
      const g = document.createElement("canvas"); g.width = g.height = 256; const gx = g.getContext("2d");
      const im = gx.createImageData(256, 256), r = rng(99);
      for (let i = 0; i < im.data.length; i += 4) { const v = 128 + (r() - 0.5) * 26; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; }
      gx.putImageData(im, 0, 0); gx.globalAlpha = 0.18; gx.strokeStyle = "#fff";
      for (let i = 0; i < 90; i++) { const x = r() * 256, y = r() * 256, a = r() * Math.PI, l = 6 + r() * 18; gx.beginPath(); gx.moveTo(x, y); gx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); gx.stroke(); }
      S.grain = ctx.createPattern(g, "repeat");
    }
    return ctx;
  }
  // path commands (M, L, Q) -> sampled polygon; paper look adds deterministic scissor jitter
  function poly(cmds, seed = 1, step = 10) {
    const pts = []; let x = 0, y = 0;
    for (const c of cmds) {
      if (c[0] === "M" || c[0] === "L") { x = c[1]; y = c[2]; pts.push([x, y]); }
      else if (c[0] === "Q") {
        const [, cx, cy, ex, ey] = c, n = Math.max(2, Math.ceil(Math.hypot(ex - x, ey - y) / step));
        for (let i = 1; i <= n; i++) { const u = i / n, a = (1 - u) ** 2, b = 2 * u * (1 - u), d = u * u; pts.push([a * x + b * cx + d * ex, a * y + b * cy + d * ey]); }
        x = ex; y = ey;
      }
    }
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 14));
      for (let k = 0; k < n; k++) out.push([ax + (bx - ax) * k / n, ay + (by - ay) * k / n]);
    }
    if (S.LOOK === "paper") { const r = rng(seed); let d = 0; for (const p of out) { d = d * 0.7 + (r() - 0.5) * 1.6; p[0] += d; p[1] += (r() - 0.5) * 1.1; } }
    return out;
  }
  function trace(pts, begin = true) { if (begin) ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.closePath(); }
  function fill(pts, color) { trace(pts); ctx.fillStyle = color; ctx.fill(); }
  // several pieces cut from one sheet: one shadow, one thickness rim toward the light, one face
  function sheet(parts, color, { depth = 0, rim = null, rimColor = "#3B424B" } = {}) {
    if (S.LOOK === "paper" && depth > 0) {
      ctx.save(); ctx.filter = `blur(${(depth * 1.4 * S.K).toFixed(2)}px)`; ctx.translate(depth * 0.6, depth);
      parts.forEach(p => fill(p, "rgba(0,0,0,0.32)")); ctx.restore();
    }
    if (S.LOOK === "paper" && rim) { parts.forEach(p => fill(p, rimColor)); ctx.save(); ctx.translate(-rim[0], -rim[1]); }
    parts.forEach(p => fill(p, color));
    if (S.LOOK === "paper" && rim) ctx.restore();
  }
  // camera: uniform scale about focus F (stage coords)
  function camera(s, F) { const { K, OX, OY } = S; ctx.setTransform(K * s, 0, 0, K * s, OX + K * (F[0] - F[0] * s), OY + K * (F[1] - F[1] * s)); }
  function finish(dark) {
    const { W, H } = S; ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (S.LOOK === "paper") {
      const v = ctx.createRadialGradient(W * 0.5, H * 0.52, H * 0.25, W * 0.5, H * 0.5, H * 0.95);
      v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(0,0,0,0.45)"); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "overlay"; ctx.globalAlpha = 0.16; ctx.fillStyle = S.grain; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over"; ctx.globalAlpha = 1;
    }
    if (dark > 0) { ctx.globalAlpha = clamp(dark); ctx.fillStyle = "#000"; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
  }
  // stop-motion clock: hold each drawing ON frames at 24 fps
  const hold = (t, on, fps = 24) => Math.floor(t * fps / on + 1e-6) * on / fps;
  return { S, clamp, seg, sineIO, expoOut, quintIO, spring, rng, init, poly, trace, fill, sheet, camera, finish, hold, get ctx() { return ctx; } };
})();
