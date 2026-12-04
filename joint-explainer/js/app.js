// Segment to Moment: how net joint moments come from a force plate and markers (2D inverse dynamics), step by step,
// on a real walking stance. The numbers are from Joint Moment Analysis's own code (invdyn.js), saved in data/walk.json.
const $ = (id) => document.getElementById(id);
const f = (x, d = 0) => (Number.isFinite(x) ? x.toFixed(d) : '–');
const sg = (x, d = 0) => (!Number.isFinite(x) ? '–' : (x < 0 ? '&minus;' : '') + Math.abs(x).toFixed(d));
const C = { grf: '#dc2626', mom: '#7c3aed', ankle: '#0f766e', knee: '#1d4ed8', hip: '#b91c1c', joint: '#2563eb', w: '#64748b', seg: '#334155', gen: '#16a34a', abs: '#ea580c' };
const JN = { ankle: 'ankle', knee: 'knee', hip: 'hip' }, BELOW = { ankle: 'foot', knee: 'shank', hip: 'thigh' };
const S = { step: 0, i: 0, d: 0.08, F: 700, mass: 75, playing: false };
const PART = document.body.dataset.part === '2' ? 2 : 1;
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
const ang = (a, b, i) => Math.atan2(D.P[b].y[i] - D.P[a].y[i], D.P[b].x[i] - D.P[a].x[i]); // the line a -> b, anticlockwise from horizontal
const SEGA = { foot: ['heel', 'toe'], shank: ['ankle', 'knee'], thigh: ['knee', 'hip'] };
const segAng = (s, i) => (s === 'pelvis' ? ang('psis', 'asis', i) + Math.PI / 2 : ang(SEGA[s][0], SEGA[s][1], i));
const deg = (r) => r * 180 / Math.PI;
const dt = () => 1 / D.fs;
// rate of change of a joint angle (deg/s), central difference, and the angular velocity in the direction the moment acts
const dAng = (j, i) => { const a = D.J[j].ang; if (i < 1 || i >= a.length - 1 || a[i - 1] === null || a[i + 1] === null) return NaN; return (a[i + 1] - a[i - 1]) / (2 * dt()); };
const wMom = (j, i) => -dAng(j, i) * Math.PI / 180; // ankle: plantarflexing +, knee and hip: extending +
const wJ = (j, i) => (D.J[j].w[i] === null ? NaN : (j === 'knee' ? 1 : -1) * D.J[j].w[i]);
function cumWork(j) { const P = D.J[j].P, out = P.map(() => null); let w = 0; out[D.c0] = 0; for (let i = D.c0 + 1; i <= D.c1; i++) { w += (P[i] + P[i - 1]) / 2 * dt(); out[i] = w; } return out; }
function workSplit(j, i1) { const P = D.J[j].P; let pos = 0, neg = 0; for (let i = D.c0 + 1; i <= Math.min(i1, D.c1); i++) { const a = (P[i] + P[i - 1]) / 2 * dt(); if (a > 0) pos += a; else neg += a; } return { pos, neg }; }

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
  const g = { X, Y, sc, fsc, area };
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
  if (o.cmLab) ['foot', 'shank', 'thigh'].forEach((sN) => { const c = cm(sN, i), fr = { thigh: 0.1416, shank: 0.0433, foot: 0.0137 }[sN]; label(x, sN + ' ' + f(fr * S.mass, 1) + ' kg', X(c.x) + 12, Y(c.y) + (sN === 'foot' ? -12 : 4), '#111827'); });
  if (o.segAng) drawSegAngles(x, g, i);
  if (o.jointAng) drawJointAngles(x, g, i, o.jointAng);
  if (o.diff) drawDiff(x, g, i);
  if (o.zoom) fbd(x, g, i, o.zoom);
  // joint moments as arcs
  if (o.arcs) ['ankle', 'knee', 'hip'].forEach((j) => { const M = D.J[j].M[i]; if (M === null) return; const onDist = j === 'knee' ? M : -M, r = Math.max(8, Math.min(60, Math.sqrt(Math.abs(M) / D.mass) * 32)); const col = o.power ? (D.J[j].P[i] >= 0 ? C.gen : C.abs) : C.mom; marc(x, X(D.P[j].x[i]), Y(D.P[j].y[i]), r, onDist > 0, col, ''); });
  x.restore();
  return g;
}
// arc between two screen directions (radians, screen coordinates) around (cx, cy)
function sarc(x, cx, cy, r, a1, a2, col, lab, lx, ly) {
  let d = a2 - a1; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  x.globalAlpha = 0.22; x.fillStyle = col; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, r, a1, a1 + d, d < 0); x.closePath(); x.fill(); x.globalAlpha = 1;
  x.strokeStyle = col; x.lineWidth = 3; x.beginPath(); x.arc(cx, cy, r, a1, a1 + d, d < 0); x.stroke();
  if (lab) { const am = a1 + d / 2; label(x, lab, lx !== undefined ? lx : cx + (r + 8) * Math.cos(am), ly !== undefined ? ly : cy + (r + 8) * Math.sin(am) + 4, col); }
}
function ray(x, px, py, a, L, col, dash) { x.strokeStyle = col; x.lineWidth = 1.6; if (dash) x.setLineDash([5, 4]); x.beginPath(); x.moveTo(px, py); x.lineTo(px + L * Math.cos(a), py + L * Math.sin(a)); x.stroke(); x.setLineDash([]); }
function drawSegAngles(x, g, i) {
  const { X, Y } = g, cols = { thigh: '#b91c1c', shank: '#1d4ed8', foot: '#0f766e' };
  ['thigh', 'shank', 'foot'].forEach((s) => { const a = D.P[SEGA[s][0]], px = X(a.x[i]), py = Y(a.y[i]), th = segAng(s, i); ray(x, px, py, 0, 70, '#64748b', true); sarc(x, px, py, s === 'foot' ? 34 : 44, 0, -th, cols[s], s + ' ' + f(deg(th), 0) + '°'); });
}
function drawJointAngles(x, g, i, which) {
  const { X, Y } = g, sc = (k) => ({ x: X(D.P[k].x[i]), y: Y(D.P[k].y[i]) }), dir = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
  const show = (j) => which === true || which === j;
  if (show('knee')) { const h = sc('hip'), k = sc('knee'), a = sc('ankle'), ext = dir(h, k), sh = dir(k, a); ray(x, k.x, k.y, ext, 95, '#94a3b8', true); sarc(x, k.x, k.y, 70, ext, sh, '#1d4ed8', 'knee flexion ' + f(D.J.knee.ang[i], 0) + '°', k.x + 16, k.y - 6); }
  if (show('ankle')) { const a = sc('ankle'), k = sc('knee'), hl = sc('heel'), t = sc('toe'), up = dir(a, k), perp = up + Math.PI / 2, ft = dir(hl, t); ray(x, a.x, a.y, perp, 75, '#94a3b8', true); ray(x, a.x, a.y, ft, 75, '#0f766e', false); sarc(x, a.x, a.y, 60, perp, ft, '#0f766e', 'ankle ' + (D.J.ankle.ang[i] >= 0 ? 'dorsiflexion ' : 'plantarflexion ') + f(Math.abs(D.J.ankle.ang[i]), 0) + '°', a.x + 50, a.y - 12); }
  if (show('hip') && D.P.asis) { const h = sc('hip'), k = sc('knee'), pu = -(segAng('pelvis', i)), down = pu + Math.PI, th = dir(h, k); ray(x, h.x, h.y, pu, 70, '#94a3b8', true); ray(x, h.x, h.y, down, 105, '#94a3b8', true); sarc(x, h.x, h.y, 80, down, th, '#b91c1c', 'hip flexion ' + f(D.J.hip.ang[i], 0) + '°'); }
}
function drawDiff(x, g, i) {
  const { X, Y, area } = g, s = D.seg.shank, n = D.t.length;
  for (let q = Math.max(0, i - 12); q <= Math.min(n - 1, i + 12); q++) dot(x, X(s.cmx[q]), Y(s.cmy[q]), 2.2, 'rgba(29,78,216,.35)');
  dot(x, X(s.cmx[i]), Y(s.cmy[i]), 5, '#1d4ed8');
  if (i < 1 || i >= n - 1) return;
  // magnified inset: the three frames are only millimetres apart
  const bw = Math.min(230, area.W * 0.42), bh = 140, bx = area.X0 + area.W - bw - 10, by = area.Y0 + 28;
  const qs = [i - 1, i, i + 1], xs = qs.map((q) => s.cmx[q]), ys = qs.map((q) => s.cmy[q]);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys), 0.002), k = Math.min(bw, bh) * 0.55 / span;
  const mx = (v) => bx + bw / 2 + (v - s.cmx[i]) * k, my = (v) => by + bh / 2 + 6 - (v - s.cmy[i]) * k;
  x.fillStyle = 'rgba(255,255,255,.95)'; x.strokeStyle = '#1d4ed8'; x.lineWidth = 1.2; x.beginPath(); x.rect(bx, by, bw, bh); x.fill(); x.stroke();
  x.strokeStyle = 'rgba(29,78,216,.5)'; x.setLineDash([3, 3]); x.beginPath(); x.moveTo(X(s.cmx[i]), Y(s.cmy[i])); x.lineTo(bx, by + bh / 2); x.stroke(); x.setLineDash([]);
  label(x, 'zoomed ×' + Math.round(k / g.sc), bx + 6, by + 14, '#475569');
  x.strokeStyle = '#94a3b8'; x.lineWidth = 1.5; x.beginPath(); qs.forEach((q, m) => (m ? x.lineTo(mx(xs[m]), my(ys[m])) : x.moveTo(mx(xs[m]), my(ys[m])))); x.stroke();
  qs.forEach((q, m) => { dot(x, mx(xs[m]), my(ys[m]), 6, m === 1 ? '#1d4ed8' : '#fff', '#1d4ed8'); label(x, ['i−1', 'i', 'i+1'][m], mx(xs[m]) - 8, my(ys[m]) + (m === 1 ? -12 : 22), '#1d4ed8'); });
  label(x, 'shank centre of mass', bx + 6, by + bh - 8, '#1d4ed8');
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
  if (PART === 2) return STEPS2();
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
    { title: 'What we need to know about each segment', scene: 'leg', o: { cm: true, cmLab: true }, ctrls: 'mass', at: 0.4,
      body: '<p class="big">Before Newton&rsquo;s laws can be used, each segment needs three numbers: its <strong>mass</strong>, where its <strong>centre of mass</strong> is, and its <strong>moment of inertia</strong> (how hard it is to start it turning).</p>'
        + box('eq', 'From tables of average people (de Leva, 1996, male)', '<table class="sum"><thead><tr><th></th><th>Mass</th><th>Centre of mass</th><th>Radius of gyration</th></tr></thead><tbody><tr><td>Thigh</td><td>14.16% of body mass</td><td>40.95% from the hip</td><td>32.9% of its length</td></tr><tr><td>Shank</td><td>4.33%</td><td>44.59% from the knee</td><td>24.9%</td></tr><tr><td>Foot</td><td>1.37%</td><td>44.15% from the heel</td><td>24.5%</td></tr></tbody></table>' + eq('<var>I</var> = <var>m</var> (<var>k L</var>)&sup2;') + '<p><var>L</var> = segment length from the markers; <var>k</var> = radius of gyration as a fraction of it.</p>')
        + box('look', 'What to look for', '<p>The white-and-black dots are each segment&rsquo;s centre of mass. Change the body mass with the slider: every segment&rsquo;s mass and inertia change in proportion. The thigh is about ten times heavier than the foot, which is why it matters most at the hip.</p>')
        + stuck('<p>The radius of gyration is the distance from the centre of mass at which you could squash all the segment&rsquo;s mass into one point and it would be just as hard to turn.</p>', '<p>These are averages from other people (de Leva adjusted Zatsiorsky&rsquo;s measurements of young adults). For a very muscular or very young athlete they are less accurate, and that error ends up in the knee and hip moments.</p>'),
      q: { q: 'A 60 kg athlete. Roughly what does one thigh weigh?', o: ['8.5 kg', '0.8 kg', '25 kg'], a: 0, why: '14.16% of 60 kg is 8.5 kg.' },
      read: () => '<div class="calc">' + ['thigh', 'shank', 'foot'].map((s) => { const fr = { thigh: [0.1416, 0.329], shank: [0.0433, 0.249], foot: [0.0137, 0.245] }[s], m = fr[0] * S.mass, L = D.seg[s].L, I = m * (fr[1] * L) ** 2; return s + ': m = ' + f(fr[0] * 100, 2) + '% &times; ' + S.mass + ' = <b>' + f(m, 2) + ' kg</b>, L = ' + f(L, 3) + ' m, I = ' + f(m, 2) + ' &times; (' + fr[1] + ' &times; ' + f(L, 3) + ')&sup2; = <b>' + f(I, 4) + ' kg&middot;m&sup2;</b>'; }).join('<br>') + '</div>' },
    { title: 'Accelerations from the markers', scene: 'leg', o: { cm: true, diff: true }, at: 0.85,
      graph: { sets: [{ y: D.seg.shank.ax, c: '#1d4ed8', l: 'Shank centre of mass, forwards' }, { y: D.seg.shank.ay, c: '#7c3aed', l: 'Up' }], u: 'acceleration (m/s²)' },
      body: '<p class="big">Newton&rsquo;s second law needs each segment&rsquo;s <strong>acceleration</strong>. The markers only give <strong>positions</strong>, frame by frame, so acceleration comes from how position changes, and how that change changes.</p>'
        + box('eq', 'Central differences (Winter, 2009)', eq('<var>v</var><sub>i</sub> = (<var>x</var><sub>i+1</sub> &minus; <var>x</var><sub>i&minus;1</sub>) &divide; 2&Delta;<var>t</var>') + eq('<var>a</var><sub>i</sub> = (<var>x</var><sub>i+1</sub> &minus; 2<var>x</var><sub>i</sub> + <var>x</var><sub>i&minus;1</sub>) &divide; &Delta;<var>t</var>&sup2;') + '<p>&Delta;<var>t</var> = 1 &divide; 150 Hz = 0.0067 s. The same with each segment&rsquo;s angle gives its angular velocity &omega; and angular acceleration &alpha;.</p>')
        + box('look', 'What to look for', '<p>The three ringed dots are the shank&rsquo;s centre of mass in the frame before, this frame and the frame after. The graph is its acceleration. It swings most as the foot lands and as it leaves the ground.</p>')
        + stuck('<p>Dividing a tiny change in position (millimetres) by a tiny time squared turns any small wobble in the markers into a big jump in acceleration. That is why the markers are smoothed (filtered) first: see step 10.</p>', '<p>The readout does the sum for this frame. The positions are already filtered at 6 Hz.</p>'),
      q: { q: 'A marker is at 1.000, 1.010 and 1.022 m in three frames 0.01 s apart. What is its acceleration?', o: ['20 m/s²', '1.1 m/s', '2 m/s²'], a: 0, why: '(1.022 &minus; 2 &times; 1.010 + 1.000) &divide; 0.01&sup2; = 0.002 &divide; 0.0001 = 20 m/s&sup2;.' },
      read: (i) => { const s = D.seg.shank; if (i < 1 || i >= D.t.length - 1) return 'Move away from the very ends.'; const h = dt(), y0 = s.cmy[i - 1], y1 = s.cmy[i], y2 = s.cmy[i + 1], x0 = s.cmx[i - 1], x1 = s.cmx[i], x2 = s.cmx[i + 1]; return '<strong>' + (on(i) ? f(pct(i), 0) + '% of stance' : 'foot off the plate') + '</strong><div class="calc">forwards: (' + f(x2, 6) + ' &minus; 2 &times; ' + f(x1, 6) + ' + ' + f(x0, 6) + ') &divide; ' + f(h, 5) + '&sup2; = <b>' + sg((x2 - 2 * x1 + x0) / (h * h), 2) + ' m/s&sup2;</b></div><div class="calc">up: (' + f(y2, 4) + ' &minus; 2 &times; ' + f(y1, 4) + ' + ' + f(y0, 4) + ') &divide; ' + f(h, 4) + '&sup2; = <b>' + sg((y2 - 2 * y1 + y0) / (h * h), 2) + ' m/s&sup2;</b></div>'; } },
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
      extra: '<p style="margin-top:1rem">That is how a joint moment is worked out. Part 2 turns moments into joint angles, angular velocities, power and work.</p><a class="btn" href="power.html">Part 2: Moment to Power &rarr;</a> <a class="btn ghost" href="../joint-analyser/">Joint Moment Analysis</a>' }
  ];
}
// ---------- Part 2: Moment to Power ----------
const NAME = { ankle: ['plantarflexor', 'dorsiflexor'], knee: ['extensor', 'flexor'], hip: ['extensor', 'flexor'] };
const MOVE = { ankle: ['plantarflexing', 'dorsiflexing'], knee: ['extending', 'flexing'], hip: ['extending', 'flexing'] };
const cap = (t) => t[0].toUpperCase() + t.slice(1);
const stanceTxt = (i) => (on(i) ? f(pct(i), 0) + '% of stance' : i < D.c0 ? 'before foot contact' : 'after toe-off');
function STEPS2() {
  const J = D.J, n = D.t.length, idx = [...Array(n).keys()], JS = ['ankle', 'knee', 'hip'];
  const segDeg = (s) => idx.map((i) => deg(segAng(s, i)));
  const wArr = (j) => idx.map((i) => { const v = wJ(j, i); return Number.isFinite(v) ? v : null; });
  const Pkg = (j) => kgs(J[j].P), Wkg = (j) => kgs(cumWork(j));
  const support = idx.map((i) => (J.ankle.M[i] === null ? null : (J.ankle.M[i] + J.knee.M[i] + J.hip.M[i]) / D.mass));
  const mrow = (j, i) => { const M = J[j].M[i], w = wJ(j, i), P = J[j].P[i]; return '<div class="calc">' + j + ': P = M &times; &omega; = ' + sg(nkg(M), 2) + ' &times; ' + sg(w, 2) + ' = <b>' + sg(nkg(P), 2) + ' W/kg</b> <span style="color:' + (P >= 0 ? C.gen : C.abs) + '">' + (P >= 0 ? 'generating' : 'absorbing') + '</span><br><span style="color:#64748b;font-size:.82rem">' + NAME[j][M >= 0 ? 0 : 1] + ' moment (N&middot;m/kg), joint ' + MOVE[j][w >= 0 ? 0 : 1] + ' (rad/s)</span></div>'; };
  return [
    { title: 'Segment angles', scene: 'leg', o: { segAng: true }, at: 0.15,
      graph: { sets: [{ y: segDeg('thigh'), c: '#b91c1c', l: 'Thigh' }, { y: segDeg('shank'), c: '#1d4ed8', l: 'Shank' }, { y: segDeg('foot'), c: '#0f766e', l: 'Foot' }], u: 'degrees from the forwards horizontal' },
      body: '<p class="big">Everything in Part 2 starts with angles. First, each segment&rsquo;s <strong>absolute</strong> angle: the direction it points, measured anticlockwise from the horizontal (the direction of walking).</p>'
        + box('eq', 'From two markers (Robertson et al., 2014, ch. 2)', eq('&theta; = atan2(<var>y</var><sub>2</sub> &minus; <var>y</var><sub>1</sub>, <var>x</var><sub>2</sub> &minus; <var>x</var><sub>1</sub>)') + '<p>Thigh: knee &rarr; hip. Shank: ankle &rarr; knee. Foot: heel &rarr; toe. atan2 is the &ldquo;inverse tan&rdquo; that keeps track of which quarter of the circle the line points into, so it works for any angle.</p>')
        + box('look', 'What to look for', '<ul class="key"><li>The dashed lines are horizontal. Each arc is that segment&rsquo;s angle.</li><li>A segment pointing straight up is 90&deg;. The shank tips past 90&deg; as the body rolls over the foot.</li><li>The foot is about 0&deg; when flat, and rises as the heel lifts.</li></ul>')
        + stuck('<p>Think of a clock hand that starts pointing forwards (3 o&rsquo;clock) and turns anticlockwise: straight up is 90&deg;, straight back is 180&deg;.</p>', '<p>The readout uses the marker positions at this frame. Angles here are in a fixed lab frame: these are the angles inverse dynamics uses for &omega; and &alpha; in Part 1.</p>'),
      q: { q: 'The knee marker is 0.30 m forwards and 0.40 m up from the ankle marker. What is the shank angle?', o: ['53°', '37°', '90°'], a: 0, why: 'atan2(0.40, 0.30) = 53&deg;.' },
      read: (i) => '<strong>' + stanceTxt(i) + '</strong>' + ['thigh', 'shank', 'foot'].map((sN) => { const [a, b] = SEGA[sN], dx = D.P[b].x[i] - D.P[a].x[i], dy = D.P[b].y[i] - D.P[a].y[i]; return '<div class="calc">' + sN + ': atan2(' + sg(dy, 3) + ', ' + sg(dx, 3) + ') = <b>' + f(deg(Math.atan2(dy, dx)), 1) + '&deg;</b></div>'; }).join('') },
    { title: 'Joint angles', scene: 'leg', o: { jointAng: true }, at: 0.15,
      graph: { sets: JS.map((j) => ({ y: J[j].ang, c: C[j], l: cap(j) })), u: 'degrees: ankle dorsiflexion +, knee and hip flexion +' },
      body: '<p class="big">A joint angle is <strong>relative</strong>: one segment compared with the next. It is the difference between two segment angles, adjusted so that standing upright is about 0&deg;.</p>'
        + '<table class="sum"><thead><tr><th>Joint</th><th>Equation</th><th>Positive means</th></tr></thead><tbody>'
        + '<tr><td>Hip</td><td>&theta;<sub>thigh</sub> &minus; &theta;<sub>pelvis</sub></td><td>Flexion (thigh forwards of the pelvis)</td></tr>'
        + '<tr><td>Knee</td><td>&theta;<sub>thigh</sub> &minus; &theta;<sub>shank</sub></td><td>Flexion (bent)</td></tr>'
        + '<tr><td>Ankle</td><td>90&deg; &minus; (&theta;<sub>shank</sub> &minus; &theta;<sub>foot</sub>)</td><td>Dorsiflexion (toes towards the shin)</td></tr></tbody></table>'
        + box('look', 'What to look for', '<ul class="key"><li>The dashed grey line carries on from the segment above. The arc is how far the segment below has turned away from it.</li><li>The knee bends to about 15&deg; just after contact (absorbing the landing), straightens in mid-stance, then bends quickly before toe-off.</li><li>The ankle starts slightly plantarflexed, dorsiflexes as the shank rolls forwards over the foot, then plantarflexes hard at push-off.</li></ul>')
        + stuck('<p>Straight leg: thigh and shank point the same way, so their angles are equal and the knee angle is 0&deg;. Bend the knee and the shank tips back relative to the thigh.</p>', '<p>Different labs and software use different zeros and signs (e.g. some call the ankle 90&deg; when neutral). Always say which convention you used. The pelvis angle comes from the ASIS and PSIS markers, so the hip angle depends on where they were placed.</p>'),
      q: { q: 'Thigh at 100° and shank at 80°. What is the knee angle?', o: ['20° flexion', '180°', '20° extension'], a: 0, why: '100 &minus; 80 = 20&deg;; positive is flexion.' },
      read: (i) => { const th = deg(segAng('thigh', i)), sh = deg(segAng('shank', i)), ft = deg(segAng('foot', i)), pv = deg(segAng('pelvis', i)); return '<strong>' + stanceTxt(i) + '</strong><div class="calc">hip: ' + f(th, 1) + ' &minus; ' + f(pv, 1) + ' = <b>' + sg(th - pv, 1) + '&deg;</b> flexion</div><div class="calc">knee: ' + f(th, 1) + ' &minus; ' + f(sh, 1) + ' = <b>' + sg(th - sh, 1) + '&deg;</b> flexion</div><div class="calc">ankle: 90 &minus; (' + f(sh, 1) + ' &minus; ' + f(ft, 1) + ') = <b>' + sg(90 - (sh - ft), 1) + '&deg;</b> ' + (90 - (sh - ft) >= 0 ? 'dorsiflexion' : 'plantarflexion') + '</div>'; } },
    { title: 'Angular velocity', scene: 'leg', o: { jointAng: 'knee' }, at: 0.75,
      graph: { sets: JS.map((j) => ({ y: wArr(j), c: C[j], l: cap(j) })), u: 'rad/s: ankle plantarflexing +, knee and hip extending +' },
      body: '<p class="big">How fast the joint angle is changing. Like acceleration in Part 1, it comes from the change between the frame before and the frame after.</p>'
        + box('eq', 'Central difference, then into radians', eq('&omega;<sub>i</sub> = (&theta;<sub>i+1</sub> &minus; &theta;<sub>i&minus;1</sub>) &divide; 2&Delta;<var>t</var>') + eq('rad/s = deg/s &times; &pi; &divide; 180') + '<p>Power needs radians: with &omega; in rad/s, N&middot;m &times; rad/s gives watts.</p>')
        + box('look', 'What to look for', '<ul class="key"><li>The sign is chosen to match the moments: <strong>+ = plantarflexing or extending</strong>, the same direction as a plantarflexor or extensor moment. That makes the next step simple.</li><li>The ankle&rsquo;s biggest value is at push-off, when it plantarflexes fast.</li><li>The knee flexes quickly (negative) just before toe-off.</li></ul>')
        + stuck('<p>If the knee angle goes from 30&deg; to 34&deg; in 0.0133 s (two frames at 150 Hz), it is flexing at 4 &divide; 0.0133 = 300&deg;/s, which is 5.2 rad/s.</p>', '<p>Choosing &ldquo;extending = +&rdquo; for a flexion angle means the sign flips: &omega; = &minus;d(flexion)/d<var>t</var>. Software differs, so check the convention before comparing to published curves.</p>'),
      q: { q: 'The knee angle goes from 40° to 30° flexion in 0.1 s. Which way, and how fast?', o: ['Extending at 100°/s (1.75 rad/s)', 'Flexing at 100°/s', 'Extending at 10°/s'], a: 0, why: 'A fall in flexion is extension: 10 &divide; 0.1 = 100&deg;/s, &times; &pi;/180 = 1.75 rad/s.' },
      read: (i) => { const a = J.knee.ang; if (i < 1 || i >= n - 1) return 'Move away from the very ends.'; const dd = (a[i + 1] - a[i - 1]) / (2 * dt()); return '<strong>' + stanceTxt(i) + '</strong><div class="calc">knee: (' + f(a[i + 1], 2) + ' &minus; ' + f(a[i - 1], 2) + ') &divide; (2 &times; ' + f(dt(), 4) + ') = ' + sg(dd, 0) + '&deg;/s flexing = <b>' + sg(-dd * Math.PI / 180, 2) + ' rad/s</b> (' + (dd <= 0 ? 'extending' : 'flexing') + ')</div><div class="calc">' + JS.map((j) => j + ' ' + sg(wJ(j, i), 2)).join(' &nbsp; ') + ' rad/s</div>'; } },
    { title: 'Joint power: P = M × ω', scene: 'leg', o: { grf: true, arcs: true, power: true, grfLab: false }, at: 0.88,
      graph: { sets: JS.map((j) => ({ y: Pkg(j), c: C[j], l: cap(j) })), u: 'W/kg, + generating / − absorbing' },
      body: '<p class="big">Joint power is the rate the muscles crossing the joint put energy in or take it out. It is simply the moment times the angular velocity.</p>'
        + box('eq', 'The equation (Winter, 2009, ch. 6)', eq('<var>P</var> = <var>M</var> &times; &omega;') + '<p><var>M</var> in N&middot;m, &omega; in rad/s, <var>P</var> in watts (W). Divide by body mass for W/kg.</p>')
        + '<table class="sum"><thead><tr><th></th><th>Joint turning the same way as the moment (&omega; +)</th><th>Joint turning against the moment (&omega; &minus;)</th></tr></thead><tbody>'
        + '<tr><td>Extensor / plantarflexor moment (+)</td><td style="color:' + C.gen + '"><b>+ generating</b>: concentric</td><td style="color:' + C.abs + '"><b>&minus; absorbing</b>: eccentric</td></tr>'
        + '<tr><td>Flexor / dorsiflexor moment (&minus;)</td><td style="color:' + C.abs + '"><b>&minus; absorbing</b>: eccentric</td><td style="color:' + C.gen + '"><b>+ generating</b>: concentric</td></tr></tbody></table>'
        + box('look', 'What to look for', '<p>The arcs turn <span style="color:' + C.gen + '">green</span> when a joint generates and <span style="color:' + C.abs + '">orange</span> when it absorbs. Press <strong>Play</strong>. The ankle&rsquo;s push-off burst is the biggest power in walking.</p>')
        + stuck('<p>Same sign = muscles shortening while they pull (concentric, like lifting a weight up). Opposite signs = muscles lengthening while they pull (eccentric, like lowering a weight slowly).</p>', '<p>&ldquo;Concentric&rdquo; and &ldquo;eccentric&rdquo; here describe the net muscle group, not each muscle. Tendons also store and return energy, so absorbing then generating can partly be elastic recoil (e.g. the Achilles at push-off).</p>'),
      q: { q: 'Knee extensor moment +1.0 N·m/kg while the knee flexes at 2 rad/s. What is the power?', o: ['−2 W/kg, absorbing', '+2 W/kg, generating', '0 W/kg'], a: 0, why: 'Flexing is &omega; = &minus;2 rad/s against an extensor moment: 1.0 &times; &minus;2 = &minus;2 W/kg. The quadriceps are working eccentrically.' },
      read: (i) => '<strong>' + stanceTxt(i) + '</strong>' + JS.map((j) => mrow(j, i)).join('') },
    { title: 'Reading a power curve', scene: 'leg', o: { grf: true, arcs: true, power: true, jointAng: 'ankle', grfLab: false }, at: 0.5,
      graph: { sets: [{ y: Pkg('ankle'), c: C.ankle, l: 'Ankle power', fillPos: true }], u: 'W/kg, + generating / − absorbing' },
      body: '<p class="big">Power curves are read in bursts. Each burst is named by joint and order (Winter, 2009): A1, A2 for the ankle; K1&ndash;K4 for the knee; H1&ndash;H3 for the hip.</p>'
        + box('look', 'The ankle in walking', '<ul class="key"><li><strong>A1 (orange, mid-stance):</strong> the shank rolls forwards over the foot (dorsiflexing) while the calf muscles hold it back (plantarflexor moment). The calf absorbs energy, and some goes into stretching the Achilles tendon.</li><li><strong>A2 (green, push-off):</strong> the plantarflexor moment is still large and the ankle now plantarflexes fast. Large power generation: the main push of each step.</li></ul>')
        + box('eq', 'Ask three questions of every burst', '<ol class="key"><li>Which way is the moment? (Which muscle group is dominant?)</li><li>Which way is the joint turning?</li><li>Same way = generating; opposite = absorbing.</li></ol>')
        + stuck('<p>Move the slider into the orange area and read the readout: plantarflexor moment, dorsiflexing joint, so absorbing. Then into the green area: both plantarflexing, so generating.</p>', '<p>Similar reasoning for the knee: K1 (absorption just after contact, quadriceps eccentric), K2 (generation as the knee straightens), K3 (absorption around toe-off). Real curves vary: in this trial the knee bursts are small, as is common in slow walking.</p>'),
      q: { q: 'In A1 the ankle has a plantarflexor moment and is dorsiflexing. What are the calf muscles doing?', o: ['Working eccentrically, absorbing energy', 'Working concentrically, generating energy', 'Nothing'], a: 0, why: 'Moment and motion are opposite, so power is negative: the calf lengthens while it pulls.' },
      read: (i) => '<strong>' + stanceTxt(i) + '</strong>' + mrow('ankle', i) },
    { title: 'Work: the area under power', scene: 'leg', o: { grf: true, arcs: true, power: true, grfLab: false }, at: 1,
      graph: { sets: JS.map((j) => ({ y: Wkg(j), c: C[j], l: cap(j) })), u: 'cumulative work from foot contact, J/kg' },
      body: '<p class="big">Power is the rate of doing work, so <strong>work is the area under the power curve</strong>. Add the area slice by slice through stance.</p>'
        + box('eq', 'Trapezium rule', eq('<var>W</var> = &Sigma; &frac12;(<var>P</var><sub>i</sub> + <var>P</var><sub>i&minus;1</sub>) &times; &Delta;<var>t</var>') + '<p>Positive slices are <strong>positive work</strong> (energy generated), negative slices are <strong>negative work</strong> (energy absorbed). Report them separately: a joint that absorbs 0.3 J/kg and generates 0.3 J/kg has a net work of zero but did a lot.</p>')
        + box('look', 'What to look for', '<ul class="key"><li>The graph is the running total from foot contact. It falls while a joint absorbs and rises while it generates.</li><li>The ankle&rsquo;s line dips during A1 then climbs steeply in A2: the ankle does most of the positive work in walking.</li><li>Move the slider: the readout splits the work so far into positive and negative.</li></ul>')
        + stuck('<p>Each slice is a thin trapezium: its width is the time between frames (0.0067 s), its height the average of the two powers either side.</p>', '<p>The units: W &times; s = J. Divide by body mass for J/kg. Total positive work across ankle, knee and hip is one way to compare how hard different techniques are.</p>'),
      q: { q: 'A joint generates a steady 2 W/kg for 0.1 s. How much work?', o: ['0.2 J/kg', '20 J/kg', '2 J/kg'], a: 0, why: '2 &times; 0.1 = 0.2 J/kg.' },
      read: (i) => { if (i <= D.c0) return 'Move into stance: work is added up from foot contact.'; return '<strong>' + stanceTxt(Math.min(i, D.c1)) + '</strong>' + JS.map((j) => { const w = workSplit(j, i); return '<div class="calc">' + j + ': +' + f(w.pos / D.mass, 3) + ' and ' + sg(w.neg / D.mass, 3) + ' &rarr; net <b>' + sg((w.pos + w.neg) / D.mass, 3) + ' J/kg</b></div>'; }).join('') + (i > D.c1 ? '<p class="muted small">Stance has ended: these are the totals for the step.</p>' : ''); } },
    { title: 'Normalising and the support moment', scene: 'leg', o: { grf: true, arcs: true }, at: 0.3,
      graph: { sets: [{ y: support, c: '#111827', l: 'Support moment', w: 3 }].concat(JS.map((j) => ({ y: kgs(J[j].M), c: C[j], l: cap(j), w: 1.3 }))), u: 'N·m/kg, extensor / plantarflexor +' },
      body: '<p class="big">To compare people and trials fairly, results are scaled to body size and time is scaled to the movement.</p>'
        + '<table class="sum"><thead><tr><th>Raw</th><th>Normalised</th><th>Why</th></tr></thead><tbody>'
        + '<tr><td>Moment, N&middot;m</td><td>N&middot;m/kg</td><td>A heavier person needs bigger moments for the same movement</td></tr>'
        + '<tr><td>Power, W</td><td>W/kg</td><td>The same</td></tr><tr><td>Work, J</td><td>J/kg</td><td>The same</td></tr>'
        + '<tr><td>Time, s</td><td>% of stance</td><td>Lets slow and fast steps be averaged and compared</td></tr></tbody></table>'
        + box('eq', 'The support moment (Winter, 1980)', eq('<var>M</var><sub>support</sub> = <var>M</var><sub>hip</sub> + <var>M</var><sub>knee</sub> + <var>M</var><sub>ankle</sub>') + '<p>All taken as extensor (plantarflexor) positive. It is the leg&rsquo;s total effort to stop it collapsing.</p>')
        + box('look', 'What to look for', '<p>The black line stays positive through stance even though the joints swap roles. Winter found it is much more consistent between steps than any single joint: if the knee does less, the hip or ankle does more.</p>')
        + stuck('<p>Some studies divide by body weight &times; leg length instead of mass, which makes the moment dimensionless. Check before comparing numbers.</p>', '<p>Body mass for normalising should be the same mass used for the segment tables in Part 1 (here 75 kg).</p>'),
      q: { q: 'Athlete A (60 kg) has a peak knee moment of 120 N·m; athlete B (90 kg) has 150 N·m. Who has the larger knee moment for their size?', o: ['A (2.0 vs 1.67 N·m/kg)', 'B', 'The same'], a: 0, why: '120 &divide; 60 = 2.0; 150 &divide; 90 = 1.67 N&middot;m/kg.' },
      read: (i) => (on(i) ? '<strong>' + stanceTxt(i) + '</strong><div class="calc">' + JS.map((j) => sg(nkg(J[j].M[i]), 2)).join(' + ') + ' = <b>' + sg(support[i], 2) + ' N&middot;m/kg</b> support moment</div>' : 'Foot not on the plate.') },
    { title: 'Summary: every variable', scene: 'leg', o: { grf: true, arcs: true, power: true }, at: 0.85,
      graph: { sets: JS.map((j) => ({ y: Pkg(j), c: C[j], l: cap(j) })), u: 'W/kg' },
      body: '<p class="big">Everything Joint Moment Analysis reports, how it is worked out, and what it means.</p>'
        + '<table class="sum"><thead><tr><th>Variable</th><th>How</th><th>Units</th><th>Means</th></tr></thead><tbody>'
        + '<tr><td>Segment angle</td><td>atan2 of two markers</td><td>&deg;</td><td>Where the segment points</td></tr>'
        + '<tr><td>Joint angle</td><td>Difference of two segment angles</td><td>&deg;</td><td>How bent the joint is</td></tr>'
        + '<tr><td>Angular velocity</td><td>&Delta;&theta; &divide; &Delta;<var>t</var>, in radians</td><td>rad/s</td><td>How fast it bends or straightens</td></tr>'
        + '<tr><td>Joint moment</td><td>Inverse dynamics, foot up (Part 1)</td><td>N&middot;m/kg</td><td>Net turning effect of the muscles</td></tr>'
        + '<tr><td>Joint power</td><td><var>M</var> &times; &omega;</td><td>W/kg</td><td>Energy in (+) or out (&minus;) per second</td></tr>'
        + '<tr><td>Work</td><td>Area under power</td><td>J/kg</td><td>Energy generated and absorbed over stance</td></tr>'
        + '<tr><td>Support moment</td><td><var>M</var><sub>hip</sub> + <var>M</var><sub>knee</sub> + <var>M</var><sub>ankle</sub></td><td>N&middot;m/kg</td><td>Total effort holding the leg up</td></tr></tbody></table>'
        + stuck('<p>Read it as a chain: markers &rarr; angles &rarr; angular velocity; markers + force plate &rarr; moments; moments &times; angular velocity &rarr; power; power over time &rarr; work.</p>', '<p>Errors pass down the chain too. A noisy angle gives a noisier angular velocity, and power multiplies that by the moment, so power is the most sensitive variable to filtering and to the sync between markers and force.</p>'),
      q: { q: 'Which needs the force plate as well as the markers?', o: ['Joint power', 'Knee angle', 'Angular velocity'], a: 0, why: 'Power uses the joint moment, which needs the ground reaction force. Angles and angular velocity need only the markers.' },
      read: (i) => '<strong>' + stanceTxt(i) + '</strong>' + JS.map((j) => mrow(j, i)).join(''),
      extra: '<p style="margin-top:1rem">That is the whole chain. Try it on your own marker and force files.</p><a class="btn" href="../joint-analyser/">Open Joint Moment Analysis &rarr;</a> <a class="btn ghost" href="./">Back to Part 1</a>' }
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
  } else if (st.ctrls === 'mass') {
    el.hidden = false; $('scrubRow').hidden = false;
    el.innerHTML = '<span class="lbl">Body mass</span><input type="range" id="msK" min="40" max="120" step="1" value="' + S.mass + '"><output id="msKo">' + S.mass + ' kg</output>';
    $('msK').addEventListener('input', function () { S.mass = +this.value; $('msKo').textContent = this.value + ' kg'; update(); });
  } else { el.hidden = true; el.innerHTML = ''; $('scrubRow').hidden = false; }
}
function render() {
  steps = STEPS(); S.step = Math.min(S.step, steps.length - 1); const st = steps[S.step];
  if (st.at !== undefined) S.i = Math.round(D.c0 + st.at * (D.c1 - D.c0));
  $('progress').innerHTML = steps.map((s, k) => '<button type="button" data-s="' + k + '" class="' + (k === S.step ? 'cur' : k < S.step ? 'done' : '') + '">' + (k + 1) + '. ' + s.title + '</button>').join('');
  $('stepCount').textContent = 'Step ' + (S.step + 1) + ' of ' + steps.length + ' · walking, right leg' + (PART === 2 ? ' · Part 2' : ' · Part 1');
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
  const m = location.hash.match(/^#(\d+)$/); if (m) S.step = Math.max(0, +m[1] - 1);
  render();
})();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
