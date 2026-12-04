// Segment to Moment: how net joint moments come from a force plate and markers (2D inverse dynamics), step by step,
// on a real walking stance. The numbers are from Joint Moment Analysis's own code (invdyn.js), saved in data/walk.json.
const $ = (id) => document.getElementById(id);
const f = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : '–');
const sg = (x, d = 0) => (!Number.isFinite(x) ? '–' : (x < 0 ? '&minus;' : '') + Math.abs(x).toFixed(d));
const C = { grf: '#dc2626', mom: '#7c3aed', ankle: '#0f766e', knee: '#1d4ed8', hip: '#b91c1c', joint: '#2563eb', w: '#64748b', seg: '#334155', gen: '#16a34a', abs: '#ea580c' };
const JN = { ankle: 'ankle', knee: 'knee', hip: 'hip' }, BELOW = { ankle: 'foot', knee: 'shank', hip: 'thigh' };
const S = { step: 0, i: 0, d: 0.08, F: 700, playing: false };
let D = null, BW = 1, steps = null;

// ---------- helpers ----------
const box = (cls, title, h) => '<div class="box ' + cls + '"><h3>' + title + '</h3>' + h + '</div>';
const eq = (h) => '<div class="eqn">' + h + '</div>';
const stuck = (hint, more) => '<details class="stuck"><summary>If you&rsquo;re stuck</summary><div>' + hint + (more ? '<details class="stuck"><summary>Still stuck? Show me with these numbers</summary><div>' + more + '</div></details>' : '') + '</div></details>';
const pct = (i) => (i - D.c0) / (D.c1 - D.c0) * 100;
const on = (i) => D.on[i] === 1;
const P = (k, i) => ({ x: D.P[k].x[i], y: D.P[k].y[i] });
const cm = (s, i) => ({ x: D.seg[s].cmx[i], y: D.seg[s].cmy[i] });
const nkg = (v) => v / D.mass;
const side = (v, pos, neg) => (v >= 0 ? pos : neg);

// ---------- drawing primitives ----------
function arrow(x, x0, y0, x1, y1, col, w, lab, lpos) {
  const L = Math.hypot(x1 - x0, y1 - y0); if (L < 1) return;
  const a = Math.atan2(y1 - y0, x1 - x0), h = Math.min(14, 6 + w * 2.2);
  x.strokeStyle = col; x.fillStyle = col; x.lineWidth = w; x.lineCap = 'round';
  x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1 - h * 0.7 * Math.cos(a), y1 - h * 0.7 * Math.sin(a)); x.stroke();
  x.beginPath(); x.moveTo(x1, y1); x.lineTo(x1 - h * Math.cos(a - 0.42), y1 - h * Math.sin(a - 0.42)); x.lineTo(x1 - h * Math.cos(a + 0.42), y1 - h * Math.sin(a + 0.42)); x.closePath(); x.fill();
  if (!lab) return;
  if (typeof lpos === 'number') { // beside the arrow's middle, on side lpos (+1 / -1)
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, nx = -Math.sin(a) * lpos, ny = Math.cos(a) * lpos;
    label(x, lab, mx + nx * 12, my + ny * 12 + 4, col, nx >= 0 ? null : 'right');
  } else label(x, lab, lpos === 'tail' ? x0 + 8 : x1 + 6 * Math.cos(a), lpos === 'tail' ? y0 : y1 + 6 * Math.sin(a), col);
}
function label(x, t, px, py, col, align) {
  x.font = '700 12px system-ui, sans-serif'; const w = x.measureText(t).width;
  const lx = align === 'right' ? px - w - 8 : align === 'center' ? px - w / 2 - 4 : px + 4, ly = py - 9;
  x.fillStyle = 'rgba(255,255,255,.88)'; x.fillRect(lx - 3, ly - 2, w + 8, 18); x.fillStyle = col; x.textAlign = 'left'; x.fillText(t, lx + 1, ly + 12);
}
// a moment arc around (cx, cy): ccw true = anticlockwise in the world (y up)
function marc(x, cx, cy, r, ccw, col, lab) {
  const a0 = Math.PI * 0.2, a1 = Math.PI * 1.25; // on screen (y down)
  x.strokeStyle = col; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, r, -a1, -a0); x.stroke();
  // screen angle increases clockwise; world anticlockwise = screen anticlockwise = decreasing screen angle
  const end = ccw ? -a1 : -a0, dir = ccw ? -1 : 1, ex = cx + r * Math.cos(end), ey = cy + r * Math.sin(end);
  const tx = -Math.sin(end) * dir, ty = Math.cos(end) * dir;
  x.fillStyle = col; x.beginPath(); x.moveTo(ex + tx * 11, ey + ty * 11); x.lineTo(ex - ty * 6, ey + tx * 6); x.lineTo(ex + ty * 6, ey - tx * 6); x.closePath(); x.fill();
  if (lab) label(x, lab, cx + r * 0.7, cy - r - 4, col);
}
function dot(x, px, py, r, fill, stroke) { x.beginPath(); x.arc(px, py, r, 0, 7); x.fillStyle = fill; x.fill(); if (stroke) { x.strokeStyle = stroke; x.lineWidth = 1.5; x.stroke(); } }

// ---------- the leg ----------
// view: 'full' (whole leg, fixed window), or a segment name for a zoomed free-body diagram
function legView(x, area, i, o) {
  const { X0, Y0, W, H } = area;
  let wx0, wx1, wy0, wy1;
  if (o.zoom) {
    const s = o.zoom, c = cm(s, i), hw = Math.max(0.3, D.seg[s].L * 1.05);
    wx0 = c.x - hw; wx1 = c.x + hw; wy0 = c.y - hw; wy1 = c.y + hw;
  } else {
    wx0 = Infinity; wx1 = -Infinity; wy1 = -Infinity;
    for (const k of ['hip', 'knee', 'ankle', 'heel', 'toe']) for (let q = 0; q < D.t.length; q++) { wx0 = Math.min(wx0, D.P[k].x[q]); wx1 = Math.max(wx1, D.P[k].x[q]); wy1 = Math.max(wy1, D.P[k].y[q]); }
    wx0 -= 0.12; wx1 += 0.12; wy0 = -0.06; wy1 += 0.18;
  }
  const sc = Math.min(W / (wx1 - wx0), H / (wy1 - wy0)), ox = X0 + (W - (wx1 - wx0) * sc) / 2, oy = Y0 + H - (H - (wy1 - wy0) * sc) / 2;
  const X = (v) => ox + (v - wx0) * sc, Y = (v) => oy - (v - wy0) * sc;
  x.save(); x.beginPath(); x.rect(X0, Y0, W, H); x.clip();
  // floor
  x.fillStyle = '#e2e8f0'; x.fillRect(X0, Y(0), W, Y0 + H - Y(0)); x.strokeStyle = '#64748b'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X0, Y(0)); x.lineTo(X0 + W, Y(0)); x.stroke();
  x.fillStyle = '#94a3b8'; x.fillRect(X(0.80), Y(0) - 1, (1.25 - 0.80) * sc, 5);
  const segLine = (a, b, w, col, alpha) => { x.globalAlpha = alpha === undefined ? 1 : alpha; x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(X(a.x), Y(a.y)); x.lineTo(X(b.x), Y(b.y)); x.stroke(); x.globalAlpha = 1; };
  const footPoly = (alpha, col) => { const a = P('ankle', i), h = P('heel', i), t = P('toe', i); x.globalAlpha = alpha; x.fillStyle = col; x.beginPath(); x.moveTo(X(a.x), Y(a.y)); x.lineTo(X(h.x), Y(h.y)); x.lineTo(X(t.x), Y(t.y)); x.closePath(); x.fill(); x.globalAlpha = 1; };
  // COP trail
  if (o.trail) { x.fillStyle = 'rgba(220,38,38,.35)'; for (let q = D.c0; q <= D.c1; q += 3) if (D.grf.cop[q] !== null) { x.beginPath(); x.arc(X(D.grf.cop[q]), Y(0), 2, 0, 7); x.fill(); } }
  // the leg (faded segments not in the free-body diagram)
  const hi = o.zoom || null, fade = (s) => (hi && hi !== s ? 0.18 : 1);
  if (D.P.asis) segLine(P('asis', i), P('psis', i), 5, '#94a3b8', hi ? 0.18 : 1);
  segLine(P('hip', i), P('knee', i), 9, C.seg, fade('thigh'));
  segLine(P('knee', i), P('ankle', i), 8, C.seg, fade('shank'));
  footPoly(0.25 * fade('foot'), C.seg); segLine(P('ankle', i), P('heel', i), 6, C.seg, fade('foot')); segLine(P('heel', i), P('toe', i), 6, C.seg, fade('foot')); segLine(P('ankle', i), P('toe', i), 6, C.seg, fade('foot'));
  ['hip', 'knee', 'ankle'].forEach((k) => dot(x, X(D.P[k].x[i]), Y(D.P[k].y[i]), 5, '#111827'));
  if (o.cm) ['foot', 'shank', 'thigh'].forEach((s) => { if (!hi || hi === s) { const c = cm(s, i); dot(x, X(c.x), Y(c.y), 5, '#fff', '#111827'); x.fillStyle = '#111827'; x.beginPath(); x.moveTo(X(c.x), Y(c.y)); x.arc(X(c.x), Y(c.y), 5, -Math.PI / 2, 0); x.lineTo(X(c.x), Y(c.y)); x.arc(X(c.x), Y(c.y), 5, Math.PI / 2, Math.PI); x.fill(); } });
  const fsc = (o.zoom ? 0.32 * (wy1 - wy0) : 0.45) / BW * sc; // pixels per newton
  const g = { X, Y, sc, fsc };
  // ground reaction force
  if (o.grf && on(i) && D.grf.cop[i] !== null) {
    const bx = X(D.grf.cop[i]), by = Y(0), ex = bx + D.grf.x[i] * fsc, ey = by - D.grf.y[i] * fsc;
    if (o.line) { x.setLineDash([6, 5]); x.strokeStyle = 'rgba(220,38,38,.55)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(bx - (ex - bx) * 0.2, by - (ey - by) * 0.2); x.lineTo(bx + (ex - bx) * 3, by + (ey - by) * 3); x.stroke(); x.setLineDash([]); }
    arrow(x, bx, by, ex, ey, C.grf, 4, o.grfLab === false ? '' : 'GRF ' + f(Math.hypot(D.grf.x[i], D.grf.y[i]), 0) + ' N');
    dot(x, bx, by, 5, C.grf);
  }
  // moment arms: perpendicular from each joint to the line of the GRF
  if (o.arms && on(i) && D.grf.cop[i] !== null) {
    const ux = D.grf.x[i], uy = D.grf.y[i], u = Math.hypot(ux, uy), cx = D.grf.cop[i];
    o.arms.forEach((j) => {
      const p = P(j, i), t = ((p.x - cx) * ux + (p.y - 0) * uy) / (u * u), fx0 = cx + ux * t, fy0 = uy * t;
      const d = ((cx - p.x) * uy - (0 - p.y) * ux) / u; // + = line passes in front of (anticlockwise about) the joint
      x.strokeStyle = C[j]; x.lineWidth = 2.5; x.setLineDash([3, 3]); x.beginPath(); x.moveTo(X(p.x), Y(p.y)); x.lineTo(X(fx0), Y(fy0)); x.stroke(); x.setLineDash([]);
      dot(x, X(fx0), Y(fy0), 3, C[j]);
      label(x, 'd = ' + f(Math.abs(d) * 100, 1) + ' cm ' + (d >= 0 ? 'in front' : 'behind'), X(p.x) + (j === 'hip' ? 10 : 12), Y(p.y) + 4, C[j]);
    });
  }
  // free-body diagram of one segment
  if (o.zoom) fbd(x, g, i, o.zoom);
  // joint moments as arcs
  if (o.arcs) ['ankle', 'knee', 'hip'].forEach((j) => { const M = D.J[j].M[i]; if (M === null) return; const onDist = j === 'knee' ? M : -M, r = Math.max(8, Math.min(60, Math.sqrt(Math.abs(M) / D.mass) * 32)); const col = o.power ? (D.J[j].P[i] >= 0 ? C.gen : C.abs) : C.mom; marc(x, X(D.P[j].x[i]), Y(D.P[j].y[i]), r, onDist > 0, col, ''); });
  x.restore();
  return g;
}
function fbd(x, g, i, s) {
  const { X, Y, fsc } = g, c = cm(s, i), m = D.seg[s].m, wN = m * 9.81, minL = 22;
  const F = (px, py, fxv, fyv, col, lab, dash, sd) => { let ex = fxv * fsc, ey = -fyv * fsc; const L = Math.hypot(ex, ey); if (L < minL && L > 0) { ex *= minL / L; ey *= minL / L; } if (dash) x.setLineDash([7, 4]); arrow(x, X(px), Y(py), X(px) + ex, Y(py) + ey, col, 3.5, lab, sd); x.setLineDash([]); };
  // weight
  F(c.x, c.y, 0, -wN, C.w, 'weight ' + f(wN, 0) + ' N', false, 'tail');
  const R = D.R, mlab = (v) => sg(Math.abs(v), 0) + ' N·m';
  if (s === 'foot') {
    if (on(i) && D.grf.cop[i] !== null) F(D.grf.cop[i], 0, D.grf.x[i], D.grf.y[i], C.grf, 'GRF');
    const a = P('ankle', i); F(a.x, a.y, R.foot.Fx[i], R.foot.Fy[i], C.joint, 'ankle force', false, -1);
    marc(x, X(a.x), Y(a.y), 30, R.foot.M[i] > 0, C.mom, 'ankle moment ' + mlab(R.foot.M[i]));
  } else {
    const below = s === 'shank' ? 'foot' : 'shank', d = s === 'shank' ? P('ankle', i) : P('knee', i), p = s === 'shank' ? P('knee', i) : P('hip', i), dn = s === 'shank' ? 'ankle' : 'knee', pn = s === 'shank' ? 'knee' : 'hip';
    F(d.x, d.y, -R[below].Fx[i], -R[below].Fy[i], '#60a5fa', dn + ' force (reversed)', true, 1);
    marc(x, X(d.x), Y(d.y), 26, -R[below].M[i] > 0, '#a78bfa', ''); label(x, dn + ' moment (reversed)', X(d.x) - 34, Y(d.y) + 30, '#8b5cf6', 'right');
    F(p.x, p.y, R[s].Fx[i], R[s].Fy[i], C.joint, pn + ' force', false, -1);
    marc(x, X(p.x), Y(p.y), 32, R[s].M[i] > 0, C.mom, pn + ' moment ' + mlab(R[s].M[i]));
  }
}

// ---------- the step-1 lever ----------
function lever(x, area) {
  const { X0, Y0, W, H } = area, wx0 = -0.25, wx1 = 0.4, wy0 = -0.05, wy1 = 0.6;
  const sc = Math.min(W / (wx1 - wx0), H / (wy1 - wy0)), ox = X0 + (W - (wx1 - wx0) * sc) / 2, oy = Y0 + H - (H - (wy1 - wy0) * sc) / 2;
  const X = (v) => ox + (v - wx0) * sc, Y = (v) => oy - (v - wy0) * sc;
  x.fillStyle = '#e2e8f0'; x.fillRect(X0, Y(0), W, Y0 + H - Y(0)); x.strokeStyle = '#64748b'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(X0, Y(0)); x.lineTo(X0 + W, Y(0)); x.stroke();
  const ank = { x: 0, y: 0.085 }, heel = { x: -0.06, y: 0.01 }, toe = { x: 0.2, y: 0.005 }, knee = { x: -0.03, y: 0.52 };
  x.fillStyle = '#cbd5e1'; x.beginPath(); x.moveTo(X(ank.x - 0.03), Y(ank.y + 0.03)); x.lineTo(X(heel.x), Y(heel.y + 0.02)); x.lineTo(X(heel.x + 0.01), Y(0)); x.lineTo(X(toe.x), Y(0)); x.lineTo(X(toe.x - 0.02), Y(0.03)); x.lineTo(X(ank.x + 0.05), Y(ank.y)); x.closePath(); x.fill();
  x.strokeStyle = C.seg; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(X(knee.x), Y(knee.y)); x.lineTo(X(ank.x), Y(ank.y)); x.stroke();
  x.lineWidth = 6; x.beginPath(); x.moveTo(X(heel.x), Y(heel.y)); x.lineTo(X(toe.x), Y(toe.y)); x.moveTo(X(ank.x), Y(ank.y)); x.lineTo(X(heel.x), Y(heel.y)); x.moveTo(X(ank.x), Y(ank.y)); x.lineTo(X(toe.x), Y(toe.y)); x.stroke();
  const M = S.F * S.d, achF = Math.max(0, M) / 0.05;
  // Achilles tendon and calf, coloured by how hard it pulls
  const k = Math.min(1, achF / 4000); x.strokeStyle = 'rgb(' + Math.round(148 + 107 * k) + ',' + Math.round(163 - 120 * k) + ',' + Math.round(184 - 140 * k) + ')'; x.lineWidth = 4 + 6 * k;
  x.beginPath(); x.moveTo(X(heel.x - 0.005), Y(heel.y + 0.03)); x.quadraticCurveTo(X(-0.07), Y(0.25), X(-0.055), Y(0.42)); x.stroke();
  dot(x, X(ank.x), Y(ank.y), 7, '#111827');
  // the force
  const px = X(S.d), py = Y(0), L = S.F / 1200 * 0.42 * sc;
  x.setLineDash([3, 4]); x.strokeStyle = 'rgba(220,38,38,.5)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px, py); x.lineTo(px, Y(0.55)); x.stroke(); x.setLineDash([]);
  arrow(x, px, py, px, py - L, C.grf, 5, 'F = ' + f(S.F, 0) + ' N');
  // moment arm at the ankle's height
  x.strokeStyle = C.ankle; x.lineWidth = 3; x.setLineDash([4, 3]); x.beginPath(); x.moveTo(X(ank.x), Y(ank.y)); x.lineTo(px, Y(ank.y)); x.stroke(); x.setLineDash([]);
  label(x, 'd = ' + f(S.d * 100, 0) + ' cm', (X(ank.x) + px) / 2, Y(ank.y) - 6, C.ankle, 'center');
  if (Math.abs(M) > 0.5) marc(x, X(ank.x), Y(ank.y), 18 + Math.min(40, Math.abs(M) / 3), M > 0, C.grf, '');
  label(x, M > 0 ? 'turns the foot toes-up' : M < 0 ? 'turns the foot toes-down' : 'no turning effect', X(ank.x) + 6, Y(ank.y + 0.17), C.grf);
  if (M > 0.5) label(x, 'calf pulls ≈ ' + f(achF, 0) + ' N', X(-0.24), Y(0.36), '#b91c1c');
}

// ---------- the graph strip ----------
let GR = null;
function graph(x, area, sets, opt) {
  const { X0, Y0, W, H } = area, L = X0 + 54, R = X0 + W - 10, T = Y0 + 22, B = Y0 + H - 26;
  const n = D.t.length, xs = (i) => L + (pct(i) - pct(0)) / (pct(n - 1) - pct(0)) * (R - L);
  let lo = 0, hi = 0; sets.forEach((s) => s.y.forEach((v) => { if (v !== null && Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }));
  const pad = (hi - lo) * 0.1 || 1; lo -= pad; hi += pad; const ys = (v) => B - (v - lo) / (hi - lo) * (B - T);
  x.fillStyle = 'rgba(29,78,216,.06)'; x.fillRect(xs(D.c0), T, xs(D.c1) - xs(D.c0), B - T);
  const st = (() => { const r = (hi - lo) / 4, p = Math.pow(10, Math.floor(Math.log10(r))), m = r / p; return (m < 1.5 ? 1 : m < 3 ? 2 : m < 7 ? 5 : 10) * p; })();
  x.font = '11px system-ui, sans-serif'; x.textAlign = 'right';
  for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) { x.strokeStyle = Math.abs(v) < st / 1e6 ? '#64748b' : '#e5e7eb'; x.lineWidth = 1; x.beginPath(); x.moveTo(L, ys(v)); x.lineTo(R, ys(v)); x.stroke(); x.fillStyle = '#64748b'; x.fillText(+v.toFixed(4) + '', L - 6, ys(v) + 4); }
  x.textAlign = 'center'; [0, 25, 50, 75, 100].forEach((p) => { const i = D.c0 + p / 100 * (D.c1 - D.c0); x.fillText(p + '%', xs(i), B + 14); });
  sets.forEach((s) => {
    if (s.fillPos) { // shade generation (+) and absorption (-)
      for (let i = D.c0; i < D.c1; i++) { const a = s.y[i], b = s.y[i + 1]; if (a === null || b === null) continue; x.fillStyle = (a + b) / 2 >= 0 ? 'rgba(22,163,74,.22)' : 'rgba(234,88,12,.25)'; x.beginPath(); x.moveTo(xs(i), ys(0)); x.lineTo(xs(i), ys(a)); x.lineTo(xs(i + 1), ys(b)); x.lineTo(xs(i + 1), ys(0)); x.closePath(); x.fill(); }
    }
    x.strokeStyle = s.c; x.lineWidth = s.w || 2.2; if (s.dash) x.setLineDash(s.dash); x.beginPath(); let st0 = false;
    s.y.forEach((v, i) => { if (v === null || !Number.isFinite(v)) { st0 = false; return; } if (!st0) { x.moveTo(xs(i), ys(v)); st0 = true; } else x.lineTo(xs(i), ys(v)); }); x.stroke(); x.setLineDash([]);
  });
  let lx = L + 6; x.textAlign = 'left'; x.font = '700 12px system-ui, sans-serif';
  sets.filter((s) => s.l).forEach((s) => { x.strokeStyle = s.c; x.lineWidth = 3; if (s.dash) x.setLineDash(s.dash); x.beginPath(); x.moveTo(lx, Y0 + 10); x.lineTo(lx + 16, Y0 + 10); x.stroke(); x.setLineDash([]); x.fillStyle = '#1f2a33'; x.fillText(s.l, lx + 20, Y0 + 14); lx += x.measureText(s.l).width + 40; });
  if (W > 560) { x.fillStyle = '#64748b'; x.font = '11px system-ui, sans-serif'; x.textAlign = 'right'; x.fillText(opt.u || '', R, Y0 + 14); }
  x.strokeStyle = '#0f172a'; x.lineWidth = 1; x.beginPath(); x.moveTo(xs(S.i), T); x.lineTo(xs(S.i), B); x.stroke();
  GR = { L, R, T, B, xs, n };
}

// ---------- steps ----------
const kgs = (a) => a.map((v) => (v === null ? null : v / D.mass));
function STEPS() {
  const J = D.J;
  return [
    { title: 'A moment is a turning effect', scene: 'lever', ctrls: 'lever',
      body: '<p class="big">A force that does not pass through a joint tries to turn the segment around it. That turning effect is a <strong>moment</strong>.</p>'
        + box('eq', 'The equation', eq('<var>M</var> = <var>F</var> &times; <var>d</var>') + '<p><var>d</var> is the <strong>moment arm</strong>: the shortest (perpendicular) distance from the joint to the force&rsquo;s line. In N&middot;m.</p>')
        + box('look', 'Try it', '<ul class="key"><li>Move the force in front of the ankle: it turns the foot toes-up, so the calf (plantarflexors) must pull to stop it.</li><li>Move it right under the ankle: no moment, however big the force.</li><li>Move it behind the ankle: now the front of the shin has to work.</li></ul>')
        + stuck('<p>It is a spanner: the same push gives a bigger turning effect on a longer handle. A force through the hinge of a door cannot open it.</p>', '<p>700 N acting 8 cm in front of the ankle: 700 &times; 0.08 = 56 N&middot;m. The Achilles tendon only has about a 5 cm moment arm, so it must pull with about 56 &divide; 0.05 = 1120 N, more than the person&rsquo;s weight. Muscles work at a mechanical disadvantage.</p>'),
      q: { q: 'The force doubles and the moment arm halves. What happens to the moment?', o: ['It stays the same', 'It doubles', 'It halves'], a: 0, why: '2F &times; d/2 = F &times; d.' },
      read: () => '<div class="calc">M = F &times; d = ' + f(S.F, 0) + ' &times; ' + f(S.d, 2) + ' = <b>' + sg(S.F * S.d, 1) + ' N&middot;m</b> ' + (S.d > 0 ? '(toes up: the plantarflexors must resist)' : S.d < 0 ? '(toes down: the dorsiflexors must resist)' : '') + '</div>' },
    { title: 'The ground pushes back', scene: 'leg', o: { grf: true, trail: true, cm: false }, at: 0.2,
      graph: { sets: [{ y: kgs(D.grf.y).map((v) => (v === null ? null : v / 9.81)), c: '#1d4ed8', l: 'Vertical' }, { y: kgs(D.grf.x).map((v) => (v === null ? null : v / 9.81)), c: C.grf, l: 'Forwards (+) / backwards (−)' }], u: '× body weight' },
      body: '<p class="big">While the foot is on the force plate, the ground pushes on it with the <strong>ground reaction force</strong> (GRF, red). It is the only outside force on the leg apart from gravity.</p>'
        + box('look', 'What to look for', '<ul class="key"><li>The plate gives its <strong>size</strong> (vertical and forwards&ndash;backwards parts) and <strong>where it acts</strong>: the centre of pressure (red dot).</li><li>The centre of pressure rolls from the heel to the toe (red trail).</li><li>Early on the arrow leans back (braking), late on it leans forwards (pushing off).</li></ul>')
        + stuck('<p>Press <strong>Play</strong> and watch the red dot move along the plate under the foot.</p>', '<p>The centre of pressure is worked out by the plate itself: its moment about the plate&rsquo;s axis divided by the vertical force. It is only reliable when the vertical force is big enough, which is why foot contact and toe-off use a threshold (here 20 N).</p>'),
      q: { q: 'Early in stance the GRF leans backwards. What is it doing to the body?', o: ['Braking it', 'Speeding it up', 'Nothing horizontally'], a: 0, why: 'A backwards horizontal force on a body moving forwards slows it down.' },
      read: (i) => (on(i) ? '<strong>' + f(pct(i), 0) + '% of stance</strong><div class="calc">vertical ' + f(D.grf.y[i], 0) + ' N (' + f(D.grf.y[i] / BW, 2) + ' BW), forwards ' + sg(D.grf.x[i], 0) + ' N; acts ' + f((D.grf.cop[i] - D.P.heel.x[i]) * 100, 0) + ' cm in front of the heel marker</div>' : 'Foot not on the plate: no ground reaction force.') },
    { title: 'Moment arms at every joint', scene: 'leg', o: { grf: true, line: true, arms: ['ankle', 'knee', 'hip'], grfLab: false }, at: 0.18,
      graph: { sets: ['ankle', 'knee', 'hip'].map((j) => ({ y: kgs(J[j].Ms), c: C[j], l: j[0].toUpperCase() + j.slice(1) })), u: 'GRF × moment arm (N·m/kg), plantarflexor / extensor +' },
      body: '<p class="big">Extend the GRF&rsquo;s line up the leg. Its perpendicular distance from each joint is that joint&rsquo;s moment arm, and F &times; d is a first guess at the moment the muscles must make.</p>'
        + box('look', 'What to look for', '<ul class="key"><li>Line <strong>in front of the knee</strong>: it tries to straighten (hyperextend) the knee, so the knee <em>flexors</em> must resist.</li><li>Line <strong>behind the knee</strong>: it tries to bend the knee, so the <em>extensors</em> (quadriceps) must work. This happens just after foot contact (about 15&ndash;20% of stance).</li><li>The line passes further from the hip than from the ankle, but the force is the same, so small changes in posture swing the hip and knee a lot.</li></ul>')
        + stuck('<p>Stand on one leg with a slightly bent knee and feel your quads: your weight passes behind the knee. Lock the knee straight and they relax: now it passes in front.</p>', '<p>This quick estimate ignores the mass and motion of the foot, shank and thigh themselves. The next steps add them, one segment at a time.</p>'),
      q: { q: 'The GRF line passes 5 cm behind the knee with 800 N. Which muscles must work, and how hard?', o: ['Knee extensors, about 40 N·m', 'Knee flexors, about 40 N·m', 'Knee extensors, about 4000 N·m'], a: 0, why: '800 &times; 0.05 = 40 N&middot;m. Behind the knee, the force bends it, so the extensors resist.' },
      read: (i) => (on(i) ? '<strong>' + f(pct(i), 0) + '% of stance</strong><div class="calc">' + ['ankle', 'knee', 'hip'].map((j) => j + ' ' + sg(nkg(J[j].Ms[i]), 2)).join(' &nbsp; ') + ' N&middot;m/kg (GRF &times; d)</div>' : 'Foot not on the plate.') },
    { title: 'Free-body diagram: the foot', scene: 'leg', o: { zoom: 'foot', cm: true, grf: false }, at: 0.75,
      graph: { sets: [{ y: kgs(J.ankle.M), c: C.ankle, l: 'Ankle moment' }, { y: kgs(J.ankle.Ms), c: C.ankle, l: 'GRF × d only', dash: [5, 4], w: 1.4 }], u: 'N·m/kg, plantarflexor +' },
      body: '<p class="big">Cut the foot free from the leg. Draw every force on it, then use Newton&rsquo;s laws to find the two unknowns at the ankle: the <strong>joint force</strong> and the <strong>joint moment</strong>.</p>'
        + box('eq', 'Newton&rsquo;s second law, for forces and for turning', eq('&Sigma;<var>F</var> = <var>m a</var> &nbsp;&nbsp;&nbsp; &Sigma;<var>M</var><sub>cm</sub> = <var>I</var>&alpha;') + '<p>Known: the GRF and where it acts (plate), the foot&rsquo;s weight, and its acceleration <var>a</var> and angular acceleration &alpha; (from the markers). <var>m</var> and <var>I</var> come from tables of average segments (de Leva, 1996).</p>')
        + box('look', 'What to look for', '<p>Red = GRF, grey = weight, blue = the force from the shank at the ankle, purple = the ankle moment. In late stance the GRF is far in front of the ankle, so a large plantarflexor moment (clockwise on the foot) balances it.</p>')
        + stuck('<p>The foot is light (about 1 kg) and moves slowly in stance, so its weight and acceleration hardly matter: the ankle moment is almost exactly GRF &times; moment arm (dashed line on the graph).</p>', '<p>The readout shows the full sums at this frame. Moments are taken about the foot&rsquo;s centre of mass, so every force with a lever arm to it counts, including the ankle force itself.</p>'),
      q: { q: 'Why is the ankle moment so close to the quick GRF × d estimate in stance?', o: ['The foot is light and moves little', 'The ankle has no muscles', 'The GRF is vertical'], a: 0, why: 'With a small mass and small accelerations, the m a and I&alpha; terms are tiny next to the GRF terms.' },
      read: (i) => calcSeg('foot', i) },
    { title: 'Up the leg: the shank', scene: 'leg', o: { zoom: 'shank', cm: true }, at: 0.2,
      graph: { sets: [{ y: kgs(J.knee.M), c: C.knee, l: 'Knee moment' }, { y: kgs(J.knee.Ms), c: C.knee, l: 'GRF × d only', dash: [5, 4], w: 1.4 }], u: 'N·m/kg, extensor +' },
      body: '<p class="big">Now the shank. At the ankle it feels <strong>exactly the opposite</strong> of what the foot felt (Newton&rsquo;s third law), so the answers from the foot become the shank&rsquo;s known forces.</p>'
        + box('eq', 'Newton&rsquo;s third law', eq('<var>F</var><sub>ankle on shank</sub> = &minus;<var>F</var><sub>ankle on foot</sub>') + '<p>Same for the moment. Then &Sigma;<var>F</var> = <var>m a</var> and &Sigma;<var>M</var> = <var>I</var>&alpha; again give the force and moment at the knee.</p>')
        + box('look', 'What to look for', '<p>Light dashed arrows at the ankle are the reversed ankle force and moment. At about 20% of stance the knee extensor moment peaks: the quadriceps control the knee as it bends to absorb the landing.</p>')
        + stuck('<p>Think of a chain of people passing a heavy box up a staircase: each one takes what the one below hands over, adds their own effort, and hands it up.</p>', '<p>The shank is heavier (about 3 kg) and its centre of mass is further from the ground, so its weight and acceleration matter a bit more than the foot&rsquo;s. Compare the solid and dashed lines on the graph.</p>'),
      q: { q: 'The foot feels 500 N upwards from the shank at the ankle. What does the shank feel there?', o: ['500 N downwards', '500 N upwards', 'Nothing'], a: 0, why: 'Newton&rsquo;s third law: equal and opposite.' },
      read: (i) => calcSeg('shank', i) },
    { title: 'And the thigh', scene: 'leg', o: { zoom: 'thigh', cm: true }, at: 0.06,
      graph: { sets: [{ y: kgs(J.hip.M), c: C.hip, l: 'Hip moment' }, { y: kgs(J.hip.Ms), c: C.hip, l: 'GRF × d only', dash: [5, 4], w: 1.4 }], u: 'N·m/kg, extensor +' },
      body: '<p class="big">One more segment gives the hip. Every joint moment is found from the ground up, so errors in the force plate, the markers or the segment data <strong>add up</strong> by the time you reach the hip.</p>'
        + box('look', 'What to look for', '<ul class="key"><li>Early stance: a hip extensor moment (glutes and hamstrings) stops the trunk tipping forwards as the leg takes the weight.</li><li>The dashed estimate is worst at the hip: the thigh is heavy (about 11 kg) and accelerates, so its own mass and motion matter.</li></ul>')
        + stuck('<p>The hip&rsquo;s answer depends on everything below it. If the knee marker is 2 cm out, the shank and thigh are both wrong, and the hip inherits both errors.</p>', '<p>That is why the hip and knee moments are the least certain and the ankle the most. It is also why marker placement over the greater trochanter and the knee matters so much.</p>'),
      q: { q: 'Which joint moment is usually the least accurate?', o: ['Hip', 'Ankle', 'They are all the same'], a: 0, why: 'Errors build up segment by segment from the ground, so the hip collects the most.' },
      read: (i) => calcSeg('thigh', i) },
    { title: 'Why the segments matter', scene: 'leg', o: { grf: true, arcs: true }, at: 0.5,
      graph: { sets: ['ankle', 'knee', 'hip'].flatMap((j) => [{ y: kgs(J[j].M), c: C[j], l: j[0].toUpperCase() + j.slice(1) }, { y: kgs(J[j].Ms), c: C[j], dash: [5, 4], w: 1.3 }]), u: 'N·m/kg; dashed = GRF × d only' },
      body: '<p class="big">Full inverse dynamics (solid) against the quick GRF &times; moment arm estimate (dashed). The gap is the segments&rsquo; own weight and motion.</p>'
        + box('look', 'What to look for', '<ul class="key"><li><strong>Ankle:</strong> almost no gap in stance.</li><li><strong>Knee:</strong> a small gap.</li><li><strong>Hip:</strong> the biggest gap, especially as the foot lands and leaves.</li><li>Before contact and after toe-off (outside the shading) there is no GRF at all, yet there are still moments: the muscles are swinging the leg. Only full inverse dynamics can see those.</li></ul>')
        + stuck('<p>The purple arcs show each joint moment as the leg moves: bigger arc, bigger moment; the arrow shows which way the muscles turn the segment below.</p>', '<p>In fast movements (sprinting, kicking, jump landings) the segments accelerate much more, and the quick estimate can be badly wrong at the knee and hip.</p>'),
      q: { q: 'In the swing phase the GRF is zero. Is the knee moment zero too?', o: ['No, the muscles still swing the leg', 'Yes, always', 'Only at the hip'], a: 0, why: 'Accelerating the shank and foot needs a moment even with no ground force.' },
      read: (i) => '<strong>' + (on(i) ? f(pct(i), 0) + '% of stance' : i < D.c0 ? 'before foot contact' : 'after toe-off') + '</strong><div class="calc">' + ['ankle', 'knee', 'hip'].map((j) => j + ' ' + sg(nkg(J[j].M[i]), 2) + (J[j].Ms[i] !== null ? ' (GRF&times;d ' + sg(nkg(J[j].Ms[i]), 2) + ')' : '')).join(' &nbsp; ') + ' N&middot;m/kg</div>' },
    { title: 'Joint power: making or absorbing energy', scene: 'leg', o: { grf: true, arcs: true, power: true }, at: 0.9,
      graph: { sets: [{ y: kgs(J.ankle.P), c: C.ankle, l: 'Ankle', fillPos: true }, { y: kgs(J.knee.P), c: C.knee, l: 'Knee' }, { y: kgs(J.hip.P), c: C.hip, l: 'Hip' }], u: 'W/kg; + generating, − absorbing' },
      body: '<p class="big">A moment on its own does no work. Multiply it by how fast the joint turns and you get <strong>joint power</strong>: is the joint generating energy or absorbing it?</p>'
        + box('eq', 'The equation', eq('<var>P</var> = <var>M</var> &times; &omega;') + '<p>&omega; = joint angular velocity (rad/s). P in watts.</p>')
        + box('look', 'What to look for', '<ul class="key"><li><strong>Positive</strong> (green): moment and rotation the same way: the muscles shorten (concentric) and add energy.</li><li><strong>Negative</strong> (orange): the joint turns against the moment: the muscles lengthen (eccentric) and absorb energy.</li><li>The big burst at the ankle near toe-off is the push-off: the main source of energy in walking.</li></ul>')
        + stuck('<p>The arcs are coloured green when that joint is generating energy and orange when it is absorbing it.</p>', '<p>The area under a power curve is work (J). Joint Moment Analysis reports the positive and negative work at each joint over stance.</p>'),
      q: { q: 'The knee extensors are working while the knee bends. Is knee power positive or negative?', o: ['Negative (absorbing)', 'Positive (generating)', 'Zero'], a: 0, why: 'An extensor moment while the knee flexes means the quadriceps lengthen: eccentric, negative power.' },
      read: (i) => '<strong>' + (on(i) ? f(pct(i), 0) + '% of stance' : 'swing') + '</strong><div class="calc">' + ['ankle', 'knee', 'hip'].map((j) => j + ' ' + sg(nkg(J[j].M[i]), 2) + ' N&middot;m/kg &times; ' + sg(J[j].w[i], 2) + ' rad/s = <b>' + sg(nkg(J[j].P[i]), 2) + ' W/kg</b>').join('<br>') + '</div>' },
    { title: 'Filtering: match the cut-offs', scene: 'leg', o: { grf: true }, at: 0.02,
      graph: { sets: [{ y: kgs(D.Ju.knee.M), c: '#dc2626', l: 'Force not filtered', w: 1.6 }, { y: kgs(J.knee.M), c: '#111827', l: 'Markers and force both 6 Hz' }], u: 'Knee moment, N·m/kg' },
      body: '<p class="big">Accelerations come from differentiating marker positions twice, which magnifies noise, so markers must be smoothed. The force must then be smoothed <strong>the same amount</strong>.</p>'
        + box('look', 'What to look for', '<p>Red: markers filtered at 6 Hz but the force left raw. Just after foot contact the impact is still in the force but has been smoothed out of the leg&rsquo;s accelerations, so they no longer describe the same motion and a false spike appears in the knee moment. Black: both at 6 Hz, no spike (Bisseling and Hof, 2006; Kristianslund et al., 2012).</p>')
        + stuck('<p>Inverse dynamics balances forces against mass &times; acceleration. If one side keeps the impact and the other has it filtered away, the sum is out of balance at exactly that moment.</p>', '<p>Typical cut-offs: about 6 Hz for walking, 10 Hz for running, 15 Hz or more for jumps and landings. Use the same for markers and force, and report it.</p>'),
      q: { q: 'You filter the markers at 8 Hz. What should the force cut-off be?', o: ['8 Hz', '50 Hz', 'Not filtered'], a: 0, why: 'The same cut-off keeps the forces and the accelerations consistent.' },
      read: (i) => '<strong>' + (on(i) ? f(pct(i), 0) + '% of stance' : 'foot not on the plate') + '</strong><div class="calc">knee: matched ' + sg(nkg(J.knee.M[i]), 2) + ', force unfiltered ' + sg(nkg(D.Ju.knee.M[i]), 2) + ' N&middot;m/kg</div>' },
    { title: 'What joint moments can tell you', scene: 'leg', o: { grf: true, arcs: true }, at: 0.5,
      graph: { sets: ['ankle', 'knee', 'hip'].map((j) => ({ y: kgs(J[j].M), c: C[j], l: j[0].toUpperCase() + j.slice(1) })), u: 'N·m/kg, plantarflexor / extensor +' },
      body: '<p class="big">A joint moment is the <strong>net</strong> turning effect of everything crossing the joint. It is a powerful summary, with limits.</p>'
        + '<table class="sum"><thead><tr><th>Joint moments can tell you</th><th>They cannot tell you</th></tr></thead><tbody>'
        + '<tr><td>Which muscle group dominates (e.g. extensors vs flexors)</td><td>How hard each muscle works (co-contraction cancels out)</td></tr>'
        + '<tr><td>When joints generate and absorb energy</td><td>Forces inside the joint (bone-on-bone)</td></tr>'
        + '<tr><td>How load is shared between ankle, knee and hip</td><td>Anything out of the sagittal plane (in 2D)</td></tr></tbody></table>'
        + stuck('<p>If the quadriceps and hamstrings both pull hard, their moments partly cancel: the net knee moment can be small even though both are working. EMG can show that co-contraction.</p>', '<p>Results also depend on marker placement (skin moves over the joints), the segment tables (averages from other people) and the filtering. Report all three.</p>'),
      q: { q: 'The net knee moment is close to zero. What can you conclude?', o: ['Nothing certain about the muscles: they may both be working', 'No knee muscles are active', 'The knee is not moving'], a: 0, why: 'Net means the sum: equal and opposite muscle moments cancel out.' },
      read: (i) => '<strong>' + (on(i) ? f(pct(i), 0) + '% of stance' : 'swing') + '</strong><div class="calc">' + ['ankle', 'knee', 'hip'].map((j) => j + ' ' + sg(nkg(J[j].M[i]), 2)).join(' &nbsp; ') + ' N&middot;m/kg</div>',
      extra: '<p style="margin-top:1rem">That is the whole method. Try it on your own marker and force files.</p><a class="btn" href="../joint-analyser/">Open Joint Moment Analysis &rarr;</a>' }
  ];
}
function calcSeg(s, i) {
  const S0 = D.seg[s], R = D.R[s], j = s === 'foot' ? 'ankle' : s === 'shank' ? 'knee' : 'hip', below = s === 'shank' ? 'foot' : s === 'thigh' ? 'shank' : null;
  const Fdx = below ? -D.R[below].Fx[i] : (on(i) ? D.grf.x[i] : 0), Fdy = below ? -D.R[below].Fy[i] : (on(i) ? D.grf.y[i] : 0), Md = below ? -D.R[below].M[i] : 0;
  const M = D.J[j].M[i], name = j === 'ankle' ? (M >= 0 ? 'plantarflexor' : 'dorsiflexor') : (M >= 0 ? 'extensor' : 'flexor');
  return '<strong>' + (on(i) ? f(pct(i), 0) + '% of stance' : 'foot not on the plate') + '</strong> &nbsp; m = ' + f(S0.m, 2) + ' kg, I = ' + f(S0.I, 3) + ' kg&middot;m&sup2;'
    + '<div class="calc">forces: F<sub>' + j + '</sub> = m a &minus; m g &minus; F<sub>below</sub> = (' + sg(S0.m * S0.ax[i], 1) + ', ' + sg(S0.m * (S0.ay[i] + 9.81), 1) + ') &minus; (' + sg(Fdx, 0) + ', ' + sg(Fdy, 0) + ') = <b>(' + sg(R.Fx[i], 0) + ', ' + sg(R.Fy[i], 0) + ') N</b></div>'
    + '<div class="calc">turning: M<sub>' + j + '</sub> = I&alpha; &minus; (moments of the forces about the centre of mass)' + (below ? ' &minus; M<sub>below</sub>' : '') + ' = ' + sg(R.Ia[i], 2) + ' &minus; ' + sg(R.dM[i] + R.pM[i], 1) + (below ? ' &minus; ' + sg(Md, 1) : '') + ' = <b>' + sg(R.M[i], 1) + ' N&middot;m</b> &rarr; ' + f(Math.abs(nkg(M)), 2) + ' N&middot;m/kg ' + name + '</div>';
}

// ---------- page ----------
let A2 = null;
function layout() {
  const cv = $('cv'), dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr; const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H);
  return { x, W, H };
}
function draw() {
  const st = steps[S.step], { x, W, H } = layout();
  if (st.scene === 'lever') { lever(x, { X0: 0, Y0: 0, W, H }); GR = null; return; }
  const gh = st.graph ? Math.max(150, H * 0.36) : 0;
  legView(x, { X0: 0, Y0: 0, W, H: H - gh }, S.i, st.o || {});
  x.fillStyle = '#334155'; x.font = '600 12px system-ui, sans-serif'; x.textAlign = 'left'; x.fillText(on(S.i) ? f(pct(S.i), 0) + '% of stance' : S.i < D.c0 ? 'before foot contact' : 'after toe-off', 10, 18);
  if (st.graph) { x.fillStyle = '#fff'; x.fillRect(0, H - gh, W, gh); x.strokeStyle = '#e2e8f0'; x.beginPath(); x.moveTo(0, H - gh); x.lineTo(W, H - gh); x.stroke(); graph(x, { X0: 0, Y0: H - gh, W, H: gh }, st.graph.sets, st.graph); }
  else GR = null;
  A2 = { gh, H };
}
function ctrls(st) {
  const el = $('ctrls');
  if (st.ctrls === 'lever') {
    el.hidden = false; $('scrubRow').hidden = true;
    el.innerHTML = '<span class="lbl">Where the force acts</span><input type="range" id="lvD" min="-8" max="18" step="1" value="' + Math.round(S.d * 100) + '"><output id="lvDo">' + Math.round(S.d * 100) + ' cm</output><span class="lbl">Force</span><input type="range" id="lvF" min="0" max="1200" step="50" value="' + S.F + '"><output id="lvFo">' + S.F + ' N</output>';
    $('lvD').addEventListener('input', function () { S.d = +this.value / 100; $('lvDo').textContent = this.value + ' cm'; update(); });
    $('lvF').addEventListener('input', function () { S.F = +this.value; $('lvFo').textContent = this.value + ' N'; update(); });
  } else { el.hidden = true; el.innerHTML = ''; $('scrubRow').hidden = false; }
}
function render() {
  steps = STEPS(); const st = steps[S.step];
  if (st.at !== undefined) S.i = Math.round(D.c0 + st.at * (D.c1 - D.c0));
  $('progress').innerHTML = steps.map((s, k) => '<button type="button" data-s="' + k + '" class="' + (k === S.step ? 'cur' : k < S.step ? 'done' : '') + '">' + (k + 1) + '. ' + s.title + '</button>').join('');
  $('stepCount').textContent = 'Step ' + (S.step + 1) + ' of ' + steps.length + ' · walking, right leg';
  $('stepTitle').textContent = st.title;
  const q = st.q;
  $('stepBody').innerHTML = st.body + '<div class="quiz"><p class="q">Quick check: ' + q.q + '</p><div class="opts">' + q.o.map((o, k) => '<button type="button" data-o="' + k + '">' + o + '</button>').join('') + '</div><p class="fb" hidden></p></div>' + (st.extra || '');
  $('stepBody').querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
    const k = +b.dataset.o, fb = $('stepBody').querySelector('.fb');
    $('stepBody').querySelectorAll('[data-o]').forEach((o) => o.classList.remove('right', 'wrong'));
    b.classList.add(k === q.a ? 'right' : 'wrong'); fb.hidden = false; fb.innerHTML = (k === q.a ? '<strong>Yes.</strong> ' : '<strong>Not quite.</strong> ') + q.why;
  }));
  ctrls(st);
  $('back').disabled = S.step === 0; $('next').disabled = S.step === steps.length - 1;
  history.replaceState(null, '', '#' + (S.step + 1)); stop(); update();
}
function update() { const st = steps[S.step]; $('readout').innerHTML = st.read(S.i); $('t').value = Math.round(S.i / (D.t.length - 1) * 1000); draw(); }
function setI(i) { S.i = Math.max(0, Math.min(D.t.length - 1, Math.round(i))); update(); }
let raf = 0, t0 = 0;
function stop() { S.playing = false; cancelAnimationFrame(raf); $('play').innerHTML = '&#9654; Play'; }
$('play').addEventListener('click', () => {
  if (S.playing) { stop(); return; }
  S.playing = true; $('play').innerHTML = '&#10073;&#10073; Pause'; t0 = performance.now(); let acc = S.i >= D.t.length - 1 ? 0 : S.i;
  const step = (now) => { if (!S.playing) return; acc += (now - t0) / 1000 * D.fs * 0.4; t0 = now; if (acc > D.t.length - 1) acc = 0; S.i = Math.round(acc); update(); raf = requestAnimationFrame(step); };
  raf = requestAnimationFrame(step);
});
$('progress').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) { S.step = +b.dataset.s; render(); } });
$('back').addEventListener('click', () => { if (S.step > 0) { S.step--; render(); } });
$('next').addEventListener('click', () => { S.step++; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
$('t').addEventListener('input', function () { stop(); setI(this.value / 1000 * (D.t.length - 1)); });
const cv = $('cv');
function fromPointer(e) {
  if (!GR || !A2) return; const r = cv.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
  if (py < A2.H - A2.gh) return;
  const p0 = pct(0), p1 = pct(D.t.length - 1), p = p0 + (px - GR.L) / (GR.R - GR.L) * (p1 - p0); stop(); setI(D.c0 + p / 100 * (D.c1 - D.c0));
}
cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); fromPointer(e); });
cv.addEventListener('pointermove', (e) => { if (e.buttons || e.pointerType === 'mouse') fromPointer(e); });
document.addEventListener('keydown', (e) => { if (e.target.tagName === 'INPUT') return; if (e.key === 'ArrowRight') { stop(); setI(S.i + (e.shiftKey ? 10 : 1)); } if (e.key === 'ArrowLeft') { stop(); setI(S.i - (e.shiftKey ? 10 : 1)); } });
window.addEventListener('resize', () => { if (steps) draw(); });
window.addEventListener('hashchange', () => { const m = location.hash.match(/^#(\d+)$/); if (m && +m[1] - 1 !== S.step) { S.step = Math.max(0, Math.min(steps.length - 1, +m[1] - 1)); render(); } });
(async () => {
  D = await (await fetch('data/walk.json')).json(); BW = D.mass * 9.81;
  const m = location.hash.match(/^#(\d+)$/); if (m) S.step = Math.max(0, Math.min(9, +m[1] - 1));
  render();
})();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
