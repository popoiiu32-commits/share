// The app's curved seek bar (CurvedSeekBar.kt), drawn over the phone picture: same arc, glow,
// ink drops, colours and button steps. Lengths are in dp; data-dial gives the picture's dp width.
(() => {
  const cv = document.querySelector('canvas[data-dial]');
  if (!cv) return;
  const P = JSON.parse(cv.dataset.dial), g = cv.getContext('2d');
  const TAU = Math.PI * 2, RAD = Math.PI / 180, FAR = 4000;
  const DUR = 238, A = 63, B = 131;

  // The arc: a circle of 0.95 chord length through both ends, bulging to the upper left.
  const [x0, y0] = P.from, [x1, y1] = P.to, len = Math.hypot(x1 - x0, y1 - y0), R = len * 0.95;
  const h = Math.sqrt(R * R - len * len / 4);
  const cx = (x0 + x1) / 2 - (y1 - y0) / len * h, cy = (y0 + y1) / 2 + (x1 - x0) / len * h;
  const deg = (x, y) => (Math.atan2(y - cy, x - cx) / RAD + 360) % 360;
  const d0 = deg(x0, y0), sweep = deg(x1, y1) - d0;
  const at = f => d0 + sweep * f;
  const pt = (d, r) => [cx + r * Math.cos(d * RAD), cy + r * Math.sin(d * RAD)];

  // java.util.Random(7), so the drops fall where the app's do.
  let seed = (7n ^ 0x5DEECE66Dn) & ((1n << 48n) - 1n);
  const next = bits => { seed = (seed * 0x5DEECE66Dn + 11n) & ((1n << 48n) - 1n); return Number(seed >> BigInt(48 - bits)); };
  const rnd = () => next(24) / (1 << 24);
  const drops = Array.from({ length: 70 }, () => {
    const far = rnd() ** 2, f = rnd(), side = next(1) ? 1 : -1;
    return { f, d: side * (7 + far * 15), r: 0.5 + rnd() ** 3 * 1.8 };
  });

  const ROSE = [232, 180, 188], RED = [225, 29, 72], AMBER = [251, 191, 36], CYAN = [34, 211, 238];
  const rgba = (c, a) => `rgba(${c},${a})`;
  const pale = c => c.map(v => Math.round(v + (255 - v) * 0.75));
  let k = 1;

  // A blurred shape is the shadow of one drawn out of sight (ctx.filter is missing in Safari).
  const blurred = (blur, color, draw) => {
    g.save();
    g.shadowColor = color; g.shadowBlur = 2 * (blur * k * 0.57735 + 0.5); g.shadowOffsetX = FAR * k;
    g.translate(-FAR, 0);
    draw();
    g.restore();
  };
  const arc = (f0, f1, w, color, blur) => {
    const draw = () => {
      g.beginPath(); g.arc(cx, cy, R, at(f0) * RAD, at(f1) * RAD);
      g.lineWidth = w; g.lineCap = 'round'; g.strokeStyle = blur ? '#000' : color; g.stroke();
    };
    blur ? blurred(blur, color, draw) : draw();
  };
  const disc = (x, y, r, color) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = color; g.fill(); };
  const ring = (x, y, r, w, color) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.lineWidth = w; g.strokeStyle = color; g.stroke(); };
  const glow = (f0, f1, c, wash, coreAlpha, core, coreColor, pulse, hot) => {
    if (f1 <= f0) return;
    const s = 0.55 + 0.45 * (pulse - 0.8) / 0.2;
    arc(f0, f1, 26 * s, rgba(c, wash * 0.6 * (0.85 + 0.15 * s)), 14 * s);
    arc(f0, f1, 8, rgba(c, wash * (0.9 + 0.1 * s)), 4);
    arc(f0, f1, core, rgba(coreColor, coreAlpha));
    if (hot) arc(Math.max(f1 - 0.06, f0), f1, 10, rgba([253, 164, 175], 0.55 * pulse), 7);
  };
  const spatter = (t, played, saved, pulse) => {
    const s = (pulse - 0.8) / 0.2;
    for (const d of drops) {
      const inSaved = saved && d.f >= A / DUR && d.f <= B / DUR;
      if (played === null ? !inSaved : inSaved || (d.f <= t) !== played) continue;
      const [x, y] = pt(at(d.f), R + d.d);
      if (played === false) { disc(x, y, d.r, rgba(ROSE, 0.32)); continue; }
      const c = played ? [248, 113, 113] : CYAN;
      blurred(3, rgba(c, 0.35 + 0.25 * s), () => disc(x, y, d.r * (1.8 + 0.9 * s), '#000'));
      disc(x, y, d.r * (0.9 + 0.2 * s), rgba(c, played ? 0.75 : 0.8));
    }
  };
  const font = getComputedStyle(document.body).fontFamily;
  const text = (s, x, y, size, weight, color, max) => {
    g.font = `${weight} ${size}px ${font}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color;
    const w = g.measureText(s).width;
    if (max && w > max) g.font = `${weight} ${size * max / w}px ${font}`;
    g.fillText(s, x, y);
  };
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

  const button = (step, pressed) => {
    const [x, y] = P.button, r = 56, [title, detail] = P.steps[step];
    const fill = g.createRadialGradient(x, y - r * 0.2, 0, x, y - r * 0.2, r * 1.2);
    fill.addColorStop(0, '#5a2228'); fill.addColorStop(1, '#1a0d10');
    disc(x, y, r, fill);
    if (pressed) disc(x, y, r, 'rgba(248,113,113,.2)');
    if (step) ring(x, y, r, 9, 'rgba(248,113,113,.18)');
    ring(x, y, r, 2.5, step ? '#f87171' : 'rgba(248,113,113,.6)');
    for (let i = 0; i < 3; i++) disc(x + (i - 1) * 14, y + r * 0.5, 3.5, i < step ? '#f87171' : '#4a3439');
    text(title, x, y - 16, 17, 700, 'rgba(255,255,255,.9)');
    text(detail, x, y + 4, 10.5, 400, '#fca5a5', 104);
    if (!step) return;
    const a = x + r * 0.8, b = y + r * 0.85;
    disc(a, b, 16, '#161113'); ring(a, b, 16, 1.5, '#4a3439');
    g.beginPath(); g.moveTo(a - 6, b - 6); g.lineTo(a + 6, b + 6); g.moveTo(a + 6, b - 6); g.lineTo(a - 6, b + 6);
    g.lineWidth = 2; g.lineCap = 'round'; g.strokeStyle = '#bfb0b4'; g.stroke();
  };

  // One round: play, tap Start at A, End at B, loop, tap Save, loop as a saved part.
  const SPEED = 20, T_A = (A - 34) / SPEED, LOOP = (B - A) / SPEED, T_B = T_A + LOOP, T_SAVE = T_B + LOOP * 1.5, TOTAL = T_B + LOOP * 4;
  const draw = time => {
    const T = time % TOTAL;
    const step = T < T_A ? 0 : T < T_B ? 1 : T < T_SAVE ? 2 : 3;
    const pos = T < T_B ? 34 + T * SPEED : A + ((T - T_B) % LOOP) * SPEED;
    const pressed = [T_A, T_B, T_SAVE].some(s => T > s - 0.16 && T < s + 0.06);
    // 0.8 to 1 and back, 1.6 s each way.
    const pulse = 0.9 - 0.1 * Math.cos(time / 1.6 * Math.PI);
    const t = pos / DUR, a = A / DUR, b = B / DUR, saved = step === 3;
    g.setTransform(k, 0, 0, k, 0, 0);
    g.clearRect(0, 0, P.w, P.h);
    glow(0, 1, ROSE, 0.16, 0.5, 1.4, ROSE, 1);
    spatter(t, false, saved, pulse);
    glow(0, t, RED, 0.5, 1, 2.6, [255, 209, 218], pulse, true);
    spatter(t, true, saved, pulse);
    if (step === 1 || step === 2) {
      glow(a, step === 1 ? t : b, AMBER, 0.55, 1, 2.8, pale(AMBER), pulse);
      const [x, y] = pt(at(a), R);
      disc(x, y, 5.5, '#fff'); disc(x, y, 4, rgba(AMBER, 1));
    }
    if (saved) { glow(a, b, CYAN, 0.5, 1, 2.6, pale(CYAN), pulse); spatter(t, null, true, pulse); }
    button(step, pressed);
    const [x, y] = pt(at(t), R);
    disc(x, y, 18, 'rgba(252,165,165,.12)'); disc(x, y, 11, 'rgba(252,165,165,.26)');
    disc(x, y, 9, 'rgba(255,255,255,.5)'); disc(x, y, 6.5, '#fff');
    const [ex, ey] = pt(at(1) + 5, R);
    text(clock(DUR), ex, ey, 12, 500, 'rgba(255,255,255,.5)');
    // Time bubble, just outside the arc.
    const [bx, by] = pt(at(t), R + 26), w = 42, hh = 26;
    const path = () => {
      const l = bx - w / 2, u = by - hh / 2, q = 9;
      g.beginPath(); g.moveTo(l + q, u); g.arcTo(l + w, u, l + w, u + hh, q); g.arcTo(l + w, u + hh, l, u + hh, q);
      g.arcTo(l, u + hh, l, u, q); g.arcTo(l, u, l + w, u, q); g.closePath();
    };
    const sheen = g.createLinearGradient(0, by - hh / 2, 0, by + hh / 2);
    sheen.addColorStop(0, 'rgba(255,255,255,.18)'); sheen.addColorStop(0.55, 'rgba(255,255,255,.04)'); sheen.addColorStop(1, 'rgba(255,255,255,.04)');
    path(); g.fillStyle = 'rgba(225,29,72,.08)'; g.fill(); g.fillStyle = sheen; g.fill();
    g.lineWidth = 1; g.strokeStyle = 'rgba(255,255,255,.28)'; g.stroke();
    text(clock(pos), bx, by + 0.5, 12, 700, '#fff');
  };

  const still = matchMedia('(prefers-reduced-motion: reduce)');
  let time = 0, last = 0, raf = 0, seen = false;
  const size = () => {
    const w = cv.clientWidth * Math.min(devicePixelRatio || 1, 3);
    cv.width = Math.round(w); cv.height = Math.round(w * P.h / P.w); k = cv.width / P.w;
    draw(still.matches ? T_SAVE + 0.6 : time);
  };
  const tick = now => {
    time += Math.min((now - last) / 1000, 0.1); last = now;
    draw(time);
    raf = requestAnimationFrame(tick);
  };
  const run = () => {
    cancelAnimationFrame(raf);
    if (seen && !still.matches) { last = performance.now(); raf = requestAnimationFrame(tick); } else size();
  };
  new ResizeObserver(size).observe(cv);
  new IntersectionObserver(e => { seen = e[e.length - 1].isIntersecting; run(); }).observe(cv);
  still.addEventListener('change', run);
  document.fonts.ready.then(size);
  window.dialAt = t => { cancelAnimationFrame(raf); draw(t); };
})();
