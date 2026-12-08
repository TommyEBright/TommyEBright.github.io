// Where the Signal Comes From: brain -> spinal cord -> alpha motor neuron -> neuromuscular junction ->
// action potential -> what the EMG sensor picks up -> contraction -> recruitment and rate coding.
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
const stuck = (h) => '<details class="stuck"><summary>Want a bit more?</summary><div>' + h + '</div></details>';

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
    body: '<p class="big">Movement starts in the brain. The <strong>motor cortex</strong> sends a signal down the spinal cord to an <strong>alpha motor neuron</strong>, which carries it out to the muscle.</p>'
      + box('short', 'In short', '<p>One alpha motor neuron + all the muscle fibres it supplies = one <strong>motor unit</strong>. When it fires, all of its fibres switch on together.</p>')
      + box('look', 'Try it', '<p>Fire each unit. Only that unit&rsquo;s fibres light up, and its fibres are spread through the muscle. Some units have a few fibres, others have lots. A muscle like biceps femoris has hundreds of motor units.</p>')
      + chips(['Motor cortex', 'Corticospinal tract', 'Spinal cord (ventral horn)', 'Alpha motor neuron', 'Motor unit'])
      + say('<p>The brain decides to move and sends a signal down the spinal cord. An alpha motor neuron carries it out to a group of muscle fibres. That neuron and its fibres together are a motor unit.</p>'),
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
      + stuck('<p><strong>Why does it come back down?</strong> Once the spike peaks, the sodium gates shut and potassium (K⁺) flows <em>out</em>, so the inside goes negative again (repolarisation). It dips just below rest, then settles. The whole thing takes a few milliseconds.</p><p>The pulse also runs down little tunnels into the fibre (T-tubules). That matters in step 5.</p>')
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

// ---------- 5. pulse to pull ----------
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
      txt(x, 'Z-line', xL, 230, { size: 11, w: 700, align: 'center', col: C.muted }); txt(x, 'Z-line', xR, 230, { size: 11, w: 700, align: 'center', col: C.muted });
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
    body: '<p class="big">The pulse also dives into the fibre down the <strong>T-tubules</strong>. That releases <strong>calcium</strong>, and calcium lets myosin grab actin and pull. This is <strong>excitation&ndash;contraction coupling</strong>.</p>'
      + '<ol class="steps"><li>The pulse runs down the T-tubules.</li><li>The calcium store (sarcoplasmic reticulum) releases calcium.</li><li>Calcium binds to troponin, which moves tropomyosin out of the way and uncovers actin.</li><li>Myosin heads grab actin and pull (using ATP). These are <strong>cross-bridges</strong>.</li><li>The filaments slide, the sarcomere shortens, and force is made.</li></ol>'
      + box('look', 'Why this matters for EMG', '<p>EMG picks up the <strong>electrical pulse</strong> (step 4). Force only comes after calcium does its job. That short lag, roughly 30&ndash;100 ms, is the <strong>electromechanical delay</strong>. It&rsquo;s one reason EMG shows activation, not force.</p>')
      + box('short', 'In short', '<p>Electrical pulse &rarr; calcium out &rarr; actin uncovered &rarr; myosin pulls &rarr; force. Stop firing &rarr; calcium back &rarr; relax.</p>')
      + chips(['T-tubule', 'Sarcoplasmic reticulum', 'Calcium', 'Troponin and tropomyosin', 'Actin and myosin', 'Cross-bridge'])
      + say('<p>The action potential travels down the T-tubules and makes the sarcoplasmic reticulum release calcium. Calcium uncovers the binding sites on actin, so myosin can grab it and pull. When the nerve stops firing, calcium is pumped back and the muscle relaxes.</p>'),
    q: { q: 'What uncovers the binding sites on actin so myosin can grab on?', o: ['Calcium binding to troponin', 'Acetylcholine', 'Sodium'], a: 0, why: 'Calcium binds to troponin, which pulls tropomyosin off the binding sites. Acetylcholine and sodium act earlier, at the membrane.' }
  };
})();

// ---------- 6. working harder ----------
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
      + box('short', 'The one line to remember', '<p>EMG tells you how hard the nervous system is shouting, not how strong the muscle is.</p>')
      + chips(['Recruitment', 'Size principle', 'Rate coding', 'Neural drive'])
      + say('<p>To work harder, the body recruits more motor units, small ones first, and makes them fire faster. More units firing more often gives a bigger, busier EMG. When firing stops, the muscle relaxes.</p>'),
    q: { q: 'As effort rises, which motor units are switched on first?', o: ['The small ones', 'The big ones', 'They come on at random'], a: 0, why: 'Small, low-threshold units come on first and bigger ones are added as effort rises (Henneman&rsquo;s size principle).' }
  };
})();

// ---------- 7. put it in order ----------
const S7 = (() => {
  const CHAIN = ['The brain (motor cortex) decides to move', 'The signal runs down the spinal cord (corticospinal tract)', 'An alpha motor neuron fires and carries it to the muscle', 'Acetylcholine crosses the gap at the neuromuscular junction', 'Sodium flows in and the fibre depolarises', 'An action potential ripples along the fibre', 'The EMG sensor picks up the pulse', 'Calcium is released and myosin pulls on actin (force)'];
  let got = 0, order = [], miss = 0;
  const shuffle = () => { order = CHAIN.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } got = 0; miss = 0; };
  shuffle();
  function paint(el) {
    const ok = (i) => i === got || (got === 6 && i === 7) || (got === 7 && i === 6 && !el.dataset.six);
    el.innerHTML = '<h3>Click the steps in the right order</h3><div class="pool">' + order.filter((i) => !el.querySelector || !(el.dataset['d' + i])).map((i) => '<button type="button" data-c="' + i + '">' + CHAIN[i] + '</button>').join('') + '</div>'
      + '<h3>Your chain</h3><ol class="chain">' + CHAIN.map((_, k) => { const i = el.dataset['p' + k]; return '<li class="' + (i !== undefined ? 'ok' : '') + '">' + (i !== undefined ? CHAIN[+i] : '') + '</li>'; }).join('') + '</ol>'
      + (got === CHAIN.length ? '<div class="done-msg"><strong>Done' + (miss ? '' : ', first time') + '!</strong> Now say it out loud: <em>brain, spinal cord, alpha motor neuron, acetylcholine, action potential, sensor, calcium, force.</em> (The sensor hears the pulse at the same time as calcium is released, so either order is fine for the last two.)</div>' : '')
      + '<p style="margin-top:.8rem"><button type="button" class="btn ghost" id="again">Shuffle and start again</button></p>';
    el.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => {
      const i = +b.dataset.c;
      if (ok(i)) { el.dataset['p' + got] = i; el.dataset['d' + i] = 1; if (i === 6) el.dataset.six = 1; got++; paint(el); } else { miss++; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
    }));
    el.querySelector('#again').onclick = () => { Object.keys(el.dataset).forEach((k) => delete el.dataset[k]); shuffle(); paint(el); };
  }
  return {
    title: 'Put it in order', board: true,
    paint,
    body: '<p class="big">Can you rebuild the whole chain from the brain to the EMG signal?</p>'
      + box('short', 'Say it as a chant', '<p>Brain &rarr; spinal cord &rarr; alpha motor neuron &rarr; acetylcholine &rarr; action potential &rarr; sensor &rarr; calcium &rarr; force.</p>')
      + box('look', 'And remember', '<p>EMG tells you how hard the nervous system is shouting, not how strong the muscle is. More motor units, firing faster, give a bigger signal.</p>')
      + '<p>Next, see how that messy raw signal is cleaned up into something you can measure.</p><a class="btn" href="./">Part 3: Signal to activation &rarr;</a>'
  };
})();

// ---------- page ----------
const ST = [S1, S2, S3, S4, S5, S6, S7];
let cur = 0, T = 0, last = null, playing = true;
function restart() { T = 0; if (ST[cur].reset) ST[cur].reset(); }
function render() {
  const st = ST[cur];
  $('progress').innerHTML = ST.map((s, k) => '<button type="button" data-s="' + k + '" class="' + (k === cur ? 'cur' : k < cur ? 'done' : '') + '">' + (k + 1) + '. ' + s.title + '</button>').join('');
  $('stepCount').textContent = 'Step ' + (cur + 1) + ' of ' + ST.length;
  $('stepTitle').textContent = st.title;
  const q = st.q;
  $('stepBody').innerHTML = st.body + (q ? '<div class="quiz"><p class="q">Quick check: ' + q.q + '</p><div class="opts">' + q.o.map((o, k) => '<button type="button" data-o="' + k + '">' + o + '</button>').join('') + '</div><p class="fb" hidden></p></div>' : '');
  $('stepBody').querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
    const k = +b.dataset.o, fb = $('stepBody').querySelector('.fb');
    $('stepBody').querySelectorAll('[data-o]').forEach((o) => o.classList.remove('right', 'wrong'));
    b.classList.add(k === q.a ? 'right' : 'wrong'); fb.hidden = false; fb.innerHTML = (k === q.a ? '<strong>Yes.</strong> ' : '<strong>Not quite.</strong> ') + q.why;
  }));
  $('wrap').hidden = !!st.board; $('ctrls').hidden = !!st.board; $('board').hidden = !st.board;
  if (st.board) st.paint($('board'));
  else {
    $('ctrls').innerHTML = st.controls() + '<span class="grow"></span><button type="button" class="btn ghost" id="pp">' + (playing ? 'Pause' : 'Play') + '</button><button type="button" class="btn ghost" id="rp">Replay</button>';
    if (st.bind) st.bind($('ctrls'));
    $('pp').onclick = () => { playing = !playing; $('pp').textContent = playing ? 'Pause' : 'Play'; };
    $('rp').onclick = () => { restart(); playing = true; $('pp').textContent = 'Pause'; };
  }
  $('back').disabled = cur === 0; $('next').disabled = cur === ST.length - 1;
  history.replaceState(null, '', '#' + (cur + 1));
}
function go(k) { cur = Math.max(0, Math.min(ST.length - 1, k)); restart(); render(); }
function frame(ts) {
  const dt = last === null ? 0 : Math.min(0.05, (ts - last) / 1000); last = ts;
  const st = ST[cur];
  if (!st.board) {
    if (playing) { T += dt; if (st.tick) st.tick(dt); }
    const cv = $('cv'), dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
    if (W && H) {
      if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
      const x = cv.getContext('2d'), s = Math.min(W / VW, H / VH), ox = (W - VW * s) / 2, oy = (H - VH * s) / 2;
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
      x.setTransform(dpr * s, 0, 0, dpr * s, dpr * ox, dpr * oy);
      st.draw(x, T);
    }
  }
  requestAnimationFrame(frame);
}
$('progress').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) go(+b.dataset.s); });
$('back').addEventListener('click', () => go(cur - 1));
$('next').addEventListener('click', () => { go(cur + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); });
window.addEventListener('hashchange', () => { const m = location.hash.match(/^#(\d+)$/); if (m && +m[1] - 1 !== cur) go(+m[1] - 1); });
const m0 = location.hash.match(/^#(\d+)$/); if (m0) cur = Math.max(0, Math.min(ST.length - 1, +m0[1] - 1));
if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) playing = false;
render(); requestAnimationFrame(frame);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
