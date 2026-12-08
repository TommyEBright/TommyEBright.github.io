// Where the Signal Comes From: brain -> spinal cord -> alpha motor neuron -> neuromuscular junction ->
// action potential -> what the EMG sensor picks up -> inside the muscle -> sarcomere -> cross-bridges ->
// titin -> length and force -> recruitment and rate coding.
// Each step is a simplified, slowed-down animation drawn on an 800 x 500 canvas.
const $ = (id) => document.getElementById(id);
const VW = 800, VH = 500;
const C = { ink: '#0f172a', muted: '#64748b', brain: '#6366f1', nerve: '#f59e0b', fibre: '#fecaca', ach: '#16a34a', na: '#2563eb', ca: '#9333ea', emg: '#1d4ed8', env: '#ea580c', rec: '#0d9488' };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, u) => a + (b - a) * u;
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------- drawing helpers ----------
function rr(x, X, Y, W, H, r, fill, stroke, lw) { x.beginPath(); x.roundRect(X, Y, W, H, r); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw || 1.5; x.stroke(); } }
function dot(x, X, Y, r, fill, halo) { if (halo) { x.beginPath(); x.arc(X, Y, r * 2.2, 0, 7); x.fillStyle = halo; x.fill(); } x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = fill; x.fill(); }
function txt(x, s, X, Y, o = {}) { x.font = (o.w || 400) + ' ' + (o.size || 14) + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; x.fillStyle = o.col || C.ink; x.textAlign = o.align || 'left'; x.textBaseline = 'alphabetic'; x.fillText(s, X, Y); }
function line(x, pts, col, lw, dash) { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.strokeStyle = col; x.lineWidth = lw || 1.5; x.setLineDash(dash || []); x.stroke(); x.setLineDash([]); }
function smooth(x, pts) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; x.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); } const l = pts[pts.length - 1]; x.lineTo(l[0], l[1]); }
function caption(x, s) {
  x.font = '600 16px system-ui, -apple-system, "Segoe UI", sans-serif'; const w = x.measureText(s).width + 28;
  rr(x, (VW - w) / 2, 466, w, 30, 15, '#ffffff', '#cbd5e1', 1); txt(x, s, VW / 2, 487, { w: 600, size: 16, align: 'center' });
}
function along(pts, f) {
  const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; }
  let s = clamp(f) * tot; for (let i = 0; i < L.length; i++) { if (s <= L[i] || i === L.length - 1) { const u = L[i] ? s / L[i] : 0; return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]; } s -= L[i]; }
  return pts[pts.length - 1];
}
const pulse = (x, p) => dot(x, p[0], p[1], 7, C.nerve, 'rgba(245,158,11,.3)');
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };

// ---------- text helpers ----------
const box = (cls, title, h) => '<div class="box ' + cls + '"><h3>' + title + '</h3>' + h + '</div>';
const chips = (a) => '<ul class="chips">' + a.map((k) => '<li>' + k + '</li>').join('') + '</ul>';
const say = (h) => '<details class="say"><summary>Say it in your own words, then check</summary><div><p class="small muted" style="margin:0 0 .3rem">Explain it to the person next to you first. Then compare with ours:</p>' + h + '</div></details>';
const mmss = (t) => Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
// Dr Matt and Dr Mike (2021) Sliding filament theory: chapters at 0:00, 1:28, 5:57, 9:40 and 12:54.
const SFT = '7_LZFmfeCuk';
const vid = (jumps) => '<details class="vid" data-id="' + SFT + '"><summary>Watch it explained: Sliding filament theory (19 min)</summary><div><div class="vframe"></div><p class="small" style="margin:.4rem 0 .2rem"><strong>Jump to</strong></p><div class="vjumps">'
  + jumps.map(([t, l]) => '<button type="button" data-t="' + t + '">' + l + ' <span class="muted">' + mmss(t) + '</span></button>').join('')
  + '</div><p class="small muted" style="margin:.4rem 0 0">Dr Matt and Dr Mike (2021), YouTube. <a href="https://www.youtube.com/watch?v=' + SFT + '" target="_blank" rel="noopener">Open on YouTube</a></p></div></details>';
const V = { terms: [0, 'Muscle terms'], anat: [88, 'Skeletal muscle anatomy'], nmj: [357, 'Neuromuscular signalling'], mol: [580, 'The molecular mechanism'], sft: [774, 'The sliding filament theory'] };
const stuck = (h) => '<details class="stuck"><summary>Want a bit more?</summary><div>' + h + '</div></details>';

function font(x, o) { x.font = (o.w || 400) + ' ' + (o.size || 14) + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; }
function wrap(x, s, X, Y, maxW, lh, o = {}) {
  font(x, o); const words = s.split(' '), lines = []; let cur = '';
  words.forEach((w) => { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
  if (cur) lines.push(cur);
  lines.forEach((l, i) => txt(x, l, X, Y + i * lh, o)); return lines.length;
}
function tag(x, s, X, Y, col, align) { font(x, { w: 700, size: 14 }); const w = x.measureText(s).width + 14, L = align === 'right' ? X - w : align === 'center' ? X - w / 2 : X; rr(x, L, Y - 17, w, 24, 7, '#fff', col, 2); txt(x, s, L + 7, Y, { w: 700, size: 14, col }); }
function chip(x, s, X, Y, col) { font(x, { w: 800, size: 12 }); const w = x.measureText(s).width + 12; rr(x, X - w / 2, Y - 11, w, 20, 10, col, null); txt(x, s, X, Y + 4, { w: 800, size: 12, align: 'center', col: '#fff' }); }
function arrow(x, a, b, col, lw) { line(x, [a, b], col, lw); const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = 10; x.beginPath(); x.moveTo(b[0], b[1]); x.lineTo(b[0] - L * Math.cos(ang - 0.45), b[1] - L * Math.sin(ang - 0.45)); x.lineTo(b[0] - L * Math.cos(ang + 0.45), b[1] - L * Math.sin(ang + 0.45)); x.closePath(); x.fillStyle = col; x.fill(); }
function zig(x, x0, x1, y, n, amp, col, lw) { x.beginPath(); x.moveTo(x0, y); for (let i = 1; i <= n; i++) x.lineTo(x0 + (x1 - x0) * (i - 0.5) / n, y + (i % 2 ? -amp : amp)); x.lineTo(x1, y); x.strokeStyle = col; x.lineWidth = lw || 2; x.lineJoin = 'round'; x.stroke(); }
function bracket(x, a, b, y, col, label, below) { const d = below ? -6 : 6; line(x, [[a, y + d], [a, y], [b, y], [b, y + d]], col, 2); if (label) txt(x, label, (a + b) / 2, below ? y + 16 : y - 6, { size: 12, w: 700, align: 'center', col }); }
const pickBtns = (attr, items, cur) => items.map(([v, l]) => '<button type="button" class="btn ghost' + (String(v) === String(cur) ? ' on' : '') + '" data-' + attr + '="' + v + '">' + l + '</button>').join('');
function syncPick(el, attr, v) { el.querySelectorAll('[data-' + attr + ']').forEach((c) => c.classList.toggle('on', String(c.dataset[attr]) === String(v))); }
function bindPick(el, attr, set) { el.querySelectorAll('[data-' + attr + ']').forEach((b) => (b.onclick = () => { set(b.dataset[attr]); syncPick(el, attr, b.dataset[attr]); })); }
const learn = (a) => '<div class="box lo"><h3>Learning points</h3><p>By the end of this step you should be able to:</p><ul>' + a.map((i) => '<li>' + i + '</li>').join('') + '</ul></div>';
const keypts = (a) => '<div class="box key"><h3>Key points</h3><ol>' + a.map((i) => '<li>' + i + '</li>').join('') + '</ol></div>';
const askRoom = (q, a) => '<div class="box ask"><h3>Ask the room</h3><p>' + q + '</p><details><summary>Suggested answer</summary><p>' + a + '</p></details></div>';
const oops = (h) => box('oops', 'Common mistake', '<p>' + h + '</p>');
const NOW = '<div class="box now" id="nowNote" aria-live="polite"></div>';

// ---------- shared sarcomere geometry (frog values after Gordon, Huxley and Julian, 1966) ----------
const THICK = 1.6, THIN = 1.0, BARE = 0.2, COLS = { actin: '#ef4444', myo: '#475569', head: '#64748b', bind: '#ea580c', titin: '#a16207', z: '#0f172a' };
const LT = [[1.3, 0], [1.65, 0.84], [2.0, 1], [2.2, 1], [3.6, 0]];
const activeF = (s) => { if (s <= LT[0][0] || s >= LT[4][0]) return 0; for (let i = 1; i < LT.length; i++) if (s <= LT[i][0]) return lerp(LT[i - 1][1], LT[i][1], (s - LT[i - 1][0]) / (LT[i][0] - LT[i - 1][0])); return 0; };
const passiveF = (s) => (s < 2.2 ? 0 : 0.08 * (Math.exp(1.8 * (s - 2.2)) - 1));
// Draw a sarcomere centred on cx. y0 = top. g = half the gap between filament rows. sc = px per µm.
function sarc(x, cx, y0, sl, sc, o = {}) {
  const g = o.g || 35, zl = cx - sl / 2 * sc, zr = cx + sl / 2 * sc, thinY = [y0 + 10, y0 + 10 + 2 * g, y0 + 10 + 4 * g], thickY = [y0 + 10 + g, y0 + 10 + 3 * g], bot = y0 + 20 + 4 * g;
  const tL = zl + THIN * sc, tR = zr - THIN * sc, kL = cx - THICK / 2 * sc, kR = cx + THICK / 2 * sc;
  if (o.bands) {
    x.fillStyle = 'rgba(239,68,68,.13)'; x.fillRect(kL, y0, kR - kL, bot - y0);
    if (tR - tL > 0) { x.fillStyle = 'rgba(255,255,255,.7)'; x.fillRect(Math.max(tL, kL), y0, Math.min(tR, kR) - Math.max(tL, kL), bot - y0); }
  }
  // titin: spring in the I band, bound along the thick filament in the A band
  if (o.titin) thickY.forEach((y) => { const yy = y + (o.g > 25 ? 14 : 8); [[zl, kL, 1], [zr, kR, -1]].forEach(([z, k]) => { if (Math.abs(k - z) > 4) zig(x, z, k, yy, 9, Math.max(1.5, 7 - Math.abs(k - z) / 40), COLS.titin, 1.6); line(x, [[k, yy], [cx, yy]], hexA(COLS.titin, 0.55), 1.4, [3, 3]); }); });
  // thin filaments
  thinY.forEach((y) => { line(x, [[zl, y], [tL, y]], COLS.actin, o.lw || 5); line(x, [[tR, y], [zr, y]], COLS.actin, o.lw || 5); });
  // thick filaments and heads
  thickY.forEach((y) => {
    line(x, [[kL, y], [kR, y]], COLS.myo, o.g > 25 ? 10 : 7);
    const step = o.g > 25 ? 16 : 12;
    for (let hx = kL + 6; hx <= kR - 6; hx += step) {
      if (Math.abs(hx - cx) < BARE / 2 * sc) continue;
      const left = hx < cx, can = left ? hx <= tL : hx >= tR, col = o.bind ? (can ? COLS.bind : '#cbd5e1') : COLS.head, d = left ? -1 : 1, L = Math.min(g - 8, 22);
      [-1, 1].forEach((s) => { line(x, [[hx, y + s * 5], [hx + d * L * 0.45, y + s * L]], col, 2.4); });
    }
  });
  // Z discs and M line
  [zl, zr].forEach((z) => { x.beginPath(); for (let i = 0; i <= 10; i++) { const yy = y0 + (bot - y0) * i / 10; i ? x.lineTo(z + (i % 2 ? 4 : -4), yy) : x.moveTo(z, yy); } x.strokeStyle = COLS.z; x.lineWidth = 3; x.stroke(); });
  line(x, [[cx, y0 + 6], [cx, bot - 6]], '#334155', 2, [4, 3]);
  return { zl, zr, tL, tR, kL, kR, bot, thinY, thickY };
}

// ---------- 1. brain to muscle ----------
const S1 = (() => {
  const units = [{ col: '#0f766e', fib: [0, 3, 7, 10], y: 318 }, { col: '#db2777', fib: [1, 5, 8], y: 348 }, { col: '#7c3aed', fib: [2, 4, 6, 9, 11], y: 378 }];
  const FY = (i) => 172 + i * 24, NX = [560, 585, 545, 600, 570, 550, 590, 565, 580, 555, 595, 575], CYC = 4.6;
  let pick = null;
  return {
    title: 'Brain to muscle',
    controls: () => '<span class="lbl">Fire a motor unit:</span>' + units.map((u, i) => '<button type="button" class="btn ghost" data-u="' + i + '" style="color:' + u.col + ';border-color:' + u.col + '">Unit ' + (i + 1) + ' (' + u.fib.length + ' fibres)</button>').join('') + '<button type="button" class="btn ghost" data-u="a">Take turns</button>',
    bind(el) { el.querySelectorAll('[data-u]').forEach((b) => (b.onclick = () => { pick = b.dataset.u === 'a' ? null : +b.dataset.u; restart(); })); },
    draw(x, t) {
      const n = Math.floor(t / CYC), ph = t - n * CYC, ui = pick ?? n % 3, u = units[ui];
      // brain
      x.beginPath(); x.ellipse(140, 80, 100, 56, 0, 0, 7); x.fillStyle = '#e0e7ff'; x.fill(); x.strokeStyle = C.brain; x.lineWidth = 2; x.stroke();
      [[70, 60, 100, 40, 130, 62], [150, 38, 175, 60, 205, 45], [80, 105, 120, 85, 150, 108], [165, 110, 190, 90, 215, 100]].forEach((c) => { x.beginPath(); x.moveTo(c[0], c[1]); x.quadraticCurveTo(c[2], c[3], c[4], c[5]); x.strokeStyle = 'rgba(99,102,241,.35)'; x.lineWidth = 2; x.stroke(); });
      txt(x, 'Brain', 140, 76, { w: 700, size: 17, align: 'center', col: '#3730a3' }); txt(x, '(motor cortex)', 140, 95, { size: 13, align: 'center', col: '#3730a3' });
      // spinal cord
      rr(x, 118, 132, 44, 330, 18, '#f1f5f9', '#94a3b8');
      txt(x, 'Spinal', 108, 222, { size: 13, align: 'right', col: C.muted }); txt(x, 'cord', 108, 238, { size: 13, align: 'right', col: C.muted });
      txt(x, 'Ventral', 108, 342, { size: 12, align: 'right', col: C.muted }); txt(x, 'horn', 108, 357, { size: 12, align: 'right', col: C.muted });
      line(x, [[140, 128], [140, 300]], C.brain, 2.5, [6, 5]);
      txt(x, 'Corticospinal tract', 172, 210, { size: 13, col: C.brain, w: 600 });
      txt(x, 'Alpha motor neurons', 245, 300, { size: 13, col: C.muted, align: 'center', w: 600 });
      // muscle and fibres
      rr(x, 360, 150, 410, 300, 40, '#fff1f2', '#fda4af');
      txt(x, 'Muscle', 565, 140, { w: 700, size: 15, align: 'center', col: '#9f1239' });
      const lit = ph > 2.8 ? (1 - seg(ph, 3.7, 4.3)) : 0;
      for (let i = 0; i < 12; i++) rr(x, 378, FY(i) - 8, 374, 16, 8, u.fib.includes(i) && lit ? hexA(u.col, 0.25 + 0.6 * lit) : C.fibre, null);
      // motor neurons, axons and branches
      units.forEach((v, k) => {
        const act = k === ui && ph > 1.3, a = act ? 1 : 0.35, lw = act ? 2.6 : 1.4;
        line(x, [[156, v.y], [330, v.y]], hexA(v.col, a), lw);
        v.fib.forEach((f) => { line(x, [[330, v.y], [NX[f], FY(f)]], hexA(v.col, a), lw); dot(x, NX[f], FY(f), 3.5, hexA(v.col, a)); });
        dot(x, 148, v.y, 9, v.col);
      });
      // the travelling impulse
      if (ph < 1.3) pulse(x, along([[140, 112], [140, 300], [148, u.y]], ease(ph / 1.3)));
      else if (ph < 2.2) pulse(x, along([[148, u.y], [330, u.y]], seg(ph, 1.3, 2.2)));
      else if (ph < 2.85) u.fib.forEach((f) => pulse(x, along([[330, u.y], [NX[f], FY(f)]], seg(ph, 2.2, 2.85))));
      caption(x, ph < 1.3 ? '1. The brain sends the command down the spinal cord' : ph < 2.2 ? '2. An alpha motor neuron fires and carries it to the muscle' : ph < 2.85 ? '3. It branches to every fibre in its motor unit' : '4. All the fibres in motor unit ' + (ui + 1) + ' switch on together');
    },
    body: '<p class="big">Movement starts in the brain. The <strong>motor cortex</strong> sends a signal down the <strong>corticospinal tract</strong> to an <strong>alpha motor neuron</strong> in the spinal cord, which carries it out to the muscle.</p>'
      + box('short', 'In short', '<p>Two neurons do the job. The <strong>upper motor neuron</strong> runs from the motor cortex down the corticospinal tract; about 90% of its fibres cross to the other side in the medulla. The <strong>lower motor neuron</strong> (the alpha motor neuron) runs from the ventral horn of the spinal cord out to the muscle.</p><p>One alpha motor neuron + all the muscle fibres it supplies = one <strong>motor unit</strong>. When it fires, all of its fibres switch on together.</p>')
      + box('look', 'Try it', '<p>Fire each unit. Only that unit&rsquo;s fibres light up, and its fibres are spread through the muscle. Some units have a few fibres, others have lots. A muscle like biceps femoris has hundreds of motor units.</p>')
      + box('analogy', 'Back in Part 1', '<p>Part 1, step 10 (Motor pathways) shows the corticospinal and reticulospinal tracts in more detail, and how strength training may change them. Here we follow the signal past the spinal cord and into the muscle itself.</p>')
      + chips(['Motor cortex', 'Upper motor neuron', 'Corticospinal tract', 'Spinal cord (ventral horn)', 'Lower (alpha) motor neuron', 'Motor unit'])
      + say('<p>The brain decides to move. The upper motor neuron carries the signal from the motor cortex down the corticospinal tract, crossing to the other side in the medulla. In the ventral horn it hands over to an alpha motor neuron, which carries it out to a group of muscle fibres. That neuron and its fibres together are a motor unit.</p>'),
    q: { q: 'What is a motor unit?', o: ['One alpha motor neuron and all the fibres it supplies', 'A whole muscle', 'A single muscle fibre'], a: 0, why: 'One alpha motor neuron controls a group of fibres within a muscle. Together they are one motor unit, and they always fire together.' }
  };
})();

// ---------- 2. crossing the gap ----------
const S2 = (() => {
  const R = rng(7), RX = [240, 320, 400, 480, 560];
  const ves = [[310, 150], [355, 190], [400, 140], [445, 190], [490, 150], [400, 200]];
  const ach = []; ves.forEach((v, i) => { for (let k = 0; k < 3; k++) { const r = (i * 3 + k) % 5; ach.push({ v: i, dx: (k - 1) * 6, r, tx: RX[r] + (k - 1) * 5, wob: R() * 6.28 }); } });
  const na = []; for (let i = 0; i < 16; i++) { const sx = 80 + R() * 480, r = RX.reduce((b, v, k) => (Math.abs(v - sx) < Math.abs(RX[b] - sx) ? k : b), 0); na.push({ sx, sy: 250 + R() * 32, r, ex: RX[r] + (R() - 0.5) * 90, ey: 335 + R() * 85, d: i * 0.08 }); }
  const CYC = 7.4;
  return {
    title: 'Crossing the gap',
    controls: () => '<span class="lbl">Watch the nerve pass its message to the muscle.</span>',
    draw(x, t) {
      const ph = t % CYC, dep = seg(ph, 3.7, 5.4);
      // inside of the fibre
      x.fillStyle = 'rgb(' + Math.round(lerp(219, 254, dep)) + ',' + Math.round(lerp(234, 226, dep)) + ',' + Math.round(lerp(254, 226, dep)) + ')'; x.fillRect(60, 306, 680, 150);
      for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) txt(x, '−', 95 + i * 56, 345 + j * 36, { size: 20, w: 700, col: 'rgba(30,64,175,' + (0.55 * (1 - dep) + 0.08) + ')', align: 'center' });
      txt(x, dep < 0.5 ? 'Inside the muscle fibre: negative (about −90 mV)' : 'Inside the muscle fibre: less negative now', 400, 450, { size: 14, w: 700, align: 'center', col: dep < 0.5 ? '#1e3a8a' : '#9f1239' });
      // membrane and receptors
      x.fillStyle = '#fca5a5'; x.fillRect(60, 290, 680, 16);
      txt(x, 'Muscle fibre membrane', 66, 324, { size: 12, col: '#9f1239', w: 600 });
      const open = seg(ph, 3.2, 3.6) * (1 - seg(ph, 6.6, 7.2));
      RX.forEach((rx) => { rr(x, rx - 12 - open * 7, 278, 10, 36, 3, C.rec); rr(x, rx + 2 + open * 7, 278, 10, 36, 3, C.rec); });
      // nerve ending
      const glow = seg(ph, 0.8, 1.0) * (1 - seg(ph, 1.8, 2.4));
      rr(x, 372, -10, 56, 110, 0, '#fde68a', null);
      x.beginPath(); x.ellipse(400, 165, 170, 75, 0, 0, 7); x.fillStyle = glow ? 'rgba(253,186,116,' + (0.55 + 0.45 * glow) + ')' : '#fde68a'; x.fill(); x.strokeStyle = '#d97706'; x.lineWidth = 2; x.stroke();
      x.fillStyle = '#fde68a'; x.fillRect(374, 80, 52, 30);
      line(x, [[372, -10], [372, 96]], '#d97706', 2); line(x, [[428, -10], [428, 96]], '#d97706', 2);
      txt(x, 'Nerve ending', 590, 112, { size: 14, w: 700, col: '#92400e' }); txt(x, '(end of the alpha motor neuron)', 590, 130, { size: 12, col: '#92400e' });
      txt(x, 'Gap (synaptic cleft)', 590, 268, { size: 13, w: 600, col: C.muted });
      if (ph < 1) pulse(x, [400, lerp(0, 120, ease(ph))]);
      // vesicles
      const mv = ease(seg(ph, 1.0, 1.8)), fade = 1 - seg(ph, 1.8, 2.2);
      ves.forEach(([vx, vy]) => { if (fade <= 0) return; const y = lerp(vy, 220, mv); x.globalAlpha = fade; dot(x, vx, y, 15, '#fff7ed'); x.strokeStyle = '#d97706'; x.lineWidth = 1.5; x.stroke(); [[-5, -4], [5, -4], [0, 5]].forEach(([a, b]) => dot(x, vx + a, y + b, 3.5, C.ach)); x.globalAlpha = 1; });
      // acetylcholine
      if (ph > 1.8) ach.forEach((a) => {
        const u = ease(seg(ph, 1.8, 3.0)), vx = ves[a.v][0];
        const X = lerp(vx + a.dx, a.tx, u) + Math.sin(ph * 6 + a.wob) * 4 * (1 - u), Y = lerp(226, 274, u);
        dot(x, X, Y, 5, C.ach);
      });
      // sodium
      na.forEach((n) => {
        const u = seg(ph, 3.6 + n.d, 4.8 + n.d), rx = RX[n.r];
        let X, Y; if (u < 0.5) { const v = ease(u * 2); X = lerp(n.sx, rx - 2, v); Y = lerp(n.sy, 296, v); } else { const v = ease(u * 2 - 1); X = lerp(rx - 2, n.ex, v); Y = lerp(296, n.ey, v); }
        if (ph > 6.9) return;
        dot(x, X, Y, 8, C.na); txt(x, '+', X, Y + 5, { size: 14, w: 700, col: '#fff', align: 'center' });
      });
      // legend
      dot(x, 30, 24, 6, C.ach); txt(x, 'Acetylcholine', 44, 29, { size: 13, w: 600 });
      dot(x, 30, 50, 8, C.na); txt(x, '+', 30, 55, { size: 12, w: 700, col: '#fff', align: 'center' }); txt(x, 'Sodium (Na⁺)', 44, 55, { size: 13, w: 600 });
      rr(x, 26, 68, 8, 16, 2, C.rec); txt(x, 'Receptor gate', 44, 81, { size: 13, w: 600 });
      caption(x, ph < 1 ? '1. The impulse arrives at the nerve ending' : ph < 1.8 ? '2. Little packets of acetylcholine move to the edge' : ph < 3.0 ? '3. Acetylcholine crosses the gap' : ph < 3.6 ? '4. It plugs into the receptors and the gates open' : '5. Sodium rushes in, so the fibre becomes less negative');
    },
    body: '<p class="big">The nerve never actually touches the muscle. There is a tiny gap, so the message is carried across it by a chemical called <strong>acetylcholine</strong>.</p>'
      + '<ol class="steps"><li>The impulse reaches the end of the alpha motor neuron (the <strong>neuromuscular junction</strong>).</li><li>The nerve releases acetylcholine into the gap.</li><li>Acetylcholine crosses the gap and plugs into receptors on the muscle fibre&rsquo;s membrane.</li><li>The receptors are gates. They open.</li><li>Positive <strong>sodium</strong> flows into the fibre.</li></ol>'
      + box('short', 'In short', '<p>Nerve can&rsquo;t touch muscle &rarr; acetylcholine carries the message across &rarr; gates open &rarr; sodium flows in.</p>')
      + chips(['Neuromuscular junction', 'Synaptic cleft', 'Acetylcholine', 'Receptor', 'Sodium (Na⁺)'])
      + say('<p>The alpha motor neuron reaches the muscle fibre at the neuromuscular junction, but there is a gap. The nerve releases acetylcholine, which crosses the gap and binds to receptors on the fibre&rsquo;s membrane. The receptors open and sodium flows into the fibre.</p>'),
    q: { q: 'What carries the message across the gap at the neuromuscular junction?', o: ['Acetylcholine', 'Sodium', 'Calcium'], a: 0, why: 'Acetylcholine is the chemical messenger. Sodium is what flows in once acetylcholine opens the gates. Calcium comes later, inside the fibre.' }
  };
})();

// ---------- 3. the spark ----------
const S3 = (() => {
  const NUDGE = [['Small nudge', -76], ['Medium nudge', -63], ['Big nudge', -50], ['Huge nudge', -35]];
  let nk = 2; const CYC = 3.8, TH = -55;
  const V2Y = (v) => 160 + (40 - v) / 150 * 270, TX = (s) => 110 + s / 3 * 620;
  function volt(s) {
    const L = NUDGE[nk][1];
    if (s < 0.4) return -90;
    if (L < TH) { if (s < 0.7) return lerp(-90, L, ease(seg(s, 0.4, 0.7))); return lerp(L, -90, ease(seg(s, 0.7, 1.5))); }
    if (s < 0.6) return lerp(-90, TH, ease(seg(s, 0.4, 0.6)));
    if (s < 0.75) return lerp(TH, 30, ease(seg(s, 0.6, 0.75)));
    if (s < 1.15) return lerp(30, -98, ease(seg(s, 0.75, 1.15)));
    return lerp(-98, -90, ease(seg(s, 1.15, 1.9)));
  }
  return {
    title: 'The spark',
    controls: () => '<span class="lbl">How hard does the nerve nudge the fibre?</span>' + NUDGE.map((n, i) => '<button type="button" class="btn ghost' + (i === nk ? ' on' : '') + '" data-n="' + i + '">' + n[0] + '</button>').join(''),
    bind(el) { el.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => { nk = +b.dataset.n; el.querySelectorAll('[data-n]').forEach((c) => c.classList.toggle('on', c === b)); restart(); })); },
    draw(x, t) {
      const s = t % CYC, supra = NUDGE[nk][1] >= TH, d = supra && s > 0.62 ? (s - 0.62) * 260 : -1;
      // the fibre
      txt(x, 'Muscle fibre', 60, 46, { size: 14, w: 700, col: '#9f1239' });
      rr(x, 60, 60, 680, 50, 25, C.fibre, '#fca5a5');
      rr(x, 392, 40, 16, 22, 5, '#fde68a', '#d97706'); txt(x, 'nerve', 416, 54, { size: 12, col: '#92400e' });
      if (d >= 0) [400 - d, 400 + d].forEach((px) => { if (px < 70 || px > 730) return; const g = x.createRadialGradient(px, 85, 2, px, 85, 34); g.addColorStop(0, 'rgba(249,115,22,.95)'); g.addColorStop(1, 'rgba(249,115,22,0)'); x.fillStyle = g; x.fillRect(px - 34, 60, 68, 50); });
      for (let i = 0; i < 22; i++) { const px = 85 + i * 30, on = d >= 0 && (Math.abs(px - (400 - d)) < 22 || Math.abs(px - (400 + d)) < 22); txt(x, on ? '+' : '−', px, 92, { size: 18, w: 700, align: 'center', col: on ? '#7c2d12' : 'rgba(30,64,175,.6)' }); }
      // graph
      x.fillStyle = '#fff'; x.fillRect(110, 150, 620, 290);
      [[30, '+30'], [0, '0'], [-50, '−50'], [-100, '−100']].forEach(([v, l]) => { line(x, [[110, V2Y(v)], [730, V2Y(v)]], '#e5e7eb', 1); txt(x, l, 102, V2Y(v) + 4, { size: 11, align: 'right', col: C.muted }); });
      line(x, [[110, V2Y(TH)], [730, V2Y(TH)]], '#f97316', 1.6, [7, 5]); txt(x, 'Threshold', 726, V2Y(TH) - 6, { size: 12, w: 700, align: 'right', col: '#c2410c' });
      line(x, [[110, V2Y(-90)], [730, V2Y(-90)]], '#94a3b8', 1.4, [4, 4]); txt(x, 'Resting (−90 mV)', 726, V2Y(-90) + 16, { size: 12, w: 600, align: 'right', col: C.muted });
      x.save(); x.translate(38, 295); x.rotate(-Math.PI / 2); txt(x, 'Voltage inside the fibre (mV)', 0, 0, { size: 12, w: 600, align: 'center', col: C.muted }); x.restore();
      txt(x, 'Time (really just a few milliseconds)', 420, 458, { size: 12, align: 'center', col: C.muted });
      const pts = []; for (let u = 0; u <= Math.min(s, 3); u += 0.008) pts.push([TX(u), V2Y(volt(u))]);
      if (pts.length > 1) line(x, pts, C.emg, 3);
      if (supra) {
        if (s > 0.7) txt(x, 'Sodium in: depolarisation ↑', TX(0.68) - 8, V2Y(15), { size: 13, w: 700, col: C.na, align: 'right' });
        if (s > 1.0) txt(x, '↓ Potassium out: repolarisation', TX(0.98) + 10, V2Y(-25), { size: 13, w: 700, col: '#0891b2' });
        if (s > 1.3) txt(x, 'Brief dip, then back to rest', TX(1.2), V2Y(-108), { size: 12, w: 600, col: C.muted });
        if (s > 0.75) txt(x, '+30 mV', TX(0.75), V2Y(30) - 8, { size: 12, w: 700, align: 'center' });
      } else if (s > 0.9) txt(x, 'Never reaches threshold, so it just fizzles out', TX(0.95), V2Y(-66), { size: 13, w: 700, col: C.muted });
      caption(x, s < 0.4 ? 'At rest: negative inside' : supra ? (s < 0.62 ? 'Sodium flows in and the voltage creeps up to threshold' : 'Threshold reached: a full action potential fires and ripples both ways') : 'Not enough to reach threshold: no action potential');
    },
    body: '<p class="big">A resting fibre is <strong>negative</strong> inside (about &minus;90 mV). Sodium flowing in makes it less negative. That is <strong>depolarisation</strong>. If it reaches <strong>threshold</strong>, an <strong>action potential</strong> fires: a quick electrical pulse that ripples along the whole fibre.</p>'
      + box('look', 'Try it', '<p>Try each nudge. Small and medium ones fizzle out. Big and huge ones give <strong>exactly the same spike</strong>. That&rsquo;s what <em>all-or-nothing</em> means: it either fires fully or not at all.</p>')
      + box('short', 'In short', '<p>Sodium in &rarr; less negative &rarr; threshold &rarr; full spike &rarr; it ripples along the fibre in both directions.</p>')
      + chips(['Resting (−90 mV)', 'Depolarisation', 'Threshold', 'Action potential', 'All-or-nothing', 'Repolarisation'])
      + stuck('<p><strong>Why does it come back down?</strong> Once the spike peaks, the sodium gates shut and potassium (K⁺) flows <em>out</em>, so the inside goes negative again (repolarisation). It dips just below rest, then settles. The whole thing takes a few milliseconds.</p><p>The pulse also runs down little tunnels into the fibre (T-tubules). That matters in step 5c.</p>')
      + say('<p>At rest the inside of the fibre is negative. Sodium flowing in makes it less negative (depolarisation). If it reaches threshold, an all-or-nothing action potential fires and ripples along the fibre in both directions.</p>'),
    q: { q: 'The nerve gives the fibre a bigger nudge. What happens to the action potential?', o: ['It stays exactly the same size', 'It gets bigger', 'It lasts longer'], a: 0, why: 'It&rsquo;s all-or-nothing. A muscle doesn&rsquo;t work harder by making bigger action potentials. It switches on more motor units and fires them faster (step 6).' }
  };
})();

// ---------- 4. what the sensor hears ----------
const S4 = (() => {
  const C1 = 376, C2 = 424, N = 680, V = 480;
  let many = false, fat = 25, buf = new Float32Array(N), head = 0, simT = 0, acc = 0, units = [], rip = [];
  function setup() {
    const R = rng(many ? 11 : 3); buf = new Float32Array(N); head = 0; simT = 0; acc = 0; rip = [];
    units = many ? Array.from({ length: 10 }, (_, k) => ({ f: k / 9, nmj: R() < 0.5 ? 110 + R() * 150 : 540 + R() * 150, iv: 0.12 + R() * 0.22, amp: 0.5 + R() * 1.0, next: R() * 0.3 })) : [{ f: 0.15, nmj: 200, iv: 1.6, amp: 1, next: 0.2 }];
  }
  setup();
  const geo = () => { const ft = 15 + fat * 0.4, top = 145 + ft; return { ft, top, fy: (f) => top + 12 + f * (262 - top - 20) }; };
  function sig(G) {
    let v = 0; rip.forEach((r) => { const u = units[r.u], d = G.fy(u.f) - 130, sg = 5 + d * 0.2, a = u.amp / (1 + (d / 45) ** 2), x0 = r.x0 + r.dir * V * (simT - r.t0);
      v += -a * Math.exp(-((x0 - C1) ** 2) / (2 * sg * sg)) + a * Math.exp(-((x0 - C2) ** 2) / (2 * sg * sg)); });
    return v;
  }
  return {
    title: 'What the sensor hears',
    reset: setup,
    controls: () => '<button type="button" class="btn ghost' + (many ? '' : ' on') + '" data-m="0">One motor unit</button><button type="button" class="btn ghost' + (many ? ' on' : '') + '" data-m="1">Lots of motor units</button><span class="grow"></span><label class="lbl" for="fat">Skin and fat</label><input type="range" id="fat" min="0" max="100" value="' + fat + '"><output id="fatOut">' + (fat < 34 ? 'thin' : fat < 67 ? 'medium' : 'thick') + '</output>',
    bind(el) {
      el.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { many = b.dataset.m === '1'; el.querySelectorAll('[data-m]').forEach((c) => c.classList.toggle('on', c === b)); setup(); }));
      const f = el.querySelector('#fat'); f.oninput = () => { fat = +f.value; el.querySelector('#fatOut').textContent = fat < 34 ? 'thin' : fat < 67 ? 'medium' : 'thick'; };
    },
    tick(dt) {
      const FS = many ? 110 : 240; acc += dt * FS; const G = geo();
      while (acc >= 1) {
        acc -= 1; simT += 1 / FS;
        units.forEach((u, k) => { if (simT >= u.next) { rip.push({ u: k, x0: u.nmj, t0: simT, dir: 1 }, { u: k, x0: u.nmj, t0: simT, dir: -1 }); u.next += u.iv * (0.85 + Math.random() * 0.3); } });
        rip = rip.filter((r) => { const p = r.x0 + r.dir * V * (simT - r.t0); return p > 40 && p < 760; });
        buf[head] = sig(G); head = (head + 1) % N;
      }
    },
    draw(x) {
      const G = geo();
      // layers
      x.fillStyle = '#fcd9c4'; x.fillRect(40, 130, 720, 15); x.fillStyle = '#fef3c7'; x.fillRect(40, 145, 720, G.ft); x.fillStyle = '#fee2e2'; x.fillRect(40, G.top, 720, 270 - G.top);
      txt(x, 'Skin', 46, 142, { size: 11, w: 700, col: '#9a3412' });
      if (G.ft > 18) txt(x, 'Fat', 46, 145 + G.ft / 2 + 4, { size: 11, w: 700, col: '#92400e' });
      txt(x, 'Muscle', 46, 266, { size: 11, w: 700, col: '#9f1239' });
      units.forEach((u) => { const y = G.fy(u.f), h = many ? 6 : 12; rr(x, 70, y - h / 2, 660, h, h / 2, '#fca5a5', null); rr(x, u.nmj - 4, y - h / 2 - 5, 8, 5, 2, '#f59e0b'); });
      rip.forEach((r) => { const u = units[r.u], y = G.fy(u.f), p = r.x0 + r.dir * V * (simT - r.t0); const gr = many ? 11 : 20, g = x.createRadialGradient(p, y, 1, p, y, gr); g.addColorStop(0, 'rgba(249,115,22,.95)'); g.addColorStop(1, 'rgba(249,115,22,0)'); x.fillStyle = g; x.fillRect(p - gr, y - gr, 2 * gr, 2 * gr); });
      // sensor
      rr(x, 330, 56, 140, 62, 10, C.ink); txt(x, 'EMG sensor', 400, 92, { size: 14, w: 700, col: '#fff', align: 'center' });
      [[C1, '1'], [C2, '2']].forEach(([cx, l]) => { rr(x, cx - 5, 118, 10, 12, 2, '#cbd5e1', '#64748b', 1); txt(x, l, cx, 50, { size: 13, w: 700, align: 'center', col: C.muted }); });
      txt(x, 'contacts about 1 cm apart', 480, 112, { size: 12, col: C.muted });
      // trace
      const y0 = 380, sc = many ? 45 : 130;
      txt(x, 'What the sensor records: contact 1 minus contact 2', 60, 300, { size: 13, w: 700, col: C.emg });
      line(x, [[60, y0], [740, y0]], '#e5e7eb', 1);
      x.beginPath(); for (let i = 0; i < N; i++) { const v = buf[(head + i) % N], X = 60 + i, Y = y0 - clamp(v * sc, -78, 78); i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.strokeStyle = C.emg; x.lineWidth = 1.6; x.stroke();
      caption(x, many ? 'Lots of motor units at different times: their spikes overlap into the raw EMG' : 'Each time the pulse passes contact 1 then contact 2, you get a spike');
    },
    body: '<p class="big">As the pulse ripples along a fibre, it makes a tiny electrical change that spreads out to the skin. The sensor has two contacts and records the <strong>difference</strong> between them.</p>'
      + '<ol class="steps"><li>The pulse passes under contact 1, then contact 2.</li><li>The difference between them swings one way, then the other: a spike.</li><li>All the fibres in a motor unit fire together, so their spikes add up.</li><li>Lots of motor units fire at different times, so their spikes overlap. That messy overlap is the <strong>raw EMG</strong>.</li></ol>'
      + box('look', 'Try it', '<p>Watch one motor unit first, then switch to lots. Now make the skin and fat thicker. The signal shrinks, which is why raw µV can&rsquo;t be compared between people. We fix that by normalising to an MVIC (Part 3).</p>')
      + box('short', 'In short', '<p>The sensor listens to the pulses passing underneath it. Many overlapping pulses make the raw signal.</p>')
      + chips(['Two contacts (bipolar)', 'Motor unit action potential', 'Interference pattern', 'Raw EMG'])
      + stuck('<p>Anything both contacts hear equally (e.g. mains hum or the heartbeat) cancels out when one is subtracted from the other. That only works if the contacts sit <em>along</em> the fibres, which is why SENIAM says to line the sensor&rsquo;s arrow up with the muscle.</p>')
      + say('<p>The pulse travelling along the fibre makes a small electrical change that reaches the skin. The sensor records the difference between its two contacts as the pulse passes, giving a spike. Lots of motor units firing at different times overlap to make the raw EMG.</p>'),
    q: { q: 'Why can&rsquo;t you compare raw µV between two people?', o: ['Skin and fat weaken the signal by different amounts', 'Their muscles use different chemicals', 'The sensor only works on some people'], a: 0, why: 'The same muscle effort gives a smaller signal through more skin and fat, or with the sensor in a slightly different place. Normalising to each person&rsquo;s MVIC fixes that.' }
  };
})();

// ---------- 5. inside the muscle: from whole muscle to filaments ----------
const SIN = (() => {
  const LV = [
    ['Whole muscle', 'about 10 to 50 cm long', 'Wrapped in epimysium'],
    ['Fascicle', 'about 1 mm across', 'A bundle of fibres, wrapped in perimysium'],
    ['Muscle fibre', 'about 50 to 100 µm across', 'One long cell, wrapped in endomysium'],
    ['Myofibril', 'about 1 to 2 µm across', 'Sarcomeres joined end to end'],
    ['Sarcomere', 'about 2.5 µm long at rest', 'Z disc to Z disc: the unit that contracts'],
    ['Filaments', 'actin about 7 nm, myosin about 15 nm across', 'Thin actin and thick myosin']
  ];
  const SH = ['10 to 50 cm long', 'about 1 mm across', '50 to 100 µm across', '1 to 2 µm across', 'about 2.5 µm at rest', 'actin 7 nm, myosin 15 nm'];
  let lv = 0, auto = true; const DWELL = 5.5;
  const ladder = (x, cur) => {
    txt(x, 'Zoom level', 22, 30, { size: 12, w: 700, col: C.muted });
    LV.forEach(([n], i) => { const y = 42 + i * 66, on = i === cur; rr(x, 16, y, 150, 54, 10, on ? '#0f172a' : '#fff', on ? '#0f172a' : '#cbd5e1', 1.5); txt(x, (i + 1) + '. ' + n, 26, y + 24, { size: 13, w: 700, col: on ? '#fff' : C.ink }); txt(x, SH[i], 26, y + 42, { size: 10.5, col: on ? '#cbd5e1' : C.muted }); if (i < 5) arrow(x, [91, y + 56], [91, y + 64], '#94a3b8', 1.5); });
  };
  function L0(x) {
    rr(x, 196, 190, 26, 140, 8, '#e7e5e4', '#a8a29e'); rr(x, 756, 190, 26, 140, 8, '#e7e5e4', '#a8a29e');
    line(x, [[222, 260], [300, 260]], '#e2e8f0', 26); line(x, [[640, 260], [756, 260]], '#e2e8f0', 26);
    x.beginPath(); x.ellipse(470, 260, 182, 92, 0, 0, 7); x.fillStyle = '#f87171'; x.fill(); x.strokeStyle = '#7f1d1d'; x.lineWidth = 5; x.stroke();
    for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(300, 260 + i * 12); x.quadraticCurveTo(470, 260 + i * 27, 640, 260 + i * 12); x.strokeStyle = 'rgba(127,29,29,.35)'; x.lineWidth = 2; x.stroke(); }
    x.beginPath(); x.ellipse(580, 260, 46, 80, 0, 0, 7); x.fillStyle = '#fee2e2'; x.fill(); x.strokeStyle = '#7f1d1d'; x.lineWidth = 3; x.stroke();
    [[-20, -50], [12, -52], [-26, -18], [6, -20], [28, -10], [-22, 16], [8, 14], [-14, 46], [16, 44], [30, 20]].forEach(([a, b]) => { dot(x, 580 + a, 260 + b, 12, '#f87171'); x.strokeStyle = '#991b1b'; x.lineWidth = 1.5; x.stroke(); });
    tag(x, 'Tendon', 214, 222, '#475569'); tag(x, 'Bone', 769, 176, '#57534e', 'center');
    tag(x, 'Epimysium (outer wrap)', 330, 150, '#7f1d1d'); line(x, [[400, 155], [420, 172]], '#7f1d1d', 1.5);
    tag(x, 'Fascicles (cut across)', 640, 372, '#991b1b'); line(x, [[660, 352], [610, 316]], '#991b1b', 1.5);
    txt(x, 'Muscle belly', 430, 266, { size: 15, w: 800, col: '#fff', align: 'center' });
  }
  function L1(x) {
    rr(x, 210, 176, 420, 168, 84, '#fee2e2', '#7f1d1d', 4);
    for (let i = 0; i < 6; i++) rr(x, 240, 192 + i * 24, 390, 18, 9, '#f87171', '#b91c1c', 1.2);
    x.beginPath(); x.ellipse(630, 260, 44, 84, 0, 0, 7); x.fillStyle = '#fee2e2'; x.fill(); x.strokeStyle = '#7f1d1d'; x.lineWidth = 4; x.stroke();
    [[-18, -56], [10, -60], [-24, -26], [4, -30], [26, -24], [-22, 4], [6, 0], [28, 6], [-18, 34], [8, 32], [-4, 62], [20, 58]].forEach(([a, b]) => { dot(x, 630 + a, 260 + b, 10, '#f87171'); x.strokeStyle = '#b91c1c'; x.lineWidth = 1.5; x.stroke(); });
    [[-8, -42], [16, -12], [-8, 18], [18, 44], [-28, -8]].forEach(([a, b]) => dot(x, 630 + a, 260 + b, 3, '#dc2626'));
    tag(x, 'Perimysium wraps the fascicle', 220, 150, '#7f1d1d'); tag(x, 'Muscle fibres (cells)', 260, 390, '#b91c1c'); line(x, [[330, 372], [330, 336]], '#b91c1c', 1.5);
    tag(x, 'Endomysium wraps each fibre', 690, 150, '#b91c1c', 'right'); line(x, [[640, 156], [636, 196]], '#b91c1c', 1.5);
    tag(x, 'Capillaries', 760, 390, '#dc2626', 'right'); line(x, [[700, 372], [648, 306]], '#dc2626', 1.5);
  }
  function L2(x, t) {
    x.save(); x.beginPath(); x.roundRect(210, 190, 470, 140, 70); x.fillStyle = '#fca5a5'; x.fill(); x.clip();
    for (let X = 220; X < 690; X += 16) { x.fillStyle = 'rgba(153,27,27,.32)'; x.fillRect(X, 190, 9, 140); }
    x.restore(); x.beginPath(); x.roundRect(210, 190, 470, 140, 70); x.strokeStyle = '#7f1d1d'; x.lineWidth = 4; x.stroke();
    [280, 400, 520, 620].forEach((X, i) => { x.beginPath(); x.ellipse(X, i % 2 ? 330 : 190, 13, 6, 0, 0, 7); x.fillStyle = '#6d28d9'; x.fill(); });
    x.beginPath(); x.ellipse(680, 260, 40, 70, 0, 0, 7); x.fillStyle = '#fee2e2'; x.fill(); x.strokeStyle = '#7f1d1d'; x.lineWidth = 4; x.stroke();
    for (let a = -2; a <= 2; a++) for (let b = -4; b <= 4; b++) { if ((a / 2.4) ** 2 + (b / 4.6) ** 2 > 1) continue; dot(x, 680 + a * 13, 260 + b * 13, 5, '#ef4444'); }
    x.strokeStyle = 'rgba(124,58,237,.55)'; x.lineWidth = 1.2; for (let a = -2; a <= 2; a++) { x.beginPath(); x.moveTo(680 + a * 13 + 6, 205); x.lineTo(680 + a * 13 + 6, 315); x.stroke(); }
    tag(x, 'Sarcolemma (cell membrane)', 220, 158, '#7f1d1d'); tag(x, 'Many nuclei, at the edge', 250, 382, '#6d28d9'); line(x, [[300, 364], [282, 334]], '#6d28d9', 1.5);
    tag(x, 'Striations: dark A bands, light I bands', 440, 420, '#991b1b', 'center'); line(x, [[440, 402], [440, 334]], '#991b1b', 1.5);
    tag(x, 'Myofibrils', 784, 170, '#b91c1c', 'right'); line(x, [[732, 176], [690, 214]], '#b91c1c', 1.5);
    tag(x, 'Sarcoplasmic reticulum', 784, 366, '#7c3aed', 'right'); line(x, [[720, 346], [700, 300]], '#7c3aed', 1.5);
  }
  function L3(x) {
    const y = 236, w = 120;
    x.save(); x.beginPath(); x.roundRect(196, y, 590, 64, 32); x.clip();
    for (let k = -1; k < 6; k++) { const X = 196 + k * w + 10; x.fillStyle = '#fee2e2'; x.fillRect(X, y, w, 64); x.fillStyle = '#f87171'; x.fillRect(X + 28, y, 64, 64); x.fillStyle = '#fca5a5'; x.fillRect(X + 52, y, 16, 64); line(x, [[X + 60, y], [X + 60, y + 64]], '#7f1d1d', 1.5); line(x, [[X, y], [X, y + 64]], '#0f172a', 3.5); }
    x.restore(); x.beginPath(); x.roundRect(196, y, 590, 64, 32); x.strokeStyle = '#7f1d1d'; x.lineWidth = 2; x.stroke();
    const X0 = 196 + 2 * w + 10;
    bracket(x, X0, X0 + w, y - 26, '#0f172a', 'One sarcomere (Z disc to Z disc)');
    bracket(x, X0 + 28, X0 + 92, y + 90, '#b91c1c', 'A band (dark)', true); bracket(x, X0 + 92, X0 + w + 28, y + 128, '#64748b', 'I band (light)', true);
    tag(x, 'Z disc', X0 - 20, 150, '#0f172a', 'right'); line(x, [[X0 - 40, 156], [X0, y]], '#0f172a', 1.5);
    tag(x, 'H zone and M line', X0 + 150, 150, '#7f1d1d'); line(x, [[X0 + 170, 156], [X0 + 62, y]], '#7f1d1d', 1.5);
  }
  function L4(x) { const g = sarc(x, 490, 170, 2.5, 218, { g: 30, bands: true, titin: true }); bracket(x, g.zl, g.zr, 150, '#0f172a', 'Sarcomere, about 2.5 µm'); tag(x, 'Z disc', g.zl, 420, '#0f172a', 'center'); tag(x, 'M line', 490, 420, '#334155', 'center'); tag(x, 'Z disc', g.zr, 420, '#0f172a', 'center'); txt(x, 'Actin (thin)', g.zl + 6, 172, { size: 12, w: 700, col: COLS.actin }); txt(x, 'Myosin (thick)', g.kR - 4, g.bot + 22, { size: 12, w: 700, col: COLS.myo, align: 'right' }); txt(x, 'Titin (spring)', g.zr - 6, 258, { size: 12, w: 700, col: COLS.titin, align: 'right' }); }
  function L5(x, t) {
    // thin filament: two twisted strands of actin beads, tropomyosin, troponin
    for (let i = 0; i < 22; i++) { const X = 210 + i * 26; dot(x, X, 168 + 6 * Math.sin(i * 0.55), 11, '#fca5a5'); dot(x, X + 13, 186 - 6 * Math.sin(i * 0.55), 11, '#f87171'); }
    smooth(x, Array.from({ length: 24 }, (_, i) => [204 + i * 25, 177 + 9 * Math.sin(i * 0.55 + 1)])); x.strokeStyle = '#1e293b'; x.lineWidth = 4; x.stroke();
    [300, 456, 612].forEach((X) => rr(x, X - 9, 160, 18, 30, 6, '#facc15', '#a16207', 1.5));
    // thick filament
    line(x, [[210, 330], [770, 330]], COLS.myo, 14);
    for (let X = 230; X < 740; X += 44) { line(x, [[X, 324], [X + 16, 288]], '#64748b', 4); x.beginPath(); x.ellipse(X + 22, 276, 13, 9, -0.6, 0, 7); x.fillStyle = '#0f766e'; x.fill(); line(x, [[X + 10, 336], [X + 26, 372]], '#64748b', 4); x.beginPath(); x.ellipse(X + 32, 384, 13, 9, 0.6, 0, 7); x.fillStyle = '#0f766e'; x.fill(); }
    tag(x, 'Actin (thin filament)', 200, 120, '#dc2626'); tag(x, 'Tropomyosin covers the binding sites', 470, 120, '#1e293b');
    tag(x, 'Troponin (binds calcium)', 784, 226, '#a16207', 'right'); line(x, [[640, 214], [616, 194]], '#a16207', 1.5);
    tag(x, 'Myosin heads (cross-bridges)', 200, 250, '#0f766e'); tag(x, 'Myosin (thick filament): tails bundled together', 200, 430, '#475569');
  }
  return {
    title: 'Inside the muscle',
    controls: () => '<span class="lbl">Zoom to:</span>' + pickBtns('lv', LV.map((l, i) => [i, l[0]]), auto ? -1 : lv) + '<button type="button" class="btn ghost' + (auto ? ' on' : '') + '" id="zauto">Auto zoom</button>',
    bind(el) { bindPick(el, 'lv', (v) => { lv = +v; auto = false; el.querySelector('#zauto').classList.remove('on'); }); el.querySelector('#zauto').onclick = (e) => { auto = true; restart(); syncPick(el, 'lv', -1); e.target.classList.add('on'); }; },
    click(X, Y) { if (X < 170 && Y > 40) { const i = Math.floor((Y - 42) / 66); if (i >= 0 && i < 6) { lv = i; auto = false; syncPick($('ctrls'), 'lv', i); const z = $('ctrls').querySelector('#zauto'); if (z) z.classList.remove('on'); } } },
    draw(x, t) {
      const k = auto ? Math.floor(t / DWELL) % 6 : lv; ladder(x, k);
      txt(x, LV[k][0], 196, 34, { size: 20, w: 800 }); txt(x, LV[k][2] + ' · ' + LV[k][1], 196, 58, { size: 13, col: C.muted });
      [L0, L1, L2, L3, L4, L5][k](x, t);
      caption(x, ['A whole muscle is made of bundles called fascicles', 'Each fascicle is a bundle of muscle fibres', 'Each fibre is one long cell packed with myofibrils', 'Each myofibril is a chain of sarcomeres', 'Each sarcomere has overlapping thin and thick filaments', 'Myosin heads pull on actin: this is where force is made'][k]);
    },
    body: learn(['Order the structures of skeletal muscle from the whole muscle to the filaments', 'Name the connective tissue that wraps each level', 'Describe what a myofibril and a sarcomere are'])
      + '<p class="big">A muscle is built like a rope: bundles inside bundles. Force is made right at the bottom, where myosin pulls on actin inside millions of <strong>sarcomeres</strong>.</p>'
      + box('short', 'Section 5, from electrical signal to contraction', '<p>Section 5 follows the signal from the muscle membrane all the way to force, in six parts.</p><ol class="steps"><li><strong>5a</strong> Inside the muscle (whole muscle down to filaments)</li><li><strong>5b</strong> The sarcomere (bands, discs and sliding filaments)</li><li><strong>5c</strong> Pulse to pull (excitation&ndash;contraction coupling)</li><li><strong>5d</strong> The cross-bridge cycle</li><li><strong>5e</strong> Titin, the third filament</li><li><strong>5f</strong> Length and force</li></ol>')
      + vid([V.anat, V.terms])
      + box('look', 'Try it', '<p>Let it auto zoom, or click a level on the left of the diagram. Before each click, ask: what is this level made of?</p>')
      + '<table class="sum txt"><tr><th>Level</th><th>Wrapped in</th><th>Made of</th></tr><tr><td>Whole muscle</td><td>Epimysium</td><td>Fascicles</td></tr><tr><td>Fascicle</td><td>Perimysium</td><td>Muscle fibres</td></tr><tr><td>Muscle fibre (one cell)</td><td>Endomysium, over the sarcolemma</td><td>Myofibrils</td></tr><tr><td>Myofibril</td><td>&nbsp;</td><td>Sarcomeres, end to end</td></tr><tr><td>Sarcomere</td><td>&nbsp;</td><td>Actin and myosin filaments, held by titin</td></tr></table>'
      + keypts(['Muscle &rarr; fascicle &rarr; muscle fibre &rarr; myofibril &rarr; sarcomere &rarr; filaments.', '<strong>Epi</strong>mysium wraps the muscle, <strong>peri</strong>mysium wraps each fascicle, <strong>endo</strong>mysium wraps each fibre. They join to form the tendon.', 'A muscle fibre is one cell with <strong>many nuclei</strong>. Its membrane is the <strong>sarcolemma</strong>.', 'The dark and light stripes (striations) come from the bands of the sarcomeres lining up across the fibre.'])
      + askRoom('Why is skeletal muscle called striated?', 'The sarcomeres in neighbouring myofibrils line up, so their dark A bands and light I bands make stripes across the whole fibre.')
      + oops('Mixing up a muscle fibre and a myofibril. A muscle fibre is a whole cell. A myofibril is one of the thousands of contractile threads inside it.')
      + stuck('<p><strong>Rope analogy.</strong> The whole rope (muscle) is made of thinner ropes (fascicles), each made of strands (fibres), each made of fine threads (myofibrils). Wrapping each level in connective tissue lets force pass from every sarcomere to the tendon, both along the fibre and sideways through the wrappings.</p><p>Smooth muscle (gut, blood vessels) and cardiac muscle (heart) are not built like this. Only skeletal and cardiac muscle are striated, and only skeletal muscle is under voluntary control.</p>')
      + chips(['Epimysium', 'Perimysium', 'Endomysium', 'Fascicle', 'Muscle fibre', 'Sarcolemma', 'Myofibril', 'Sarcomere'])
      + say('<p>A muscle is wrapped in epimysium and made of fascicles. Each fascicle is wrapped in perimysium and made of muscle fibres. Each fibre is one cell, wrapped in endomysium, packed with myofibrils. Each myofibril is a chain of sarcomeres, made of overlapping actin and myosin filaments.</p>'),
    q: { q: 'Which is the correct order, largest to smallest?', o: ['Fascicle, muscle fibre, myofibril, sarcomere', 'Muscle fibre, fascicle, sarcomere, myofibril', 'Myofibril, fascicle, muscle fibre, sarcomere'], a: 0, why: 'A fascicle is a bundle of muscle fibres. Each fibre holds myofibrils, and each myofibril is a chain of sarcomeres.' }
  };
})();

// ---------- 6. the sarcomere: bands and discs ----------
const SSARC = (() => {
  let sl = 2.5, target = 2.5, auto = true, titin = false; const SC = 190;
  const REG = [['Sarcomere (Z disc to Z disc)', 0, 'The Z discs are pulled closer together.'], ['A band (length of the thick filaments)', 1, 'Thick filaments do not change length, so the A band stays the same.'], ['I band (thin filaments only)', 0, 'More of each thin filament slides into the A band, so the I band shortens.'], ['H zone (thick filaments only)', 0, 'The thin filaments slide towards the M line, so the H zone shortens and can disappear.']];
  const OPT = ['Shorter', 'Same', 'Longer'];
  function pre(el) {
    const ch = JSON.parse(el.dataset.ch || '[]'), done = el.dataset.done === '1';
    el.innerHTML = '<div class="prehead"><span class="tag">Part A</span><h3>Predict what happens to each region when a sarcomere contracts</h3></div>'
      + '<table class="pred">' + REG.map((r, i) => '<tr><td>' + r[0] + '</td><td>' + OPT.map((o, k) => '<button type="button" class="schip' + (ch[i] === k ? ' sel' : '') + (done && ch[i] === k ? (k === r[1] ? ' okp' : ' nop') : '') + '" data-r="' + i + '" data-k="' + k + '">' + o + '</button>').join(' ') + (done ? '<div class="small">' + (ch[i] === r[1] ? '&#10003; ' : '&#10007; ') + r[2] + '</div>' : '') + '</td></tr>').join('') + '</table>'
      + '<div class="srow"><button type="button" class="btn" id="pcheck">Check my predictions</button><button type="button" class="btn ghost" id="preset">Reset</button><span class="grow"></span><span class="small muted">Hint: the filaments never change length. They slide.</span></div>'
      + (done ? '<p class="snote"><strong>' + REG.filter((r, i) => ch[i] === r[1]).length + ' of 4 right.</strong> Now press <strong>Contract</strong> below and watch each bracket.</p>' : '');
    el.querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => { ch[+b.dataset.r] = +b.dataset.k; el.dataset.ch = JSON.stringify(ch); el.dataset.done = ''; pre(el); }));
    el.querySelector('#pcheck').onclick = () => { el.dataset.done = '1'; pre(el); };
    el.querySelector('#preset').onclick = () => { el.dataset.ch = '[]'; el.dataset.done = ''; pre(el); };
  }
  return {
    title: 'The sarcomere', pre,
    reset() { if (auto) sl = 2.5; },
    controls: () => '<label class="lbl" for="sl">Sarcomere length</label><input type="range" id="sl" min="1.8" max="3.4" step="0.01" value="' + sl.toFixed(2) + '"><output id="slo">' + sl.toFixed(2) + ' µm</output>' + pickBtns('go', [['2.05', 'Contract'], ['2.5', 'Rest'], ['3.1', 'Stretch'], ['auto', 'Play']], auto ? 'auto' : '') + '<button type="button" class="btn ghost' + (titin ? ' on' : '') + '" id="tit">Show titin</button>',
    bind(el) {
      const r = el.querySelector('#sl'); r.oninput = () => { auto = false; sl = target = +r.value; syncPick(el, 'go', ''); };
      bindPick(el, 'go', (v) => { if (v === 'auto') { auto = true; restart(); } else { auto = false; target = +v; } });
      el.querySelector('#tit').onclick = (e) => { titin = !titin; e.target.classList.toggle('on', titin); };
    },
    tick(dt) { if (auto) return; sl += (target - sl) * Math.min(1, dt * 2.2); const r = $('ctrls').querySelector('#sl'), o = $('ctrls').querySelector('#slo'); if (r && document.activeElement !== r) r.value = sl.toFixed(2); if (o) o.textContent = sl.toFixed(2) + ' µm'; },
    draw(x, t) {
      if (auto) { sl = 2.3 + 0.25 * Math.cos(t * 2 * Math.PI / 7); const o = $('ctrls').querySelector('#slo'), r = $('ctrls').querySelector('#sl'); if (o) o.textContent = sl.toFixed(2) + ' µm'; if (r) r.value = sl.toFixed(2); }
      const g = sarc(x, 400, 180, sl, SC, { g: 34, bands: true, titin });
      const A = THICK, I = Math.max(0, sl - THICK), H = clamp(sl - 2 * THIN, 0, THICK);
      bracket(x, g.zl, g.zr, 66, '#0f172a', 'Sarcomere ' + sl.toFixed(2) + ' µm');
      bracket(x, g.kL, g.kR, 104, '#b91c1c', 'A band ' + A.toFixed(2) + ' µm');
      if (H > 0.02) bracket(x, g.tL, g.tR, 142, '#0f766e', 'H zone ' + H.toFixed(2)); else txt(x, 'H zone gone', 400, 136, { size: 12, w: 700, align: 'center', col: '#0f766e' });
      if (I > 0.02) { bracket(x, g.zl, g.kL, 142, '#64748b', ''); bracket(x, g.kR, g.zr, 142, '#64748b', ''); txt(x, 'I band ' + I.toFixed(2) + ' µm (half each end)', g.zl, 168, { size: 12, w: 700, col: '#64748b' }); }
      txt(x, 'Z disc', g.zl, g.bot + 20, { size: 12, w: 700, align: 'center' }); txt(x, 'M line', 400, g.bot + 20, { size: 12, w: 700, align: 'center', col: '#334155' }); txt(x, 'Z disc', g.zr, g.bot + 20, { size: 12, w: 700, align: 'center' });
      txt(x, 'Actin', g.zr - 8, g.thinY[0] - 8, { size: 12, w: 700, col: COLS.actin, align: 'right' }); txt(x, 'Myosin', g.kR - 4, g.thickY[1] + 30, { size: 12, w: 700, col: COLS.myo, align: 'right' });
      if (titin) txt(x, 'Titin', g.zr - 8, g.thickY[0] + 30, { size: 12, w: 700, col: COLS.titin, align: 'right' });
      caption(x, sl < 2.0 ? 'Fully contracted: thin filaments meet in the middle, H zone gone' : sl < 2.45 ? 'Contracting: Z discs closer, I band and H zone shorter, A band the same' : sl < 2.7 ? 'At rest: some overlap between thin and thick filaments' : 'Stretched: less overlap, longer I band and H zone, A band the same');
    },
    body: learn(['Label a sarcomere: Z disc, M line, A band, I band, H zone', 'Explain which regions change length during contraction and why', 'Explain the sliding filament theory'])
      + '<p class="big">A sarcomere runs from one <strong>Z disc</strong> to the next. Thin <strong>actin</strong> filaments are anchored to the Z discs. Thick <strong>myosin</strong> filaments sit in the middle, held at the <strong>M line</strong>. When the muscle contracts, the filaments <strong>slide</strong> past each other. Neither filament gets shorter.</p>'
      + vid([V.sft, V.anat])
      + box('look', 'Try it', '<p>Make your predictions in Part A first. Then press <strong>Contract</strong>, <strong>Rest</strong> and <strong>Stretch</strong>, or drag the slider, and watch which brackets change.</p>')
      + '<table class="sum txt"><tr><th>Region</th><th>What it is</th><th>When it contracts</th></tr><tr><td>Z disc</td><td>Anchors the thin filaments (with &alpha;-actinin) and titin; the ends of the sarcomere</td><td>Pulled closer together</td></tr><tr><td>A band</td><td>The whole length of the thick filaments (dark band)</td><td>Stays the same</td></tr><tr><td>I band</td><td>Thin filaments only, either side of a Z disc (light band)</td><td>Shortens</td></tr><tr><td>H zone</td><td>Thick filaments only, in the middle of the A band</td><td>Shortens, can disappear</td></tr><tr><td>M line</td><td>Holds the thick filaments in the middle</td><td>Stays in the middle</td></tr></table>'
      + keypts(['<strong>Sliding filament theory</strong> (Huxley and Niedergerke, 1954; Huxley and Hanson, 1954): actin slides over myosin towards the M line. The filaments do not shorten.', 'The <strong>A band stays the same</strong> because it is the length of the thick filaments.', 'The <strong>I band and H zone shorten</strong> because there is more overlap.', 'Millions of sarcomeres in series shortening at once shorten the whole muscle.'])
      + askRoom('If the filaments do not shorten, how does the whole muscle get shorter?', 'Each sarcomere gets shorter because actin slides further over myosin, pulling the Z discs together. Thousands of sarcomeres in a row each shortening a little add up to a large change in muscle length.')
      + oops('Saying the A band shortens. The A band is the length of the thick filaments, and they never change length.')
      + stuck('<p><strong>Memory hooks.</strong> A band = dArk = length of the thick filament (stays the same). I band = lIght = thIn filaments only. H zone = only the thick filaments (think &ldquo;Heavy&rdquo;).</p><p>These lengths use frog muscle values from classic experiments (thick filaments about 1.6 µm, thin filaments about 1 µm). Human sarcomeres are a little longer.</p>')
      + chips(['Sliding filament theory', 'Z disc', 'M line', 'A band', 'I band', 'H zone', 'Actin', 'Myosin'])
      + say('<p>A sarcomere runs from Z disc to Z disc. Actin is anchored to the Z discs and myosin sits in the middle. In contraction, myosin pulls actin towards the M line, so the Z discs move closer. The I band and H zone shorten, but the A band stays the same because the thick filaments do not change length.</p>'),
    q: { q: 'During contraction, which region of the sarcomere stays the same length?', o: ['The A band', 'The I band', 'The H zone'], a: 0, why: 'The A band is the length of the thick (myosin) filaments, which never change length. The I band and H zone shorten as the filaments overlap more.' }
  };
})();

// ---------- 7. pulse to pull ----------
const S5 = (() => {
  const R = rng(5), CYC = 9.2, AY = [262, 342, 422], MY = [302, 382];
  const ca = Array.from({ length: 26 }, (_, i) => ({ sx: i < 13 ? 305 + R() * 75 : 420 + R() * 75, sy: 100 + R() * 45, ex: 160 + R() * 480, ey: 250 + R() * 185 }));
  return {
    title: 'Pulse to pull',
    controls: () => '<span class="lbl">Watch the electrical pulse turn into force.</span>',
    draw(x, t) {
      const ph = t % CYC, rel = ease(seg(ph, 1.2, 2.4)) * (1 - ease(seg(ph, 6.0, 7.4))), trop = ease(seg(ph, 2.4, 3.1)) * (1 - ease(seg(ph, 6.2, 6.9)));
      const sh = ease(seg(ph, 3.2, 6.0)) * (1 - ease(seg(ph, 7.4, 8.8))), cyc = ph > 3.1 && ph < 6.2, xL = 150 + 60 * sh, xR = 650 - 60 * sh;
      // membrane, T-tubule and calcium store
      x.fillStyle = '#fca5a5'; x.fillRect(40, 44, 720, 12); txt(x, 'Muscle fibre membrane', 46, 36, { size: 12, w: 600, col: '#9f1239' });
      x.fillStyle = '#fca5a5'; x.fillRect(392, 56, 16, 104);
      rr(x, 300, 92, 86, 60, 14, '#f3e8ff', C.ca); rr(x, 414, 92, 86, 60, 14, '#f3e8ff', C.ca);
      txt(x, 'T-tubule', 416, 76, { size: 12, w: 700, col: '#9f1239' });
      txt(x, 'Calcium store', 600, 110, { size: 13, w: 700, col: C.ca }); txt(x, '(sarcoplasmic reticulum)', 600, 127, { size: 12, col: C.ca });
      if (ph < 1.2) pulse(x, along([[60, 50], [400, 50], [400, 150]], ease(ph / 1.2)));
      line(x, [[40, 185], [760, 185]], '#cbd5e1', 1, [5, 5]); txt(x, 'Zoomed in: one sarcomere', 46, 205, { size: 12, w: 700, col: C.muted });
      // sarcomere
      [xL, xR].forEach((zx) => rr(x, zx - 4, 236, 8, 210, 3, C.ink));
      txt(x, 'Z disc', xL, 230, { size: 11, w: 700, align: 'center', col: C.muted }); txt(x, 'Z disc', xR, 230, { size: 11, w: 700, align: 'center', col: C.muted });
      AY.forEach((y) => {
        [[xL, xL + 220], [xR - 220, xR]].forEach(([a, b]) => {
          line(x, [[a, y], [b, y]], '#ef4444', 5);
          if (trop > 0.05) for (let s = a + 12; s < b; s += 18) dot(x, s, y, 2.6, 'rgba(250,204,21,' + trop + ')');
          line(x, [[a, y - 4 * trop], [b, y - 4 * trop]], trop > 0.5 ? '#0f172a' : '#1f2937', 2);
        });
      });
      MY.forEach((y) => {
        line(x, [[275, y], [525, y]], '#475569', 11);
        for (let hx = 288; hx <= 512; hx += 22) {
          if (Math.abs(hx - 400) < 16) continue;
          const dir = hx < 400 ? -1 : 1, i = Math.round(hx / 22), p = ((ph * 2.2 + i * 0.37) % 1);
          [-1, 1].forEach((side) => {
            const by = y + side * 6, ty = y + side * 34;
            let tx, tyy; if (cyc && p < 0.55) { const sw = p / 0.55; tx = hx + dir * lerp(10, -8, sw); tyy = ty; } else if (cyc) { tx = hx + dir * lerp(-8, 10, (p - 0.55) / 0.45); tyy = y + side * 22; } else { tx = hx + dir * 8; tyy = y + side * 20; }
            line(x, [[hx, by], [tx, tyy]], '#64748b', 3); dot(x, tx, tyy, 3.5, '#64748b');
          });
        }
      });
      txt(x, 'Actin (thin)', 745, AY[0] - 10, { size: 12, w: 700, align: 'right', col: '#dc2626' });
      txt(x, 'Myosin (thick)', 400, MY[1] + 54, { size: 12, w: 700, align: 'center', col: '#475569' });
      if (sh > 0.15) { txt(x, '→', xL - 22, 452, { size: 20, w: 700, align: 'center', col: C.ink }); txt(x, '←', xR + 22, 452, { size: 20, w: 700, align: 'center', col: C.ink }); }
      // calcium
      ca.forEach((c) => { if (rel <= 0.02) return; const X = lerp(c.sx, c.ex, rel), Y = lerp(c.sy, c.ey, rel); dot(x, X, Y, 4.5, C.ca); });
      dot(x, 50, 160, 4.5, C.ca); txt(x, 'Calcium', 60, 165, { size: 12, w: 600 });
      caption(x, ph < 1.2 ? '1. The pulse runs down the T-tubule into the fibre' : ph < 2.4 ? '2. The calcium store releases calcium' : ph < 3.1 ? '3. Calcium moves tropomyosin and uncovers actin' : ph < 6.0 ? '4. Myosin grabs actin and pulls: the sarcomere shortens' : ph < 7.4 ? '5. Firing stops: calcium is pumped back' : '6. Actin is covered again and the muscle relaxes');
    },
    body: '<p class="big">The pulse also dives into the fibre down the <strong>T-tubules</strong>. That releases <strong>calcium</strong>, and calcium lets myosin grab actin and pull. This link between the electrical signal and the pull is called <strong>excitation&ndash;contraction coupling</strong>.</p>'
      + vid([V.nmj, V.mol])
      + '<ol class="steps"><li>The action potential spreads along the sarcolemma and down the T-tubules.</li><li>The sarcoplasmic reticulum (the calcium store) releases Ca&sup2;&#8314;.</li><li>Ca&sup2;&#8314; binds to <strong>troponin</strong>, which shifts <strong>tropomyosin</strong> off the binding sites on actin.</li><li>Myosin heads bind to actin and pull (a <strong>cross-bridge</strong>, step 5d shows each stage).</li><li>The thin filaments slide towards the M line, the Z discs move closer and the sarcomere shortens (step 5b).</li><li>When firing stops, Ca&sup2;&#8314; is pumped back into the sarcoplasmic reticulum (this also uses ATP) and the muscle relaxes.</li></ol>'
      + box('look', 'Why this matters for EMG', '<p>EMG picks up the <strong>electrical pulse</strong> (step 4). Force only comes after calcium does its job. That short lag, roughly 30&ndash;100 ms, is the <strong>electromechanical delay</strong>. It&rsquo;s one reason EMG shows activation, not force.</p>')
      + box('short', 'In short', '<p>Electrical pulse &rarr; calcium out &rarr; actin uncovered &rarr; myosin pulls &rarr; force. Stop firing &rarr; calcium back &rarr; relax.</p>')
      + oops('Calcium does not bind to myosin or to actin. It binds to <strong>troponin</strong>, and troponin moves tropomyosin out of the way.')
      + chips(['Sarcolemma', 'T-tubule', 'Sarcoplasmic reticulum', 'Calcium', 'Troponin and tropomyosin', 'Actin and myosin', 'Cross-bridge'])
      + say('<p>The action potential travels down the T-tubules and makes the sarcoplasmic reticulum release calcium. Calcium binds to troponin, which moves tropomyosin and uncovers the binding sites on actin, so myosin can grab it and pull. When the nerve stops firing, calcium is pumped back and the muscle relaxes.</p>'),
    q: { q: 'What uncovers the binding sites on actin so myosin can grab on?', o: ['Calcium binding to troponin', 'Acetylcholine', 'Sodium'], a: 0, why: 'Calcium binds to troponin, which pulls tropomyosin off the binding sites. Acetylcholine and sodium act earlier, at the membrane.' }
  };
})();


// ---------- 8. the cross-bridge cycle ----------
const SXB = (() => {
  const STG = [
    ['Calcium uncovers the binding sites', 2.4, 'Calcium released from the sarcoplasmic reticulum binds to <strong>troponin</strong>. Troponin pulls <strong>tropomyosin</strong> off the myosin-binding sites on actin.', 'What would happen if no calcium were released?'],
    ['A cross-bridge forms', 1.4, 'The myosin head is already <strong>cocked</strong> (high-energy position), holding ADP and phosphate (Pi) from the last ATP it split. It binds to the uncovered site on actin, forming a <strong>cross-bridge</strong>.', 'Where did the energy stored in the cocked head come from?'],
    ['The power stroke', 1.9, 'Releasing the phosphate triggers the <strong>power stroke</strong>. The head swings to its low-energy position and pulls actin about 10 nm towards the M line. ADP is released at the end.', 'Which way does actin move, and what happens to the Z discs?'],
    ['Rigor, attached with nothing bound', 1.0, 'The head is still attached and holds nothing. It cannot let go without a new ATP. With no ATP at all the heads stay locked on: <strong>rigor mortis</strong>.', 'Why do muscles go stiff a few hours after death?'],
    ['ATP binds and the head lets go', 1.3, 'A new <strong>ATP</strong> binds to the head, and the head detaches from actin. ATP is needed to let go, not only to pull.', 'What would happen to a muscle that ran completely out of ATP?'],
    ['ATP is split and the head re-cocks', 1.5, '<strong>Myosin ATPase</strong> splits ATP into ADP and Pi. The energy re-cocks the head into its high-energy position, ready to bind further along. The cycle repeats while calcium and ATP are present.', 'Why does one head need to cycle many times to shorten a sarcomere?']
  ];
  const B = [430, 336], LEN = 132, SP = 150, AY = 172, CYC = STG.slice(1).reduce((s, v) => s + v[1], 0);
  let play = true, k = 0, sc = 0;
  function state(t) {
    // returns { stg, u (0..1 within stage), cyc }
    if (play) {
      if (t < STG[0][1]) return { stg: 0, u: t / STG[0][1], cyc: 0 };
      let r = t - STG[0][1], cyc = Math.floor(r / CYC); r -= cyc * CYC;
      if (sc === 1 && (cyc > 0 || r > STG[1][1] + STG[2][1] + 0.3)) return { stg: 3, u: 0.5, cyc: 0, hold: true };
      if (sc === 2 && cyc >= 1) return { stg: 5, u: 1, cyc: 1, off: clamp((t - STG[0][1] - CYC) / 1.5) };
      for (let i = 1; i < STG.length; i++) { if (r < STG[i][1] || i === STG.length - 1) return { stg: i, u: clamp(r / STG[i][1]), cyc }; r -= STG[i][1]; }
    }
    return { stg: k, u: clamp(t / STG[k][1]), cyc: 0 };
  }
  return {
    title: 'The cross-bridge cycle',
    controls: () => pickBtns('pm', [[1, 'Play the cycle'], [0, 'Step by step']], play ? 1 : 0) + (play ? '' : '<button type="button" class="btn ghost" id="kb">&larr; Stage</button><button type="button" class="btn" id="kn">Next stage &rarr;</button>') + '<span class="lbl" style="margin-left:.5rem">What if:</span>' + pickBtns('sc', [[0, 'Normal'], [1, 'No ATP'], [2, 'Calcium removed']], sc),
    bind(el) {
      bindPick(el, 'pm', (v) => { play = v === '1'; k = 0; restart(); refreshCtrls(); });
      bindPick(el, 'sc', (v) => { sc = +v; play = true; restart(); refreshCtrls(); });
      const n = el.querySelector('#kn'), b = el.querySelector('#kb');
      if (n) n.onclick = () => { k = k >= STG.length - 1 ? 1 : k + 1; restart(); };
      if (b) b.onclick = () => { k = Math.max(0, k - 1); restart(); };
    },
    note: () => { const s = state(T), st = STG[s.stg]; return '<h3>Stage ' + (s.stg + 1) + ' of 6, ' + st[0] + '</h3><p>' + (s.hold ? 'No ATP: the head has done its power stroke but cannot detach. The muscle locks stiff. This is <strong>rigor mortis</strong>.' : s.off !== undefined ? 'Calcium is pumped back into the sarcoplasmic reticulum. Tropomyosin covers the binding sites again, so the cocked head cannot bind: the muscle <strong>relaxes</strong>.' : st[2]) + '</p><p class="small"><strong>Ask:</strong> ' + st[3] + '</p>'; },
    draw(x, t) {
      const s = state(t), i = s.stg, u = s.u;
      let trop = 1, ang = -55, att = 0, shift = 0, pi = 'head', adp = 'head', atp = 'none';
      if (i === 0) { trop = ease(seg(u, 0.35, 0.9)); pi = adp = 'head'; }
      if (i === 1) { att = ease(u); }
      if (i === 2) { att = 1; const w = ease(seg(u, 0.18, 0.85)); ang = lerp(-55, -125, w); shift = SP * w; pi = u < 0.18 ? 'head' : 'gone'; adp = u < 0.85 ? 'head' : 'gone'; }
      if (i === 3) { att = 1; ang = -125; shift = SP; pi = adp = 'gone'; }
      if (i === 4) { ang = -125; shift = SP; pi = adp = 'gone'; atp = u < 0.45 ? 'coming' : 'head'; att = 1 - ease(seg(u, 0.5, 1)); }
      if (i === 5) { ang = lerp(-125, -55, ease(seg(u, 0.25, 1))); shift = SP; atp = u < 0.25 ? 'head' : 'split'; }
      if (s.off !== undefined) trop = 1 - ease(s.off);
      // actin filament (moves left by shift, pattern repeats every SP)
      const off = shift % SP;
      txt(x, '← towards the M line (centre of the sarcomere)', 40, 108, { size: 13, w: 700, col: '#b91c1c' });
      for (let n = -2; n < 36; n++) { const X = 40 + n * 25 - off + ((n * 25) % SP === 0 ? 0 : 0); if (X < 20 || X > 790) continue; dot(x, X, AY - 9, 12, '#fecaca'); x.strokeStyle = '#f87171'; x.lineWidth = 1.2; x.stroke(); dot(x, X + 12, AY + 10, 12, '#fca5a5'); x.strokeStyle = '#ef4444'; x.lineWidth = 1.2; x.stroke(); }
      // binding sites, tropomyosin and troponin
      for (let n = -2; n < 8; n++) { const X = 505 + n * SP - off; if (X < 20 || X > 790) continue; dot(x, X, AY + 10, 7, trop > 0.5 ? '#facc15' : '#a8a29e'); }
      const ty = lerp(AY + 12, AY - 22, trop); smooth(x, Array.from({ length: 34 }, (_, n) => [20 + n * 25, ty + 3 * Math.sin(n * 0.8 - off / 25)])); x.strokeStyle = '#1e293b'; x.lineWidth = 6; x.stroke();
      for (let n = -2; n < 8; n++) { const X = 580 + n * SP - off; if (X < 20 || X > 790) continue; rr(x, X - 10, ty - 14, 20, 26, 6, '#fde68a', '#a16207', 1.5); if (trop > 0.3) dot(x, X, ty - 20, 5, C.ca); }
      txt(x, 'Actin', 40, 140, { size: 13, w: 800, col: '#b91c1c' }); txt(x, trop > 0.5 ? 'Tropomyosin moved: sites uncovered (yellow)' : 'Tropomyosin covers the binding sites', 790, 106, { size: 12, w: 700, align: 'right', col: '#1e293b' });
      if (trop > 0.3) txt(x, 'Ca²⁺ on troponin', 790, 86, { size: 12, w: 700, align: 'right', col: C.ca });
      // thick filament with ghost heads
      rr(x, 30, B[1], 760, 18, 9, '#475569'); txt(x, 'Myosin (thick filament)', 40, 384, { size: 13, w: 800, col: '#475569' });
      for (let X = 70; X < 780; X += 60) if (Math.abs(X - B[0]) > 40) { line(x, [[X, B[1]], [X + 30, B[1] - 40]], 'rgba(100,116,139,.35)', 6); dot(x, X + 38, B[1] - 50, 13, 'rgba(100,116,139,.25)'); }
      // the highlighted head
      const a = ang * Math.PI / 180, hx = B[0] + LEN * Math.cos(a), hy = B[1] + LEN * Math.sin(a) + 34 * (1 - att);
      line(x, [B, [hx, hy + 12]], '#0f766e', 9);
      x.beginPath(); x.ellipse(hx, hy, 26, 19, a + Math.PI / 2, 0, 7); x.fillStyle = att > 0.9 ? '#0d9488' : '#14b8a6'; x.fill(); x.strokeStyle = '#115e59'; x.lineWidth = 2; x.stroke();
      if (att > 0.9) line(x, [[hx, hy - 18], [hx, AY + 14]], 'rgba(234,88,12,.9)', 4);
      txt(x, ang > -90 ? 'Cocked: high energy' : 'After the stroke: low energy', B[0] + 70, B[1] + 50, { size: 12, w: 700, col: '#115e59' });
      // ATP, ADP and Pi
      if (pi === 'head') chip(x, 'Pi', hx + 16, hy + 26, '#7c3aed'); else if (i === 2 && u < 0.5) chip(x, 'Pi', hx + 16 + 160 * seg(u, 0.18, 0.5), hy + 26 - 60 * seg(u, 0.18, 0.5), '#7c3aed');
      if (adp === 'head') chip(x, 'ADP', hx - 20, hy + 26, '#2563eb'); else if (i === 2 && u >= 0.85) chip(x, 'ADP', hx - 20 - 140 * seg(u, 0.85, 1), hy + 26 + 30 * seg(u, 0.85, 1), '#2563eb');
      if (atp === 'coming') chip(x, 'ATP', lerp(720, hx, ease(u / 0.45)), lerp(430, hy + 26, ease(u / 0.45)), '#16a34a');
      if (atp === 'head') chip(x, 'ATP', hx, hy + 26, '#16a34a');
      if (atp === 'split') { chip(x, 'ADP', hx - 20, hy + 26, '#2563eb'); chip(x, 'Pi', hx + 16, hy + 26, '#7c3aed'); }
      txt(x, 'Cycles: ' + (s.cyc + (i >= 2 ? 1 : 0)) + ' (each pulls actin about 10 nm)', 790, 420, { size: 12, w: 600, align: 'right', col: C.muted });
      const cap = s.hold ? 'No ATP: the head is stuck to actin (rigor)' : s.off !== undefined ? (s.off < 1 ? 'Calcium removed: tropomyosin covers the sites again' : 'Relaxed: the cocked head cannot bind') : (i + 1) + '. ' + STG[i][0];
      caption(x, cap);
    },
    body: learn(['Describe the role of calcium, troponin and tropomyosin', 'Describe the four main stages of the cross-bridge cycle', 'Explain why ATP is needed both to pull and to let go'])
      + '<p class="big">This is <strong>Huxley&rsquo;s sliding filament theory</strong> at the level of one myosin head. Each cycle pulls actin a tiny step towards the M line, and the cycle repeats for as long as calcium and ATP are there.</p>'
      + vid([V.mol, V.sft])
      + box('look', 'Try it', '<p>Use <strong>Step by step</strong> in a lecture and ask the question in the blue box before each click. Then try <strong>No ATP</strong> and <strong>Calcium removed</strong>.</p>')
      + NOW
      + '<ol class="steps"><li><strong>Calcium</strong> binds troponin; tropomyosin moves and uncovers the binding sites.</li><li>The cocked head (ADP + Pi) <strong>binds</strong> actin: a cross-bridge.</li><li>Pi is released: the <strong>power stroke</strong> pulls actin towards the M line. ADP leaves.</li><li>A new <strong>ATP binds</strong> and the head detaches.</li><li><strong>ATP is split</strong> (myosin ATPase) and the head re-cocks.</li></ol>'
      + keypts(['Calcium is the <strong>switch</strong>: no calcium, no binding sites, no contraction.', 'ATP does two jobs: it <strong>detaches</strong> the head, and splitting it <strong>re-cocks</strong> the head.', 'Thousands of heads cycle out of step, so some are always attached and the filament does not slip back.', 'Relaxation needs ATP too: calcium is pumped back into the sarcoplasmic reticulum.'])
      + askRoom('Why do muscles go stiff a few hours after death (rigor mortis)?', 'ATP runs out, so the myosin heads cannot detach from actin. They stay locked on and the muscle is stiff until the proteins break down.')
      + oops('Thinking ATP is only used for the power stroke. The power stroke happens when Pi is released. A new ATP is needed for the head to let go of actin.')
      + stuck('<p><strong>Calcium removed.</strong> When the motor neuron stops firing, calcium is pumped back into the sarcoplasmic reticulum (using ATP). Troponin lets go of calcium, tropomyosin covers the binding sites again and the muscle relaxes.</p><p><strong>Fibre types.</strong> Type II (fast) fibres have a faster myosin ATPase, so their heads cycle faster and they contract faster, but they also use ATP faster and fatigue sooner.</p>')
      + chips(['Troponin', 'Tropomyosin', 'Binding site', 'Cross-bridge', 'Power stroke', 'Myosin ATPase', 'Rigor mortis'])
      + say('<p>Calcium binds troponin, which moves tropomyosin off the binding sites on actin. The cocked myosin head binds actin, releases phosphate and pulls actin towards the M line (the power stroke), then releases ADP. A new ATP lets the head detach, and splitting that ATP re-cocks the head. This repeats while calcium and ATP are present.</p>'),
    q: { q: 'What makes the myosin head let go of actin?', o: ['A new ATP binding to the head', 'Phosphate (Pi) being released', 'Calcium binding to troponin'], a: 0, why: 'ATP binding detaches the head. Releasing Pi triggers the power stroke, and calcium uncovers the binding sites.' }
  };
})();

// ---------- 9. titin ----------
const STIT = (() => {
  let mode = 0, sl = 2.6, ca = false; const MX = 700, SC = 360;
  const G = { x0: 470, x1: 770, y0: 40, y1: 186 }, gx = (s) => G.x0 + (s - 2.0) / 1.6 * (G.x1 - G.x0), gy = (f) => G.y1 - f / 1.4 * (G.y1 - G.y0);
  function half(x, s, y, o = {}) {
    const zx = MX - s / 2 * SC, kx = MX - THICK / 2 * SC, tx = zx + THIN * SC, g = o.g || 42;
    // titin
    const ty = y, stiff = o.ca ? 4 : 3;
    if (kx - zx > 6) zig(x, zx, kx, ty, 12, clamp(16 - (kx - zx) / 22, 2, 14), o.ca ? '#78350f' : COLS.titin, stiff);
    line(x, [[kx, ty], [MX, ty]], COLS.titin, 3, [6, 4]);
    // filaments
    [y - g, y + g].forEach((yy) => line(x, [[zx, yy], [tx, yy]], COLS.actin, 6));
    line(x, [[kx, y + 14], [MX, y + 14]], COLS.myo, 11); for (let hx = kx + 8; hx < MX - 18; hx += 18) { line(x, [[hx, y + 9], [hx - 8, y - g + 14]], hexA('#64748b', hx <= tx ? 0.9 : 0.35), 2.2); }
    if (o.ca && kx - zx > 6) for (let k = 0; k < 4; k++) { const px = zx + (kx - zx) * (0.3 + k * 0.15); line(x, [[px, ty - 4], [px, y - g + 4]], 'rgba(120,53,15,.6)', 1.5, [2, 3]); }
    x.beginPath(); for (let i = 0; i <= 10; i++) { const yy = y - g - 20 + (2 * g + 40) * i / 10; i ? x.lineTo(zx + (i % 2 ? 4 : -4), yy) : x.moveTo(zx, yy); } x.strokeStyle = COLS.z; x.lineWidth = 3; x.stroke();
    line(x, [[MX, y - g - 14], [MX, y + g + 14]], '#334155', 2.5, [5, 4]);
    return { zx, kx, tx };
  }
  function graph(x) {
    rr(x, G.x0 - 50, G.y0 - 28, 360, 196, 10, '#fff', '#e2e8f0');
    txt(x, 'Force from titin as the sarcomere stretches', G.x0 - 38, G.y0 - 10, { size: 12, w: 700, col: COLS.titin });
    line(x, [[G.x0, G.y0], [G.x0, G.y1], [G.x1, G.y1]], '#94a3b8', 1.5);
    [2.0, 2.4, 2.8, 3.2, 3.6].forEach((s) => txt(x, s.toFixed(1), gx(s), G.y1 + 14, { size: 10, align: 'center', col: C.muted }));
    txt(x, 'µm', G.x1, G.y1 - 6, { size: 10, align: 'right', col: C.muted });
    const curve = (m, col, d) => { const p = []; for (let s = 2.0; s <= 3.6; s += 0.02) p.push([gx(s), gy(passiveF(s) * m)]); line(x, p, col, 2.5, d); };
    curve(1, COLS.titin); if (ca) curve(1.6, '#78350f', [6, 4]);
    dot(x, gx(sl), gy(passiveF(sl) * (ca ? 1.6 : 1)), 6, ca ? '#78350f' : COLS.titin);
    if (ca) txt(x, 'with calcium: stiffer', gx(3.0), gy(passiveF(3.0) * 1.6) - 8, { size: 11, w: 700, col: '#78350f', align: 'right' });
  }
  function enh(x, t) {
    const T0 = 0.6, T1 = 1.5, T2 = 1.6, T3 = 2.6, T4 = 5.2, T5 = 5.8, END = 7.2, tt = Math.min(t % 8.4, END);
    const tot = (s) => activeF(s) + passiveF(s), FA = tot(2.4), FB = tot(3.0), RFE = 0.18;
    const iso = (q) => (q < T0 ? passiveF(3.0) : q < T1 ? lerp(passiveF(3.0), FB, ease(seg(q, T0, T1))) : q < T4 ? FB : lerp(FB, passiveF(3.0), ease(seg(q, T4, T5))));
    const ecc = (q) => (q < T0 ? passiveF(2.4) : q < T1 ? lerp(passiveF(2.4), FA, ease(seg(q, T0, T1))) : q < T2 ? FA : q < T3 ? lerp(FA, FA + 0.55, seg(q, T2, T3)) : q < T4 ? FB + RFE + (FA + 0.55 - FB - RFE) * Math.exp(-(q - T3) * 2.2) : lerp(FB + RFE, passiveF(3.0) + 0.04, ease(seg(q, T4, T5))));
    const sNow = tt < T2 ? 2.4 : tt < T3 ? lerp(2.4, 3.0, seg(tt, T2, T3)) : 3.0;
    const hh = half(x, sNow, 112, { g: 34, ca: tt > T0 && tt < T4 });
    tag(x, 'Titin', hh.zx - 34, 117, COLS.titin, 'right'); arrow(x, [hh.zx - 32, 112], [hh.zx + 16, 112], COLS.titin, 2);
    txt(x, 'Half-sarcomere: ' + sNow.toFixed(2) + ' µm × 2', 40, 46, { size: 12, w: 700, col: C.muted });
    const X0 = 90, X1 = 760, Y0 = 220, Y1 = 420, px = (q) => X0 + q / END * (X1 - X0), py = (f) => Y1 - f / 1.5 * (Y1 - Y0);
    line(x, [[X0, Y0], [X0, Y1], [X1, Y1]], '#94a3b8', 1.5);
    txt(x, 'Force', X0 - 10, Y0 + 4, { size: 12, w: 700, align: 'right', col: C.muted }); txt(x, 'Time', X1, Y1 + 16, { size: 12, w: 700, align: 'right', col: C.muted });
    x.fillStyle = 'rgba(99,102,241,.08)'; x.fillRect(px(T0), Y0, px(T4) - px(T0), Y1 - Y0); txt(x, 'muscle active (calcium on)', px(T0) + 6, Y0 + 14, { size: 11, w: 700, col: '#4f46e5' });
    x.fillStyle = 'rgba(234,88,12,.08)'; x.fillRect(px(T2), Y0, px(T3) - px(T2), Y1 - Y0); txt(x, 'active stretch', (px(T2) + px(T3)) / 2, Y0 + 30, { size: 11, w: 700, align: 'center', col: '#c2410c' });
    const tr = (fn, col, w, d) => { const p = []; for (let q = 0; q <= tt; q += 0.02) p.push([px(q), py(fn(q))]); if (p.length > 1) line(x, p, col, w, d); };
    tr(iso, '#94a3b8', 3, [7, 5]); tr(ecc, '#1d4ed8', 3.5);
    if (tt > 3.6) { txt(x, 'Stretched while active (eccentric)', px(3.7), py(FB + RFE) - 12, { size: 12, w: 700, col: '#1d4ed8' }); txt(x, 'Isometric at the same long length', px(4.9) - 10, py(FB) + 20, { size: 12, w: 700, col: '#64748b', align: 'right' }); }
    if (tt > 4.4) { const bx = px(4.9); line(x, [[bx, py(FB)], [bx, py(FB + RFE)]], '#c2410c', 2.5); txt(x, 'extra force', bx + 8, py(FB + RFE / 2) + 4, { size: 12, w: 800, col: '#c2410c' }); }
    return tt < T0 ? 'Start at a shorter length' : tt < T2 ? 'Activate the muscle: force rises' : tt < T3 ? 'Stretch it while active (an eccentric action): force climbs' : tt < T4 ? 'Hold at the long length: force stays ABOVE the isometric line' : 'Relax: a little extra passive force remains too';
  }
  return {
    title: 'Titin',
    controls: () => '<span class="lbl">Show:</span>' + pickBtns('tm', [[0, 'Where titin sits'], [1, 'Eccentric: extra force']], mode) + (mode === 0 ? '<label class="lbl" for="tsl">Sarcomere length</label><input type="range" id="tsl" min="2.0" max="3.6" step="0.01" value="' + sl + '"><output id="tslo">' + sl.toFixed(2) + ' µm</output><button type="button" class="btn ghost' + (ca ? ' on' : '') + '" id="tca">Calcium on</button>' : ''),
    bind(el) {
      bindPick(el, 'tm', (v) => { mode = +v; restart(); refreshCtrls(); });
      const r = el.querySelector('#tsl'); if (r) r.oninput = () => { sl = +r.value; el.querySelector('#tslo').textContent = sl.toFixed(2) + ' µm'; };
      const c = el.querySelector('#tca'); if (c) c.onclick = () => { ca = !ca; c.classList.toggle('on', ca); };
    },
    draw(x, t) {
      if (mode === 1) { caption(x, enh(x, t)); return; }
      const h = half(x, sl, 300, { ca });
      graph(x);
      wrap(x, 'Titin is the biggest protein in the body. Each molecule spans half a sarcomere, from the Z disc to the M line.', 30, 40, 400, 18, { size: 13, w: 600 });
      tag(x, 'Z disc', h.zx, 400, COLS.z, 'center'); tag(x, 'M line', MX, 400, '#334155', 'center');
      txt(x, 'Actin', h.tx - 6, 250, { size: 12, w: 700, col: COLS.actin, align: 'right' }); txt(x, 'Myosin', MX - 8, 342, { size: 12, w: 700, col: COLS.myo, align: 'right' });
      txt(x, 'I-band part, a spring', (h.zx + h.kx) / 2, 374, { size: 12, w: 800, align: 'center', col: COLS.titin });
      txt(x, 'A-band part, bound to myosin', (h.kx + MX) / 2, 374, { size: 12, w: 800, align: 'center', col: COLS.titin });
      const mid = (h.zx + h.kx) / 2; tag(x, 'Titin (the third filament)', mid, 226, COLS.titin, 'center'); arrow(x, [mid, 232], [mid, 284], COLS.titin, 2);
      if (ca) txt(x, 'Calcium on, so titin stiffens and may grip actin', 30, 92, { size: 13, w: 800, col: '#78350f' });
      caption(x, sl < 2.3 ? 'Short: the titin spring is slack, little passive force' : sl < 3.0 ? 'Stretching: the titin spring extends and starts to pull back' : 'Long: the spring is pulled tight, high passive force');
    },
    body: learn(['Describe where titin sits in the sarcomere', 'Explain how titin produces passive force when a muscle is stretched', 'Explain why force is higher after an eccentric (active stretch) action'])
      + '<p class="big"><strong>Titin</strong> is called the third filament. It runs from the Z disc to the M line. In the I band it acts as a <strong>molecular spring</strong>; in the A band it is bound to myosin and keeps the thick filament centred.</p>'
      + box('look', 'Try it', '<p>Drag the sarcomere length and watch the spring and the force graph. Turn <strong>Calcium on</strong> to see titin stiffen. Then switch to <strong>Eccentric: extra force</strong>.</p>')
      + '<table class="sum txt"><tr><th>Action</th><th>What the muscle does</th><th>Example</th></tr><tr><td>Concentric</td><td>Shortens while producing force</td><td>Lifting phase of a biceps curl</td></tr><tr><td>Isometric</td><td>Produces force at a constant length</td><td>Holding a plank</td></tr><tr><td>Eccentric</td><td>Lengthens while producing force (an active stretch)</td><td>Lowering phase of a squat, landing</td></tr></table>'
      + keypts(['Titin spans <strong>half a sarcomere</strong>, Z disc to M line.', 'Its <strong>I-band</strong> part is extensible: stretching it produces <strong>passive force</strong>, which pulls the sarcomere back.', 'Its <strong>A-band</strong> part is bound to myosin and acts as a <strong>sarcomeric ruler</strong>, keeping the thick filament in the middle.', 'Cross-bridge theory predicts the same force at a given length whatever happened before. After an <strong>eccentric</strong> action the force is higher than that: <strong>residual force enhancement</strong>. Titin stiffening when calcium is present is the leading explanation (Herzog, 2018).', 'The <strong>winding filament</strong> idea: cross-bridges wind titin around actin, storing elastic energy during an active stretch that is released when the muscle shortens (Nishikawa et al., 2012).'])
      + askRoom('Why might eccentric strength be higher than concentric strength?', 'In an eccentric action the heads are pulled apart rather than pulling, and titin adds extra force when the active muscle is stretched. So more force is produced than in a concentric or isometric action at the same length.')
      + oops('Thinking only actin and myosin make force. Titin adds passive force when a muscle is stretched, and extra force after active stretching.')
      + stuck('<p><strong>Z-disc proteins.</strong> &alpha;-actinin anchors actin and titin at the Z disc. <strong>Costameres</strong> link the Z discs sideways to the sarcolemma, so force is passed across to neighbouring fibres and the connective tissue, not only along the fibre. This helps protect fibres from damage during contraction.</p><p><strong>Damage.</strong> Eccentric actions cause the most damage to sarcomeres, seen under the microscope as &ldquo;Z-line streaming&rdquo;. The repeated bout effect means a second session causes less soreness.</p>')
      + chips(['Titin', 'Passive force', 'Sarcomeric ruler', 'Eccentric', 'Residual force enhancement', 'Winding filament', 'Costamere'])
      + say('<p>Titin runs from the Z disc to the M line. In the I band it is a spring that produces passive force when the sarcomere is stretched. In the A band it holds myosin in the middle. When the muscle is active, titin gets stiffer, which helps explain why force is higher after an eccentric action than in an isometric action at the same length.</p>'),
    q: { q: 'After an active stretch (eccentric action), force at the new length is…', o: ['Higher than an isometric action at the same length', 'Lower than an isometric action at the same length', 'Exactly the same as an isometric action at that length'], a: 0, why: 'This is residual force enhancement. Cross-bridge theory alone predicts the same force; titin becoming stiffer is the leading explanation.' }
  };
})();

// ---------- 10. the length-tension relationship ----------
const SLT = (() => {
  let sl = 2.1, target = 2.1, auto = true, pas = false;
  const X0 = 100, X1 = 760, Y0 = 216, Y1 = 420, S0 = 1.2, S1 = 3.8, px = (s) => X0 + (s - S0) / (S1 - S0) * (X1 - X0), py = (f) => Y1 - f / 1.25 * (Y1 - Y0);
  const zone = (s) => (s < 1.65 ? 0 : s < 2.0 ? 1 : s <= 2.2 ? 2 : s < 3.6 ? 3 : 4);
  const CAP = ['Very short: thick filaments push on the Z discs, thin filaments overlap each other', 'Short: thin filaments overlap each other, so cross-bridges work less well', 'Optimal: every myosin head can reach actin, so the most cross-bridges form', 'Long: less overlap, so fewer cross-bridges can form', 'No overlap: no active force at all, only titin&rsquo;s passive force'];
  return {
    title: 'Length and force',
    reset() { if (auto) sl = 2.1; },
    controls: () => '<label class="lbl" for="lsl">Sarcomere length</label><input type="range" id="lsl" min="1.3" max="3.7" step="0.01" value="' + sl.toFixed(2) + '"><output id="lslo">' + sl.toFixed(2) + ' µm</output>' + pickBtns('lp', [['1.55', 'Very short'], ['2.1', 'Optimal'], ['2.9', 'Long'], ['3.65', 'Very long'], ['auto', 'Sweep']], auto ? 'auto' : '') + '<button type="button" class="btn ghost' + (pas ? ' on' : '') + '" id="lpas">Passive and total</button>',
    bind(el) {
      const r = el.querySelector('#lsl'); r.oninput = () => { auto = false; sl = target = +r.value; syncPick(el, 'lp', ''); };
      bindPick(el, 'lp', (v) => { if (v === 'auto') { auto = true; restart(); } else { auto = false; target = +v; } });
      el.querySelector('#lpas').onclick = (e) => { pas = !pas; e.target.classList.toggle('on', pas); };
    },
    tick(dt) { if (!auto) sl += (target - sl) * Math.min(1, dt * 2.5); },
    draw(x, t) {
      if (auto) sl = 2.45 - 1.05 * Math.cos(t * 2 * Math.PI / 12);
      const r = $('ctrls').querySelector('#lsl'), o = $('ctrls').querySelector('#lslo'); if (r && document.activeElement !== r) r.value = sl.toFixed(2); if (o) o.textContent = sl.toFixed(2) + ' µm';
      // sarcomere at the top, with heads that can reach actin in orange
      sarc(x, 400, 26, sl, 138, { g: 20, bind: true, lw: 4 });
      txt(x, 'Orange heads can reach actin', 400, 150, { size: 12, w: 700, align: 'center', col: COLS.bind });
      // graph
      x.fillStyle = 'rgba(16,185,129,.1)'; x.fillRect(px(2.0), Y0, px(2.2) - px(2.0), Y1 - Y0);
      line(x, [[X0, Y0 - 6], [X0, Y1], [X1, Y1]], '#94a3b8', 1.5);
      [1.5, 2.0, 2.5, 3.0, 3.5].forEach((s) => txt(x, s.toFixed(1), px(s), Y1 + 15, { size: 11, align: 'center', col: C.muted }));
      txt(x, 'Sarcomere length (µm)', (X0 + X1) / 2, Y1 + 32, { size: 12, w: 600, align: 'center', col: C.muted });
      [0, 0.5, 1].forEach((f) => txt(x, Math.round(f * 100) + '%', X0 - 8, py(f) + 4, { size: 11, align: 'right', col: C.muted }));
      x.save(); x.translate(44, (Y0 + Y1) / 2); x.rotate(-Math.PI / 2); txt(x, 'Force (% of max)', 0, 0, { size: 12, w: 600, align: 'center', col: C.muted }); x.restore();
      const curve = (fn, col, w, d) => { const p = []; for (let s = S0; s <= S1; s += 0.01) p.push([px(s), py(Math.min(1.25, fn(s)))]); line(x, p, col, w, d); };
      if (pas) { curve(passiveF, '#a16207', 2.5, [6, 4]); curve((s) => activeF(s) + passiveF(s), '#0f172a', 2); }
      curve(activeF, '#1d4ed8', 3.5);
      txt(x, 'Ascending limb', px(1.62), py(0.45), { size: 12, w: 700, align: 'right', col: '#1d4ed8' }); txt(x, 'Plateau', px(2.1), py(1.0) - 10, { size: 12, w: 700, align: 'center', col: '#047857' }); txt(x, 'Descending limb', px(3.0) + 8, py(0.5), { size: 12, w: 700, col: '#1d4ed8' });
      if (pas) { txt(x, 'Passive (titin)', px(3.62), py(Math.min(1.2, passiveF(3.62))) - 2, { size: 11, w: 700, align: 'right', col: '#a16207' }); txt(x, 'Total', px(3.5), py(1.2) + 12, { size: 11, w: 700, col: '#0f172a', align: 'right' }); }
      const fa = activeF(sl); line(x, [[px(sl), Y0], [px(sl), Y1]], '#0f172a', 1.2, [4, 4]); dot(x, px(sl), py(fa), 7, '#1d4ed8');
      txt(x, 'Active force ' + Math.round(fa * 100) + '%' + (pas ? ', total ' + Math.round((fa + passiveF(sl)) * 100) + '%' : ''), Math.min(px(sl) + 10, 560), Y0 - 14, { size: 13, w: 800 });
      caption(x, CAP[zone(sl)].replace('&rsquo;', '’'));
    },
    body: learn(['Explain the length-tension relationship using filament overlap', 'Describe the ascending limb, plateau and descending limb', 'Apply the relationship to joint angles and training'])
      + '<p class="big">How much force a muscle fibre can make depends on how long its sarcomeres are, because that sets how many myosin heads can reach actin. This is the <strong>length&ndash;tension</strong> (force&ndash;length) relationship (Gordon, Huxley and Julian, 1966).</p>'
      + box('look', 'Try it', '<p>Press <strong>Sweep</strong>, or try each preset and count the orange heads. Then switch on <strong>Passive and total</strong> to add titin&rsquo;s force at long lengths.</p>')
      + '<table class="sum txt"><tr><th>Part of the curve</th><th>Sarcomere</th><th>Why</th></tr><tr><td>Ascending limb</td><td>Short</td><td>Thin filaments overlap each other and the thick filaments push on the Z discs</td></tr><tr><td>Plateau</td><td>Optimal length</td><td>Every head can reach actin: the most cross-bridges</td></tr><tr><td>Descending limb</td><td>Long</td><td>Less overlap, fewer cross-bridges; titin adds passive force</td></tr></table>'
      + keypts(['Force depends on <strong>overlap</strong> between actin and myosin.', 'Maximum active force is at the <strong>optimal length</strong> (the plateau). At rest, many muscles sit close to it.', 'Too short or too long and fewer cross-bridges can form, so less force.', 'At long lengths <strong>passive</strong> force from titin and connective tissue rises, so <strong>total</strong> force can climb again even as active force falls.'])
      + box('analogy', 'In sport', '<p>Joint angle changes muscle length, which is why you are stronger at some points in a lift than others (the sticking point). The hamstrings in late swing during sprinting work at long lengths, on the descending limb. Eccentric training such as Nordic curls can add sarcomeres in series and shift the optimum to longer lengths (Brockett, Morgan and Proske, 2001).</p>')
      + askRoom('Why is a biceps curl hardest at the very start and very end of the movement?', 'At full extension the sarcomeres are long, and at full flexion they are short, so there is less useful overlap and fewer cross-bridges. Leverage also changes through the range.')
      + oops('Thinking a muscle is strongest when it is fully shortened. Very short sarcomeres make less force because the filaments get in each other&rsquo;s way.')
      + stuck('<p>These numbers come from single frog fibres held at fixed lengths. Human sarcomeres are a little longer, with an optimum of about 2.6 to 2.8 µm (Lieber, 2010). In a whole muscle the curve is smoother because sarcomeres are not all the same length.</p><p>This is about <strong>isometric</strong> force at different lengths. How force changes with <strong>speed</strong> is the force&ndash;velocity relationship, the next thing to learn for strength and power training.</p>')
      + chips(['Length-tension relationship', 'Optimal length', 'Ascending limb', 'Plateau', 'Descending limb', 'Passive force', 'Overlap'])
      + say('<p>A muscle fibre makes most force at its optimal length, where every myosin head can reach actin. Shorter than that, the filaments get in each other&rsquo;s way; longer, there is less overlap. So force rises, plateaus and falls as length increases. At long lengths titin adds passive force.</p>'),
    q: { q: 'Why does active force fall when a sarcomere is stretched beyond its optimal length?', o: ['Less overlap, so fewer cross-bridges can form', 'The filaments get shorter', 'There is no calcium at long lengths'], a: 0, why: 'At long lengths actin and myosin overlap less, so fewer myosin heads can reach actin and fewer cross-bridges form.' }
  };
})();

// ---------- 11. working harder ----------
const S6 = (() => {
  const FS = 400, N = 680, Y0 = 350, SC = 40;
  const U = Array.from({ length: 10 }, (_, i) => ({ r: 8 + i * 2, amp: (8 + i * 2) / 26, thr: 1 + i * 9, sgn: i % 2 ? -1 : 1, len: 10 + i, next: 0, fired: -9 }));
  let x0 = 70; U.forEach((u) => { x0 += u.r; u.x = x0; x0 += u.r + 14; });
  let E = 25, buf = new Float32Array(N), env = new Float32Array(N), head = 0, simT = 0, acc = 0, e = 0, act = [];
  const rate = (u) => (E >= u.thr ? Math.min(40, 6 + (E - u.thr) * 0.35) : 0);
  const PRE = [['Rest', 0], ['Light', 20], ['Moderate', 50], ['Hard', 75], ['Maximal (MVIC)', 100]];
  return {
    title: 'Working harder',
    controls: () => '<label class="lbl" for="eff">Effort</label><input type="range" id="eff" min="0" max="100" value="' + E + '"><output id="effOut">' + E + '%</output>' + PRE.map(([l, v]) => '<button type="button" class="btn ghost" data-e="' + v + '">' + l + '</button>').join(''),
    bind(el) {
      const s = el.querySelector('#eff'), o = el.querySelector('#effOut'), set = (v) => { E = v; s.value = v; o.textContent = v + '%'; };
      s.oninput = () => set(+s.value); el.querySelectorAll('[data-e]').forEach((b) => (b.onclick = () => set(+b.dataset.e)));
    },
    tick(dt) {
      acc += dt * FS;
      while (acc >= 1) {
        acc -= 1; simT += 1 / FS;
        U.forEach((u) => { const f = rate(u); if (!f) { u.next = simT + Math.random() * 0.05; return; } if (simT >= u.next) { act.push({ t: simT, u }); u.fired = simT; u.next = simT + (1 / f) * (0.85 + Math.random() * 0.3); } });
        let v = (Math.random() - 0.5) * 0.04;
        act = act.filter((a) => { const k = (simT - a.t) * FS; if (k > a.u.len) return false; const p = k / a.u.len; v += a.u.sgn * a.u.amp * Math.sin(2 * Math.PI * p) * Math.sin(Math.PI * p); return true; });
        e += (Math.abs(v) - e) * 0.03; buf[head] = v; env[head] = e; head = (head + 1) % N;
      }
    },
    draw(x) {
      const on = U.filter((u) => E >= u.thr), fr = on.length ? on.reduce((s, u) => s + rate(u), 0) / on.length : 0;
      txt(x, 'Motor units', 70, 40, { size: 14, w: 700 });
      U.forEach((u) => {
        const rec = E >= u.thr, fl = simT - u.fired < 0.05;
        dot(x, u.x, 92, u.r, rec ? (fl ? '#f59e0b' : '#fde68a') : '#f1f5f9');
        x.strokeStyle = rec ? '#d97706' : '#cbd5e1'; x.lineWidth = 2; x.stroke();
      });
      txt(x, 'Small units', U[0].x - 8, 140, { size: 12, w: 600, col: C.muted }); txt(x, 'Big units', U[9].x + 26, 140, { size: 12, w: 600, col: C.muted, align: 'right' });
      txt(x, 'Switched on smallest first, biggest last  →', 315, 160, { size: 12, w: 600, col: C.muted, align: 'center' });
      txt(x, 'Effort ' + E + '%', 610, 62, { size: 20, w: 800 });
      txt(x, 'Units on: ' + on.length + ' of 10', 610, 92, { size: 15, w: 600 });
      txt(x, 'Firing: ' + (on.length ? '~' + Math.round(fr) + ' per second' : 'none'), 610, 118, { size: 15, w: 600 });
      // trace
      txt(x, 'Raw EMG (blue) and its envelope (orange)', 60, 206, { size: 13, w: 700, col: C.emg });
      line(x, [[60, Y0], [740, Y0]], '#e5e7eb', 1);
      x.beginPath(); for (let i = 0; i < N; i++) { const X = 60 + i, Y = Y0 - clamp(buf[(head + i) % N] * SC, -125, 105); i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.strokeStyle = C.emg; x.lineWidth = 1.2; x.stroke();
      x.beginPath(); for (let i = 0; i < N; i++) { const X = 60 + i, Y = Y0 - clamp(env[(head + i) % N] * SC * 1.8, 0, 125); i ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.strokeStyle = C.env; x.lineWidth = 3; x.stroke();
      caption(x, E < 1 ? 'Resting: no units on, so the EMG is almost flat' : E >= 95 ? 'Maximal effort (like an MVIC): every unit on, firing fast' : 'More effort: more units on, firing faster, so a bigger, busier signal');
    },
    body: '<p class="big">To make more force, the nervous system does two things, and both make the EMG <strong>bigger and busier</strong>.</p>'
      + '<ol class="steps"><li><strong>Recruitment:</strong> switch on more motor units, smallest first and biggest last (the size principle).</li><li><strong>Rate coding:</strong> make the units that are already on fire faster.</li></ol>'
      + box('look', 'Try it', '<p>Slide the effort up slowly. Watch the small units switch on first, then the big ones, and everything fire faster. Then press <strong>Rest</strong> and <strong>Maximal</strong> one after the other.</p>')
      + box('analogy', 'Think of a stadium', '<p>Each motor unit is a fan. When the moment gets bigger, more fans join in and they shout faster. The EMG sensor is a microphone outside the stadium. It hears how loud the crowd is, but not the score. The walls (skin and fat) muffle the sound.</p>')
      + '<h3>Small units and big units are different fibre types</h3><table class="cmp"><thead><tr><th></th><th>Type I</th><th>Type IIa</th><th>Type IIx</th></tr></thead><tbody>'
      + '<tr><td>Recruited</td><td>First (low threshold)</td><td>Next</td><td>Last (high threshold)</td></tr>'
      + '<tr><td>Motor unit size</td><td>Small</td><td>Medium</td><td>Large</td></tr>'
      + '<tr><td>Contraction speed</td><td>Slow</td><td>Fast</td><td>Fastest</td></tr>'
      + '<tr><td>Force</td><td>Low</td><td>High</td><td>Highest</td></tr>'
      + '<tr><td>Fatigue resistance</td><td>High</td><td>Moderate</td><td>Low</td></tr>'
      + '<tr><td>Main energy system</td><td>Aerobic</td><td>Aerobic and anaerobic</td><td>Anaerobic</td></tr></tbody></table>'
      + '<p class="small muted">Heavy strength training tends to shift Type IIx fibres towards Type IIa and to make Type II fibres larger, so each high-threshold unit can make more force.</p>'
      + box('short', 'The one line to remember', '<p>EMG tells you how hard the nervous system is shouting, not how strong the muscle is.</p>')
      + chips(['Recruitment', 'Size principle', 'Rate coding', 'Neural drive'])
      + say('<p>To work harder, the body recruits more motor units, small ones first, and makes them fire faster. More units firing more often gives a bigger, busier EMG. When firing stops, the muscle relaxes.</p>'),
    q: { q: 'As effort rises, which motor units are switched on first?', o: ['The small ones', 'The big ones', 'They come on at random'], a: 0, why: 'Small, low-threshold units come on first and bigger ones are added as effort rises (Henneman&rsquo;s size principle).' }
  };
})();


// ---------- 12. put it in order ----------
const S7 = (() => {
  const SETS = [
    { name: 'Brain to EMG', title: 'Click the steps in the right order', chain: ['The brain (motor cortex) decides to move', 'The signal runs down the spinal cord (corticospinal tract)', 'An alpha motor neuron fires and carries it to the muscle', 'Acetylcholine crosses the gap at the neuromuscular junction', 'Sodium flows in and the fibre depolarises', 'An action potential ripples along the fibre', 'The EMG sensor picks up the pulse', 'Calcium is released and myosin pulls on actin (force)'], swap: [6, 7], done: 'Now say it out loud: <em>brain, spinal cord, alpha motor neuron, acetylcholine, action potential, sensor, calcium, force.</em> (The sensor hears the pulse at the same time as calcium is released, so either order is fine for the last two.)' },
    { name: 'Contraction in 8 steps', title: 'From nerve impulse to cross-bridge, click in order', chain: ['Nerve impulse arrives and acetylcholine is released at the neuromuscular junction', 'An action potential spreads along the sarcolemma and down the T-tubules', 'Ca²⁺ is released from the sarcoplasmic reticulum', 'Ca²⁺ binds to troponin; tropomyosin moves off the binding sites', 'The myosin head binds to actin, forming a cross-bridge', 'Power stroke: Pi and ADP are released and the head pulls actin towards the M line', 'A new ATP binds and the myosin head detaches from actin', 'ATP is split and the myosin head re-cocks'], swap: null, done: 'Extension: what would happen if ATP ran out? (The heads stay bound to actin: rigor.) What if Ca²⁺ was not pumped back into the sarcoplasmic reticulum? (The binding sites stay uncovered, so the muscle cannot relax.)' }
  ];
  let set = 0, got = 0, order = [], miss = 0;
  const shuffle = () => { const C_ = SETS[set].chain; order = C_.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } got = 0; miss = 0; };
  shuffle();
  function paint(el) {
    const S_ = SETS[set], CH = S_.chain, sw = S_.swap;
    const ok = (i) => i === got || (sw && got === sw[0] && i === sw[1]) || (sw && got === sw[1] && i === sw[0] && !el.dataset.six);
    el.innerHTML = '<div class="srow" style="margin:0 0 .6rem">' + SETS.map((s, k) => '<button type="button" class="btn ghost' + (k === set ? ' on' : '') + '" data-set="' + k + '">' + s.name + '</button>').join('') + '</div>'
      + '<h3>' + S_.title + '</h3><div class="pool">' + order.filter((i) => !el.dataset['d' + i]).map((i) => '<button type="button" data-c="' + i + '">' + CH[i] + '</button>').join('') + '</div>'
      + '<h3>Your chain</h3><ol class="chain">' + CH.map((_, k) => { const i = el.dataset['p' + k]; return '<li class="' + (i !== undefined ? 'ok' : '') + '">' + (i !== undefined ? CH[+i] : '') + '</li>'; }).join('') + '</ol>'
      + (got === CH.length ? '<div class="done-msg"><strong>Done' + (miss ? '' : ', first time') + '!</strong> ' + S_.done + '</div>' : '')
      + '<p style="margin-top:.8rem"><button type="button" class="btn ghost" id="again">Shuffle and start again</button></p>';
    el.querySelectorAll('[data-set]').forEach((b) => (b.onclick = () => { set = +b.dataset.set; Object.keys(el.dataset).forEach((k) => delete el.dataset[k]); shuffle(); paint(el); }));
    el.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => {
      const i = +b.dataset.c;
      if (ok(i)) { el.dataset['p' + got] = i; el.dataset['d' + i] = 1; if (sw && i === sw[0]) el.dataset.six = 1; got++; paint(el); } else { miss++; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
    }));
    el.querySelector('#again').onclick = () => { Object.keys(el.dataset).forEach((k) => delete el.dataset[k]); shuffle(); paint(el); };
  }
  return {
    title: 'Put it in order', board: true,
    paint,
    body: '<p class="big">Can you rebuild the whole chain from the brain to the EMG signal, and then the eight steps of contraction?</p>'
      + box('short', 'Say it as a chant', '<p>Brain &rarr; spinal cord &rarr; alpha motor neuron &rarr; acetylcholine &rarr; action potential &rarr; sensor &rarr; calcium &rarr; cross-bridges &rarr; force.</p>')
      + box('look', 'And remember', '<p>EMG tells you how hard the nervous system is shouting, not how strong the muscle is. How much force the fibres make also depends on their length (step 5f) and on titin (step 5e).</p>')
      + '<p>Next, see how that messy raw signal is cleaned up into something you can measure.</p><a class="btn" href="./">Part 3: Signal to activation &rarr;</a>'
      + '<details class="stuck"><summary>References</summary><div class="refs">'
      + '<p>Brockett, C.L., Morgan, D.L. and Proske, U. (2001) &lsquo;Human hamstring muscles adapt to eccentric exercise by changing optimum length&rsquo;, <em>Medicine and Science in Sports and Exercise</em>, 33(5), pp. 783&ndash;790.</p>'
      + '<p>Dr Matt and Dr Mike (2021) <em>Sliding filament theory | Muscle contraction</em>. Available at: <a href="https://www.youtube.com/watch?v=7_LZFmfeCuk" target="_blank" rel="noopener">YouTube</a> (Accessed: 8 December 2026).</p>'
      + '<p>Gordon, A.M., Huxley, A.F. and Julian, F.J. (1966) &lsquo;The variation in isometric tension with sarcomere length in vertebrate muscle fibres&rsquo;, <em>The Journal of Physiology</em>, 184(1), pp. 170&ndash;192.</p>'
      + '<p>Herzog, W. (2018) &lsquo;The multiple roles of titin in muscle contraction and force production&rsquo;, <em>Biophysical Reviews</em>, 10(4), pp. 1187&ndash;1199.</p>'
      + '<p>Huxley, A.F. and Niedergerke, R. (1954) &lsquo;Structural changes in muscle during contraction: interference microscopy of living muscle fibres&rsquo;, <em>Nature</em>, 173, pp. 971&ndash;973.</p>'
      + '<p>Huxley, H. and Hanson, J. (1954) &lsquo;Changes in the cross-striations of muscle during contraction and stretch and their structural interpretation&rsquo;, <em>Nature</em>, 173, pp. 973&ndash;976.</p>'
      + '<p>Lieber, R.L. (2010) <em>Skeletal muscle structure, function, and plasticity</em>. 3rd edn. Philadelphia, PA: Lippincott Williams and Wilkins.</p>'
      + '<p>Nishikawa, K.C. et al. (2012) &lsquo;Is titin a &ldquo;winding filament&rdquo;? A new twist on muscle contraction&rsquo;, <em>Proceedings of the Royal Society B</em>, 279(1730), pp. 981&ndash;990.</p>'
      + '</div></details>'
  };
})();

// ---------- page ----------
// Change the order of the steps here.
const SECTIONS = [S1, S2, S3, S4, { name: 'From electrical signal to contraction', steps: [SIN, SSARC, S5, SXB, STIT, SLT] }, S6, S7];
const ST = [], NUM = [], GRP = [];
SECTIONS.forEach((sec, i) => { if (sec.steps) sec.steps.forEach((st, j) => { ST.push(st); NUM.push((i + 1) + 'abcdefghij'[j]); GRP.push(i); }); else { ST.push(sec); NUM.push(String(i + 1)); GRP.push(-1); } });
const btn = (k) => '<button type="button" data-s="' + k + '" class="' + (k === cur ? 'cur' : k < cur ? 'done' : '') + '">' + NUM[k] + '. ' + ST[k].title + '</button>';
let cur = 0, T = 0, last = null, playing = true, lastNote = '';
function restart() { T = 0; if (ST[cur].reset) ST[cur].reset(); }
function refreshCtrls() {
  const st = ST[cur]; if (st.board) return;
  $('ctrls').innerHTML = st.controls() + '<span class="grow"></span><button type="button" class="btn ghost" id="pp">' + (playing ? 'Pause' : 'Play') + '</button><button type="button" class="btn ghost" id="rp">Replay</button>';
  if (st.bind) st.bind($('ctrls'));
  $('pp').onclick = () => { playing = !playing; $('pp').textContent = playing ? 'Pause' : 'Play'; };
  $('rp').onclick = () => { restart(); playing = true; $('pp').textContent = 'Pause'; };
}
// Section 5 stays folded up until its button is clicked; click again to fold it away.
const gOpen = {};
function renderProgress() {
  let k = 0;
  $('progress').innerHTML = SECTIONS.map((sec, i) => {
    if (!sec.steps) return btn(k++);
    const ks = sec.steps.map(() => k++), inG = ks.includes(cur), open = !!gOpen[i];
    const head = '<button type="button" class="pgbtn' + (inG ? ' cur' : ks[ks.length - 1] < cur ? ' done' : '') + (open ? ' open' : '') + '" data-g="' + i + '" aria-expanded="' + open + '">' + (i + 1) + '. ' + sec.name + (inG ? ' \u00b7 now ' + NUM[cur] : ' (' + ks.length + ' parts)') + ' <span class="caret">' + (open ? '\u25be' : '\u25b8') + '</span></button>';
    return open ? '<div class="pgroup" role="group" aria-label="Section ' + (i + 1) + '">' + head + '<div class="pgsub">' + ks.map(btn).join('') + '</div></div>' : head;
  }).join('');
}
function render() {
  const st = ST[cur];
  renderProgress();
  $('stepCount').textContent = 'Step ' + NUM[cur] + (GRP[cur] >= 0 ? ' \u00b7 Section ' + (GRP[cur] + 1) + ', ' + SECTIONS[GRP[cur]].name.toLowerCase() : ' of ' + SECTIONS.length);
  $('stepTitle').textContent = st.title;
  const q = st.q;
  $('stepBody').innerHTML = st.body + (q ? '<div class="quiz"><p class="q">Quick check: ' + q.q + '</p><div class="opts">' + q.o.map((o, k) => '<button type="button" data-o="' + k + '">' + o + '</button>').join('') + '</div><p class="fb" hidden></p></div>' : '');
  $('stepBody').querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
    const k = +b.dataset.o, fb = $('stepBody').querySelector('.fb');
    $('stepBody').querySelectorAll('[data-o]').forEach((o) => o.classList.remove('right', 'wrong'));
    b.classList.add(k === q.a ? 'right' : 'wrong'); fb.hidden = false; fb.innerHTML = (k === q.a ? '<strong>Yes.</strong> ' : '<strong>Not quite.</strong> ') + q.why;
  }));
  lastNote = '';
  $('pre').hidden = !st.pre; if (st.pre) st.pre($('pre'));
  $('wrap').closest('.graphcard').classList.toggle('has-pre', !!st.pre);
  $('wrap').hidden = !!st.board; $('ctrls').hidden = !!st.board; $('board').hidden = !st.board;
  $('cv').style.cursor = st.click ? 'pointer' : 'default';
  if (st.board) st.paint($('board')); else refreshCtrls();
  $('back').disabled = cur === 0; $('next').disabled = cur === ST.length - 1;
  bindVideos($('stepBody'));
  history.replaceState(null, '', '#' + NUM[cur]);
}
function bindVideos(root) {
  root.querySelectorAll('details.vid').forEach((d) => {
    const frame = d.querySelector('.vframe'), id = d.dataset.id;
    const load = (start, auto) => { frame.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?rel=0' + (start ? '&start=' + start : '') + (auto ? '&autoplay=1' : '') + '" title="Sliding filament theory video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>'; };
    d.addEventListener('toggle', () => { if (d.open && !frame.firstChild) load(0, false); });
    d.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { if (!d.open) d.open = true; load(+b.dataset.t, true); }));
  });
}
// Links use the step labels (#5b, #6). Any other plain number is read as a step position, so old links still work.
function fromHash() { const h = decodeURIComponent(location.hash.slice(1)).toLowerCase(), i = NUM.indexOf(h); if (i >= 0) return i; const n = +h; return Number.isInteger(n) && n >= 1 && n <= ST.length ? n - 1 : -1; }
function go(k) { cur = Math.max(0, Math.min(ST.length - 1, k)); restart(); render(); }
function view() { const cv = $('cv'), W = cv.clientWidth, H = cv.clientHeight, s = Math.min(W / VW, H / VH); return { cv, W, H, s, ox: (W - VW * s) / 2, oy: (H - VH * s) / 2 }; }
function frame(ts) {
  const dt = last === null ? 0 : Math.min(0.05, (ts - last) / 1000); last = ts;
  const st = ST[cur];
  if (!st.board) {
    if (playing) { T += dt; if (st.tick) st.tick(dt); }
    const { cv, W, H, s, ox, oy } = view(), dpr = window.devicePixelRatio || 1;
    if (W && H) {
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      const x = cv.getContext('2d');
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
      x.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
      st.draw(x, T);
    }
    if (st.note) { const h = st.note(), el = $('nowNote'); if (el && h !== lastNote) { el.innerHTML = h; lastNote = h; } }
  }
  requestAnimationFrame(frame);
}
function setPresent(on) { document.body.classList.toggle('present', on); const b = $('presentBtn'); if (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = on ? 'Exit presenter view' : 'Presenter view'; } }
$('cv').addEventListener('pointerdown', (e) => { const st = ST[cur]; if (!st.click) return; const { cv, s, ox, oy } = view(), r = cv.getBoundingClientRect(); st.click((e.clientX - r.left - ox) / s, (e.clientY - r.top - oy) / s); });
$('progress').addEventListener('click', (e) => { const g = e.target.closest('[data-g]'); if (g) { gOpen[g.dataset.g] = !gOpen[g.dataset.g]; renderProgress(); return; } const b = e.target.closest('[data-s]'); if (b) go(+b.dataset.s); });
$('back').addEventListener('click', () => go(cur - 1));
$('next').addEventListener('click', () => { go(cur + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); });
if ($('presentBtn')) $('presentBtn').addEventListener('click', () => setPresent(!document.body.classList.contains('present')));
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test((e.target.tagName || ''))) return;
  if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); }
  else if (e.key === 'p' || e.key === 'P') setPresent(!document.body.classList.contains('present'));
});
window.addEventListener('hashchange', () => { const i = fromHash(); if (i >= 0 && i !== cur) go(i); });
const h0 = fromHash(); if (h0 >= 0) cur = h0;
if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) playing = false;
render(); requestAnimationFrame(frame);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
