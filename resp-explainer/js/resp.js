// The Respiratory System.
// Big picture first, then the airways and lungs, how breathing works and is controlled, gas exchange and oxygen transport,
// and finally how lung function and aerobic fitness are measured in the lab:
// why breathing matters -> airway map -> two zones -> alveoli -> breathing in and out -> lung volumes -> ventilation ->
// control of breathing -> partial pressure -> down the gradient -> carrying oxygen -> lung function tests -> VO2max -> put it in order.
// Each step is a simplified, slowed-down animation drawn on an 800 x 500 canvas (same engine as cardio-explainer/js/cardio.js
// and endocrine-explainer/js/endocrine.js), with learning points, key points, an "Ask the room" question and a common mistake.
// To change the order of the steps, reorder the ST list near the bottom of this file.
const $ = (id) => document.getElementById(id);
const VW = 800, VH = 500;
const C = { pep: '#0284c7', ster: '#c2410c', amine: '#7c3aed', good: '#15803d', bad: '#b91c1c', ink: '#0f172a', muted: '#64748b', brain: '#6366f1', nerve: '#f59e0b', sens: '#0284c7', mot: '#d97706', inter: '#7c3aed', fibre: '#fecaca', na: '#2563eb', k: '#0d9488', ca: '#9333ea', cl: '#65a30d', glu: '#16a34a', sel: '#2563eb' };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, u) => a + (b - a) * u;
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const HIT = document.createElement('canvas').getContext('2d');

// ---------- drawing helpers ----------
function rr(x, X, Y, W, H, r, fill, stroke, lw) { x.beginPath(); x.roundRect(X, Y, W, H, r); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw || 1.5; x.stroke(); } }
function dot(x, X, Y, r, fill, halo) { if (halo) { x.beginPath(); x.arc(X, Y, r * 2.2, 0, 7); x.fillStyle = halo; x.fill(); } x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = fill; x.fill(); }
function font(x, o) { x.font = (o.w || 400) + ' ' + (o.size || 14) + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; }
// Canvas does not draw the combining dot in V̇ (V-dot, a rate per minute), so txt draws that dot itself.
function txt(x, s, X, Y, o = {}) {
  font(x, o); x.fillStyle = o.col || C.ink; x.textAlign = o.align || 'left'; x.textBaseline = 'alphabetic'; s = String(s);
  if (s.indexOf('\u0307') < 0) { x.fillText(s, X, Y); return; }
  const plain = s.replace(/\u0307/g, ''), W = x.measureText(plain).width, L = x.textAlign === 'center' ? X - W / 2 : x.textAlign === 'right' ? X - W : X, sz = o.size || 14;
  x.textAlign = 'left'; x.fillText(plain, L, Y);
  let n = 0; for (const ch of s) { if (ch === '\u0307') { const cw = x.measureText(plain[n - 1]).width, px = L + x.measureText(plain.slice(0, n)).width - cw / 2; x.beginPath(); x.arc(px, Y - sz * 0.88, Math.max(1.3, sz * 0.08), 0, 7); x.fill(); } else n++; }
}
function wrap(x, s, X, Y, maxW, lh, o = {}) {
  font(x, o); const words = s.split(' '), lines = []; let cur = '';
  words.forEach((w) => { const t = cur ? cur + ' ' + w : w; if (x.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; });
  if (cur) lines.push(cur);
  lines.forEach((l, i) => txt(x, l, X, Y + i * lh, o)); return lines.length;
}
function line(x, pts, col, lw, dash) { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.strokeStyle = col; x.lineWidth = lw || 1.5; x.setLineDash(dash || []); x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(); x.setLineDash([]); }
function smooth(x, pts) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length - 1; i++) { const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2; x.quadraticCurveTo(pts[i][0], pts[i][1], mx, my); } const l = pts[pts.length - 1]; x.lineTo(l[0], l[1]); }
function arrow(x, a, b, col, lw) { line(x, [a, b], col, lw); const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = 11; x.beginPath(); x.moveTo(b[0], b[1]); x.lineTo(b[0] - L * Math.cos(ang - 0.45), b[1] - L * Math.sin(ang - 0.45)); x.lineTo(b[0] - L * Math.cos(ang + 0.45), b[1] - L * Math.sin(ang + 0.45)); x.closePath(); x.fillStyle = col; x.fill(); }
function caption(x, s) {
  font(x, { w: 600, size: 16 }); const w = Math.min(x.measureText(s).width + 28, 790);
  rr(x, (VW - w) / 2, 466, w, 30, 15, '#ffffff', '#cbd5e1', 1); txt(x, s, VW / 2, 487, { w: 600, size: 16, align: 'center' });
}
function tag(x, s, X, Y, col, align) { font(x, { w: 700, size: 15 }); const w = x.measureText(s).width + 16, L = align === 'right' ? X - w : align === 'center' ? X - w / 2 : X; rr(x, L, Y - 18, w, 26, 8, '#fff', col, 2); txt(x, s, L + 8, Y, { w: 700, size: 15, col }); }
function along(pts, f) {
  const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; }
  let s = clamp(f) * tot; for (let i = 0; i < L.length; i++) { if (s <= L[i] || i === L.length - 1) { const u = L[i] ? s / L[i] : 0; return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]; } s -= L[i]; }
  return pts[pts.length - 1];
}
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };
const pulse = (x, p, col) => dot(x, p[0], p[1], 7, col || C.nerve, hexA(col || C.nerve, 0.3));
function ion(x, X, Y, col, sign, r) { dot(x, X, Y, r || 8, col); txt(x, sign, X, Y + 5, { size: 13, w: 700, col: '#fff', align: 'center' }); }
function brainShape(x, cx, cy, sc, fill, stroke) {
  x.beginPath(); x.ellipse(cx, cy, 100 * sc, 56 * sc, 0, 0, 7); x.fillStyle = fill; x.fill(); x.strokeStyle = stroke; x.lineWidth = 2; x.stroke();
  [[-70, -20, -40, -40, -10, -18], [10, -42, 35, -20, 65, -35], [-60, 25, -20, 5, 10, 28], [25, 30, 50, 10, 75, 20]].forEach((c) => { x.beginPath(); x.moveTo(cx + c[0] * sc, cy + c[1] * sc); x.quadraticCurveTo(cx + c[2] * sc, cy + c[3] * sc, cx + c[4] * sc, cy + c[5] * sc); x.strokeStyle = hexA(stroke, 0.35); x.lineWidth = 2; x.stroke(); });
}
const pickBtns = (attr, items, cur) => items.map(([v, l, col]) => '<button type="button" class="btn ghost' + (String(v) === String(cur) ? ' on' : '') + '" data-' + attr + '="' + v + '"' + (col ? ' style="border-color:' + col + '"' : '') + '>' + l + '</button>').join('');
function bindPick(el, attr, set) { el.querySelectorAll('[data-' + attr + ']').forEach((b) => (b.onclick = () => { set(b.dataset[attr]); syncPick(el, attr, b.dataset[attr]); })); }
function syncPick(el, attr, v) { el.querySelectorAll('[data-' + attr + ']').forEach((c) => c.classList.toggle('on', String(c.dataset[attr]) === String(v))); }

// ---------- text helpers ----------
const box = (cls, title, h) => '<div class="box ' + cls + '"><h3>' + title + '</h3>' + h + '</div>';
const chips = (a) => '<ul class="chips">' + a.map((k) => '<li>' + k + '</li>').join('') + '</ul>';
const say = (h) => '<details class="say"><summary>Say it in your own words, then check</summary><div><p class="small muted" style="margin:0 0 .3rem">Explain it to the person next to you first. Then compare with ours:</p>' + h + '</div></details>';
const stuck = (h) => '<details class="stuck"><summary>Want a bit more?</summary><div>' + h + '</div></details>';
const learn = (a) => '<div class="box lo"><h3>Learning points</h3><p>By the end of this step you should be able to:</p><ul>' + a.map((i) => '<li>' + i + '</li>').join('') + '</ul></div>';
const keypts = (a) => '<div class="box key"><h3>Key points</h3><ol>' + a.map((i) => '<li>' + i + '</li>').join('') + '</ol></div>';
const askRoom = (q, a) => '<div class="box ask"><h3>Ask the room</h3><p>' + q + '</p><details><summary>Suggested answer</summary><p>' + a + '</p></details></div>';
const oops = (h) => box('oops', 'Common mistake', '<p>' + h + '</p>');
const NOW = '<div class="box now" id="nowNote" aria-live="polite"></div>';
// Videos for each step, shown in a box at the end of the step. Each is [YouTube id, title, who made it, length in seconds, start in seconds].
// They load only when a student clicks one. Where a video starts part way in, a button lets students watch from the start.
const DM = 'Dr Matt and Dr Mike';
const VIDS = [
  [['GYZ8ivcBGDw', 'Respiratory physiology', DM, 2297, 1684]],
  [['Yc2yVIAif9g', 'Parts of the respiratory system', DM, 423]],
  [['Yc2yVIAif9g', 'Parts of the respiratory system', DM, 423]],
  [['uah-1eXBjmQ', 'Gas exchange', DM, 706]],
  [['59knV9PJ3Rs', 'Basic breathing mechanics', DM, 323], ['RcLnzU6Pk_Q', 'Boyle\'s law', DM, 533]],
  [['VX2Biw_qRoU', 'Lung volumes and capacities', DM, 642]],
  [['VX2Biw_qRoU', 'Lung volumes and capacities', DM, 642]],
  [['GqkMzds77f8', 'Neural control of breathing', DM, 412]],
  [['7z9coEwzn2s', 'Dalton\'s law and partial pressures', DM, 424], ['iWCyi_uosUo', 'Henry\'s law', DM, 455]],
  [['uah-1eXBjmQ', 'Gas exchange', DM, 706]],
  [['pFQVq6ArdSw', 'Gas transport', DM, 808]],
  [['YD9Lhx2W5Jg', 'Obstructive and restrictive lung disease', DM, 879], ['J49cgFC1uXQ', 'Pulmonary function tests', DM, 1759, 1369]],
  [],
  []
];
const clockOf = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const lengthOf = (s) => { const m = Math.round(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' hr ' + (m % 60) + ' min'; };
const vids = (k) => !VIDS[k] || !VIDS[k].length ? '' : '<section class="vids" aria-labelledby="vh' + k + '"><h3 id="vh' + k + '">Videos for this step</h3><p class="small muted">Optional. Pick one to watch it here.</p><div class="vbtns">'
  + VIDS[k].map(([id, t, by, len, st], i) => '<button type="button" class="vb" data-v="' + i + '" aria-pressed="false"><span>' + t + '</span><small>' + lengthOf(len) + ' &middot; ' + by + '</small></button>').join('')
  + '</div><div class="vbox" hidden><div class="vframe"></div><p class="small muted vcap"></p></div></section>';

// ---------- shared drawing helpers ----------
const shape = (x, d, fill, stroke, lw) => { const p = new Path2D(d); if (fill) { x.fillStyle = fill; x.fill(p); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw || 2; x.stroke(p); } };
// A stretch of blood vessel with red cells drifting along it.
function vessel(x, X0, X1, Y0, Y1, t, sp) {
  x.save(); x.beginPath(); x.rect(X0, Y0 - 6, X1 - X0, Y1 - Y0 + 12); x.clip();
  x.fillStyle = '#fee2e2'; x.fillRect(X0, Y0, X1 - X0, Y1 - Y0);
  const W = X1 - X0 + 60; for (let i = 0; i < Math.round(W / 62); i++) { const X = X0 - 30 + ((i * 61 + t * (sp === undefined ? 40 : sp)) % W), Y = lerp(Y0 + 14, Y1 - 14, ((i * 37) % 100) / 100); x.beginPath(); x.ellipse(X, Y, 13, 8, 0.3, 0, 7); x.fillStyle = 'rgba(239,68,68,.28)'; x.fill(); }
  line(x, [[X0, Y0], [X1, Y0]], '#f87171', 4); line(x, [[X0, Y1], [X1, Y1]], '#f87171', 4); x.restore();
}
// A dial: v from -1 (low) to 1 (high), green in the middle.
function dial(x, X, Y, r, v, label) {
  x.lineCap = 'butt'; [[Math.PI, 1.3, '#fca5a5'], [Math.PI * 1.3, 0.4, '#86efac'], [Math.PI * 1.7, 0.3, '#fca5a5']].forEach(([a, w, c], i) => { x.beginPath(); x.arc(X, Y, r, a, i === 0 ? Math.PI * 1.3 : i === 1 ? Math.PI * 1.7 : Math.PI * 2); x.strokeStyle = c; x.lineWidth = r * 0.28; x.stroke(); });
  const a = -Math.PI / 2 + clamp(v, -1, 1) * 1.35; line(x, [[X, Y], [X + r * 0.95 * Math.cos(a), Y + r * 0.95 * Math.sin(a)]], C.ink, 4); dot(x, X, Y, 6, C.ink);
  txt(x, 'low', X - r, Y + 16, { size: 12, align: 'center', col: C.muted }); txt(x, 'high', X + r, Y + 16, { size: 12, align: 'center', col: C.muted });
  if (label) txt(x, label, X, Y + 32, { size: 14, w: 700, align: 'center' });
}
// Chart frame. f maps (tx 0..1, ty 0..1) to the canvas.
function axes(x, X, Y, W, H, xl, yl) { line(x, [[X, Y], [X, Y + H], [X + W, Y + H]], '#334155', 2); if (xl) txt(x, xl, X + W, Y + H + 18, { size: 12, align: 'right', col: C.muted, w: 600 }); if (yl) { x.save(); x.translate(X - 34, Y + H / 2); x.rotate(-Math.PI / 2); txt(x, yl, 0, 0, { size: 12, align: 'center', col: C.muted, w: 600 }); x.restore(); } return (u, v) => [X + u * W, Y + H - v * H]; }
const curve = (f, fn, u1, n) => { const p = []; n = n || 120; for (let i = 0; i <= n * u1; i++) p.push(f(i / n, fn(i / n))); p.push(f(u1, fn(u1))); return p; };

// A story told in stages. P() returns [{ e: end time, h: heading, b: what is happening, tp: teaching point, tq: question }].
// Play it through, or one stage at a time (each stage stops at its end so you can talk about it).
function phased(P) {
  let pt = 0, step = false, pi = 0;
  const start = (i) => (i ? P()[i - 1].e : 0);
  const at = () => { const i = P().findIndex((p) => pt < p.e); return i < 0 ? P().length - 1 : i; };
  const o = {
    get t() { return pt; }, at, u: (i, a, b) => seg(pt, lerp(start(i), P()[i].e, a || 0), lerp(start(i), P()[i].e, b === undefined ? 1 : b)),
    reset() { pt = 0; pi = 0; },
    tick(dt) { pt += dt; const L = P(); if (step) pt = Math.min(pt, L[pi].e - 0.02); else if (pt >= L[L.length - 1].e) pt = 0; },
    jump(i) { const n = P().length; step = true; pi = (i + n) % n; pt = playing ? start(pi) : P()[pi].e - 0.02; refreshCtrls(); },
    ctrls: () => '<button type="button" class="btn ghost' + (step ? '' : ' on') + '" id="pthru">Play through</button><button type="button" class="btn ghost' + (step ? ' on' : '') + '" id="pstep">' + (step ? 'Next stage &rarr;' : 'One stage at a time') + '</button>',
    bind(el) { el.querySelector('#pthru').onclick = () => { step = false; restart(); refreshCtrls(); }; el.querySelector('#pstep').onclick = () => o.jump(step ? pi + 1 : 0); },
    note() { const L = P(), k = at(), p = L[k]; return '<div class="phs">' + L.map((q, i) => '<button type="button" data-ph="' + i + '" class="' + (i === k ? 'on' : i < k ? 'done' : '') + '">' + (i + 1) + '. ' + q.h + '</button>').join('') + '</div><h3>' + p.h + '</h3><p>' + p.b + '</p>' + (p.tp ? '<p class="tp"><strong>Teaching point.</strong> ' + p.tp + '</p>' : '') + (p.tq ? '<p class="tq"><strong>Ask.</strong> ' + p.tq + '</p>' : ''); }
  };
  return o;
}
document.addEventListener('click', (e) => { const b = e.target.closest('#nowNote [data-ph]'); if (b && ST[cur].ph) ST[cur].ph.jump(+b.dataset.ph); });

// A card-sorting task shown above a diagram. cards = [text, bin index, why]; bins = [name, colour].
function sorter(title, cards, bins, order, hint, table) {
  let placed = {}, pick = null, msg = '';
  return function pre(el) {
    const left = order.filter((i) => placed[i] === undefined), done = !left.length;
    el.innerHTML = '<div class="prehead"><span class="tag">Part A</span><h3>' + title + '</h3><span class="muted small">' + (cards.length - left.length) + ' of ' + cards.length + '</span></div>'
      + '<p class="small muted" style="margin:.1rem 0 .5rem">Click a card, then click the box it belongs in. Do it in pairs before you watch the animation.</p>'
      + '<div class="spool">' + left.map((i) => '<button type="button" class="schip' + (pick === i ? ' sel' : '') + '" data-k="' + i + '">' + cards[i][0] + '</button>').join('') + (done ? '<span class="small" style="color:#15803d;font-weight:700">All sorted. Now compare with the table below.</span>' : '') + '</div>'
      + '<div class="sbins">' + bins.map(([n, col], b) => '<button type="button" class="sbin" data-b="' + b + '" style="border-color:' + col + '"><strong style="color:' + col + '">' + n + '</strong>' + cards.map((c, i) => (placed[i] === b ? '<span class="schip ok">' + c[0] + '</span>' : '')).join('') + '</button>').join('') + '</div>'
      + '<p class="snote" aria-live="polite">' + (msg || '&nbsp;') + '</p>'
      + '<details class="cmpd"' + (done ? ' open' : '') + '><summary>' + (done ? 'The answer table' : 'Lecturer, show the answer table') + '</summary>' + table + '</details>'
      + '<div class="srow"><button type="button" class="btn ghost" id="sreset">Reset the cards</button>' + (done ? '' : '<button type="button" class="btn ghost" id="sall">Place all the cards</button>') + '<span class="grow"></span><span class="small muted"><strong>Part B</strong>, then watch it happen in the animation below &darr;</span></div>';
    el.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => { pick = +b.dataset.k; msg = 'Where does &ldquo;' + cards[pick][0] + '&rdquo; go?'; pre(el); }));
    el.querySelectorAll('[data-b]').forEach((b) => (b.onclick = () => {
      if (pick === null) msg = 'Click a card first.';
      else if (cards[pick][1] === +b.dataset.b) { placed[pick] = +b.dataset.b; msg = '<strong>Yes.</strong> ' + cards[pick][2]; pick = null; }
      else msg = '<strong>Not there.</strong> ' + hint;
      pre(el);
    }));
    el.querySelector('#sreset').onclick = () => { placed = {}; pick = null; msg = ''; pre(el); };
    const all = el.querySelector('#sall'); if (all) all.onclick = () => { cards.forEach((c, i) => (placed[i] = c[1])); pick = null; msg = 'All cards placed.'; pre(el); };
  };
}
const spl = (P) => (m) => { let i = 0; while (i < P.length - 2 && m > P[i + 1][0]) i++; const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], u = clamp((m - b[0]) / (c[0] - b[0])), h = c[0] - b[0]; const s = (p, q) => (q[0] === p[0] ? 0 : (q[1] - p[1]) / (q[0] - p[0])); const m0 = i ? s(a, c) * h : s(b, c) * h, m1 = s(b, d) * h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b[1] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[1] + (u3 - u2) * m1; };
const lin = (P) => (m) => { if (m <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (m <= P[i][0]) return lerp(P[i - 1][1], P[i][1], (m - P[i - 1][0]) / (P[i][0] - P[i - 1][0])); return P[P.length - 1][1]; };

// ---------- respiratory drawing helpers ----------
// Blood keeps the colours used in the cardiovascular resource: blue is oxygen-poor and red is oxygen-rich.
// Oxygen molecules are red dots and carbon dioxide molecules are blue dots. Air is pale blue.
const OXY = '#ef4444', OXYd = '#991b1b', DEO = '#3b82f6', DEOd = '#1e3a8a', O2C = '#dc2626', CO2C = '#2563eb', AIR = '#0284c7', AIRl = '#e0f2fe', AIRd = '#0369a1';
const HEARTP = new Path2D('M0,30 C-60,-8 -30,-52 0,-22 C30,-52 60,-8 0,30 Z');
function heartIcon(x, X, Y, s, b) { x.save(); x.translate(X, Y); x.scale(s * (1 + 0.07 * (b || 0)), s * (1 + 0.07 * (b || 0))); x.fillStyle = '#e11d48'; x.fill(HEARTP); x.strokeStyle = '#9f1239'; x.lineWidth = 2 / s; x.stroke(HEARTP); x.restore(); }
function lungsIcon(x, X, Y, s, breathe) { const b = 1 + 0.08 * (breathe || 0); [-1, 1].forEach((d) => { x.beginPath(); x.ellipse(X + d * 22 * s * b, Y + 6 * s, 18 * s * b, 28 * s * b, d * 0.15, 0, 7); x.fillStyle = '#fbcfe8'; x.fill(); x.strokeStyle = '#be185d'; x.lineWidth = 2; x.stroke(); }); line(x, [[X, Y - 30 * s], [X, Y - 6 * s]], '#be185d', 5 * s); }
const gasKey = (x, X, Y) => { dot(x, X, Y - 4, 6, O2C); txt(x, 'oxygen', X + 12, Y, { size: 12, col: C.muted }); dot(x, X + 80, Y - 4, 6, CO2C); txt(x, 'carbon dioxide', X + 92, Y, { size: 12, col: C.muted }); };
function slider(id, label, min, max, step, v) { return '<label class="lbl" for="' + id + '">' + label + '</label><input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + v + '">'; }

// ---------- 1. why breathing matters ----------
const S1 = (() => {
  const P = [
    { e: 3.5, h: 'Pulmonary ventilation', b: 'Breathing moves air in and out of the lungs, so fresh air full of oxygen reaches the <strong>alveoli</strong>, the tiny air sacs deep in the lungs.', tp: 'Ventilation only moves air. No oxygen has entered the blood yet.' },
    { e: 7, h: 'Pulmonary diffusion', b: 'Oxygen diffuses from the alveoli into the blood in the lung capillaries. Carbon dioxide diffuses the other way, from the blood into the alveoli.', tq: 'What makes oxygen move into the blood and not the other way?' },
    { e: 11, h: 'Transport', b: 'The heart pumps the oxygen-rich blood round the body. Most of the oxygen rides on <strong>haemoglobin</strong> in red blood cells. This is the cardiovascular system&rsquo;s job.', tp: 'The respiratory and cardiovascular systems work as one supply line.' },
    { e: 14.5, h: 'Capillary diffusion', b: 'In the muscle capillaries, oxygen diffuses out of the blood into the muscle fibres. Their mitochondria use it to make ATP.' },
    { e: 19, h: 'Carbon dioxide goes back', b: 'Carbon dioxide made in the muscle makes the same trip in reverse: into the blood, back to the lungs and out with the next breath.', tq: 'Which of the four processes is internal respiration?' }
  ];
  const ph = phased(() => P);
  const R = [[[330, 24], [330, 108]], [[330, 108], [330, 164]], [[330, 164], [460, 164], [460, 330]], [[460, 330], [330, 330], [330, 394]], [[330, 394], [330, 330], [200, 330], [200, 164], [330, 164], [330, 108], [330, 24]]];
  const ROWS = [['Pulmonary ventilation', 'Moving air in and out of the lungs', 'External respiration', AIRd], ['Pulmonary diffusion', 'O\u2082 into the blood and CO\u2082 out, in the lungs', 'External respiration', AIRd], ['Transport', 'The blood carries the gases round the body', 'Cardiovascular system', '#9f1239'], ['Capillary diffusion', 'O\u2082 into the muscle and CO\u2082 out into the blood', 'Internal respiration', '#b45309']];
  const NUM = [[354, 48], [354, 150], [484, 196], [354, 346]];
  return {
    title: 'Why breathing matters', ph,
    controls: () => ph.ctrls(), bind: (el) => ph.bind(el), reset: () => ph.reset(), tick: (dt) => ph.tick(dt), note: () => ph.note(),
    draw(x, t) {
      const k = ph.at(), u = ph.u(k), b = Math.pow(Math.max(0, Math.sin(t * 4)), 3);
      txt(x, 'Air: about 21% oxygen', 330, 14, { size: 13, w: 700, align: 'center', col: AIRd });
      line(x, [[330, 22], [330, 74]], '#bae6fd', 16);
      rr(x, 250, 74, 160, 66, 14, AIRl, AIR, 2); txt(x, 'Alveoli in the lungs', 330, 100, { size: 14, w: 800, align: 'center', col: AIRd }); txt(x, 'about 300 million air sacs', 330, 120, { size: 11.5, align: 'center', col: C.muted });
      line(x, [[330, 330], [200, 330], [200, 164], [330, 164]], DEO, 14); line(x, [[330, 164], [460, 164], [460, 330], [330, 330]], OXY, 14);
      arrow(x, [200, 300], [200, 276], '#fff', 3); arrow(x, [460, 200], [460, 224], '#fff', 3);
      rr(x, 235, 360, 190, 66, 14, '#fee2e2', '#dc2626', 2); txt(x, 'Working muscle', 330, 386, { size: 14, w: 800, align: 'center', col: '#991b1b' }); txt(x, 'uses O\u2082 to make ATP', 330, 406, { size: 11.5, align: 'center', col: C.muted });
      heartIcon(x, 200, 247, 0.5, b); heartIcon(x, 460, 247, 0.5, b);
      txt(x, 'right side', 236, 243, { size: 12, w: 700, col: DEOd }); txt(x, 'of the heart', 236, 258, { size: 12, col: DEOd });
      txt(x, 'left side', 424, 243, { size: 12, w: 700, align: 'right', col: OXYd }); txt(x, 'of the heart', 424, 258, { size: 12, align: 'right', col: OXYd });
      NUM.forEach(([X, Y], i) => { const on = i === k || k === 4; dot(x, X, Y, 11, on ? ROWS[i][3] : '#cbd5e1'); txt(x, i + 1, X, Y + 5, { size: 13, w: 800, align: 'center', col: '#fff' }); });
      const p = along(R[k], k < 4 ? ease(u) : u), gc = k < 4 ? O2C : CO2C; dot(x, p[0], p[1], 8, gc, hexA(gc, 0.3)); txt(x, k < 4 ? 'O\u2082' : 'CO\u2082', p[0] + 14, p[1] + 5, { size: 14, w: 800, col: gc });
      gasKey(x, 214, 452);
      rr(x, 530, 16, 262, 440, 14, '#fff', '#cbd5e1', 1.5); txt(x, 'Four processes, one supply line', 546, 42, { size: 14, w: 800 });
      ROWS.forEach(([n, d, g, col], i) => {
        const y0 = 58 + i * 96, on = i === k || k === 4;
        rr(x, 542, y0, 238, 84, 10, on ? '#f8fafc' : '#fff', on ? col : '#e2e8f0', on ? 2.5 : 1);
        dot(x, 562, y0 + 22, 11, on ? col : '#cbd5e1'); txt(x, i + 1, 562, y0 + 27, { size: 13, w: 800, align: 'center', col: '#fff' });
        txt(x, n, 580, y0 + 27, { size: 14, w: 800, col: on ? C.ink : C.muted }); wrap(x, d, 556, y0 + 47, 220, 14, { size: 11.5, col: C.muted }); txt(x, g, 556, y0 + 78, { size: 11.5, w: 800, col });
      });
      caption(x, ['1. Breathing brings fresh air into the lungs', '2. Oxygen diffuses into the blood', '3. The heart pumps it to the muscle', '4. Oxygen diffuses into the muscle', 'Carbon dioxide makes the trip in reverse'][k]);
    },
    body: learn(['Describe the four processes that get oxygen from the air to working muscle', 'Explain the difference between external and internal respiration', 'Explain how the respiratory and cardiovascular systems work together'])
      + '<p class="big">Working muscle needs a steady supply of oxygen and a way to get rid of carbon dioxide. At rest you use about a quarter of a litre of oxygen a minute. In hard exercise a trained endurance athlete can use more than 4 litres a minute. Four processes make that possible.</p>'
      + NOW
      + box('look', 'Try it', '<p>Watch it play through once and follow the red oxygen dot. Then use <strong>One stage at a time</strong> and ask the room to name each process before you click on.</p>')
      + keypts(['<strong>Pulmonary ventilation</strong>: breathing air in and out.', '<strong>Pulmonary diffusion</strong>: oxygen into the blood and carbon dioxide out, across the walls of the alveoli.', '<strong>Transport</strong>: the blood carries both gases between the lungs and the tissues. This is the cardiovascular system.', '<strong>Capillary diffusion</strong>: oxygen into the muscle and carbon dioxide out into the blood.', 'Processes 1 and 2 are <strong>external respiration</strong> (in the lungs). Process 4 is <strong>internal respiration</strong> (in the tissues).'])
      + askRoom('Name two jobs of the respiratory system apart from getting oxygen in.', 'Getting rid of carbon dioxide, which also helps control how acidic the blood is. Others include warming, moistening and filtering the air, smell, making sounds for speech, and losing a little heat and water.')
      + oops('Mixing up respiration and breathing. Breathing (ventilation) just moves air. <strong>Cellular respiration</strong> is the chemistry inside the mitochondria that uses oxygen to make ATP. External and internal respiration are about gas exchange.')
      + stuck('<p><strong>One supply line.</strong> The cardiovascular resource covers process 3 in detail, from the heart to the blood vessels: <a href="../cardio-explainer/" target="_blank" rel="noopener">The Cardiovascular System</a>.</p><p><strong>The weakest link.</strong> In healthy people at sea level, breathing and lung diffusion usually keep up, even in maximal exercise, so the limit to oxygen uptake is mostly how much blood the heart can pump. Some very fit athletes are an exception, and their blood oxygen can fall in maximal exercise (Dempsey and Wagner, 1999).</p>')
      + chips(['Pulmonary ventilation', 'Pulmonary diffusion', 'Transport', 'Capillary diffusion', 'External respiration', 'Internal respiration'])
      + say('<p>Breathing moves air into the alveoli (pulmonary ventilation). Oxygen diffuses into the blood and carbon dioxide out (pulmonary diffusion). The heart pumps the blood round the body (transport). In the muscle, oxygen diffuses into the fibres and carbon dioxide into the blood (capillary diffusion), and carbon dioxide makes the trip back to the lungs.</p>'),
    q: { q: 'Which process moves oxygen from the alveoli into the blood?', o: ['Pulmonary diffusion', 'Pulmonary ventilation', 'Capillary diffusion'], a: 0, why: 'Pulmonary diffusion is gas exchange in the lungs, across the walls of the alveoli and capillaries.' }
  };
})();

// ---------- 2. the airway map ----------
const S2 = (() => {
  const TR = { ox: -50, oy: 30, s: 0.68 }, sc = (p) => [TR.ox + p[0] * TR.s, TR.oy + p[1] * TR.s];
  const P = [
    { n: 'Nasal cavity', a: [330, 62], ty: 'Conducting zone', d: 'Air enters here. Hairs and sticky mucus trap dust, and the lining, rich in blood vessels, warms and moistens the air.', sp: 'In hard exercise most people switch to mouth breathing. More air gets in, but it is warmed, moistened and filtered less.' },
    { n: 'Pharynx', a: [410, 128], ty: 'Conducting zone', d: 'The throat. A shared passage for air and food behind the nose and mouth.', sp: 'Swallowing briefly stops breathing, which is one reason drinking on the run is awkward.' },
    { n: 'Larynx', a: [430, 188], ty: 'Conducting zone', d: 'The voice box. When you swallow, the epiglottis covers it so food goes down the oesophagus and not into the airway.', sp: 'The vocal cords sit here and narrow the airway, which is one reason it is hard to talk while sprinting.' },
    { n: 'Trachea', a: [430, 252], ty: 'Conducting zone', d: 'The windpipe. C-shaped rings of cartilage hold it open. Tiny hairs called cilia sweep mucus and trapped particles up and away from the lungs.', sp: 'Smoking damages the cilia, so mucus and particles build up and cause a smoker&rsquo;s cough.' },
    { n: 'Primary bronchus', a: [378, 320], ty: 'Conducting zone', d: 'The trachea splits into a left and a right primary bronchus, one to each lung. They keep branching inside the lungs.', sp: 'The right bronchus is wider and more vertical, so an inhaled object more often lodges on that side.' },
    { n: 'Bronchioles', a: [272, 388], ty: 'Conducting zone', d: 'Small airways with smooth muscle in their walls but no cartilage. The muscle can tighten or relax to change airflow.', sp: 'In exercise-induced bronchoconstriction (often called exercise-induced asthma) this muscle tightens, so air leaves the lungs slowly.' },
    { n: 'Alveoli', a: [640, 428], ty: 'Respiratory zone', d: 'Tiny air sacs wrapped in capillaries, where oxygen and carbon dioxide are exchanged. There are over 300 million.', sp: 'Their huge combined surface, about 50 to 100 square metres, lets gas exchange keep up even in maximal exercise (step 4).' },
    { n: 'Right lung', a: [190, 300], ty: 'Organ', d: 'Has three lobes. It is drawn on your left because you are facing the person.', sp: 'Each lung sits in its own pleural sac, so if one collapses the other keeps working.' },
    { n: 'Left lung', a: [660, 270], ty: 'Organ', d: 'Has two lobes. It is a little smaller than the right lung, to make room for the heart.', sp: 'Like the right lung it is elastic, and its recoil drives quiet breathing out (step 5).' },
    { n: 'Diaphragm', a: [320, 535], ty: 'Muscle', d: 'A dome-shaped sheet of muscle under the lungs and the main breathing muscle. When it contracts it flattens and the chest gets bigger.', sp: 'In long, hard exercise the diaphragm can tire. Breathing muscle training targets it.' },
    { n: 'Pleural membranes', a: [748, 372], ty: 'Membrane', d: 'Two thin layers around each lung with a little fluid between them. The fluid holds the layers together, so the lungs follow the chest wall.', sp: 'A blow or a puncture can let air into the space between the layers (a pneumothorax), and the lung collapses.' },
    { n: 'Ribs and intercostals', a: [112, 420], ty: 'Muscle and bone', d: 'The ribs protect the lungs. The intercostal muscles between them move the ribs: up and out to breathe in, and down and in for a forced breath out.', sp: 'A stitch, a broken rib or tight strapping all make deep breathing painful or harder.' }
  ];
  const Q = [[0, 'where air is first warmed, filtered and moistened'], [1, 'the shared passage for air and food'], [2, 'the voice box, protected by the epiglottis'], [3, 'the tube held open by rings of cartilage'], [4, 'one of the two tubes the trachea splits into'], [5, 'small airways with smooth muscle but no cartilage'], [6, 'where gas exchange happens'], [7, 'the lung with three lobes'], [8, 'the smaller lung, with room for the heart'], [9, 'the main breathing muscle'], [10, 'the layers that make the lungs follow the chest wall'], [11, 'the muscles that lift the ribs']];
  let mode = 'tour', sel = 0, qi = 0, right = 0, tries = 0, fb = '', fbT = 0, wrong = null, qs = Q.map((_, i) => i);
  const shuffle = () => { for (let i = qs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [qs[i], qs[j]] = [qs[j], qs[i]]; } qi = 0; right = 0; tries = 0; fb = ''; wrong = null; };
  const RL = new Path2D('M385,215 C220,200 150,330 140,500 Q260,470 400,505 L405,300 Z'), LL = new Path2D('M475,215 C640,200 715,330 722,500 Q610,470 500,505 Q540,420 462,390 Z'), PL = new Path2D('M377,205 C205,188 132,325 124,515 M483,205 C655,188 732,325 740,515');
  function anatomy(x) {
    x.save(); x.translate(TR.ox, TR.oy); x.scale(TR.s, TR.s);
    shape(x, 'M310,50 Q370,20 420,60 L425,100 Q395,100 370,92 L300,80 Z', '#f7d9d2', '#b8776a', 3);
    shape(x, 'M405,90 Q445,110 445,160 L415,165 Q415,125 390,100 Z', '#f2c6bd', '#b8776a', 3);
    rr(x, 405, 165, 50, 48, 12, '#e8d3a8', '#9c7b4f', 3);
    [RL, LL].forEach((p) => { x.fillStyle = '#fbe3e8'; x.fill(p); x.strokeStyle = '#b65b86'; x.lineWidth = 4; x.stroke(p); });
    x.setLineDash([8, 6]); x.strokeStyle = '#7a8a91'; x.lineWidth = 3; x.stroke(PL); x.setLineDash([]);
    [250, 300, 350, 400, 450].forEach((y) => { x.lineCap = 'round'; shape(x, 'M96,' + y + ' q30,-14 62,-14 M764,' + y + ' q-30,-14 -62,-14', null, '#c9b79c', 12); });
    rr(x, 415, 212, 30, 82, 4, '#dcecf2', '#3c7f99', 3); for (let y = 222; y < 292; y += 14) line(x, [[415, y], [445, y]], '#3c7f99', 4);
    line(x, [[428, 292], [360, 335]], '#3c7f99', 15); line(x, [[432, 292], [505, 335]], '#3c7f99', 15);
    [[[360, 335], [300, 360], [275, 395]], [[360, 335], [340, 400], [300, 445]], [[300, 360], [240, 345]], [[505, 335], [560, 360], [590, 400]], [[505, 335], [525, 400], [575, 445]], [[560, 360], [630, 345]]].forEach((p) => line(x, p, '#3c7f99', 6));
    [[262, 410], [286, 458], [225, 340], [598, 412], [584, 455], [645, 342]].forEach((p) => [[0, 0], [11, 6], [-9, 9], [3, 15]].forEach((o) => { x.beginPath(); x.arc(p[0] + o[0], p[1] + o[1], 8, 0, 7); x.fillStyle = '#f4a9b8'; x.fill(); x.strokeStyle = '#b65b86'; x.lineWidth = 1.5; x.stroke(); }));
    x.lineCap = 'round'; shape(x, 'M105,555 Q260,470 430,520 Q600,470 758,555', null, '#c4573b', 14);
    x.restore();
  }
  return {
    title: 'The airway map',
    controls: () => pickBtns('md', [['tour', 'Take the tour'], ['pick', 'Explore'], ['find', 'Find the part']], mode) + (mode === 'find' ? '<span class="score">' + right + ' of ' + tries + ' right first time</span>' : ''),
    bind(el) { el.querySelectorAll('[data-md]').forEach((b) => (b.onclick = () => { mode = b.dataset.md; if (mode === 'find') shuffle(); restart(); refreshCtrls(); })); },
    click(X, Y) {
      const k = P.findIndex((p) => { const [a, b] = sc(p.a); return Math.hypot(X - a, Y - b) < 17; });
      if (k < 0) return;
      if (mode !== 'find') { if (mode !== 'pick') { mode = 'pick'; refreshCtrls(); } sel = k; return; }
      if (fb === 'yes' || qi >= qs.length) return;
      if (k === Q[qs[qi]][0]) { tries++; if (wrong === null) right++; fb = 'yes'; fbT = performance.now(); sel = k; refreshCtrls(); } else { wrong = k; fb = 'no'; }
    },
    draw(x, t) {
      if (mode === 'tour') sel = Math.floor(t / 4.5) % P.length;
      if (mode === 'find' && fb === 'yes' && performance.now() - fbT > 2600) { qi++; fb = ''; wrong = null; }
      const find = mode === 'find', show = !find || fb === 'yes', p = P[sel];
      anatomy(x);
      P.forEach((q, i) => {
        const [X, Y] = sc(q.a), on = show && i === sel, bad = find && fb === 'no' && wrong === i;
        dot(x, X, Y, 12, on ? '#f59e0b' : bad ? C.bad : C.ink, on ? 'rgba(245,158,11,.3)' : null); txt(x, i + 1, X, Y + 5, { size: 12.5, w: 800, align: 'center', col: '#fff' });
      });
      if (show) { const [X, Y] = sc(p.a); tag(x, p.n, clamp(X, 70, 400), Y - 20, '#b45309', 'center'); }
      txt(x, 'Drawn as if you are facing the person, so their right lung is on your left.', 14, 452, { size: 12, col: C.muted });
      const PX = 496, PW = 296; rr(x, PX, 16, PW, 440, 14, '#fff', '#cbd5e1', 1.6);
      if (find && qi >= qs.length) { txt(x, 'All done!', PX + PW / 2, 180, { size: 26, w: 800, align: 'center' }); txt(x, right + ' of ' + qs.length + ' right first time', PX + PW / 2, 214, { size: 16, w: 600, align: 'center', col: C.good }); wrap(x, 'Click Find the part to play again with the questions shuffled.', PX + 20, 254, PW - 40, 20, { size: 14, col: C.muted }); return; }
      if (find && fb !== 'yes') {
        txt(x, 'Question ' + (qi + 1) + ' of ' + qs.length, PX + 18, 48, { size: 14, w: 700, col: C.muted });
        txt(x, 'Click the number for', PX + 18, 88, { size: 17, w: 600 }); wrap(x, Q[qs[qi]][1], PX + 18, 124, PW - 36, 30, { size: 23, w: 800, col: AIRd });
        if (fb === 'no') wrap(x, 'Number ' + (wrong + 1) + ' is the ' + P[wrong].n.toLowerCase() + '. Try again.', PX + 18, 330, PW - 36, 22, { size: 16, w: 700, col: C.bad });
        return;
      }
      if (find) txt(x, 'Yes!', PX + PW - 18, 44, { size: 18, w: 800, align: 'right', col: C.good });
      txt(x, (sel + 1) + '.', PX + 18, 52, { size: 20, w: 800, col: '#b45309' });
      let y = 48 + 24 * wrap(x, p.n, PX + 44, 52, PW - 90, 24, { size: 20, w: 800 });
      tag(x, p.ty, PX + 18, y + 8, p.ty === 'Respiratory zone' ? '#be185d' : p.ty === 'Conducting zone' ? AIRd : '#475569');
      y += 42; y += 19 * wrap(x, p.d, PX + 18, y, PW - 36, 19, { size: 14 }) + 18;
      line(x, [[PX + 14, y - 10], [PX + PW - 14, y - 10]], '#e2e8f0', 1.5); txt(x, 'In sport', PX + 18, y + 12, { size: 14, w: 800, col: '#b45309' }); wrap(x, p.sp, PX + 18, y + 34, PW - 36, 19, { size: 14 });
    },
    body: learn(['Identify the main structures of the respiratory system', 'Describe the job of each structure on the route air takes'])
      + '<p class="big">Air takes the same route every breath: nose or mouth, throat, voice box, windpipe, then smaller and smaller tubes until it reaches the alveoli, where gas exchange happens.</p>'
      + box('look', 'Try it', '<p>Let the tour run once. Then click any numbered pin to explore. When you are ready, press <strong>Find the part</strong> and see how many you get right first time.</p>')
      + keypts(['Route of air: <strong>nasal cavity &rarr; pharynx &rarr; larynx &rarr; trachea &rarr; bronchi &rarr; bronchioles &rarr; alveoli</strong>.', 'The nose warms, filters and moistens the air. Mucus and cilia clean it.', 'Cartilage holds the trachea and bronchi open. The bronchioles have smooth muscle that can narrow or widen them.', 'The <strong>diaphragm</strong> and <strong>intercostal muscles</strong> do the work of breathing. The lungs themselves have no muscle to move air.', 'The <strong>pleural membranes</strong> and the fluid between them make the lungs follow the chest wall.'])
      + askRoom('Why are the airways lined with mucus and cilia rather than being smooth, clean tubes?', 'The air we breathe carries dust, pollen and microbes. Mucus traps them and the cilia sweep the mucus up to the throat, where it is swallowed or coughed out. This protects the delicate alveoli, which have no such cleaning system.')
      + oops('Thinking the lungs are muscles that suck air in. The lungs cannot move themselves. The diaphragm and intercostals change the size of the chest, and the lungs follow because the pleural fluid holds them to the chest wall.')
      + stuck('<p><strong>The epiglottis</strong> is a flap of cartilage above the larynx. It folds down when you swallow, so food goes into the oesophagus. If food &ldquo;goes down the wrong way&rdquo;, the cough reflex clears it.</p><p><strong>Nose or mouth?</strong> Above about 35 litres of air a minute most people switch to breathing through the mouth as well, because it offers less resistance. Breathing cold, dry air through the mouth in winter sports can irritate the airways.</p>')
      + chips(['Nasal cavity', 'Pharynx', 'Larynx', 'Epiglottis', 'Trachea', 'Bronchi', 'Bronchioles', 'Alveoli', 'Pleura', 'Diaphragm', 'Intercostals'])
      + say('<p>Air enters through the nose, where it is warmed, filtered and moistened. It passes through the pharynx, larynx and trachea into the two bronchi, then into smaller and smaller bronchioles until it reaches the alveoli, where gas exchange happens. The diaphragm and intercostal muscles do the work of breathing.</p>'),
    q: { q: 'Which structure stops food entering the airway when you swallow?', o: ['The epiglottis', 'The cartilage rings of the trachea', 'The diaphragm'], a: 0, why: 'The epiglottis folds over the larynx when you swallow, so food goes into the oesophagus.' }
  };
})();

// ---------- 3. two zones and dead space ----------
const S3 = (() => {
  const cards = [['Nasal cavity', 0, 'Air is warmed, cleaned and moistened here, but no gas exchange happens.'], ['Pharynx', 0, 'A shared passage for air and food. No gas exchange.'], ['Larynx', 0, 'Air passes through the voice box. No gas exchange.'], ['Trachea', 0, 'Its thick wall and cartilage rings are no good for diffusion.'], ['Bronchi', 0, 'They carry air into each lung. Their walls are too thick for gas exchange.'], ['Bronchioles', 0, 'They control airflow with smooth muscle but do not exchange gas.'], ['Terminal bronchioles', 0, 'The last airways of the conducting zone.'], ['Respiratory bronchioles', 1, 'The first airways with a few alveoli in their walls, so some gas exchange starts here.'], ['Alveolar ducts', 1, 'They are lined with alveoli, so they exchange gas.'], ['Alveolar sacs and alveoli', 1, 'This is where nearly all gas exchange happens.']];
  const bins = [['Conducting zone: moves air', AIRd], ['Respiratory zone: exchanges gas', '#be185d']];
  const table = '<table class="sum txt"><tr><th>Conducting zone</th><th>Respiratory zone</th></tr><tr><td>Nasal cavity, pharynx, larynx, trachea, bronchi, bronchioles, terminal bronchioles</td><td>Respiratory bronchioles, alveolar ducts, alveolar sacs and alveoli</td></tr><tr><td>Moves, warms, cleans and moistens air. No gas exchange. Its volume, about 150 mL, is the <strong>anatomical dead space</strong>.</td><td>Thin walls wrapped in capillaries, so oxygen and carbon dioxide can diffuse.</td></tr></table>';
  const pre = sorter('Sort the airways into the two zones', cards, bins, [5, 0, 8, 3, 9, 1, 6, 2, 7, 4], 'Ask yourself: does gas exchange happen here, or does the air just pass through?', table);
  let tv = 500, snork = false;
  const LX = (j) => 80 + j * 16, NX = (k, m) => 80 + 16 * ((m + 0.5) * Math.pow(2, 4 - k) - 0.5), LY = [90, 130, 175, 220, 265];
  const path = (j, full) => { const p = [[200, 30], [200, 90], [NX(1, j >> 3), 130], [NX(2, j >> 2), 175], [NX(3, j >> 1), 220], [LX(j), 265]]; if (full) p.push([LX(j), 322]); return p; };
  return {
    title: 'Two zones and dead space', pre,
    controls: () => pickBtns('tv', [['250', 'Shallow (0.25 L)'], ['500', 'At rest (0.5 L)'], ['2000', 'Hard exercise (2 L)']], String(tv)) + '<button type="button" class="btn ghost act' + (snork ? ' on' : '') + '" id="snk">' + (snork ? 'Remove the snorkel' : 'Add a snorkel') + '</button><span class="grow"></span>' + slider('tvr', 'Tidal volume', 200, 2500, 50, tv),
    bind(el) { bindPick(el, 'tv', (v) => { tv = +v; el.querySelector('#tvr').value = tv; }); el.querySelector('#snk').onclick = () => { snork = !snork; refreshCtrls(); }; el.querySelector('#tvr').oninput = (e) => { tv = +e.target.value; syncPick(el, 'tv', String(tv)); }; },
    draw(x, t) {
      const ds = 150 + (snork ? 150 : 0), useful = Math.max(0, tv - ds), frac = useful / tv, cyc = (t % 5) / 5, insp = cyc < 0.45, u = insp ? ease(cyc / 0.45) : 1 - ease((cyc - 0.45) / 0.55);
      if (snork) { line(x, [[200, 30], [200, 8], [150, 8]], '#64748b', 9); txt(x, 'snorkel', 144, 13, { size: 12, w: 800, align: 'right', col: '#475569' }); }
      line(x, [[200, 30], [200, 90]], '#7dd3fc', 12);
      for (let k = 0; k < 4; k++) for (let m = 0; m < Math.pow(2, k); m++) [2 * m, 2 * m + 1].forEach((c) => line(x, [[NX(k, m), LY[k]], [NX(k + 1, c), LY[k + 1]]], '#7dd3fc', [9, 6, 4, 3][k]));
      for (let j = 0; j < 16; j++) { line(x, [[LX(j), 265], [LX(j), 300]], '#f9a8d4', 2); [[-4, 306, 5], [4, 316, 5], [0, 328, 6]].forEach(([dx, y, r]) => dot(x, LX(j) + dx, y, r, '#f9a8d4')); }
      const nDS = clamp(Math.round(16 * ds / tv), 0, 16);
      for (let j = 0; j < 16; j++) { const dead = ((j * 7) % 16) < nDS, p = along(path(j, !dead), u); dot(x, p[0], p[1], 4.5, dead ? '#64748b' : '#16a34a'); }
      line(x, [[48, 30], [40, 30], [40, 268], [48, 268]], AIRd, 2); line(x, [[48, 284], [40, 284], [40, 336], [48, 336]], '#be185d', 2);
      x.save(); x.translate(30, 150); x.rotate(-Math.PI / 2); txt(x, 'Conducting zone', 0, 0, { size: 13, w: 800, align: 'center', col: AIRd }); x.restore();
      x.save(); x.translate(30, 310); x.rotate(-Math.PI / 2); txt(x, 'Respiratory', 0, 0, { size: 11, w: 800, align: 'center', col: '#be185d' }); x.restore();
      [['trachea', 62], ['bronchi', 132], ['bronchioles', 198], ['terminal bronchioles', 268], ['respiratory bronchioles', 298], ['alveoli', 330]].forEach(([n, y], i) => txt(x, n, 330, y, { size: 12, w: 700, col: i < 4 ? AIRd : '#be185d' }));
      wrap(x, 'Every branch doubles the number of tubes, so the total cross-section grows and the air slows right down by the alveoli.', 40, 370, 420, 17, { size: 12.5, col: C.muted });
      dot(x, 46, 422, 5, '#16a34a'); txt(x, 'fresh air that reaches the alveoli', 56, 426, { size: 12, col: C.muted }); dot(x, 260, 422, 5, '#64748b'); txt(x, 'stays in the dead space', 270, 426, { size: 12, col: C.muted });
      rr(x, 484, 16, 308, 440, 14, '#fff', '#cbd5e1', 1.5); txt(x, 'One breath of ' + tv + ' mL', 500, 46, { size: 18, w: 800 });
      const px = 0.11, bx = 500; rr(x, bx, 66, 2500 * px, 30, 6, '#f1f5f9'); rr(x, bx, 66, Math.min(tv, ds) * px, 30, 6, '#94a3b8'); if (useful) rr(x, bx + ds * px, 66, useful * px, 30, 6, '#22c55e');
      txt(x, 'dead space ' + ds + ' mL', bx, 116, { size: 13, w: 700, col: '#475569' }); txt(x, 'reaches the alveoli ' + useful + ' mL', bx, 136, { size: 13, w: 700, col: '#15803d' });
      txt(x, Math.round(frac * 100) + '%', bx, 196, { size: 46, w: 900, col: frac > 0.6 ? '#15803d' : frac > 0.3 ? '#b45309' : C.bad }); wrap(x, 'of each breath reaches the alveoli', bx + 110, 176, 170, 18, { size: 14, w: 700 });
      rr(x, bx, 222, 276, 92, 10, '#f8fafc', '#e2e8f0', 1); txt(x, 'Breathing 12 times a minute', bx + 12, 244, { size: 13, w: 800 });
      txt(x, 'Air breathed: ' + (tv * 12 / 1000).toFixed(1) + ' L/min', bx + 12, 270, { size: 14 }); txt(x, 'Air reaching the alveoli: ' + (useful * 12 / 1000).toFixed(1) + ' L/min', bx + 12, 294, { size: 14, w: 700, col: '#15803d' });
      if (snork) { rr(x, bx, 330, 276, 86, 10, '#fff7ed', '#fdba74', 1.5); wrap(x, 'A snorkel adds about 150 mL of dead space. You must breathe deeper to get the same fresh air to the alveoli.', bx + 12, 354, 252, 18, { size: 13.5, w: 600, col: '#9a3412' }); }
      else wrap(x, 'Step 7 uses this to explain why slow, deep breaths move more fresh air to the alveoli than fast, shallow ones.', bx, 350, 276, 18, { size: 13, col: C.muted });
      caption(x, snork ? 'A snorkel makes the dead space bigger' : tv <= 300 ? 'Shallow breaths waste a big share on dead space' : tv >= 1500 ? 'Big breaths: most of the air reaches the alveoli' : 'The first 150 mL of each breath stays in the airways');
    },
    body: learn(['Classify parts of the airway into the conducting and respiratory zones', 'Explain what anatomical dead space is and how breath size changes the share of air that reaches the alveoli'])
      + '<p class="big">Only the deepest part of the lungs exchanges gas. Everything before it just carries the air. The air left sitting in those carrying tubes at the end of each breath never reaches the alveoli: it is <strong>dead space</strong>.</p>'
      + NOW
      + box('look', 'Try it', '<p>Sort the cards first. Then compare a shallow breath, a resting breath and an exercise breath. Watch the grey dots, which stop in the airways, and the green dots, which reach the alveoli. Finally, add a snorkel.</p>')
      + keypts(['The <strong>conducting zone</strong> runs from the nose to the terminal bronchioles. It moves, warms, cleans and moistens air but does not exchange gas.', 'The <strong>respiratory zone</strong> runs from the respiratory bronchioles to the alveoli. This is where gas exchange happens.', 'The conducting zone holds about <strong>150 mL</strong> in an adult. This is the <strong>anatomical dead space</strong>.', 'The dead space is roughly fixed, so bigger breaths send a bigger share of the air to the alveoli.'])
      + askRoom('A swimmer uses a long snorkel to train. Why might they feel short of breath even at an easy pace?', 'The snorkel adds dead space. Each breath has to fill the snorkel and the airways before fresh air reaches the alveoli, so they must breathe deeper or faster to get the same alveolar ventilation.')
      + oops('Thinking dead space air is wasted completely. It still warms and moistens the next breath, and it is breathed out again. It just never takes part in gas exchange.')
      + stuck('<p><strong>Physiological dead space</strong> is the anatomical dead space plus any alveoli that get air but little blood, so they cannot exchange gas. In healthy people the two are almost the same. In lung disease the physiological dead space can be much larger.</p><p><strong>A rule of thumb.</strong> Anatomical dead space in millilitres is roughly equal to body mass in pounds, so a 70 kg (154 lb) adult has about 150 mL.</p>')
      + chips(['Conducting zone', 'Respiratory zone', 'Anatomical dead space', 'Terminal bronchiole', 'Respiratory bronchiole', 'Alveolar duct'])
      + say('<p>The conducting zone, from the nose to the terminal bronchioles, moves and conditions air but does not exchange gas. The respiratory zone, from the respiratory bronchioles to the alveoli, exchanges gas. About 150 mL of each breath stays in the conducting zone, which is the anatomical dead space, so deeper breaths send a bigger share of air to the alveoli.</p>'),
    q: { q: 'Roughly how big is the anatomical dead space in an adult?', o: ['About 150 mL', 'About 1.2 L', 'About 500 mL'], a: 0, why: 'The conducting airways hold about 150 mL. 1.2 L is the residual volume and 500 mL is a resting tidal volume.' }
  };
})();

// ---------- 4. alveoli and the respiratory membrane ----------
const S4 = (() => {
  const PR = { h: ['Healthy, at rest', 100, 100, 64], ex: ['Hard exercise', 120, 100, 80], em: ['Emphysema', 45, 100, 55], fib: ['Fluid or fibrosis', 100, 270, 60], alt: ['High altitude', 100, 100, 30] };
  const NOTE = { h: 'A huge area, a very thin membrane and a gradient of about 64 mmHg. Blood leaving the lungs has picked up all the oxygen it can, well before the end of the capillary.', ex: 'In exercise more lung capillaries open, so the area for diffusion grows. Blood returning from the muscles is lower in oxygen, so the gradient grows too.', em: 'Emphysema, usually caused by smoking, destroys the walls between alveoli. The area for diffusion falls a lot, so less oxygen gets into the blood.', fib: 'Fluid in the lungs or scarring (fibrosis) thickens the membrane. Oxygen has further to travel, so diffusion slows.', alt: 'At altitude the air has a lower partial pressure of oxygen, so the gradient into the blood is much smaller (step 9).' };
  let pk = 'h', A = 100, Th = 100, G = 64, ph = 0;
  const rate = () => (A / 100) * (G / 64) / (Th / 100);
  const set = (k) => { pk = k; [, A, Th, G] = PR[k]; };
  return {
    title: 'Alveoli and the respiratory membrane',
    controls: () => pickBtns('pr', Object.entries(PR).map(([k, v]) => [k, v[0]]), pk) + '<span class="grow"></span>' + slider('ar', 'Area', 30, 120, 5, A) + slider('th', 'Thickness', 50, 300, 10, Th) + slider('gr', 'O\u2082 gradient', 10, 80, 2, G),
    bind(el) { bindPick(el, 'pr', (v) => { set(v); refreshCtrls(); }); [['ar', (v) => (A = v)], ['th', (v) => (Th = v)], ['gr', (v) => (G = v)]].forEach(([id, f]) => (el.querySelector('#' + id).oninput = (e) => { f(+e.target.value); pk = ''; syncPick(el, 'pr', ''); })); },
    tick(dt) { ph += dt * 0.35 * clamp(rate(), 0.3, 2); },
    draw(x) {
      const r = rate(), rad = 60 + A * 0.7, th = 4 + Th / 14, CX = 200, CY = 236, e = CX + rad + th, eq = clamp(r * 1.3), out = Math.round(40 + G * eq);
      x.beginPath(); x.arc(CX, CY, rad + th, 0, 7); x.fillStyle = '#f9a8d4'; x.fill(); x.beginPath(); x.arc(CX, CY, rad, 0, 7); x.fillStyle = AIRl; x.fill();
      txt(x, 'Alveolus', CX, CY - 30, { size: 22, w: 800, align: 'center' }); txt(x, 'PO\u2082 \u2248 ' + (40 + G) + ' mmHg', CX, CY + 2, { size: 16, w: 700, align: 'center', col: O2C }); txt(x, 'PCO\u2082 \u2248 40 mmHg', CX, CY + 26, { size: 16, w: 700, align: 'center', col: CO2C });
      const g = x.createLinearGradient(0, 30, 0, 450); g.addColorStop(0, DEO); g.addColorStop(0.55, OXY); g.addColorStop(1, OXY);
      x.beginPath(); x.moveTo(e + 44, 24); x.bezierCurveTo(e - 6, 150, e - 6, 330, e + 44, 450); x.strokeStyle = g; x.lineWidth = 60; x.lineCap = 'butt'; x.stroke();
      txt(x, 'Capillary', e + 84, 40, { size: 15, w: 800 }); txt(x, 'in: PO\u2082 40', e + 84, 62, { size: 13, w: 700, col: DEOd }); txt(x, 'out: PO\u2082 \u2248 ' + out, e + 84, 430, { size: 13, w: 700, col: OXYd });
      arrow(x, [e + 70, 80], [e + 70, 110], '#64748b', 2); arrow(x, [e + 70, 380], [e + 70, 410], '#64748b', 2);
      const n = Math.max(1, Math.round(r * 7)), x0 = CX + rad * 0.35, x1 = e + 18;
      for (let i = 0; i < n; i++) { const u = (ph + i / n) % 1; dot(x, lerp(x0, x1, u), CY - 0.6 * rad + (i * 0.55 * rad) / n, 6.5, O2C); }
      for (let j = 0; j < 3; j++) { const u = (ph * 0.9 + j / 3 + 0.17) % 1; dot(x, lerp(x1, x0, u), CY + 0.38 * rad + j * 0.17 * rad, 6, CO2C); }
      txt(x, 'membrane about ' + (0.5 * Th / 100).toFixed(1) + ' \u00b5m thick', CX, CY + rad + th + 22, { size: 12.5, w: 700, align: 'center', col: '#9d174d' });
      gasKey(x, 24, 452);
      const PX = 560, PW = 232; rr(x, PX, 16, PW, 440, 14, '#fff', '#cbd5e1', 1.5);
      txt(x, 'Oxygen diffusion rate', PX + 16, 44, { size: 14, w: 800 }); txt(x, Math.round(r * 100) + '%', PX + 16, 96, { size: 44, w: 900, col: r >= 0.95 ? '#15803d' : r >= 0.6 ? '#b45309' : C.bad }); txt(x, 'of healthy rest', PX + 16, 118, { size: 13, col: C.muted });
      rr(x, PX + 16, 130, 200, 14, 7, '#e2e8f0'); rr(x, PX + 16, 130, Math.max(14, 200 * clamp(r / 1.6)), 14, 7, r >= 0.95 ? '#22c55e' : '#f59e0b'); line(x, [[PX + 16 + 200 / 1.6, 126], [PX + 16 + 200 / 1.6, 148]], C.ink, 2);
      txt(x, 'Fick\u2019s law', PX + 16, 178, { size: 14, w: 800, col: AIRd }); txt(x, 'rate \u221d area \u00d7 gradient', PX + 16, 200, { size: 14, w: 700 }); txt(x, '\u00f7 thickness', PX + 96, 220, { size: 14, w: 700 });
      [['Area', A + '%', A > 100 ? 1 : A < 100 ? -1 : 0], ['Gradient', G + ' mmHg', G > 64 ? 1 : G < 64 ? -1 : 0], ['Thickness', Th + '%', Th > 100 ? -1 : Th < 100 ? 1 : 0]].forEach(([nm, v, d], i) => { const Y = 250 + i * 24; txt(x, nm, PX + 16, Y, { size: 13, col: C.muted }); txt(x, v, PX + 130, Y, { size: 13, w: 800 }); if (d) txt(x, d > 0 ? '\u25b2' : '\u25bc', PX + 210, Y, { size: 12, align: 'right', col: d > 0 ? C.good : C.bad }); });
      wrap(x, pk ? NOTE[pk] : 'Move one slider at a time and predict the rate before you look.', PX + 16, 336, PW - 32, 17, { size: 12.5, col: '#334155' });
      caption(x, r >= 1.2 ? 'More area and a bigger gradient: faster diffusion' : r >= 0.95 ? 'Big area, thin wall, good gradient' : Th > 150 ? 'A thicker membrane slows diffusion' : A < 80 ? 'Less area, less diffusion' : 'A smaller gradient slows diffusion');
    },
    body: learn(['Describe how the structure of the alveoli and the respiratory membrane suits gas exchange', 'Apply Fick&rsquo;s law to explain how area, thickness and the pressure gradient change the rate of diffusion'])
      + '<p class="big">The lungs hold over 300 million alveoli, each wrapped in a net of capillaries. Spread out, their surface would cover about half a tennis court, and the barrier between air and blood is thinner than a sheet of tissue paper.</p>'
      + NOW
      + box('look', 'Try it', '<p>Predict before each click. Press <strong>Hard exercise</strong>, then <strong>Emphysema</strong>, <strong>Fluid or fibrosis</strong> and <strong>High altitude</strong>. Which part of Fick&rsquo;s law does each one change?</p>')
      + '<div class="box eq"><p class="eqn">Rate of diffusion &prop; area &times; partial pressure difference &divide; thickness</p><p class="small muted" style="text-align:center;margin:0">Fick&rsquo;s law of diffusion</p></div>'
      + keypts(['The <strong>respiratory membrane</strong> is the wall of the alveolus plus the wall of the capillary, about 0.5 &micro;m thick.', 'Its area is huge, about 50 to 100 square metres.', 'Gases move by <strong>diffusion</strong>, from high to low partial pressure.', 'Diffusion is faster with more area, a bigger gradient and a thinner membrane.', 'Carbon dioxide has a much smaller gradient than oxygen but is about 20 times more soluble, so it crosses just as easily.'])
      + askRoom('In hard exercise blood flows through the lungs much faster, so each red cell spends less time in the capillary. Why does it usually still pick up a full load of oxygen?', 'At rest a red cell takes about 0.75 s to pass through, but it is fully loaded within about the first third of that. In exercise the time falls to about 0.4 s, which is still enough in most people. More capillaries also open, increasing the area for diffusion.')
      + oops('Thinking oxygen is pumped or pulled into the blood. Diffusion needs no energy. Oxygen moves only because its partial pressure in the alveoli is higher than in the blood arriving at the lungs.')
      + stuck('<p><strong>Surfactant</strong> is a soapy liquid made by cells in the alveolar wall. It lowers surface tension, so the alveoli do not collapse at the end of each breath out.</p><p><strong>Pores of Kohn</strong> are small holes between neighbouring alveoli. They let air move across if an airway is blocked.</p><p><strong>Macrophages</strong> in the alveoli are white blood cells that clean up dust and microbes that get past the mucus and cilia.</p>')
      + chips(['Alveolus', 'Respiratory membrane', 'Diffusion', 'Fick\u2019s law', 'Surfactant', 'Partial pressure gradient'])
      + say('<p>The alveoli give a huge surface area, and the respiratory membrane is extremely thin. Oxygen diffuses from high partial pressure in the alveoli to low partial pressure in the blood. Fick&rsquo;s law says the rate rises with area and gradient and falls with thickness, which is why emphysema, fibrosis and altitude all reduce oxygen uptake.</p>'),
    q: { q: 'Emphysema destroys the walls between alveoli. Which part of Fick&rsquo;s law does this change?', o: ['It reduces the surface area', 'It increases the gradient', 'It makes the membrane thinner'], a: 0, why: 'Fewer, larger air spaces mean much less surface area for diffusion, so less oxygen gets into the blood.' }
  };
})();

// ---------- 5. breathing in and out ----------
const S5 = (() => {
  const cards = [['Diaphragm contracts and flattens', 0, 'It does most of the work of every breath in, at rest and in exercise.'], ['External intercostals lift the ribs up and out', 0, 'They widen the chest in every breath in.'], ['Sternocleidomastoid lifts the sternum', 1, 'An accessory muscle. You can feel it in your neck on a maximal breath in.'], ['Scalenes lift the top ribs', 1, 'Accessory muscles used for big, fast breaths in.'], ['Pectoralis minor lifts the ribs', 1, 'It helps in forced breathing in, especially with the arms fixed, like hands on knees after a race.'], ['Internal intercostals pull the ribs down and in', 2, 'They push air out quickly in exercise.'], ['Abdominal muscles push the diaphragm up', 2, 'They squeeze the abdomen, pushing the diaphragm up and air out fast.']];
  const bins = [['Every breath in', AIRd], ['Extra help for a big breath in', '#7c3aed'], ['Forced breath out', '#b45309']];
  const table = '<table class="sum txt"><tr><th>Phase</th><th>Muscles</th></tr><tr><td>Quiet breath in</td><td>Diaphragm and external intercostals</td></tr><tr><td>Forced breath in</td><td>The same, plus sternocleidomastoid, scalenes and pectoralis minor</td></tr><tr><td>Quiet breath out</td><td>None. The lungs and chest wall recoil (passive)</td></tr><tr><td>Forced breath out</td><td>Internal intercostals and abdominal muscles</td></tr></table>';
  const pre = sorter('Which muscles work, and when?', cards, bins, [3, 0, 5, 2, 6, 1, 4], 'Does the muscle make the chest bigger or smaller, and is it needed at rest?', table);
  let forced = false, ph = 0, clk = 0, acc = 0, hist = [], S = { v: 0, vol: 2.4, p: 0, insp: true };
  const MUS = [['Diaphragm', (s) => s.insp], ['External intercostals', (s) => s.insp], ['Neck and chest muscles', (s) => s.insp && forced], ['Internal intercostals', (s) => !s.insp && forced], ['Abdominal muscles', (s) => !s.insp && forced]];
  const calc = () => { const xx = ph % 1, insp = xx < 0.45, e = insp ? (1 - Math.cos(Math.PI * xx / 0.45)) / 2 : (1 + Math.cos(Math.PI * (xx - 0.45) / 0.55)) / 2, amp = forced ? 1 : 0.45, fl = (insp ? 1 : -1) * Math.sin(Math.PI * (insp ? xx / 0.45 : (xx - 0.45) / 0.55)); S = { v: e * amp, vol: 2.4 + e * amp * (forced ? 3 / 1 : 1.1), p: -fl * (forced ? 30 : 2.2), insp, fl }; };
  return {
    title: 'Breathing in and out', pre,
    controls: () => pickBtns('fm', [['0', 'Quiet breathing'], ['1', 'Forced breathing (exercise)']], forced ? '1' : '0'),
    bind(el) { bindPick(el, 'fm', (v) => { forced = v === '1'; hist = []; }); },
    reset() { ph = 0; clk = 0; hist = []; calc(); },
    tick(dt) { clk += dt; ph += dt / (forced ? 2.4 : 5); calc(); acc += dt; while (acc > 0.05) { acc -= 0.05; hist.push([clk, S.vol, S.p]); } while (hist.length && clk - hist[0][0] > 10) hist.shift(); },
    note() { return '<h3>' + (S.insp ? (forced ? 'Forced breath in' : 'Quiet breath in') : (forced ? 'Forced breath out' : 'Quiet breath out')) + '</h3><p>' + (S.insp ? (forced ? 'The diaphragm and external intercostals contract harder, helped by the sternocleidomastoid, scalenes and pectoralis minor. Chest volume rises a lot, so the pressure in the lungs falls further and more air rushes in.' : 'The diaphragm contracts and flattens (it does most of the work) and the external intercostals lift the ribs up and out. Chest volume rises, so the pressure in the lungs falls just below the air outside, and air flows in.') : (forced ? 'The internal intercostals pull the ribs down and the abdominal muscles push the diaphragm up. Pressure in the lungs rises quickly, so air is pushed out fast. This is active.' : 'The breathing muscles relax and the stretchy lungs and chest wall recoil. Chest volume falls, pressure in the lungs rises just above the air outside, and air flows out. This is passive: no muscles needed.')) + '</p>'; },
    draw(x) {
      const v = S.v, w = 150 + 45 * v, b = 405 + 80 * v;
      x.save(); x.translate(4, 20); x.scale(0.7, 0.7);
      x.lineCap = 'round'; shape(x, 'M' + (310 - w) + ',' + (b + 12) + ' Q320,' + (b - 92 + 40 * v) + ' ' + (330 + w) + ',' + (b + 12), null, '#c4573b', 16);
      [-1, 1].forEach((d) => { const cx = 320, a = cx + d * 20, o = cx + d * w; x.beginPath(); x.moveTo(a, 170); x.bezierCurveTo(o, 150, o + d * 25, 320, o, b); x.quadraticCurveTo(cx + d * w / 2, b - 55, a, b - 20); x.closePath(); x.fillStyle = '#fbd5de'; x.fill(); x.strokeStyle = '#b65b86'; x.lineWidth = 4; x.stroke(); });
      for (let i = 0; i < 5; i++) { const y = 215 + i * 55 - 20 * v, o = w + 40; x.lineCap = 'round'; shape(x, 'M' + (320 - o) + ',' + (y + 24) + ' q8,-24 50,-30 M' + (320 + o) + ',' + (y + 24) + ' q-8,-24 -50,-30', null, '#c9b79c', 13); }
      rr(x, 308, 30, 24, 150, 4, '#dcecf2', '#3c7f99', 3);
      const fa = Math.min(1, Math.abs(S.fl) * 1.6); x.globalAlpha = fa; shape(x, S.fl > 0 ? 'M296,0 L344,0 L320,26 Z' : 'M296,26 L344,26 L320,0 Z', AIR); x.globalAlpha = 1;
      txt(x, S.insp ? 'Air in' : 'Air out', 360, 22, { size: 24, w: 800, col: AIRd });
      txt(x, 'diaphragm', 320, b + 48, { size: 20, w: 700, align: 'center', col: '#c4573b' });
      x.restore();
      txt(x, S.insp ? 'BREATHING IN' : 'BREATHING OUT', 228, 446, { size: 18, w: 900, align: 'center', col: S.insp ? AIRd : '#b45309' });
      const GX = 500, GW = 280, X = (tt) => GX + GW - (clk - tt) / 10 * GW;
      const vlo = forced ? 2 : 2.2, vhi = forced ? 6 : 3.2, Yv = (q) => 150 - 110 * (q - vlo) / (vhi - vlo), pm = forced ? 35 : 3, Yp = (q) => 270 - 50 * q / pm;
      txt(x, 'Lung volume', GX, 26, { size: 13.5, w: 800 }); txt(x, S.vol.toFixed(1) + ' L', GX + GW, 26, { size: 13.5, w: 800, align: 'right' }); axes(x, GX, 40, GW, 110, '', '');
      [vlo, vhi].forEach((q) => txt(x, q, GX - 6, Yv(q) + 4, { size: 11, align: 'right', col: C.muted }));
      txt(x, 'Lung pressure', GX, 196, { size: 13.5, w: 800 }); txt(x, '0 = same as the air outside', GX + 4, 348, { size: 11, col: C.muted }); txt(x, (S.p >= 0 ? '+' : '\u2212') + Math.abs(S.p).toFixed(1) + ' mmHg', GX + GW, 196, { size: 13.5, w: 800, align: 'right', col: S.p < 0 ? AIRd : '#b45309' });
      line(x, [[GX, 210], [GX, 330]], '#334155', 2); line(x, [[GX, Yp(0)], [GX + GW, Yp(0)]], '#94a3b8', 1.5, [5, 4]); txt(x, '0', GX - 6, Yp(0) + 4, { size: 11, align: 'right', col: C.muted });
      [pm, -pm].forEach((q) => txt(x, (q > 0 ? '+' : '\u2212') + Math.abs(q), GX - 6, Yp(q) + 4, { size: 11, align: 'right', col: C.muted }));
      if (hist.length > 1) { line(x, hist.map((h) => [X(h[0]), Yv(h[1])]), '#be185d', 3); line(x, hist.map((h) => [X(h[0]), Yp(h[2])]), AIR, 3); }
      txt(x, 'Muscles working now', GX, 374, { size: 13.5, w: 800 });
      MUS.forEach(([n, f], i) => { const on = f(S), Y = 394 + i * 15.5; dot(x, GX + 6, Y - 4, 5, on ? C.good : '#cbd5e1'); txt(x, n, GX + 18, Y, { size: 12.5, w: on ? 800 : 400, col: on ? C.ink : C.muted }); });
      if (!forced && !S.insp) txt(x, 'none: passive recoil', GX + GW, 374, { size: 12, w: 700, align: 'right', col: '#b45309' });
      caption(x, S.insp ? (forced ? 'Bigger chest, bigger pressure drop, more air in' : 'Volume up, pressure down, air flows in') : (forced ? 'Muscles squeeze: pressure rises fast, air out' : 'Muscles relax: lungs recoil, air flows out'));
    },
    body: learn(['Explain how changes in chest volume and pressure move air in and out (Boyle&rsquo;s law)', 'Identify the muscles used in quiet and forced breathing'])
      + '<p class="big">Air always flows from high pressure to low pressure. To breathe in, you make the chest bigger, so the pressure inside the lungs falls below the air outside. To breathe out, you make it smaller.</p>'
      + '<div class="box eq"><p class="eqn">pressure &times; volume = constant</p><p class="small muted" style="text-align:center;margin:0">Boyle&rsquo;s law: at a constant temperature, bigger volume means lower pressure</p></div>'
      + NOW
      + box('look', 'Try it', '<p>Sort the muscle cards first. Then watch quiet breathing and see how small the pressure changes are. Switch to <strong>Forced breathing</strong> and compare the size of the volume and pressure swings, and which muscles light up.</p>')
      + keypts(['<strong>Breathing in is always active.</strong> The diaphragm flattens and the external intercostals lift the ribs, so the chest gets bigger.', 'Bigger volume means lower pressure in the lungs (Boyle&rsquo;s law), so air flows in until the pressures are equal.', '<strong>Quiet breathing out is passive.</strong> The muscles relax and the elastic lungs recoil.', 'In exercise, <strong>accessory muscles</strong> (sternocleidomastoid, scalenes, pectoralis minor) help a big breath in, and the internal intercostals and abdominals force air out.', 'The diaphragm does most of the work of quiet breathing.'])
      + askRoom('After a hard 400 m, runners often stand with their hands on their knees. How might that help their breathing?', 'Fixing the arms lets muscles such as pectoralis minor pull on the ribs instead of the arms, helping lift the chest for big breaths in. Leaning forward may also help the diaphragm and abdominal muscles work.')
      + oops('Saying the lungs fill with air and that is why the chest rises. It is the other way round: the muscles make the chest bigger first, the pressure falls, and then air flows in.')
      + stuck('<p><strong>How small are the pressure changes?</strong> In quiet breathing the pressure in the lungs only falls about 1 to 3 mmHg below the air outside. That small difference is enough because the airways offer so little resistance.</p><p><strong>Breathing muscles need blood too.</strong> In maximal exercise the breathing muscles can use up to about 10 to 15% of the oxygen taken in.</p>')
      + chips(['Boyle\u2019s law', 'Inspiration', 'Expiration', 'Diaphragm', 'External intercostals', 'Internal intercostals', 'Accessory muscles', 'Elastic recoil'])
      + say('<p>To breathe in, the diaphragm flattens and the external intercostals lift the ribs, so chest volume rises. By Boyle&rsquo;s law the pressure in the lungs falls below the air outside, and air flows in. Quiet breathing out is passive recoil. In exercise, accessory muscles help breathing in, and the internal intercostals and abdominals force air out.</p>'),
    q: { q: 'Why is quiet breathing out called passive?', o: ['No muscles contract: the lungs and chest wall recoil', 'The diaphragm contracts to push air out', 'The abdominal muscles squeeze the lungs'], a: 0, why: 'At rest the breathing muscles just relax and the stretchy lungs and chest wall spring back, pushing air out.' }
  };
})();

// ---------- 6. lung volumes and capacities ----------
const S6 = (() => {
  const M = { rest: { RV: [0, 1.2], ERV: [1.2, 2.2], TV: [2.2, 2.7], IRV: [2.7, 6] }, ex: { RV: [0, 1.2], ERV: [1.2, 1.6], TV: [1.6, 3.8], IRV: [3.8, 6] } };
  const V = [['TV', 'Tidal volume', 0, 0, 'Air moved in or out in one normal breath. About 0.5 L at rest, rising to 2 L or more in hard exercise.'], ['IRV', 'Inspiratory reserve volume', 0, 0, 'Extra air you can breathe in after a normal breath in. It shrinks in exercise as tidal volume grows into it.'], ['ERV', 'Expiratory reserve volume', 0, 0, 'Extra air you can push out after a normal breath out. It also shrinks in exercise.'], ['RV', 'Residual volume', 0, 0, 'Air left after a maximal breath out, about 1.2 L. It keeps the alveoli open. A simple spirometer cannot measure it.'], ['VC', 'Vital capacity', 1, 1, 'IRV + TV + ERV: the most air you can move in one breath. FVC is vital capacity blown out as hard and fast as possible (step 12).'], ['IC', 'Inspiratory capacity', 1, 2, 'TV + IRV: the most you can breathe in from the end of a normal breath out.'], ['FRC', 'Functional residual capacity', 1, 2, 'ERV + RV: the air left in the lungs at the end of a normal breath out.'], ['TLC', 'Total lung capacity', 1, 3, 'All four volumes added together, about 6 L in a young adult male and usually less in females.']];
  let ex = false, sel = 0, touring = true;
  const R = (k) => { const m = ex ? M.ex : M.rest; return { TV: m.TV, IRV: m.IRV, ERV: m.ERV, RV: m.RV, VC: [m.ERV[0], 6], IC: [m.TV[0], 6], FRC: [0, m.TV[0]], TLC: [0, 6] }[k]; };
  const CX = [440, 486, 532, 578], GX = 60, GW = 350, Y = (v) => 360 - v / 6 * 320;
  const vol = (u) => { const m = ex ? M.ex : M.rest, lo = m.TV[0], hi = m.TV[1], br = (k) => lo + (hi - lo) * (1 - Math.cos(2 * Math.PI * k)) / 2;
    if (u < 0.38) return br(u / 0.38 * 3); if (u < 0.5) return lo + (6 - lo) * ease((u - 0.38) / 0.12); if (u < 0.66) return 6 - 4.8 * ease((u - 0.5) / 0.16); if (u < 0.72) return 1.2 + (lo - 1.2) * ease((u - 0.66) / 0.06); return br((u - 0.72) / 0.28 * 2); };
  const barBox = (i) => { const r = R(V[i][0]), c = V[i][3], col = c === 0 ? CX[0] : CX[c]; return [col, Y(r[1]), 40, Y(r[0]) - Y(r[1])]; };
  return {
    title: 'Lung volumes and capacities',
    controls: () => pickBtns('lv', [['0', 'At rest'], ['1', 'During exercise']], ex ? '1' : '0') + '<button type="button" class="btn ghost' + (touring ? ' on' : '') + '" id="tour">Take the tour</button>',
    bind(el) { bindPick(el, 'lv', (v) => { ex = v === '1'; restart(); }); el.querySelector('#tour').onclick = () => { touring = true; restart(); refreshCtrls(); }; },
    click(X, Y0) { for (let i = V.length - 1; i >= 0; i--) { const [bx, by, bw, bh] = barBox(i); if (X >= bx && X <= bx + bw && Y0 >= by && Y0 <= by + bh) { sel = i; if (touring) { touring = false; refreshCtrls(); } return; } } },
    draw(x, t) {
      if (touring) sel = Math.floor(t / 4) % V.length;
      const v = V[sel], r = R(v[0]);
      x.fillStyle = 'rgba(245,158,11,.18)'; x.fillRect(GX, Y(r[1]), GW, Y(r[0]) - Y(r[1]));
      for (let q = 0; q <= 6; q++) { line(x, [[GX, Y(q)], [GX + GW, Y(q)]], '#eef2f7', 1); txt(x, q + ' L', GX - 8, Y(q) + 4, { size: 11.5, align: 'right', col: C.muted }); }
      const full = [], now = [], pr = Math.min(1, (t * 0.07) % 1.15); for (let u = 0; u <= 1.0001; u += 0.004) { const p = [GX + GW * u, Y(vol(u))]; full.push(p); if (u <= pr) now.push(p); }
      line(x, full, 'rgba(3,105,161,.2)', 2.5); if (now.length > 1) line(x, now, AIRd, 3.5); const e = now[now.length - 1]; if (e) dot(x, e[0], e[1], 5.5, AIRd);
      txt(x, 'normal breaths, then a maximal breath in and out, then normal breaths', GX + GW / 2, 384, { size: 12, align: 'center', col: C.muted });
      V.forEach((q, i) => { const [bx, by, bw, bh] = barBox(i), on = i === sel; rr(x, bx, by + 1.5, bw, bh - 3, 7, q[2] ? (on ? '#bfdbfe' : '#dbeafe') : (on ? '#bbf7d0' : '#dcfce7'), q[2] ? '#2563eb' : '#16a34a', on ? 3.5 : 1.5); if (bh > 18) txt(x, q[0], bx + bw / 2, by + bh / 2 + 5, { size: 13, w: 800, align: 'center' }); });
      txt(x, 'volumes', CX[0] + 20, 24, { size: 11.5, w: 800, align: 'center', col: '#15803d' }); txt(x, 'capacities', CX[2] + 20, 24, { size: 11.5, w: 800, align: 'center', col: '#1d4ed8' });
      const PX = 632, PW = 160; rr(x, PX, 30, PW, 340, 12, '#fff', '#cbd5e1', 1.5);
      tag(x, v[2] ? 'Capacity' : 'Volume', PX + 12, 62, v[2] ? '#1d4ed8' : '#15803d');
      let y = 96 + 20 * wrap(x, v[1] + ' (' + v[0] + ')', PX + 12, 96, PW - 24, 20, { size: 16, w: 800 });
      txt(x, (r[1] - r[0]).toFixed(1) + ' L', PX + 12, y + 18, { size: 26, w: 900, col: AIRd }); wrap(x, v[4], PX + 12, y + 48, PW - 24, 17, { size: 12.5 });
      wrap(x, 'Typical values for a young adult male. They vary with age, sex, height and ethnicity.', 60, 420, 500, 17, { size: 12, col: C.muted });
      caption(x, ex ? 'In exercise, tidal volume grows into both reserve volumes' : 'Click a green volume or a blue capacity');
    },
    body: learn(['Define the four lung volumes and four lung capacities', 'Describe how tidal volume and the reserve volumes change in exercise'])
      + '<p class="big">A <strong>volume</strong> is one block of air. A <strong>capacity</strong> is two or more volumes added together. They are measured with a spirometer, which records the air breathed in and out over time.</p>'
      + box('look', 'Try it', '<p>Let the tour run, then click any bar. Switch to <strong>During exercise</strong> and watch which volumes grow, which shrink and which stay the same.</p>')
      + '<table class="sum txt"><tr><th>Capacity</th><th>Made of</th></tr><tr><td>Vital capacity (VC)</td><td>IRV + TV + ERV</td></tr><tr><td>Inspiratory capacity (IC)</td><td>TV + IRV</td></tr><tr><td>Functional residual capacity (FRC)</td><td>ERV + RV</td></tr><tr><td>Total lung capacity (TLC)</td><td>VC + RV</td></tr></table>'
      + keypts(['<strong>Tidal volume</strong> is a normal breath, about 0.5 L at rest.', 'The <strong>reserve volumes</strong> are the extra you can breathe in (IRV) or out (ERV) beyond a normal breath.', '<strong>Residual volume</strong> always stays in the lungs, so a simple spirometer cannot measure it, or FRC and TLC.', 'In exercise tidal volume rises, eating into both IRV and ERV. Vital capacity and total lung capacity do not change.'])
      + askRoom('Which of these can a simple spirometer not measure, and why: tidal volume, vital capacity or residual volume?', 'Residual volume, because it never leaves the lungs. That also means FRC and TLC, which include it, need other methods, such as gas dilution or body plethysmography.')
      + oops('Thinking training makes the lungs bigger. In healthy adults, endurance training changes lung volumes very little. The big training changes are in the heart, the blood and the muscles.')
      + stuck('<p><strong>Why lung volumes vary.</strong> Taller people have larger lungs. Lung volumes peak in the early twenties and slowly fall with age, and they are usually smaller in females of the same height. This is why results are compared with predicted values (step 12).</p><p><strong>Swimmers</strong> often have a slightly larger vital capacity than other athletes, possibly from training against water pressure from a young age.</p>')
      + chips(['Tidal volume', 'Inspiratory reserve volume', 'Expiratory reserve volume', 'Residual volume', 'Vital capacity', 'Total lung capacity', 'Spirometer'])
      + say('<p>Tidal volume is a normal breath. IRV and ERV are the extra air you can breathe in or out beyond a normal breath, and residual volume always stays in the lungs. Capacities add volumes together: vital capacity is IRV + TV + ERV, and total lung capacity is vital capacity plus residual volume. In exercise tidal volume rises into both reserve volumes.</p>'),
    q: { q: 'Vital capacity is 4.8 L and residual volume is 1.2 L. What is total lung capacity?', o: ['6.0 L', '3.6 L', '4.8 L'], a: 0, why: 'TLC = VC + RV = 4.8 + 1.2 = 6.0 L.' }
  };
})();

// ---------- 7. minute ventilation ----------
const S7 = (() => {
  const PR = { rest: ['At rest', 0.5, 12], mod: ['Moderate exercise', 1.8, 25], max: ['Maximal exercise', 2.8, 50], deep: ['Slow and deep', 1.0, 6], shal: ['Fast and shallow', 0.25, 24] };
  const NOTE = { rest: 'At rest about 6 litres of air a minute moves in and out, and about 4 litres of it reaches the alveoli.', mod: 'In moderate exercise tidal volume has risen a lot, and breathing rate a little. Ventilation is about seven times the resting value.', max: 'Near maximum, tidal volume has levelled off at about half of vital capacity, so breathing rate climbs steeply. Large, trained athletes can exceed 180 L/min.', deep: 'Slow, deep breathing moves the same 6 L/min as resting breathing, but more of it reaches the alveoli.', shal: 'Fast, shallow breathing also moves 6 L/min, but most of each breath only fills the dead space. Far less reaches the alveoli.' };
  let pk = 'rest', tv = 0.5, f = 12, ph = 0, clk = 0, acc = 0, hist = [];
  const set = (k) => { pk = k; [, tv, f] = PR[k]; };
  return {
    title: 'How much air do you move?',
    controls: () => pickBtns('pr', Object.entries(PR).map(([k, v]) => [k, v[0]]), pk) + '<span class="grow"></span>' + slider('tv', 'Tidal volume', 0.25, 3, 0.05, tv) + slider('ff', 'Breaths a minute', 6, 60, 1, f),
    bind(el) { bindPick(el, 'pr', (v) => { set(v); refreshCtrls(); }); el.querySelector('#tv').oninput = (e) => { tv = +e.target.value; pk = ''; syncPick(el, 'pr', ''); }; el.querySelector('#ff').oninput = (e) => { f = +e.target.value; pk = ''; syncPick(el, 'pr', ''); }; },
    reset() { hist = []; clk = 0; },
    tick(dt) { clk += dt; ph += dt * f / 60; acc += dt; while (acc > 0.04) { acc -= 0.04; hist.push([clk, (1 - Math.cos(2 * Math.PI * ph)) / 2 * tv]); } while (hist.length && clk - hist[0][0] > 6) hist.shift(); },
    note() { return '<h3>' + (pk ? PR[pk][0] : 'Your own settings') + '</h3><p>' + (pk ? NOTE[pk] : 'Change one slider at a time. Which raises alveolar ventilation more: a bigger tidal volume or more breaths?') + '</p>'; },
    draw(x) {
      const VE = tv * f, VA = Math.max(0, tv - 0.15) * f, osc = (1 - Math.cos(2 * Math.PI * ph)) / 2;
      lungsIcon(x, 130, 140, 2.3, osc * (0.4 + tv * 1.1));
      txt(x, f + ' breaths a minute', 130, 250, { size: 15, w: 800, align: 'center' }); txt(x, tv.toFixed(2) + ' L each breath', 130, 272, { size: 15, w: 800, align: 'center', col: '#be185d' });
      const TX = 20, TW = 220, TY = 300, Yt = (v) => TY + 110 - v / 3 * 100, Xt = (tt) => TX + TW - (clk - tt) / 6 * TW;
      txt(x, 'Breathing over 6 seconds', TX, TY - 6, { size: 12.5, w: 700, col: C.muted }); axes(x, TX, TY, TW, 110, '', '');
      if (hist.length > 1) line(x, hist.map(([tt, v]) => [Xt(tt), Yt(v)]), '#be185d', 2.5);
      const BX = 270, BW = 250;
      rr(x, BX, 20, BW, 104, 12, '#fff', '#cbd5e1', 1.5); txt(x, 'Minute ventilation', BX + 14, 44, { size: 14, w: 800 }); txt(x, 'V\u0307E = tidal volume \u00d7 breaths a minute', BX + 14, 66, { size: 12.5, col: C.muted });
      txt(x, tv.toFixed(2) + ' \u00d7 ' + f + ' = ' + VE.toFixed(1) + ' L/min', BX + 14, 104, { size: 18, w: 900, col: '#be185d' });
      rr(x, BX, 138, BW, 120, 12, '#fff', '#cbd5e1', 1.5); txt(x, 'Alveolar ventilation', BX + 14, 162, { size: 14, w: 800 }); txt(x, 'V\u0307A = (TV \u2212 dead space) \u00d7 breaths', BX + 14, 184, { size: 12.5, col: C.muted });
      txt(x, '(' + tv.toFixed(2) + ' \u2212 0.15) \u00d7 ' + f + ' = ' + VA.toFixed(1), BX + 14, 220, { size: 17, w: 900, col: '#15803d' }); txt(x, Math.round(VE ? VA / VE * 100 : 0) + '% of the air reaches the alveoli', BX + 14, 244, { size: 13, w: 700, col: C.muted });
      const BY = 300, SC = 250 / 180; [['V\u0307E', VE, '#be185d'], ['V\u0307A', VA, '#16a34a']].forEach(([n, q, col], i) => { const Y = BY + i * 40; txt(x, n, BX, Y + 17, { size: 14, w: 800, col }); rr(x, BX + 34, Y, 216, 24, 12, '#f1f5f9'); rr(x, BX + 34, Y, Math.max(24, Math.min(216, q * SC * 0.86)), 24, 12, col); });
      txt(x, '0', BX + 34, BY + 100, { size: 11, align: 'center', col: C.muted }); txt(x, '180 L/min', BX + 250, BY + 100, { size: 11, align: 'right', col: C.muted });
      const GX = 576, GW = 200, GY = 40, GH = 200, Xi = (i) => GX + GW * i, Ytv = (v) => GY + GH - GH * v / 3, Yf = (v) => GY + GH - GH * v / 60;
      txt(x, 'From rest to maximal exercise', GX - 30, 24, { size: 13.5, w: 800 }); axes(x, GX, GY, GW, GH, '', 'tidal volume (L)');
      [0, 1, 2, 3].forEach((v) => txt(x, v, GX - 6, Ytv(v) + 4, { size: 11, align: 'right', col: '#be185d' })); [0, 20, 40, 60].forEach((v) => txt(x, v, GX + GW + 6, Yf(v) + 4, { size: 11, col: '#0369a1' }));
      const TVi = (i) => 0.5 + 2.3 * (1 - Math.exp(-i / 0.3)), Fi = (i) => 12 + 10 * i + 28 * Math.pow(i, 3), pa = [], pb = []; for (let i = 0; i <= 1.0001; i += 0.02) { pa.push([Xi(i), Ytv(TVi(i))]); pb.push([Xi(i), Yf(Fi(i))]); }
      line(x, pa, '#be185d', 3); line(x, pb, '#0369a1', 3, [7, 5]); txt(x, 'tidal volume', Xi(0.1), Ytv(TVi(0.1)) - 14, { size: 12, w: 800, col: '#be185d' }); txt(x, 'breaths a minute', Xi(0.5), Yf(Fi(0.5)) + 24, { size: 12, w: 800, align: 'center', col: '#0369a1' });
      txt(x, 'rest', GX, GY + GH + 16, { size: 11.5, col: C.muted }); txt(x, 'maximum', GX + GW, GY + GH + 16, { size: 11.5, align: 'right', col: C.muted });
      wrap(x, 'Tidal volume rises first, then levels off. After that, faster breathing does most of the extra work.', 560, 290, 230, 17, { size: 12.5, col: C.muted });
      caption(x, pk === 'shal' ? 'Same air per minute, far less reaches the alveoli' : pk === 'deep' ? 'Same air per minute, more reaches the alveoli' : VE > 100 ? 'Near maximum, breathing rate climbs steeply' : 'V\u0307E = tidal volume \u00d7 breaths a minute');
    },
    body: learn(['Calculate minute ventilation and alveolar ventilation', 'Explain why slow, deep breathing gives more alveolar ventilation than fast, shallow breathing', 'Describe how tidal volume and breathing rate change from rest to maximal exercise'])
      + '<p class="big"><strong>Minute ventilation</strong> (V&#775;E) is the volume of air you breathe each minute. Not all of it reaches the alveoli, because about 150 mL of every breath stays in the dead space (step 3).</p>'
      + '<div class="box eq"><p class="eqn">V&#775;E = tidal volume &times; breathing frequency</p><p class="eqn" style="margin-top:.3rem">V&#775;A = (tidal volume &minus; dead space) &times; breathing frequency</p></div>'
      + NOW
      + box('look', 'Try it', '<p>Compare <strong>Slow and deep</strong> with <strong>Fast and shallow</strong>. Both give the same V&#775;E, so why is V&#775;A so different? Then step through rest, moderate and maximal exercise.</p>')
      + '<table class="sum txt"><tr><th></th><th>Tidal volume</th><th>Breaths a minute</th><th>V&#775;E</th></tr><tr><td>Rest</td><td>0.5 L</td><td>12</td><td>6 L/min</td></tr><tr><td>Moderate exercise</td><td>1.8 L</td><td>25</td><td>45 L/min</td></tr><tr><td>Maximal exercise</td><td>2.8 L</td><td>50</td><td>140 L/min</td></tr></table>'
      + keypts(['V&#775;E rises from about 6 L/min at rest to over 100 L/min in maximal exercise.', '<strong>Alveolar ventilation</strong> is the air that actually reaches the alveoli each minute.', 'Deeper breaths are more efficient, because the dead space is the same size whatever the breath.', 'In exercise <strong>tidal volume rises first</strong>, up to about half of vital capacity, then <strong>breathing rate</strong> climbs steeply.'])
      + askRoom('A nervous athlete breathes 30 times a minute with 0.2 L breaths before a race. Work out V&#775;E and V&#775;A. What do you notice?', 'V&#775;E = 0.2 &times; 30 = 6 L/min, the same as normal resting breathing. But V&#775;A = (0.2 &minus; 0.15) &times; 30 = 1.5 L/min, much less than the usual 4.2 L/min. Rapid, shallow breathing mostly moves air in and out of the dead space.')
      + oops('Forgetting to subtract the dead space before multiplying when working out alveolar ventilation. Take 0.15 L off the tidal volume first, then multiply by the breathing rate.')
      + stuck('<p><strong>Why not just breathe very deeply?</strong> Very large breaths stretch the lungs and chest a long way, which takes a lot of muscle work. In exercise the body settles on a mix of depth and rate that keeps the work of breathing low.</p><p><strong>Breathing and running rhythm.</strong> Many runners fall into a pattern such as two strides per breath in and two per breath out, linking breathing to stride.</p>')
      + chips(['Minute ventilation', 'Tidal volume', 'Breathing frequency', 'Alveolar ventilation', 'Dead space'])
      + say('<p>Minute ventilation is tidal volume times breathing rate, about 6 L/min at rest. Alveolar ventilation subtracts the 0.15 L dead space from each breath first, so deeper breaths send more fresh air to the alveoli. In exercise tidal volume rises first and then breathing rate climbs steeply, taking ventilation above 100 L/min.</p>'),
    q: { q: 'Tidal volume is 1.0 L and breathing rate is 20 a minute. What is minute ventilation?', o: ['20 L/min', '17 L/min', '2 L/min'], a: 0, why: 'V&#775;E = 1.0 &times; 20 = 20 L/min. (Alveolar ventilation would be (1.0 &minus; 0.15) &times; 20 = 17 L/min.)' }
  };
})();

// ---------- 8. control of breathing ----------
const S8 = (() => {
  const SC = { rest: ['At rest', 40, 7.40, 100, 6, [1, 0, 0], 'The medulla sets a steady rhythm. Carbon dioxide, sensed by the central chemoreceptors, is the strongest chemical driver at rest.'], start: ['Start of exercise', 40, 7.40, 100, 25, [0, 0, 1], 'Breathing jumps within a second or two, before blood gases have changed. The signals come from the motor cortex (central command) and from receptors in the moving muscles and joints.'], hard: ['Hard exercise', 38, 7.28, 98, 110, [1, 1, 1], 'Acid (H\u207a) from hard exercise and carbon dioxide stimulate the chemoreceptors. Rising temperature and signals from the muscles add to the drive.'], hold: ['Holding your breath', 52, 7.32, 70, 0, [1, 1, 0], 'Carbon dioxide builds up and pH falls. The urge to breathe comes mostly from rising carbon dioxide, sensed by the central chemoreceptors.'], alt: ['High altitude', 33, 7.46, 50, 12, [0, 1, 0], 'Low oxygen stimulates the peripheral chemoreceptors. Breathing more blows off carbon dioxide, so pH rises.'], hyper: ['After hyperventilating', 25, 7.55, 110, 2, [0, 0, 0], 'Low carbon dioxide removes the drive to breathe, so breathing almost stops. Never hyperventilate before breath-hold swimming: oxygen can run out before the urge to breathe returns, causing a blackout.'] };
  const IN = [['Central chemoreceptors', 'In the medulla. Sense CO\u2082 through the acidity of the fluid around the brain'], ['Peripheral chemoreceptors', 'In the carotid and aortic bodies. Sense low O\u2082, high CO\u2082 and acid'], ['Muscles, joints and motor cortex', 'Movement and central command']];
  let k = 'rest', ph = 0, clk = 0, acc = 0, hist = [];
  return {
    title: 'What tells you to breathe?',
    controls: () => pickBtns('sc', Object.entries(SC).map(([q, v]) => [q, v[0]]), k),
    bind(el) { bindPick(el, 'sc', (v) => { k = v; }); },
    reset() { hist = []; clk = 0; },
    tick(dt) { const ve = SC[k][4], f = ve ? 10 + ve * 0.36 : 0; clk += dt; ph += dt * f / 60; acc += dt; while (acc > 0.04) { acc -= 0.04; hist.push([clk, ve ? (1 - Math.cos(2 * Math.PI * ph)) / 2 * (ve / f) : 0]); } while (hist.length && clk - hist[0][0] > 8) hist.shift(); },
    note() { return '<h3>' + SC[k][0] + '</h3><p>' + SC[k][6] + '</p>'; },
    draw(x, t) {
      const s = SC[k], on = s[5], ve = s[4];
      IN.forEach(([n, d], i) => { const Y = 24 + i * 108, a = on[i]; rr(x, 16, Y, 250, 90, 12, a ? '#fef3c7' : '#f8fafc', a ? '#f59e0b' : '#cbd5e1', a ? 3 : 1.5); txt(x, n, 30, Y + 28, { size: 14, w: 800 }); wrap(x, d, 30, Y + 50, 224, 16, { size: 12, col: C.muted });
        const pts = [[266, Y + 45], [330, 178]]; line(x, pts, a ? '#d97706' : '#cbd5e1', a ? 4 : 2); if (a) for (let j = 0; j < 3; j++) pulse(x, along(pts, (t * 0.8 + j / 3) % 1), '#f59e0b'); });
      brainShape(x, 420, 150, 0.7, '#e0e7ff', C.brain); rr(x, 334, 150, 172, 70, 12, '#eef2ff', C.brain, 2); txt(x, 'Respiratory centres', 420, 178, { size: 14, w: 800, align: 'center', col: '#3730a3' }); txt(x, 'medulla and pons', 420, 198, { size: 12.5, align: 'center', col: C.muted });
      const out = [[506, 185], [560, 185]]; line(x, out, ve ? '#4f46e5' : '#cbd5e1', 4); if (ve) for (let j = 0; j < 3; j++) pulse(x, along(out, (t * (0.4 + ve / 120) + j / 3) % 1), '#6366f1');
      rr(x, 560, 150, 110, 70, 12, '#fff', '#cbd5e1', 1.5); txt(x, 'Breathing', 615, 178, { size: 14, w: 800, align: 'center' }); txt(x, 'muscles', 615, 198, { size: 14, w: 800, align: 'center' });
      lungsIcon(x, 735, 176, 1.1, ve ? Math.max(0, Math.sin(ph * 2 * Math.PI)) * Math.min(3, 0.6 + ve / 40) : 0);
      [['PaCO\u2082', s[1], 40, 'mmHg'], ['pH', s[2].toFixed(2), 7.4, ''], ['PaO\u2082', s[3], 100, 'mmHg']].forEach(([n, v, nm, u], i) => { const X = 300 + i * 160, d = +v - nm; rr(x, X, 258, 148, 70, 12, '#fff', '#cbd5e1', 1.5); txt(x, n, X + 12, 280, { size: 12.5, w: 700, col: C.muted }); txt(x, v, X + 12, 312, { size: 26, w: 900, col: Math.abs(d) < 0.001 ? C.ink : d > 0 ? '#b45309' : CO2C }); txt(x, u, X + 136, 312, { size: 12, align: 'right', col: C.muted }); });
      txt(x, 'normal: 40, 7.40 and 100', 300, 348, { size: 12, col: C.muted });
      const GX = 300, GW = 470, GY = 372, GH = 70, X = (tt) => GX + GW - (clk - tt) / 8 * GW, Y = (v) => GY + GH - GH * v / 2.4;
      txt(x, 'Breathing', GX - 6, GY + 30, { size: 12.5, w: 800, align: 'right' }); txt(x, ve ? '\u2248 ' + ve + ' L/min' : 'held', GX - 6, GY + 48, { size: 12.5, w: 800, align: 'right', col: '#be185d' }); axes(x, GX, GY, GW, GH, '', '');
      if (hist.length > 1) line(x, hist.map(([tt, v]) => [X(tt), Y(v)]), '#be185d', 2.5);
      caption(x, k === 'start' ? 'Breathing rises before blood gases change' : k === 'hold' ? 'Rising CO\u2082 drives the urge to breathe' : k === 'alt' ? 'Low O\u2082 drives breathing through the carotid bodies' : k === 'hyper' ? 'Low CO\u2082 removes the urge to breathe' : k === 'hard' ? 'Acid, CO\u2082 and the muscles all drive breathing' : 'CO\u2082 is the main driver at rest');
    },
    body: learn(['Explain how the respiratory centres, chemoreceptors and other inputs control breathing', 'Explain why carbon dioxide, not oxygen, usually drives breathing at rest', 'Describe how breathing is controlled during exercise'])
      + '<p class="big">You breathe without thinking because the <strong>respiratory centres</strong> in the medulla and pons of the brainstem send a steady rhythm to the breathing muscles. Sensors around the body tell them to breathe faster or slower.</p>'
      + NOW
      + box('look', 'Try it', '<p>Click through each situation. Before you look, predict which sensors light up and whether breathing will rise or fall.</p>')
      + keypts(['The <strong>medulla and pons</strong> set the rate and depth of breathing.', '<strong>Central chemoreceptors</strong> in the medulla respond to carbon dioxide (through acidity). They are the main driver at rest.', '<strong>Peripheral chemoreceptors</strong> in the carotid and aortic bodies respond to low oxygen, high carbon dioxide and acid.', 'At the start of exercise, breathing rises at once through <strong>central command</strong> and signals from the moving limbs.', 'Stretch receptors in the lungs help stop the lungs over-inflating.'])
      + askRoom('Why is hyperventilating before an underwater swim dangerous?', 'Hyperventilating blows off carbon dioxide but adds very little oxygen, because the blood is already almost fully loaded. With low carbon dioxide the urge to breathe comes late, so oxygen can fall low enough to cause a blackout underwater before the swimmer feels they need to surface.')
      + oops('Thinking low oxygen is the main reason you feel the need to breathe. At sea level the urge to breathe comes mostly from rising carbon dioxide. Low oxygen only becomes a strong driver at altitude or in some lung diseases.')
      + stuck('<p><strong>Three phases at the start of exercise.</strong> Breathing jumps at once (phase 1, central command and limb receptors), rises over the next few minutes (phase 2, as blood gases and acidity change) and then levels off in steady exercise (phase 3).</p><p><strong>Why breathing stays high after exercise.</strong> Extra acid, heat and adrenaline keep stimulating breathing until they have been cleared.</p>')
      + chips(['Medulla', 'Pons', 'Central chemoreceptors', 'Peripheral chemoreceptors', 'Carotid bodies', 'Central command', 'Hyperventilation'])
      + say('<p>The respiratory centres in the medulla and pons set the rhythm of breathing. Central chemoreceptors sense carbon dioxide through acidity and drive breathing at rest. Peripheral chemoreceptors in the carotid and aortic bodies sense low oxygen, high carbon dioxide and acid. In exercise, central command and receptors in the moving limbs raise breathing at once, and acid and carbon dioxide add more as exercise gets harder.</p>'),
    q: { q: 'At rest, what is the main chemical stimulus to breathe?', o: ['Rising carbon dioxide', 'Falling oxygen', 'Rising nitrogen'], a: 0, why: 'Carbon dioxide, sensed through acidity by the central chemoreceptors, is the strongest driver at rest.' }
  };
})();

// ---------- 9. partial pressure ----------
const S9 = (() => {
  const PL = { sea: ['Sea level', 0], mex: ['Mexico City (2240 m)', 2240], lap: ['La Paz (3640 m)', 3640], ebc: ['Everest base camp (5364 m)', 5364], top: ['Everest summit (8849 m)', 8849], dive: ['Diving at 10 m', -1] };
  let pk = 'sea', alt = 0, ph = 0;
  const Pt = () => (pk === 'dive' ? 1520 : 760 * Math.pow(1 - 2.2558e-5 * alt, 5.2559));
  return {
    title: 'Partial pressure',
    controls: () => pickBtns('pl', Object.entries(PL).map(([k, v]) => [k, v[0]]), pk) + '<span class="grow"></span>' + slider('alt', 'Altitude (m)', 0, 8849, 50, Math.max(0, alt)),
    bind(el) { bindPick(el, 'pl', (v) => { pk = v; alt = Math.max(0, PL[v][1]); el.querySelector('#alt').value = alt; }); el.querySelector('#alt').oninput = (e) => { alt = +e.target.value; pk = alt === 0 ? 'sea' : ''; syncPick(el, 'pl', pk); }; },
    tick(dt) { ph += dt; },
    draw(x) {
      const P = Pt(), pO = 0.2093 * P, paco = pk === 'dive' ? 40 : 40 * Math.pow(P / 760, 1.2), pA = Math.max(0, 0.2093 * (P - 47) - paco / 0.8), dive = pk === 'dive';
      const MX = 20, MB = 430, MT = 70, MyY = (a) => MB - (MB - MT) * a / 8849;
      shape(x, 'M' + MX + ',' + MB + ' L90,' + MT + ' L120,150 L150,110 L210,' + MB + ' Z', '#e2e8f0', '#94a3b8', 2); shape(x, 'M78,132 L90,' + MT + ' L104,130 Z', '#fff');
      x.fillStyle = '#bae6fd'; x.fillRect(MX - 6, MB, 200, 30); txt(x, 'sea', 190, MB + 20, { size: 11, align: 'right', col: AIRd });
      const my = dive ? MB + 20 : MyY(alt); line(x, [[MX - 6, my], [214, my]], '#dc2626', 2, [5, 4]); dot(x, dive ? 60 : 90 + (alt > 4000 ? 0 : 0), my, 6, '#dc2626');
      txt(x, dive ? '10 m deep' : Math.round(alt) + ' m', 214, my - 6, { size: 12, w: 800, align: 'right', col: '#dc2626' });
      const CX = 252, CW = 120, B = 440, s = 400 / 1520; x.setLineDash([6, 5]); x.strokeStyle = '#94a3b8'; x.lineWidth = 1.5; x.strokeRect(CX, B - 760 * s, CW, 760 * s); x.setLineDash([]);
      txt(x, 'sea level 760', CX + CW / 2, B - 760 * s - 6, { size: 11, align: 'center', col: C.muted });
      let y = B, ly = 1e9; [['Nitrogen 79.04%', 0.7904, '#94a3b8'], ['Oxygen 20.93%', 0.2093, O2C], ['Carbon dioxide 0.03%', 0.0003, CO2C]].forEach(([n, f, col], i) => { const h = Math.max(2, f * P * s); y -= h; x.fillStyle = col; x.fillRect(CX, y, CW, h); ly = Math.min(y + h / 2 + 5, ly - 40); txt(x, n, CX + CW + 10, ly - 8, { size: 12, w: 700, col: i === 0 ? '#475569' : col }); txt(x, (i === 2 ? (f * P).toFixed(2) : Math.round(f * P)) + ' mmHg', CX + CW + 10, ly + 8, { size: 13, w: 800 }); });
      txt(x, Math.round(P) + ' mmHg', CX + CW / 2, y - 24, { size: 16, w: 900, align: 'center' }); txt(x, 'total', CX + CW / 2, y - 42, { size: 11.5, align: 'center', col: C.muted });
      const PX = 540, PW = 252; rr(x, PX, 16, PW, 270, 14, '#fff', '#cbd5e1', 1.5);
      txt(x, 'Oxygen in the air', PX + 16, 42, { size: 14, w: 800 }); txt(x, '0.2093 \u00d7 ' + Math.round(P) + ' =', PX + 16, 68, { size: 14, col: C.muted }); txt(x, Math.round(pO) + ' mmHg', PX + 16, 100, { size: 28, w: 900, col: O2C });
      txt(x, 'Oxygen in the alveoli', PX + 16, 136, { size: 14, w: 800 }); txt(x, 'after warming, moistening and mixing', PX + 16, 154, { size: 12, col: C.muted }); txt(x, '\u2248 ' + Math.round(pA) + ' mmHg', PX + 16, 186, { size: 28, w: 900, col: O2C });
      txt(x, 'Gradient into the blood', PX + 16, 222, { size: 14, w: 800 }); txt(x, Math.round(pA) + ' \u2212 40 = ' + Math.round(pA - 40) + ' mmHg', PX + 16, 252, { size: 22, w: 900, col: pA - 40 > 50 ? '#15803d' : pA - 40 > 20 ? '#b45309' : C.bad });
      txt(x, 'Henry\u2019s law', PX + 16, 314, { size: 14, w: 800, col: AIRd }); wrap(x, 'More partial pressure, more gas dissolves in the liquid.', PX + 16, 334, PW - 30, 16, { size: 12, col: C.muted });
      const JX = PX + 30, JY = 360, JW = 190, JH = 90; rr(x, JX, JY, JW, JH, 8, '#f8fafc', '#64748b', 2); x.fillStyle = '#fecaca'; x.fillRect(JX + 2, JY + 40, JW - 4, JH - 42);
      const rg = rng(7), ng = Math.round(clamp(pO / 12, 1, 26)), nd = Math.round(clamp(pA / 8, 0, 30));
      for (let i = 0; i < ng; i++) dot(x, JX + 10 + rg() * (JW - 20), JY + 8 + ((rg() * 26 + ph * 6) % 28), 3.5, O2C);
      for (let i = 0; i < nd; i++) dot(x, JX + 10 + rg() * (JW - 20), JY + 50 + rg() * (JH - 58), 3, '#991b1b');
      txt(x, 'gas', JX + JW + 6, JY + 24, { size: 11, col: C.muted }); txt(x, 'blood', JX + JW + 6, JY + 70, { size: 11, col: C.muted });
      caption(x, dive ? 'Twice the pressure: twice the partial pressure of every gas' : alt > 3000 ? 'Same 20.93% oxygen, much lower pressure' : alt > 0 ? 'The percentage stays the same; the pressure falls' : 'Each gas adds its share to the total pressure');
    },
    body: learn(['Explain Dalton&rsquo;s law and calculate the partial pressure of oxygen', 'Explain Henry&rsquo;s law and why partial pressure, not percentage, decides how much oxygen enters the blood', 'Explain why altitude reduces the oxygen gradient into the blood'])
      + '<p class="big">Air is a mixture of gases. <strong>Dalton&rsquo;s law</strong> says the total pressure of a mixture is the sum of the pressures of each gas. Each gas&rsquo;s share is its <strong>partial pressure</strong>.</p>'
      + '<div class="box eq"><p class="eqn">Partial pressure = fraction of the gas &times; total pressure</p><p class="small muted" style="text-align:center;margin:0">At sea level: PO&#8322; = 0.2093 &times; 760 = 159 mmHg</p></div>'
      + NOW
      + box('look', 'Try it', '<p>Climb from sea level to the top of Everest. Which changes: the <strong>percentage</strong> of oxygen or its <strong>pressure</strong>? Then try diving to 10 m.</p>')
      + keypts(['Air is about 79% nitrogen, 21% oxygen and 0.03% carbon dioxide at every altitude.', '<strong>Dalton&rsquo;s law</strong>: the total pressure is the sum of the partial pressures.', '<strong>Henry&rsquo;s law</strong>: the amount of a gas that dissolves in a liquid depends on its partial pressure (and its solubility and the temperature).', 'Gases diffuse from high to low <strong>partial pressure</strong>, not percentage.', 'At altitude total pressure falls, so the partial pressure of oxygen and the gradient into the blood fall too.'])
      + askRoom('At the summit of Everest the air is still about 21% oxygen. Why is it so hard to get enough oxygen there?', 'Total pressure is only about a third of sea level, so the partial pressure of oxygen is only about 53 mmHg in the air and around 30 mmHg in the alveoli. The gradient driving oxygen into the blood is tiny, so much less oxygen diffuses in.')
      + oops('Saying there is less oxygen at altitude because the air contains a lower percentage of oxygen. The percentage is the same. It is the lower total pressure that lowers the partial pressure.')
      + stuck('<p><strong>Why alveolar PO&#8322; is lower than in the air.</strong> Inspired air is moistened, and water vapour takes up 47 mmHg of the pressure. It then mixes with air already in the lungs, where carbon dioxide is being added. Together these bring PO&#8322; from 159 to about 100 to 105 mmHg.</p><p><strong>Altitude training.</strong> Living high makes the kidneys release more EPO, which raises red blood cell numbers over weeks. Athletes often &ldquo;live high, train low&rdquo; to get this benefit while still training hard.</p><p><strong>Diving.</strong> At 10 m under water the total pressure doubles, so more nitrogen dissolves in the blood (Henry&rsquo;s law). Coming up too fast lets it form bubbles: decompression sickness, &ldquo;the bends&rdquo;.</p>')
      + chips(['Partial pressure', 'Dalton\u2019s law', 'Henry\u2019s law', 'Atmospheric pressure', 'PO\u2082', 'Altitude'])
      + say('<p>Dalton&rsquo;s law says each gas in air contributes its share of the total pressure, so oxygen&rsquo;s partial pressure is 0.2093 times the total, 159 mmHg at sea level. Henry&rsquo;s law says the amount of gas that dissolves depends on its partial pressure. At altitude the percentage of oxygen is unchanged, but the total pressure falls, so the partial pressure and the gradient into the blood fall.</p>'),
    q: { q: 'At an altitude where total pressure is 500 mmHg, what is the partial pressure of oxygen in the air?', o: ['About 105 mmHg', 'About 159 mmHg', 'About 50 mmHg'], a: 0, why: '0.2093 &times; 500 = 104.7, about 105 mmHg. The percentage is the same as at sea level, but the total pressure is lower.' }
  };
})();

// ---------- 10. down the gradient ----------
const S10 = (() => {
  let ex = false, show = false, ph = 0;
  return {
    title: 'Down the gradient',
    controls: () => pickBtns('ex', [['0', 'At rest'], ['1', 'Hard exercise']], ex ? '1' : '0') + '<button type="button" class="btn ghost act' + (show ? ' on' : '') + '" id="sg">' + (show ? 'Hide the gradients' : 'Show the gradients') + '</button>',
    bind(el) { bindPick(el, 'ex', (v) => { ex = v === '1'; }); el.querySelector('#sg').onclick = () => { show = !show; refreshCtrls(); }; },
    tick(dt) { ph += dt * (ex ? 0.7 : 0.4); },
    note() { return show ? (ex ? '<p>In hard exercise the muscle uses more oxygen and makes more carbon dioxide, so blood leaving it has a <strong>lower PO&#8322; and a higher PCO&#8322;</strong>. Both gradients grow, so more gas moves at the lungs and at the muscle.</p>' : '<p>Gases move from <strong>high to low</strong> partial pressure. The oxygen gradient in the lungs (about 65 mmHg) is much bigger than the carbon dioxide gradient (about 6 mmHg), but carbon dioxide is about 20 times more soluble, so it still crosses easily.</p>') : '<p>Follow the blood round the loop: <strong>blue</strong> is oxygen-poor and <strong>red</strong> is oxygen-rich. Predict which way oxygen and carbon dioxide move at each capillary bed, then press <strong>Show the gradients</strong>.</p>'; },
    draw(x) {
      const vp = ex ? 20 : 40, vc = ex ? 60 : 46, LY = 196, MY = 304, L = 110, R = 690, M = 400;
      txt(x, 'Inspired air: PO\u2082 159, PCO\u2082 0.3', M, 18, { size: 13, w: 700, align: 'center', col: AIRd }); arrow(x, [M, 24], [M, 46], AIR, 3);
      x.beginPath(); x.arc(M, 104, 56, 0, 7); x.fillStyle = AIRl; x.fill(); x.strokeStyle = AIR; x.lineWidth = 2.5; x.stroke();
      txt(x, 'Alveoli', M, 88, { size: 15, w: 800, align: 'center' }); txt(x, 'PO\u2082 105', M, 110, { size: 14, w: 800, align: 'center', col: O2C }); txt(x, 'PCO\u2082 40', M, 130, { size: 14, w: 800, align: 'center', col: CO2C });
      x.beginPath(); x.arc(M, 396, 56, 0, 7); x.fillStyle = '#fee2e2'; x.fill(); x.strokeStyle = '#dc2626'; x.lineWidth = 2.5; x.stroke();
      txt(x, 'Muscle', M, 380, { size: 15, w: 800, align: 'center' }); txt(x, 'PO\u2082 \u2248 ' + vp, M, 402, { size: 14, w: 800, align: 'center', col: O2C }); txt(x, 'PCO\u2082 \u2248 ' + vc, M, 422, { size: 14, w: 800, align: 'center', col: CO2C });
      line(x, [[M, MY], [L, MY], [L, LY], [M, LY]], DEO, 22); line(x, [[M, LY], [R, LY], [R, MY], [M, MY]], OXY, 22);
      [[[180, LY], [220, LY]], [[600, LY], [640, LY]], [[R, 236], [R, 266]], [[640, MY], [600, MY]], [[220, MY], [180, MY]], [[L, 266], [L, 236]]].forEach(([a, b]) => arrow(x, a, b, '#fff', 3));
      const lab = (X, Y, o, c, al) => { txt(x, 'PO\u2082 ' + o, X, Y, { size: 13, w: 800, align: al, col: O2C }); txt(x, 'PCO\u2082 ' + c, X, Y + 17, { size: 13, w: 800, align: al, col: CO2C }); };
      txt(x, 'from the body', 140, LY - 56, { size: 12, col: C.muted }); lab(140, LY - 38, vp, vc, 'left');
      txt(x, 'to the left heart', 660, LY - 56, { size: 12, align: 'right', col: C.muted }); lab(660, LY - 38, '\u2248100', 40, 'right');
      txt(x, 'back to the heart', 140, MY + 36, { size: 12, col: C.muted }); lab(140, MY + 54, '\u2248' + vp, vc, 'left');
      txt(x, 'from the left heart', 660, MY + 36, { size: 12, align: 'right', col: C.muted }); lab(660, MY + 54, '\u2248100', 40, 'right');
      const nO = ex ? 6 : 4; for (let i = 0; i < nO; i++) { const u = (ph + i / nO) % 1; dot(x, M - 30 + i * 60 / nO, lerp(150, LY - 6, u), 5.5, O2C); dot(x, M - 30 + i * 60 / nO + 6, lerp(MY + 6, 352, u), 5.5, O2C); }
      const nC = ex ? 4 : 2; for (let i = 0; i < nC; i++) { const u = (ph * 0.9 + i / nC + 0.3) % 1; dot(x, M + 40 + i * 10, lerp(LY - 6, 150, u), 5, CO2C); dot(x, M + 40 + i * 10, lerp(352, MY + 6, u), 5, CO2C); }
      if (show) {
        const bx = (X, h, a, b) => { rr(x, X, 214, 210, 72, 10, '#fffbeb', '#f59e0b', 2); txt(x, h, X + 105, 234, { size: 13, w: 800, align: 'center', col: '#92400e' }); txt(x, a, X + 105, 256, { size: 14, w: 800, align: 'center', col: O2C }); txt(x, b, X + 105, 276, { size: 14, w: 800, align: 'center', col: CO2C }); };
        bx(160, 'Lungs: O\u2082 in, CO\u2082 out', 'O\u2082: 105 \u2212 ' + vp + ' = ' + (105 - vp), 'CO\u2082: ' + vc + ' \u2212 40 = ' + (vc - 40));
        bx(430, 'Muscle: O\u2082 in, CO\u2082 out', 'O\u2082: 100 \u2212 ' + vp + ' = ' + (100 - vp), 'CO\u2082: ' + vc + ' \u2212 40 = ' + (vc - 40));
      }
      gasKey(x, 560, 452); txt(x, 'all values in mmHg', 24, 452, { size: 12, col: C.muted });
      caption(x, show ? (ex ? 'Bigger gradients in exercise move more gas' : 'Gases move from high to low partial pressure') : 'Predict the direction at each capillary bed');
    },
    body: learn(['Explain gas exchange at the lungs and the muscle using partial pressure gradients', 'Explain how the gradients change in exercise'])
      + '<p class="big">Oxygen and carbon dioxide move by diffusion, always from <strong>high to low partial pressure</strong>. Follow the numbers round the loop and the direction of every exchange falls out.</p>'
      + NOW
      + box('look', 'Try it', '<p>Predict first, then press <strong>Show the gradients</strong>. Switch to <strong>Hard exercise</strong>. Which numbers change, and what happens to the size of each gradient?</p>')
      + '<table class="sum txt"><tr><th>mmHg</th><th>Alveoli</th><th>Blood leaving the lungs</th><th>Blood leaving muscle at rest</th><th>Blood leaving muscle in hard exercise</th></tr><tr><td>PO&#8322;</td><td>105</td><td>&asymp;100</td><td>&asymp;40</td><td>&asymp;20</td></tr><tr><td>PCO&#8322;</td><td>40</td><td>40</td><td>&asymp;46</td><td>&asymp;60</td></tr></table>'
      + keypts(['In the lungs, oxygen moves from the alveoli (105) into the blood (40). Carbon dioxide moves from the blood (46) into the alveoli (40).', 'In the muscle, oxygen moves from the blood (100) into the muscle (40 or less). Carbon dioxide moves from the muscle into the blood.', 'In exercise the muscle uses more oxygen and makes more carbon dioxide, so both gradients grow and more gas moves.', 'Breathing harder in exercise keeps alveolar PO&#8322; close to 100 mmHg, which keeps the lung gradient big.'])
      + askRoom('In hard exercise, why does more oxygen move into the muscle even though arterial PO&#8322; stays about 100 mmHg?', 'The muscle uses oxygen faster, so its PO&#8322; falls (to about 20 mmHg or lower). The gradient from blood to muscle grows from about 60 to about 80 mmHg, so more oxygen diffuses in. More capillaries also open, giving more area.')
      + oops('Mixing up the blood vessels to and from the lungs. The pulmonary artery carries <strong>oxygen-poor</strong> blood to the lungs and the pulmonary veins carry <strong>oxygen-rich</strong> blood back to the heart. Arteries are named by direction, away from the heart, not by oxygen.')
      + stuck('<p><strong>Why carbon dioxide gets out despite a small gradient.</strong> Carbon dioxide is about 20 times more soluble than oxygen in the respiratory membrane, so a gradient of only about 6 mmHg moves it easily.</p><p><strong>Exercise-induced arterial hypoxaemia.</strong> Some highly trained endurance athletes reach such high cardiac outputs that blood passes through the lungs too fast to load fully, and their arterial oxygen falls during maximal exercise (Dempsey and Wagner, 1999).</p>')
      + chips(['Diffusion', 'Partial pressure gradient', 'External respiration', 'Internal respiration', 'a\u2212v O\u2082 difference'])
      + say('<p>Gases diffuse from high to low partial pressure. In the lungs oxygen moves from the alveoli (105) into blood arriving at 40, and carbon dioxide moves out from 46 to 40. In the muscle the directions reverse. In exercise the muscle uses more oxygen and makes more carbon dioxide, so both gradients grow and more gas is exchanged.</p>'),
    q: { q: 'Blood arriving at the lungs has a PO&#8322; of 40 mmHg and the alveoli have 105 mmHg. Which way does oxygen move?', o: ['From the alveoli into the blood', 'From the blood into the alveoli', 'It does not move, the pressures balance'], a: 0, why: 'Oxygen diffuses from high partial pressure (105 in the alveoli) to low (40 in the blood).' }
  };
})();

// ---------- 11. carrying oxygen ----------
const S11 = (() => {
  const PR = { rest: ['Resting blood', 7.4, 40, 37, 40], ex: ['Exercising muscle', 7.2, 60, 40, 20], cold: ['Cold and alkaline', 7.56, 26, 34, 40] };
  let pk = 'rest', pH = 7.4, pc = 40, tmp = 37, mo = 40;
  const P50 = (a, b, c) => 26.8 * Math.pow(10, -0.48 * (a - 7.4) + 0.06 * Math.log10(b / 40) + 0.024 * (c - 37));
  const S = (p, p50) => (p <= 0 ? 0 : 100 / (1 + Math.pow(p50 / p, 2.7)));
  const haem = (x, X, Y, n, lab) => { for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; dot(x, X + 15 * Math.cos(a), Y + 15 * Math.sin(a), 8, i < n ? O2C : '#fff'); x.beginPath(); x.arc(X + 15 * Math.cos(a), Y + 15 * Math.sin(a), 8, 0, 7); x.strokeStyle = '#991b1b'; x.lineWidth = 1.5; x.stroke(); } txt(x, lab, X, Y + 40, { size: 12, w: 700, align: 'center', col: C.muted }); };
  return {
    title: 'Carrying oxygen',
    controls: () => pickBtns('pr', Object.entries(PR).map(([k, v]) => [k, v[0]]), pk) + '<span class="grow"></span>' + slider('phs', 'pH', 7.0, 7.6, 0.02, pH) + slider('pcs', 'PCO\u2082 (mmHg)', 20, 80, 1, pc) + slider('tps', 'Temperature (\u00b0C)', 34, 41, 0.5, tmp) + slider('mos', 'Muscle PO\u2082 (mmHg)', 10, 60, 1, mo),
    bind(el) { bindPick(el, 'pr', (v) => { pk = v; [, pH, pc, tmp, mo] = PR[v]; refreshCtrls(); }); [['phs', (v) => (pH = v)], ['pcs', (v) => (pc = v)], ['tps', (v) => (tmp = v)], ['mos', (v) => (mo = v)]].forEach(([id, f]) => (el.querySelector('#' + id).oninput = (e) => { f(+e.target.value); pk = ''; syncPick(el, 'pr', ''); })); },
    draw(x, t) {
      const p50 = P50(pH, pc, tmp), p0 = 26.8, GX = 70, GY = 26, GW = 420, GH = 360, X = (p) => GX + GW * p / 110, Y = (s) => GY + GH - GH * s / 100;
      x.fillStyle = 'rgba(2,132,199,.08)'; x.fillRect(X(60), GY, X(110) - X(60), GH); x.fillStyle = 'rgba(220,38,38,.07)'; x.fillRect(X(10), GY, X(40) - X(10), GH);
      txt(x, 'flat top', X(85), Y(30), { size: 13, w: 800, align: 'center', col: AIRd }); txt(x, 'loading in the lungs', X(85), Y(30) + 17, { size: 12, align: 'center', col: AIRd });
      txt(x, 'steep part', X(25), Y(96), { size: 13, w: 800, align: 'center', col: '#991b1b' }); txt(x, 'unloading in tissues', X(25), Y(96) + 17, { size: 12, align: 'center', col: '#991b1b' });
      [0, 25, 50, 75, 100].forEach((s) => { line(x, [[GX, Y(s)], [GX + GW, Y(s)]], '#eef2f7', 1); txt(x, s, GX - 8, Y(s) + 4, { size: 11.5, align: 'right', col: C.muted }); });
      [0, 20, 40, 60, 80, 100].forEach((p) => txt(x, p, X(p), GY + GH + 17, { size: 11.5, align: 'center', col: C.muted }));
      axes(x, GX, GY, GW, GH, '', 'Haemoglobin saturation (%)'); txt(x, 'PO\u2082 (mmHg)', GX + GW / 2, GY + GH + 36, { size: 12, w: 600, align: 'center', col: C.muted });
      const cv = (q) => { const p = []; for (let i = 1; i <= 110; i++) p.push([X(i), Y(S(i, q))]); return p; };
      if (Math.abs(p50 - p0) > 0.3) line(x, cv(p0), '#94a3b8', 2.5, [7, 5]);
      line(x, cv(p50), OXY, 4);
      line(x, [[GX, Y(50)], [X(p50), Y(50)], [X(p50), GY + GH]], '#64748b', 1.5, [4, 4]); txt(x, 'P50 = ' + p50.toFixed(1), X(p50) + 6, GY + GH - 8, { size: 12, w: 800, col: '#475569' });
      const sL = S(100, p0), sM = S(mo, p50);
      dot(x, X(100), Y(sL), 7, AIRd); txt(x, 'lungs', X(100), Y(sL) - 14, { size: 12.5, w: 800, align: 'center', col: AIRd });
      dot(x, X(mo), Y(sM), 7, '#991b1b'); txt(x, 'muscle', X(mo) + 12, Y(sM) + 18, { size: 12.5, w: 800, col: '#991b1b' });
      const u = (1 - Math.cos(2 * Math.PI * ((t * 0.22) % 1))) / 2, pp = lerp(100, mo, u); dot(x, X(pp), Y(S(pp, p50)), 6, '#fff'); x.beginPath(); x.arc(X(pp), Y(S(pp, p50)), 6, 0, 7); x.strokeStyle = OXYd; x.lineWidth = 2.5; x.stroke();
      if (Math.abs(p50 - p0) > 0.3) txt(x, 'grey dashed: resting curve', GX + GW - 6, Y(6), { size: 12, align: 'right', col: C.muted });
      const PX = 530, PW = 262; rr(x, PX, 16, PW, 440, 14, '#fff', '#cbd5e1', 1.5);
      const sh = p50 > 28 ? 'Shifted right' : p50 < 25.5 ? 'Shifted left' : 'Normal position';
      txt(x, sh, PX + 16, 44, { size: 17, w: 800, col: p50 > 28 ? '#b45309' : p50 < 25.5 ? CO2C : C.ink }); txt(x, 'P50 ' + p50.toFixed(1) + ' mmHg (normal 26.8)', PX + 16, 66, { size: 12.5, col: C.muted });
      txt(x, 'In the lungs (PO\u2082 100)', PX + 16, 100, { size: 13.5, w: 700 }); txt(x, Math.round(sL) + '%', PX + PW - 16, 100, { size: 16, w: 900, align: 'right', col: AIRd });
      txt(x, 'In the muscle (PO\u2082 ' + mo + ')', PX + 16, 128, { size: 13.5, w: 700 }); txt(x, Math.round(sM) + '%', PX + PW - 16, 128, { size: 16, w: 900, align: 'right', col: '#991b1b' });
      const rel = Math.max(0, sL - sM); txt(x, 'Oxygen let go in the muscle', PX + 16, 166, { size: 13.5, w: 800 }); txt(x, Math.round(rel) + '% of the load', PX + 16, 198, { size: 26, w: 900, col: rel > 50 ? '#15803d' : C.ink });
      rr(x, PX + 16, 212, PW - 32, 14, 7, '#e2e8f0'); rr(x, PX + 16, 212, Math.max(14, (PW - 32) * rel / 100), 14, 7, '#22c55e');
      haem(x, PX + 70, 270, Math.round(sL / 25), 'leaving the lungs'); haem(x, PX + 190, 270, Math.round(sM / 25), 'leaving the muscle');
      wrap(x, pk === 'ex' ? 'Acid, extra carbon dioxide and heat in working muscle push the curve right (the Bohr effect), so haemoglobin lets go of much more oxygen.' : pk === 'cold' ? 'Cold, alkaline blood shifts the curve left. Haemoglobin holds on to oxygen more tightly and releases less to the tissues.' : 'Each haemoglobin molecule has four sites for oxygen. Move the sliders to shift the curve.', PX + 16, 346, PW - 32, 17, { size: 12.5, col: '#334155' });
      caption(x, p50 > 28 ? 'Right shift: haemoglobin lets go of oxygen more easily' : p50 < 25.5 ? 'Left shift: haemoglobin holds on to oxygen' : 'Flat at the top, steep in the middle');
    },
    body: learn(['Describe how oxygen and carbon dioxide are carried in the blood', 'Explain the shape of the oxyhaemoglobin dissociation curve', 'Explain how acid, carbon dioxide and temperature shift the curve in exercise (the Bohr effect)'])
      + '<p class="big">Very little oxygen dissolves in plasma, so about 98% of it rides on <strong>haemoglobin</strong> in red blood cells. The <strong>oxyhaemoglobin dissociation curve</strong> shows how full the haemoglobin is at each partial pressure of oxygen.</p>'
      + box('look', 'Try it', '<p>Start with <strong>Resting blood</strong> and read how much oxygen is let go in the muscle. Then press <strong>Exercising muscle</strong>. Finally, move one slider at a time: which way does each one push the curve?</p>')
      + keypts(['About 98% of oxygen is carried bound to haemoglobin as <strong>oxyhaemoglobin</strong>, and about 2% is dissolved in plasma.', 'The curve is <strong>flat at the top</strong>: haemoglobin stays almost full even if alveolar PO&#8322; falls a little, for example at moderate altitude.', 'The curve is <strong>steep in the middle</strong>: a small fall in PO&#8322; in the tissues releases a lot of oxygen.', 'More acid (lower pH), more carbon dioxide and higher temperature <strong>shift the curve right</strong> (the Bohr effect), so haemoglobin releases more oxygen to working muscle.', 'Carbon dioxide travels about 70% as <strong>bicarbonate</strong>, about 20% bound to haemoglobin and about 10% dissolved in plasma.'])
      + askRoom('Why is it useful that the curve is flat at the top and steep in the middle?', 'The flat top means blood leaving the lungs is nearly full even when alveolar PO&#8322; dips, so loading is safe. The steep middle means a small drop in PO&#8322; in working muscle releases a lot of oxygen, so unloading is easy exactly where it is needed.')
      + oops('Thinking a right shift means the blood carries less oxygen everywhere. In the lungs the curve is still nearly flat, so loading changes very little. The right shift mainly helps in the tissues, where haemoglobin lets go of more oxygen.')
      + stuck('<p><strong>How much oxygen is in blood?</strong> Each gram of haemoglobin can carry about 1.34 mL of oxygen. With about 150 g of haemoglobin per litre, fully loaded blood carries about 200 mL of oxygen per litre.</p><p><strong>Myoglobin</strong> in muscle has a curve far to the left of haemoglobin. It holds oxygen tightly and passes it to the mitochondria when muscle PO&#8322; is very low.</p><p><strong>Carbon monoxide</strong> binds to haemoglobin over 200 times more strongly than oxygen. Smokers carry some of their haemoglobin as carboxyhaemoglobin, which cannot carry oxygen.</p>')
      + chips(['Haemoglobin', 'Oxyhaemoglobin', 'Dissociation curve', 'P50', 'Bohr effect', 'Bicarbonate', 'Myoglobin'])
      + say('<p>Most oxygen is carried on haemoglobin. The dissociation curve is flat at the top, so blood leaving the lungs is nearly full, and steep in the middle, so a small fall in PO&#8322; in the tissues releases a lot of oxygen. In working muscle, acid, carbon dioxide and heat shift the curve right (the Bohr effect), so even more oxygen is released. Carbon dioxide travels mostly as bicarbonate.</p>'),
    q: { q: 'Which change in working muscle shifts the curve to the right?', o: ['A fall in pH (more acid)', 'A fall in temperature', 'A fall in carbon dioxide'], a: 0, why: 'More acid, more carbon dioxide and higher temperature all shift the curve right, so haemoglobin releases more oxygen.' }
  };
})();

// ---------- 12. measuring lung function ----------
const S12 = (() => {
  const PAT = { h: ['Healthy', 5.0, 4.1], ob: ['Obstructive', 4.4, 2.4], re: ['Restrictive', 2.8, 2.4], pe: ['Poor effort', 3.6, 3.1] };
  const PN = { h: 'Air comes out fast and the lungs empty almost fully. FEV\u2081 is about 80% of FVC.', ob: 'Narrowed airways slow the air coming out, so FEV\u2081 falls much more than FVC and the ratio drops below 0.70. Seen in asthma and COPD.', re: 'The ratio is normal, but FVC is small because the lungs cannot fill fully. Seen with lung scarring, chest wall problems or obesity. Spirometry alone cannot confirm it.', pe: 'The blow stopped at 2.2 seconds with no plateau, so FVC is underestimated. Coach the participant and repeat it.' };
  const PPL = { A: [3.9, 4.7, 4.1, 4.9], B: [2.4, 4.3, 3.9, 4.6], C: [2.3, 2.7, 3.8, 4.5] };
  const PFP = { ex: ['Example', 520, 545, 535, 590], inc: ['Inconsistent blows', 430, 545, 480, 590], low: ['Narrowed airways', 300, 290, 310, 590] };
  const SES = { 1: [[5.08, 4.16, 'ok'], [5.21, 4.19, 'ok'], [4.62, 3.98, 'cough'], [5.15, 4.24, 'ok']], 2: [[4.60, 3.80, 'ok'], [4.95, 3.92, 'ok'], [4.40, 3.70, 'early'], [4.75, 3.66, 'slow']] };
  const FAULT = { cough: 'a cough in the first second', early: 'stopped early, no plateau', slow: 'a slow, hesitant start' };
  const EIB = { no: ['No EIB', [2, 4, 5, 3, 1]], mild: ['Mild EIB', [6, 12, 16, 12, 5]], mod: ['Moderate EIB', [10, 22, 31, 25, 12]] }, ET = [3, 5, 10, 15, 30], BASE = 4.2;
  let md = 'pf', pat = 'h', who = 'A', pfk = 'ex', pf = [520, 545, 535], pred = 590, ses = '1', rej = { 1: {}, 2: {} }, eb = 'mild';
  const cardX = (i) => 16 + i * 122;
  const vol = (F, E, tt) => { const tau = 1 / -Math.log(1 - E / F); return F * (1 - Math.exp(-tt / tau)); };
  return {
    title: 'Measuring lung function',
    controls() {
      let h = pickBtns('md', [['pf', 'Peak flow'], ['fvc', 'Forced blow'], ['qa', 'Check the blows'], ['int', 'Interpret the results'], ['eib', 'Exercise challenge']], md);
      if (md === 'pf') h += '<span class="grow"></span>' + pickBtns('pfp', Object.entries(PFP).map(([k, v]) => [k, v[0]]), pfk) + '<span class="grow"></span>' + slider('b1', 'Blow 1', 150, 800, 5, pf[0]) + slider('b2', 'Blow 2', 150, 800, 5, pf[1]) + slider('b3', 'Blow 3', 150, 800, 5, pf[2]) + slider('pd', 'Predicted', 300, 750, 5, pred);
      if (md === 'fvc') h += '<span class="grow"></span>' + pickBtns('pt', Object.entries(PAT).map(([k, v]) => [k, v[0]]), pat);
      if (md === 'int') h += '<span class="grow"></span>' + pickBtns('who', [['A', 'Participant A'], ['B', 'Participant B'], ['C', 'Participant C']], who);
      if (md === 'qa') h += '<span class="grow"></span>' + pickBtns('ses', [['1', 'Session 1'], ['2', 'Session 2']], ses) + '<button type="button" class="btn ghost" id="unrej">Count every blow again</button>';
      if (md === 'eib') h += '<span class="grow"></span>' + pickBtns('eb', Object.entries(EIB).map(([k, v]) => [k, v[0]]), eb);
      return h;
    },
    bind(el) {
      bindPick(el, 'md', (v) => { md = v; restart(); refreshCtrls(); });
      if (md === 'pf') { bindPick(el, 'pfp', (v) => { pfk = v; pf = PFP[v].slice(1, 4); pred = PFP[v][4]; restart(); refreshCtrls(); }); ['b1', 'b2', 'b3'].forEach((id, i) => (el.querySelector('#' + id).oninput = (e) => { pf[i] = +e.target.value; pfk = ''; syncPick(el, 'pfp', ''); })); el.querySelector('#pd').oninput = (e) => { pred = +e.target.value; pfk = ''; syncPick(el, 'pfp', ''); }; }
      if (md === 'fvc') bindPick(el, 'pt', (v) => { pat = v; restart(); });
      if (md === 'int') bindPick(el, 'who', (v) => { who = v; });
      if (md === 'qa') { bindPick(el, 'ses', (v) => { ses = v; }); el.querySelector('#unrej').onclick = () => { rej[ses] = {}; }; }
      if (md === 'eib') bindPick(el, 'eb', (v) => { eb = v; restart(); });
    },
    click(X, Y) { if (md !== 'qa' || Y < 40 || Y > 270) return; for (let i = 0; i < 4; i++) if (X >= cardX(i) && X <= cardX(i) + 112) { rej[ses][i] = !rej[ses][i]; return; } },
    note() { if (md === 'qa') return '<p>Look at every curve before you count it. <strong>Click a blow</strong> to reject it if it is not acceptable. The best FEV&#8321; and the best FVC are then taken from the blows you kept, even if they come from different blows.</p>'; if (md === 'eib') return '<p>FEV&#8321; is measured before and at 3, 5, 10, 15 and 30 minutes after 6 to 8 minutes of hard exercise in dry air. A fall of <strong>10% or more</strong> from baseline suggests exercise-induced bronchoconstriction (Parsons et al., 2013).</p>'; return md === 'pf' ? '<p><strong>Peak flow</strong> is the fastest rate air can be blown out, in litres per minute. Take three blows and record the highest. It is quick and cheap, and useful for tracking asthma day to day.</p>' : md === 'fvc' ? '<h3>' + PAT[pat][0] + '</h3><p>' + PN[pat] + '</p>' : '<p>Work through the questions in order: is the ratio low, and if not, is FVC low? Remember this is screening, not a diagnosis.</p>'; },
    draw(x, t) {
      if (md === 'pf') {
        const best = Math.max(...pf), pc = best / pred * 100, spread = Math.max(...pf) - Math.min(...pf), BX = 120, BW = 340, sc = (v) => BX + BW * v / 800;
        txt(x, 'Three blows (L/min)', 30, 36, { size: 15, w: 800 });
        pf.forEach((v, i) => { const Y = 60 + i * 50, g = clamp((t - i * 1.1) / 0.8), on = v === best && t > 3.3; txt(x, 'Blow ' + (i + 1), 30, Y + 20, { size: 14, w: 700 }); rr(x, BX, Y, BW, 30, 8, '#f1f5f9'); rr(x, BX, Y, Math.max(16, (sc(v) - BX) * ease(g)), 30, 8, on ? AIRd : '#7dd3fc'); if (g >= 1) txt(x, v, sc(v) + 8, Y + 21, { size: 15, w: 800, col: on ? AIRd : C.ink }); });
        [0, 200, 400, 600, 800].forEach((v) => txt(x, v, sc(v), 222, { size: 11, align: 'center', col: C.muted }));
        const ZX = 30, ZW = 440, zmax = pred * 1.2, zs = (v) => ZX + ZW * Math.min(v, zmax) / zmax;
        txt(x, 'Zones, as a percentage of the predicted value (' + pred + ' L/min)', ZX, 252, { size: 14, w: 800 });
        rr(x, zs(0), 286, zs(pred * 0.5) - zs(0), 40, 6, '#fecaca'); x.fillStyle = '#fef08a'; x.fillRect(zs(pred * 0.5), 286, zs(pred * 0.8) - zs(pred * 0.5), 40); rr(x, zs(pred * 0.8), 286, zs(zmax) - zs(pred * 0.8), 40, 6, '#bbf7d0');
        txt(x, 'red: below 50%', zs(pred * 0.25), 344, { size: 12, w: 700, align: 'center', col: '#991b1b' }); txt(x, 'yellow: 50 to 79%', zs(pred * 0.65), 344, { size: 12, w: 700, align: 'center', col: '#854d0e' }); txt(x, 'green: 80% or more', zs(pred * 1.0), 344, { size: 12, w: 700, align: 'center', col: '#166534' });
        if (t > 3.3) { line(x, [[zs(best), 284], [zs(best), 332]], C.ink, 4); txt(x, 'best ' + best, zs(best), 279, { size: 12.5, w: 800, align: 'center' }); }
        wrap(x, 'Predicted values come from charts based on age, height and sex. Use the same meter each time, because meters differ.', 30, 384, 440, 17, { size: 12.5, col: C.muted });
        const PX = 520, PW = 272; rr(x, PX, 16, PW, 440, 14, '#fff', '#cbd5e1', 1.5);
        if (t <= 3.3) { txt(x, 'Taking three blows\u2026', PX + 16, 50, { size: 16, w: 800 }); wrap(x, 'Stand up, take the biggest breath you can, seal your lips round the mouthpiece and blow as hard and fast as you can.', PX + 16, 84, PW - 32, 19, { size: 14 }); }
        else {
          const zone = pc >= 80 ? ['Green zone', '#15803d'] : pc >= 50 ? ['Yellow zone', '#a16207'] : ['Red zone', C.bad];
          txt(x, 'Best blow', PX + 16, 46, { size: 14, w: 800 }); txt(x, best + ' L/min', PX + 16, 82, { size: 30, w: 900, col: AIRd });
          txt(x, Math.round(pc) + '% of predicted', PX + 16, 116, { size: 17, w: 800 }); tag(x, zone[0], PX + 16, 154, zone[1]);
          wrap(x, pc >= 80 ? 'Good control. Airflow is close to the expected value.' : pc >= 50 ? 'The airways may be narrowing. Someone with asthma would follow their action plan.' : 'Airflow is much lower than expected. Someone with asthma would need urgent medical help.', PX + 16, 190, PW - 32, 18, { size: 13.5 });
          rr(x, PX + 16, 268, PW - 32, 100, 10, spread > 40 ? '#fff7ed' : '#f0fdf4', spread > 40 ? '#fdba74' : '#86efac', 1.5);
          txt(x, 'Blows differ by ' + spread + ' L/min', PX + 28, 292, { size: 13.5, w: 800, col: spread > 40 ? '#9a3412' : '#166534' });
          wrap(x, spread > 40 ? 'More than 40 L/min apart. Check technique and take more blows before you trust the best one.' : 'Within 40 L/min, so the blows are consistent.', PX + 28, 314, PW - 56, 17, { size: 12.5 });
        }
        caption(x, t <= 3.3 ? 'Three hard, fast blows' : 'Record the best of three and compare it with the predicted value');
        return;
      }
      if (md === 'fvc') {
        const [nm, F, E] = PAT[pat], stop = pat === 'pe' ? 2.2 : 6, GX = 70, GY = 30, GW = 400, GH = 350, X = (s) => GX + GW * s / 6, Y = (v) => GY + GH - GH * v / 6, tt = Math.min(stop, (t % 9) * 1.3);
        [0, 1, 2, 3, 4, 5, 6].forEach((v) => { line(x, [[GX, Y(v)], [GX + GW, Y(v)]], '#eef2f7', 1); txt(x, v, GX - 8, Y(v) + 4, { size: 11.5, align: 'right', col: C.muted }); txt(x, v, X(v), GY + GH + 17, { size: 11.5, align: 'center', col: C.muted }); });
        axes(x, GX, GY, GW, GH, '', 'Volume blown out (L)'); txt(x, 'Time (s)', GX + GW / 2, GY + GH + 36, { size: 12, w: 600, align: 'center', col: C.muted });
        if (pat !== 'h') { const r = []; for (let s = 0; s <= 6; s += 0.05) r.push([X(s), Y(vol(5.0, 4.1, s))]); line(x, r, '#94a3b8', 2, [6, 5]); txt(x, 'healthy', X(5.6), Y(5.0) - 8, { size: 12, align: 'right', col: C.muted }); }
        const p = []; for (let s = 0; s <= tt + 1e-6; s += 0.03) p.push([X(s), Y(vol(F, E, s))]); if (p.length > 1) line(x, p, '#be185d', 4);
        const e1 = vol(F, E, 1), fv = vol(F, E, stop);
        if (tt >= 1) { line(x, [[X(1), GY + GH], [X(1), Y(e1)], [GX, Y(e1)]], AIRd, 1.5, [4, 4]); dot(x, X(1), Y(e1), 6, AIRd); txt(x, 'FEV\u2081 ' + E.toFixed(1) + ' L', X(1) + 10, Y(e1) + 20, { size: 13, w: 800, col: AIRd }); }
        if (tt >= stop - 0.01) { dot(x, X(stop), Y(fv), 6, '#be185d'); txt(x, 'FVC ' + F.toFixed(1) + ' L', X(stop) - 4, Y(fv) - 12, { size: 13, w: 800, align: pat === 'pe' ? 'left' : 'right', col: '#be185d' }); if (pat === 'pe') txt(x, 'stopped at 2.2 s', X(stop) + 8, Y(fv) + 18, { size: 12, w: 700, col: C.bad }); }
        const PX = 520, PW = 272, r = E / F; rr(x, PX, 16, PW, 440, 14, '#fff', '#cbd5e1', 1.5);
        txt(x, nm, PX + 16, 46, { size: 18, w: 800 });
        [['FEV\u2081', E.toFixed(1) + ' L', 'blown out in the first second'], ['FVC', F.toFixed(1) + ' L', 'blown out in total'], ['FEV\u2081/FVC', r.toFixed(2), pat === 'pe' ? 'not reliable: FVC is too small' : r < 0.7 ? 'below 0.70' : 'above 0.70']].forEach(([a, b, c], i) => { const Yy = 82 + i * 52; txt(x, a, PX + 16, Yy, { size: 14, w: 800 }); txt(x, b, PX + PW - 16, Yy, { size: 18, w: 900, align: 'right', col: i === 2 ? (pat === 'pe' ? '#b45309' : r < 0.7 ? C.bad : '#15803d') : C.ink }); txt(x, c, PX + 16, Yy + 18, { size: 12, col: C.muted }); });
        wrap(x, PN[pat], PX + 16, 250, PW - 32, 18, { size: 13.5 });
        caption(x, pat === 'ob' ? 'Obstruction: the air comes out slowly' : pat === 're' ? 'Restriction: the lungs hold less air' : pat === 'pe' ? 'No plateau: the blow ended too early' : 'A sharp start, then a smooth plateau');
        return;
      }
      if (md === 'qa') {
        const B = SES[ses], R = rej[ses], keep = B.map((b, i) => i).filter((i) => !R[i]);
        B.forEach(([F, E, q], i) => {
          const X0 = cardX(i), off = R[i]; rr(x, X0, 40, 112, 230, 12, off ? '#f8fafc' : '#fff', off ? '#cbd5e1' : '#be185d', off ? 1.2 : 2);
          txt(x, 'Blow ' + (i + 1), X0 + 56, 64, { size: 14, w: 800, align: 'center', col: off ? C.muted : C.ink });
          const PX0 = X0 + 12, PY0 = 76, PW0 = 88, PH0 = 100, Xs = (tt) => PX0 + PW0 * tt / 6, Ys = (v) => PY0 + PH0 - PH0 * v / 6, stop = q === 'early' ? 2 : 6, pts = [];
          for (let tt = 0; tt <= stop + 1e-6; tt += 0.04) { let v = q === 'slow' ? vol(F, E, Math.max(0, tt - 0.7)) + 0.35 * Math.min(tt, 0.7) : vol(F, E, tt); if (q === 'cough') v -= 0.9 * Math.exp(-Math.pow((tt - 0.6) / 0.09, 2)); pts.push([Xs(tt), Ys(Math.max(0, v))]); }
          line(x, [[PX0, PY0], [PX0, PY0 + PH0], [PX0 + PW0, PY0 + PH0]], '#94a3b8', 1.5); line(x, pts, off ? '#cbd5e1' : '#be185d', 2.5);
          txt(x, 'FVC ' + F.toFixed(2), X0 + 56, 200, { size: 13, w: 700, align: 'center', col: off ? C.muted : C.ink }); txt(x, 'FEV\u2081 ' + E.toFixed(2), X0 + 56, 218, { size: 13, w: 700, align: 'center', col: off ? C.muted : C.ink });
          rr(x, X0 + 14, 232, 84, 26, 13, off ? '#fee2e2' : '#dcfce7'); txt(x, off ? 'rejected' : 'counted', X0 + 56, 250, { size: 12.5, w: 800, align: 'center', col: off ? C.bad : '#15803d' });
        });
        txt(x, 'Click a blow to reject it or count it again', 16, 290, { size: 13, w: 700, col: C.muted });
        rr(x, 16, 304, 482, 140, 12, '#f8fafc', '#e2e8f0', 1); txt(x, 'An acceptable blow has', 30, 328, { size: 14, w: 800 });
        ['a sharp, fast start', 'no cough, especially in the first second', 'a plateau, or at least 6 seconds of blowing', 'no leak round the mouthpiece and no early stop'].forEach((s0, i) => { dot(x, 36, 348 + i * 22, 3.5, '#be185d'); txt(x, s0, 48, 353 + i * 22, { size: 13.5 }); });
        const best = (k) => keep.length ? keep.reduce((m, i) => (B[i][k] > B[m][k] ? i : m), keep[0]) : -1, diff2 = (k) => { const v = keep.map((i) => B[i][k]).sort((a, b) => b - a); return v.length > 1 ? v[0] - v[1] : null; };
        const bF = best(0), bE = best(1), dF = diff2(0), dE = diff2(1), n = keep.length, badKept = B.some((b, i) => b[2] !== 'ok' && !R[i]), goodRej = B.some((b, i) => b[2] === 'ok' && R[i]);
        const PX = 520, PW = 272; rr(x, PX, 16, PW, 440, 14, '#fff', '#cbd5e1', 1.5);
        txt(x, 'Blows counted', PX + 16, 46, { size: 14, w: 800 }); txt(x, n + ' of 4', PX + PW - 16, 46, { size: 16, w: 900, align: 'right', col: n >= 3 ? '#15803d' : C.bad }); txt(x, 'at least 3 needed', PX + 16, 64, { size: 12, col: C.muted });
        if (n) {
          txt(x, 'Best FVC', PX + 16, 98, { size: 14, w: 800 }); txt(x, B[bF][0].toFixed(2) + ' L (blow ' + (bF + 1) + ')', PX + PW - 16, 98, { size: 14, w: 800, align: 'right' });
          txt(x, 'Best FEV\u2081', PX + 16, 124, { size: 14, w: 800 }); txt(x, B[bE][1].toFixed(2) + ' L (blow ' + (bE + 1) + ')', PX + PW - 16, 124, { size: 14, w: 800, align: 'right' });
          txt(x, 'FEV\u2081/FVC', PX + 16, 150, { size: 14, w: 800 }); txt(x, (B[bE][1] / B[bF][0]).toFixed(2), PX + PW - 16, 150, { size: 14, w: 800, align: 'right' });
          txt(x, 'Repeatable? Best two within 0.15 L', PX + 16, 186, { size: 13, w: 800, col: C.muted });
          [['FVC', dF], ['FEV\u2081', dE]].forEach(([nm, d], i) => { const ok = d !== null && d <= 0.15 + 1e-9, Y0 = 210 + i * 24; txt(x, nm, PX + 16, Y0, { size: 14, w: 700 }); txt(x, d === null ? 'need 2 blows' : d.toFixed(2) + ' L apart', PX + 110, Y0, { size: 14 }); txt(x, ok ? '\u2713' : '\u2715', PX + PW - 16, Y0, { size: 16, w: 900, align: 'right', col: ok ? '#15803d' : C.bad }); });
        }
        const good = n >= 3 && dF !== null && dF <= 0.15 + 1e-9 && dE <= 0.15 + 1e-9;
        const msg = badKept ? 'One or more curves has a problem but is still counted. Look again at every curve.' : goodRej ? 'You have rejected a blow that looks fine. Only reject blows with a fault.' : good ? 'All faulty blows rejected, and the session is acceptable and repeatable. Report the best FEV\u2081 and the best FVC.' : 'Faulty blows rejected, but there are too few good blows or they do not agree. Coach the participant and take more blows, up to 8.';
        rr(x, PX + 16, 260, PW - 32, 120, 10, badKept || goodRej ? '#fff7ed' : good ? '#f0fdf4' : '#fef2f2', badKept || goodRej ? '#fdba74' : good ? '#86efac' : '#fca5a5', 1.5); wrap(x, msg, PX + 28, 286, PW - 56, 18, { size: 13.5, w: 600 });
        if (!badKept && !goodRej) wrap(x, 'Faults found: ' + B.map((b, i) => (b[2] !== 'ok' ? 'blow ' + (i + 1) + ', ' + FAULT[b[2]] : '')).filter(Boolean).join('; ') + '.', PX + 16, 404, PW - 32, 17, { size: 12.5, col: C.muted });
        caption(x, badKept ? 'Check every curve before you count it' : good ? 'Best FEV\u2081 and best FVC can come from different blows' : goodRej ? 'Only reject blows with a fault' : 'Too few good blows: keep going, up to 8');
        return;
      }
      if (md === 'eib') {
        const fl = EIB[eb][1], n = Math.min(5, Math.floor(t / 0.9) + 1), GX = 70, GY = 30, GW = 400, GH = 340, X = (m) => GX + GW * m / 32, Y = (p) => GY + GH - GH * (p - 60) / 45;
        x.fillStyle = 'rgba(34,197,94,.10)'; x.fillRect(GX, Y(105), GW, Y(90) - Y(105)); x.fillStyle = 'rgba(234,179,8,.13)'; x.fillRect(GX, Y(90), GW, Y(75) - Y(90)); x.fillStyle = 'rgba(249,115,22,.13)'; x.fillRect(GX, Y(75), GW, Y(60) - Y(75));
        [60, 70, 80, 90, 100].forEach((p) => txt(x, p, GX - 8, Y(p) + 4, { size: 11.5, align: 'right', col: C.muted })); [0, 5, 10, 15, 20, 25, 30].forEach((m) => txt(x, m, X(m), GY + GH + 17, { size: 11.5, align: 'center', col: C.muted }));
        axes(x, GX, GY, GW, GH, '', 'FEV\u2081 (% of baseline)'); txt(x, 'Minutes after exercise', GX + GW / 2, GY + GH + 36, { size: 12, w: 600, align: 'center', col: C.muted });
        line(x, [[GX, Y(100)], [GX + GW, Y(100)]], '#334155', 1.5, [5, 4]); txt(x, 'baseline ' + BASE.toFixed(2) + ' L', GX + GW - 4, Y(100) - 6, { size: 12, w: 700, align: 'right', col: '#334155' });
        txt(x, 'no EIB', GX + GW - 4, Y(92), { size: 12, w: 800, align: 'right', col: '#15803d' }); txt(x, 'mild: 10 to 25% fall', GX + GW - 4, Y(77), { size: 12, w: 800, align: 'right', col: '#a16207' }); txt(x, 'moderate: 25 to 50% fall', GX + GW - 4, Y(62), { size: 12, w: 800, align: 'right', col: '#c2410c' });
        const pts = ET.slice(0, n).map((m, i) => [X(m), Y(100 - fl[i])]); line(x, [[X(0), Y(100)]].concat(pts), '#be185d', 3); pts.forEach((p) => dot(x, p[0], p[1], 5.5, '#be185d'));
        const PX = 520, PW = 272, done = n === 5 && t > 5; rr(x, PX, 16, PW, 440, 14, '#fff', '#cbd5e1', 1.5);
        txt(x, 'Minutes', PX + 16, 46, { size: 12.5, w: 800, col: C.muted }); txt(x, 'FEV\u2081 (L)', PX + 160, 46, { size: 12.5, w: 800, align: 'right', col: C.muted }); txt(x, 'Fall', PX + PW - 16, 46, { size: 12.5, w: 800, align: 'right', col: C.muted });
        ET.slice(0, n).forEach((m, i) => { const Y0 = 72 + i * 24; txt(x, m, PX + 16, Y0, { size: 14 }); txt(x, (BASE * (1 - fl[i] / 100)).toFixed(2), PX + 160, Y0, { size: 14, align: 'right' }); txt(x, fl[i] + '%', PX + PW - 16, Y0, { size: 14, w: 800, align: 'right', col: fl[i] >= 10 ? C.bad : C.ink }); });
        if (done) {
          const mx = Math.max(...fl), at = ET[fl.indexOf(mx)], cat = mx >= 50 ? 'Severe EIB' : mx >= 25 ? 'Moderate EIB' : mx >= 10 ? 'Mild EIB' : 'No EIB';
          txt(x, 'Largest fall', PX + 16, 214, { size: 14, w: 800 }); txt(x, mx + '% at ' + at + ' min', PX + PW - 16, 214, { size: 14, w: 900, align: 'right' });
          tag(x, cat, PX + 16, 252, mx >= 10 ? C.bad : '#15803d');
          wrap(x, mx >= 10 ? 'A fall of 10% or more suggests exercise-induced bronchoconstriction. The athlete should see a doctor. A good warm-up and an inhaler before exercise are the usual first steps.' : 'FEV\u2081 stayed within 10% of baseline, so there is no sign of exercise-induced bronchoconstriction in this test.', PX + 16, 286, PW - 32, 18, { size: 13.5 });
        }
        caption(x, !done ? 'FEV\u2081 is measured at each time point after exercise' : Math.max(...fl) >= 10 ? 'The biggest fall usually comes 5 to 15 minutes after exercise' : 'Within 10% of baseline: no EIB');
        return;
      }
      const [E, F, Ep, Fp] = PPL[who], r = E / F, eP = E / Ep * 100, fP = F / Fp * 100, ob = r < 0.7, rs = !ob && fP < 80;
      rr(x, 20, 16, 330, 230, 14, '#fff', '#cbd5e1', 1.5); txt(x, 'Participant ' + who, 36, 46, { size: 18, w: 800 });
      ['', 'Measured', 'Predicted', '% pred'].forEach((h, i) => txt(x, h, 36 + [0, 120, 200, 290][i], 80, { size: 12.5, w: 800, align: i ? 'right' : 'left', col: C.muted }));
      [['FEV\u2081 (L)', E, Ep, eP], ['FVC (L)', F, Fp, fP]].forEach(([n, a, b, c], k) => { const Yy = 110 + k * 32; txt(x, n, 36, Yy, { size: 14, w: 700 }); txt(x, a.toFixed(1), 156, Yy, { size: 14, align: 'right' }); txt(x, b.toFixed(1), 236, Yy, { size: 14, align: 'right' }); txt(x, Math.round(c) + '%', 326, Yy, { size: 14, w: 800, align: 'right', col: c < 80 ? C.bad : C.ink }); });
      line(x, [[36, 162], [334, 162]], '#e2e8f0', 1.5); txt(x, 'FEV\u2081/FVC', 36, 192, { size: 14, w: 700 }); txt(x, E.toFixed(1) + ' \u00f7 ' + F.toFixed(1) + ' = ' + r.toFixed(2), 326, 192, { size: 16, w: 900, align: 'right', col: ob ? C.bad : C.ink });
      txt(x, 'Predicted values depend on age, height and sex.', 36, 226, { size: 11.5, col: C.muted });
      const nd = (X0, Y0, W, H, s, on, col) => { rr(x, X0, Y0, W, H, 12, on ? (col || '#fef3c7') : '#f8fafc', on ? (col ? '#334155' : '#f59e0b') : '#cbd5e1', on ? 2.5 : 1.2); wrap(x, s, X0 + 12, Y0 + 24, W - 24, 18, { size: 13.5, w: on ? 800 : 600, col: on ? C.ink : C.muted }); };
      const step = Math.floor((t % 8) / 1.4);
      nd(400, 20, 240, 50, 'Is FEV\u2081/FVC below 0.70?', true);
      arrow(x, [520, 70], [520, 104], '#94a3b8', 2); txt(x, 'no', 528, 92, { size: 12, w: 800, col: C.muted }); arrow(x, [640, 45], [690, 45], '#94a3b8', 2); txt(x, 'yes', 652, 36, { size: 12, w: 800, col: C.muted });
      nd(690, 20, 104, 74, 'Suggests obstruction', ob && step >= 1, '#fecaca');
      nd(400, 104, 240, 50, 'Is FVC below 80% predicted?', !ob && step >= 1);
      arrow(x, [520, 154], [520, 188], '#94a3b8', 2); txt(x, 'no', 528, 176, { size: 12, w: 800, col: C.muted }); arrow(x, [640, 129], [690, 129], '#94a3b8', 2); txt(x, 'yes', 652, 120, { size: 12, w: 800, col: C.muted });
      nd(690, 104, 104, 92, 'Possible restriction', rs && step >= 2, '#fed7aa');
      nd(400, 188, 240, 50, 'Within normal limits', !ob && !rs && step >= 2, '#bbf7d0');
      const verdict = ob ? 'The ratio is ' + r.toFixed(2) + ', below 0.70, which suggests airflow obstruction, as in asthma or COPD.' : rs ? 'The ratio is normal (' + r.toFixed(2) + '), but FVC is only ' + Math.round(fP) + '% of predicted. This suggests possible restriction, which needs full lung function tests to confirm.' : 'The ratio is ' + r.toFixed(2) + ' and both values are above 80% of predicted. These results are within normal limits.';
      rr(x, 20, 262, 774, 120, 14, '#f8fafc', '#e2e8f0', 1.5); txt(x, 'What the results suggest', 36, 290, { size: 15, w: 800 }); wrap(x, verdict, 36, 316, 740, 20, { size: 15 });
      wrap(x, 'This is screening, not a diagnosis. Refer anyone with unusual results or symptoms to a doctor.', 36, 404, 740, 18, { size: 13, w: 700, col: '#9a3412' });
      caption(x, ob ? 'Low ratio: obstructive pattern' : rs ? 'Normal ratio, small FVC: possible restriction' : 'Normal ratio and normal volumes');
    },
    body: learn(['Describe how to measure peak flow, FEV&#8321; and FVC', 'Explain how to check that blows are acceptable and repeatable', 'Calculate FEV&#8321;/FVC and percentage of predicted values', 'Identify obstructive and restrictive patterns, and interpret an exercise challenge test'])
      + '<p class="big">Two simple lab tests tell you a lot about the lungs. A <strong>peak flow meter</strong> measures how fast you can blow. A <strong>spirometer</strong> records how much you can blow out and how quickly.</p>'
      + NOW
      + box('look', 'Try it', '<p>Work along the buttons. <strong>Peak flow</strong>: try the three examples, then drag the sliders to enter your own blows. <strong>Forced blow</strong>: compare the four curves. <strong>Check the blows</strong>: reject the faulty blows in two sessions. <strong>Interpret the results</strong>: participants A, B and C. <strong>Exercise challenge</strong>: is there exercise-induced bronchoconstriction?</p>')
      + box('look', 'Before the test', '<p>Ask the participant to avoid smoking or vaping and vigorous exercise for 1 hour before, and alcohol for 8 hours before, and to wear loose clothing (Graham et al., 2019). Record any inhaler used that day and any chest infection in the last 3 weeks, because both change the results.</p>')
      + '<div class="box eq"><p class="eqn">FEV&#8321;/FVC ratio = FEV&#8321; &divide; FVC</p><p class="eqn" style="margin-top:.3rem">% predicted = measured &divide; predicted &times; 100</p></div>'
      + keypts(['<strong>FVC</strong> (forced vital capacity) is the total air blown out as hard and fast as possible after a full breath in.', '<strong>FEV&#8321;</strong> is the volume blown out in the first second. A healthy adult blows out about 80% of FVC in that second.', 'A ratio <strong>below 0.70</strong> suggests <strong>obstruction</strong>: the airways are narrowed, so air comes out slowly.', 'A normal ratio with an FVC <strong>below 80% of predicted</strong> suggests possible <strong>restriction</strong>: the lungs cannot fill fully.', 'A good blow has a sharp start, no cough and a plateau at the end. Take at least three good blows, with the best two within 0.15 L of each other (Graham et al., 2019).', 'Report the <strong>best FEV&#8321;</strong> and the <strong>best FVC</strong> from the acceptable blows, even if they come from different blows.', 'In an <strong>exercise challenge</strong>, a fall in FEV&#8321; of 10% or more after exercise suggests exercise-induced bronchoconstriction: 10 to 25% is mild, 25 to 50% moderate and 50% or more severe (Parsons et al., 2013).'])
      + askRoom('Participant B&rsquo;s FEV&#8321; is 2.4 L and FVC is 4.3 L. Calculate the ratio and say what it suggests.', '2.4 &divide; 4.3 = 0.56. This is below 0.70, so it suggests airflow obstruction. The participant should be referred for further tests, as this is only a screen.')
      + oops('Judging a blow that stopped early. If the participant stops blowing too soon, FVC is too small, and the ratio can look normal or even high. Always check the curve has a plateau before you interpret it.')
      + stuck('<p><strong>Why 0.70 is only a rule of thumb.</strong> The ratio falls naturally with age, so a fixed 0.70 cut-off can label healthy older people as obstructed and miss obstruction in young people. Labs now give each result as a <strong>z-score</strong>: how many standard deviations it sits from the average for a healthy person of the same sex, age and height. A z-score below &minus;1.645, the <strong>lower limit of normal</strong> (LLN), means the result is lower than in 95% of healthy people (Stanojevic et al., 2022).</p><p><strong>Predicted values.</strong> Older equations, such as Hankinson, Odencrantz and Fedan (1999) and Quanjer et al. (2012), gave different values for different ethnic groups. The current recommendation is the race-neutral GLI Global equations, which need only sex, age and standing height (Bowerman et al., 2023).</p><p><strong>Bronchodilator response.</strong> Blows are repeated 10 to 15 minutes after a reliever inhaler. A rise in FEV&#8321; or FVC of more than 10% of the predicted value is a clear response (Stanojevic et al., 2022).</p><p><strong>In the lab.</strong> Dr Lee Bridgeman&rsquo;s <a href="https://lee-bridgeman.shinyapps.io/SPIROMETRY_APP/" target="_blank" rel="noopener">Spirometry and Lung Function app</a> grades real sessions, gives z-scores from the GLI Global equations and covers the bronchodilator and exercise challenge tests.</p>')
      + chips(['Peak expiratory flow', 'FEV\u2081', 'FVC', 'FEV\u2081/FVC ratio', 'Obstructive', 'Restrictive', 'Percentage predicted', 'z-score', 'Lower limit of normal', 'Exercise-induced bronchoconstriction'])
      + say('<p>Peak flow is the fastest rate you can blow out, the best of three, compared with a predicted value. A spirometer measures FVC, the total blown out, and FEV&#8321;, the volume in the first second. A ratio below 0.70 suggests obstruction. A normal ratio with FVC below 80% of predicted suggests possible restriction. A good blow has a sharp start, no cough and a plateau.</p>'),
    q: { q: 'FEV&#8321; is 3.0 L and FVC is 5.0 L. What is the ratio, and what does it suggest?', o: ['0.60: possible obstruction', '0.60: normal', '1.67: possible restriction'], a: 0, why: '3.0 &divide; 5.0 = 0.60, which is below 0.70, so it suggests obstruction.' }
  };
})();

// ---------- 13. measuring aerobic fitness ----------
const S13 = (() => {
  const TESTS = {
    p1: { n: 'Participant 1', age: 20, lac: 9.4, rpe: 19, rows: [[32.1, 0.86, 128, 9], [36.4, 0.91, 142, 11], [40.9, 0.97, 155, 13], [45.2, 1.02, 167, 15], [48.8, 1.08, 178, 17], [51.6, 1.13, 187, 18], [52.4, 1.18, 193, 19]] },
    p2: { n: 'Participant 2', age: 22, lac: 6.2, rpe: 19, rows: [[30.5, 0.84, 125, 9], [34.8, 0.88, 138, 11], [39.6, 0.93, 151, 12], [44.1, 0.98, 163, 14], [48.9, 1.04, 174, 16], [53.2, 1.09, 183, 19]] }
  };
  const BRP = { run: ['Trained runner', 4.5, 150], row: ['Elite rower', 5.6, 205], asth: ['Poorly controlled asthma', 3.0, 112] };
  let md = 'rer', rer = 0.85, tk = 'p1', bk = 'run', fev = 4.5, vem = 150;
  const RC = spl([[0, 0.8], [40, 0.85], [65, 0.92], [85, 1.0], [100, 1.15]]);
  return {
    title: 'Measuring aerobic fitness',
    controls() { let h = pickBtns('md', [['rer', 'What RER tells you'], ['test', 'Was it a true maximum?'], ['br', 'Breathing reserve']], md); if (md === 'rer') h += '<span class="grow"></span>' + slider('rr', 'RER', 0.7, 1.25, 0.01, rer); else if (md === 'test') h += '<span class="grow"></span>' + pickBtns('tk', Object.entries(TESTS).map(([k, v]) => [k, v.n]), tk); else h += '<span class="grow"></span>' + pickBtns('bp', Object.entries(BRP).map(([k, v]) => [k, v[0]]), bk) + '<span class="grow"></span>' + slider('fv', 'FEV\u2081 (L)', 2, 6, 0.05, fev) + slider('ve', 'V\u0307Emax (L/min)', 60, 230, 1, vem); return h; },
    bind(el) { bindPick(el, 'md', (v) => { md = v; restart(); refreshCtrls(); }); if (md === 'rer') el.querySelector('#rr').oninput = (e) => (rer = +e.target.value); else if (md === 'test') bindPick(el, 'tk', (v) => { tk = v; restart(); }); else { bindPick(el, 'bp', (v) => { bk = v; [, fev, vem] = BRP[v]; refreshCtrls(); }); el.querySelector('#fv').oninput = (e) => { fev = +e.target.value; bk = ''; syncPick(el, 'bp', ''); }; el.querySelector('#ve').oninput = (e) => { vem = +e.target.value; bk = ''; syncPick(el, 'bp', ''); }; } },
    draw(x, t) {
      if (md === 'rer') {
        const GX = 70, GY = 30, GW = 400, GH = 320, X = (i) => GX + GW * i / 100, Y = (r) => GY + GH - GH * (r - 0.7) / 0.55;
        [0.7, 0.8, 0.9, 1.0, 1.1, 1.2].forEach((r) => { line(x, [[GX, Y(r)], [GX + GW, Y(r)]], '#eef2f7', 1); txt(x, r.toFixed(2), GX - 8, Y(r) + 4, { size: 11.5, align: 'right', col: C.muted }); });
        [0, 25, 50, 75, 100].forEach((i) => txt(x, i, X(i), GY + GH + 17, { size: 11.5, align: 'center', col: C.muted }));
        axes(x, GX, GY, GW, GH, '', 'RER'); txt(x, 'Exercise intensity (% of V\u0307O\u2082max)', GX + GW / 2, GY + GH + 36, { size: 12, w: 600, align: 'center', col: C.muted });
        line(x, [[GX, Y(0.7)], [GX + GW, Y(0.7)]], '#ca8a04', 2, [6, 4]); txt(x, 'all fat (0.70)', GX + GW - 4, Y(0.7) - 6, { size: 12, w: 700, align: 'right', col: '#a16207' });
        line(x, [[GX, Y(1.0)], [GX + GW, Y(1.0)]], '#16a34a', 2, [6, 4]); txt(x, 'all carbohydrate (1.00)', GX + 6, Y(1.0) - 6, { size: 12, w: 700, col: '#15803d' });
        const c = []; for (let i = 0; i <= 100; i += 2) c.push([X(i), Y(RC(i))]); line(x, c, '#be185d', 3.5); txt(x, 'typical RER', X(52), Y(RC(52)) + 22, { size: 12.5, w: 800, col: '#be185d' });
        line(x, [[GX, Y(rer)], [GX + GW, Y(rer)]], C.ink, 2.5); dot(x, GX, Y(rer), 6, C.ink);
        const PX = 520, PW = 272, cho = clamp((rer - 0.7) / 0.3) * 100, kc = lerp(4.69, 5.05, clamp((rer - 0.7) / 0.3)); rr(x, PX, 16, PW, 440, 14, '#fff', '#cbd5e1', 1.5);
        txt(x, 'RER = V\u0307CO\u2082 \u00f7 V\u0307O\u2082', PX + 16, 44, { size: 15, w: 800 }); txt(x, rer.toFixed(2), PX + 16, 90, { size: 38, w: 900 });
        if (rer <= 1.0) {
          txt(x, 'Fuel mix', PX + 16, 128, { size: 14, w: 800 }); const W = PW - 32; rr(x, PX + 16, 140, W, 28, 8, '#fde68a'); if (cho > 0) rr(x, PX + 16, 140, Math.max(10, W * cho / 100), 28, 8, '#86efac');
          txt(x, 'carbohydrate ' + Math.round(cho) + '%', PX + 16, 190, { size: 13, w: 800, col: '#15803d' }); txt(x, 'fat ' + Math.round(100 - cho) + '%', PX + PW - 16, 190, { size: 13, w: 800, align: 'right', col: '#a16207' });
          txt(x, 'Energy per litre of O\u2082', PX + 16, 230, { size: 13.5, w: 700 }); txt(x, '\u2248 ' + kc.toFixed(2) + ' kcal', PX + PW - 16, 230, { size: 14, w: 900, align: 'right' });
          wrap(x, 'Carbohydrate gives a little more energy for each litre of oxygen, which is one reason it is the main fuel in hard exercise.', PX + 16, 256, PW - 32, 17, { size: 12.5, col: C.muted });
        } else { rr(x, PX + 16, 116, PW - 32, 150, 10, '#fff7ed', '#fdba74', 1.5); txt(x, 'Above 1.00', PX + 28, 142, { size: 15, w: 800, col: '#9a3412' }); wrap(x, 'Non-steady state. Extra carbon dioxide comes from buffering acid, not just from burning fuel, so RER no longer shows the fuel mix. An RER of 1.15 or more is one sign of a maximal effort.', PX + 28, 166, PW - 56, 17, { size: 12.5 }); }
        rr(x, PX + 16, 330, PW - 32, 108, 10, '#f8fafc', '#e2e8f0', 1); txt(x, 'Worked example', PX + 28, 354, { size: 13.5, w: 800 }); txt(x, 'V\u0307CO\u2082 4.233 L/min', PX + 28, 378, { size: 13 }); txt(x, 'V\u0307O\u2082 3.500 L/min', PX + 28, 398, { size: 13 }); txt(x, 'RER = 4.233 \u00f7 3.500 = 1.21', PX + 28, 424, { size: 13.5, w: 800 });
        caption(x, rer < 0.8 ? 'Mostly fat, as at rest or in long, easy exercise' : rer <= 1.0 ? 'As intensity rises, carbohydrate takes over' : 'Above 1.00: buffering acid adds extra CO\u2082');
        return;
      }
      if (md === 'br') {
        const mvv = fev * 40, res = mvv - vem, pc = res / mvv * 100, lim = pc < 15 || res < 11, BX = 40, BW = 430, sc = (v) => BX + BW * Math.min(v, 260) / 260;
        txt(x, 'Maximal voluntary ventilation (MVV)', BX, 50, { size: 14, w: 800 }); txt(x, 'the most air you could breathe in a minute: about FEV\u2081 \u00d7 40', BX, 70, { size: 12.5, col: C.muted });
        rr(x, BX, 84, BW, 40, 10, '#f1f5f9'); rr(x, BX, 84, sc(mvv) - BX, 40, 10, '#bfdbfe', '#2563eb', 2); txt(x, Math.round(mvv) + ' L/min', sc(mvv) - 10, 110, { size: 15, w: 900, align: 'right', col: '#1d4ed8' });
        txt(x, 'Peak ventilation in the V\u0307O\u2082max test (V\u0307Emax)', BX, 160, { size: 14, w: 800 });
        rr(x, BX, 174, BW, 40, 10, '#f1f5f9'); rr(x, BX, 174, sc(vem) - BX, 40, 10, '#fbcfe8', '#be185d', 2); txt(x, Math.round(vem) + ' L/min', sc(vem) - 10, 200, { size: 15, w: 900, align: 'right', col: '#9d174d' });
        if (res > 0) { x.fillStyle = lim ? 'rgba(239,68,68,.22)' : 'rgba(34,197,94,.2)'; x.fillRect(sc(vem), 174, sc(mvv) - sc(vem), 40); }
        line(x, [[sc(mvv), 80], [sc(mvv), 222]], '#2563eb', 2, [5, 4]);
        txt(x, 'Breathing reserve', BX, 262, { size: 14, w: 800 }); txt(x, Math.round(res) + ' L/min', BX, 300, { size: 30, w: 900, col: lim ? C.bad : '#15803d' }); txt(x, Math.round(pc) + '% of MVV', BX + 170, 300, { size: 22, w: 800, col: lim ? C.bad : '#15803d' });
        [0, 50, 100, 150, 200, 250].forEach((v) => txt(x, v, sc(v), 236, { size: 11, align: 'center', col: C.muted }));
        wrap(x, 'Most healthy people still have 20 to 40% of their breathing capacity left at maximal exercise, so the lungs do not limit V\u0307O\u2082max. Some elite endurance athletes and people with lung disease use almost all of it.', BX, 340, BW, 18, { size: 13, col: C.muted });
        const PX = 520, PW = 272; rr(x, PX, 16, PW, 440, 14, '#fff', '#cbd5e1', 1.5);
        txt(x, 'Breathing reserve =', PX + 16, 46, { size: 14, w: 800 }); txt(x, '(MVV \u2212 V\u0307Emax) \u00f7 MVV', PX + 16, 68, { size: 14, w: 700 });
        txt(x, '(' + Math.round(mvv) + ' \u2212 ' + Math.round(vem) + ') \u00f7 ' + Math.round(mvv) + ' = ' + Math.round(pc) + '%', PX + 16, 100, { size: 15, w: 900 });
        tag(x, lim ? 'Breathing may have limited it' : 'Breathing was not the limit', PX + 16, 144, lim ? C.bad : '#15803d');
        wrap(x, res <= 0 ? 'V\u0307Emax is at or above the estimated MVV. Breathing was at its limit, or MVV was underestimated, so measure MVV directly.' : lim ? 'Less than about 15% (or 11 L/min) of breathing capacity was left at maximum (ATS/ACCP, 2003). The lungs, not just the heart, may have set the limit.' : 'Plenty of breathing capacity was left at maximum, so the limit to V\u0307O\u2082max was most likely the heart and muscles.', PX + 16, 184, PW - 32, 18, { size: 13.5 });
        wrap(x, 'MVV can also be measured directly: breathe as hard and fast as possible for 12 seconds, then multiply by 5.', PX + 16, 360, PW - 32, 17, { size: 12.5, col: C.muted });
        caption(x, lim ? 'Little reserve left: breathing may have limited the test' : 'Reserve left over: the lungs were not the limit');
        return;
      }
      const T = TESTS[tk], R = T.rows, n = Math.min(R.length, Math.floor(t / 0.8) + 1), GX = 60, GY = 30, GW = 380, GH = 200, X = (m) => GX + GW * m / 16, Y = (v) => GY + GH - GH * (v - 25) / 35;
      [30, 40, 50, 60].forEach((v) => { line(x, [[GX, Y(v)], [GX + GW, Y(v)]], '#eef2f7', 1); txt(x, v, GX - 8, Y(v) + 4, { size: 11.5, align: 'right', col: C.muted }); }); [0, 4, 8, 12, 16].forEach((m) => txt(x, m, X(m), GY + GH + 16, { size: 11.5, align: 'center', col: C.muted }));
      axes(x, GX, GY, GW, GH, '', 'V\u0307O\u2082 (mL/kg/min)'); txt(x, 'Time (min)', GX + GW / 2, GY + GH + 34, { size: 12, w: 600, align: 'center', col: C.muted });
      const pts = R.slice(0, n).map((r, i) => [X(2 + 2 * i), Y(r[0])]); if (pts.length > 1) line(x, pts, '#be185d', 3); pts.forEach((p) => dot(x, p[0], p[1], 5, '#be185d'));
      const done = n === R.length && t > R.length * 0.8, last = R[R.length - 1], prev = R[R.length - 2], rise = last[0] - prev[0];
      if (done) { const a = pts[pts.length - 2], b = pts[pts.length - 1]; txt(x, '+' + rise.toFixed(1), (a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 14, { size: 13, w: 900, align: 'center', col: rise <= 2 ? '#15803d' : C.bad }); }
      const TX = 40, TY = 286; ['Stage', 'V\u0307O\u2082', 'RER', 'HR', 'RPE'].forEach((h, i) => txt(x, h, TX + [0, 110, 190, 260, 330][i], TY, { size: 12, w: 800, align: i ? 'right' : 'left', col: C.muted }));
      R.slice(0, n).forEach((r, k) => { const Yy = TY + 20 + k * 21; txt(x, k + 1, TX, Yy, { size: 13 }); r.forEach((v, i) => txt(x, i === 1 ? v.toFixed(2) : v, TX + [110, 190, 260, 330][i], Yy, { size: 13, w: k === R.length - 1 ? 800 : 400, align: 'right' })); });
      const PX = 470, PW = 322, hrm = 220 - T.age; rr(x, PX, 16, PW, 440, 14, '#fff', '#cbd5e1', 1.5);
      txt(x, T.n + ': age ' + T.age + ', 70 kg', PX + 16, 44, { size: 15, w: 800 }); txt(x, 'Lactate 3 min after: ' + T.lac + ' mmol/L', PX + 16, 66, { size: 13, col: C.muted });
      const CR = [['V\u0307O\u2082 plateau (rise of 2 or less)', '+' + rise.toFixed(1) + ' mL/kg/min', rise <= 2], ['RER 1.15 or more', last[1].toFixed(2), last[1] >= 1.15], ['HR within 10 bpm of ' + hrm, last[2] + ' bpm', last[2] >= hrm - 10], ['RPE of 20', String(T.rpe), T.rpe >= 20], ['Lactate 8 mmol/L or more', T.lac + ' mmol/L', T.lac >= 8]];
      let met = 0; CR.forEach(([a, b, ok], i) => { const Yy = 104 + i * 46, show = done && t > R.length * 0.8 + 0.7 * (i + 1); if (show && ok) met++; dot(x, PX + 28, Yy - 5, 11, show ? (ok ? C.good : C.bad) : '#e2e8f0'); if (show) txt(x, ok ? '\u2713' : '\u2715', PX + 28, Yy, { size: 13, w: 900, align: 'center', col: '#fff' }); txt(x, a, PX + 48, Yy - 6, { size: 13, w: 700, col: show ? C.ink : C.muted }); if (show) txt(x, b, PX + 48, Yy + 12, { size: 12, col: C.muted }); });
      if (done && t > R.length * 0.8 + 4.2) { const ok = met >= 3; rr(x, PX + 16, 336, PW - 32, 104, 10, ok ? '#f0fdf4' : '#fff7ed', ok ? '#86efac' : '#fdba74', 1.5); txt(x, met + ' of 5 criteria met', PX + 28, 362, { size: 16, w: 900, col: ok ? '#15803d' : '#9a3412' }); wrap(x, ok ? 'At least 3 met, so this counts as V\u0307O\u2082max: ' + last[0] + ' mL/kg/min, or ' + (last[0] * 70 / 1000).toFixed(2) + ' L/min (' + Math.round(last[0] / 3.5) + ' METs).' : 'Fewer than 3 met, so call it V\u0307O\u2082peak: the highest value reached in this test, not a true maximum.', PX + 28, 386, PW - 56, 17, { size: 13 }); }
      caption(x, !done ? 'Speed stays the same; the gradient rises every 2 minutes' : met >= 3 ? 'Enough criteria met: a true maximum' : 'Not enough criteria met: report V\u0307O\u2082peak');
    },
    body: learn(['Explain what V&#775;O&#8322;max is and how it is measured', 'Calculate RER and explain what it shows about fuel use', 'Apply the criteria to judge whether a test reached a true V&#775;O&#8322;max', 'Calculate breathing reserve and explain whether breathing limited the test'])
      + '<p class="big"><strong>V&#775;O&#8322;max</strong> is the highest rate at which you can take in and use oxygen. It is measured in the lab by collecting the air breathed in and out during a test that gets harder until the participant cannot continue.</p>'
      + '<div class="box eq"><p class="eqn">V&#775;O&#8322; = cardiac output &times; a&minus;v O&#8322; difference</p><p class="eqn" style="margin-top:.3rem">RER = V&#775;CO&#8322; &divide; V&#775;O&#8322;</p></div>'
      + box('look', 'Try it', '<p>Start with <strong>What RER tells you</strong> and drag the slider from 0.70 to 1.20. Then press <strong>Was it a true maximum?</strong> and watch the test build up for each participant. Which criteria are met? Finish with <strong>Breathing reserve</strong>: did the lungs limit the test?</p>')
      + '<table class="sum txt"><tr><th>Treadmill protocol in the slides</th></tr><tr><td>Warm-up: 5 min at 6 km/h. Then a fixed speed (8 to 12 km/h) with the gradient rising by 2.5% every 2 minutes until the participant stops.</td></tr></table>'
      + keypts(['Resting V&#775;O&#8322; is about 3.5 mL/kg/min, which is <strong>1 MET</strong>.', 'V&#775;O&#8322;max can be given in <strong>absolute</strong> terms (L/min) or <strong>relative</strong> to body mass (mL/kg/min), which is fairer when comparing people of different sizes.', '<strong>RER</strong> of 0.70 means fat is the main fuel and 1.00 means carbohydrate. Above 1.00 the extra carbon dioxide comes from buffering acid.', 'A test counts as V&#775;O&#8322;max when at least 3 of 5 criteria are met: a plateau in V&#775;O&#8322;, RER of 1.15 or more, heart rate within 10 bpm of age-predicted maximum, RPE of 20 and lactate of 8 mmol/L or more.', 'If too few criteria are met, report <strong>V&#775;O&#8322;peak</strong>.', '<strong>Breathing reserve</strong> = (MVV &minus; V&#775;Emax) &divide; MVV, where MVV can be estimated as FEV&#8321; &times; 40. A reserve below about 15% suggests breathing limited the test (ATS/ACCP, 2003). This links the spirometry in step 12 to the V&#775;O&#8322;max test.'])
      + askRoom('Participant 2 stopped with a sore calf. Why should the result be reported as V&#775;O&#8322;peak rather than V&#775;O&#8322;max?', 'None of the criteria were met: V&#775;O&#8322; was still rising, RER was only 1.09, heart rate was well below the age-predicted maximum, RPE was 19 and lactate was 6.2 mmol/L. The test ended for a reason other than reaching the limit of oxygen uptake, so the true maximum is probably higher.')
      + oops('Treating 220 minus age as an exact maximum heart rate. It is only an estimate, and real maximum heart rates vary by 10 bpm or more either side. Tanaka, Monahan and Seals (2001) suggested 208 &minus; 0.7 &times; age as a better estimate.')
      + stuck('<p><strong>Why the criteria are debated.</strong> Many fit people never show a clear plateau, and fixed cut-offs for RER, heart rate and lactate can wrongly accept or reject a test (Howley, Bassett and Welch, 1995; Midgley et al., 2007). Some labs add a short verification test above the final workload to check the maximum.</p><p><strong>RER and fuel.</strong> The energy released per litre of oxygen rises from about 4.69 kcal at an RER of 0.70 to about 5.05 kcal at 1.00 (P&eacute;ronnet and Massicotte, 1991).</p><p><strong>Limits.</strong> In healthy people the main limit to V&#775;O&#8322;max is usually how much blood the heart can pump, not the lungs. See <a href="../cardio-explainer/" target="_blank" rel="noopener">The Cardiovascular System</a>.</p>')
      + chips(['V\u0307O\u2082max', 'V\u0307O\u2082peak', 'RER', 'MET', 'Plateau', 'Graded exercise test', 'Breathing reserve', 'MVV'])
      + say('<p>V&#775;O&#8322;max is the highest rate of oxygen uptake, measured during a test that gets harder until the participant stops. RER is V&#775;CO&#8322; divided by V&#775;O&#8322;: 0.70 means mostly fat and 1.00 means carbohydrate. A test counts as V&#775;O&#8322;max when at least 3 of 5 criteria are met, such as a plateau and an RER of 1.15 or more. Otherwise it is reported as V&#775;O&#8322;peak.</p>'),
    q: { q: 'V&#775;CO&#8322; is 2.4 L/min and V&#775;O&#8322; is 3.0 L/min. What is the RER, and what fuel mix does it suggest?', o: ['0.80: a mix of fat and carbohydrate', '1.25: mostly carbohydrate', '0.80: all fat'], a: 0, why: '2.4 &divide; 3.0 = 0.80. That is between 0.70 (fat) and 1.00 (carbohydrate), so about a third of the energy comes from carbohydrate and two thirds from fat.' }
  };
})();

// ---------- 14. put it in order ----------
const S14 = (() => {
  const SETS = {
    route: { n: 'The route of air', head: 'An athlete takes a breath in through the nose', end: 'From the nose to the alveoli', c: ['Nasal cavity', 'Pharynx', 'Larynx', 'Trachea', 'Primary bronchus', 'Bronchioles', 'Terminal bronchioles', 'Respiratory bronchioles', 'Alveolar ducts', 'Alveoli'], done: 'Now point to where the conducting zone ends and the respiratory zone begins.' },
    breath: { n: 'One breath in and out', head: 'The athlete is at the end of a quiet breath out', end: 'One quiet breath, start to finish', c: ['The respiratory centres in the medulla send impulses', 'The diaphragm contracts and flattens', 'The external intercostals lift the ribs up and out', 'Chest volume increases', 'Pressure in the lungs falls below the air outside', 'Air flows in until the pressures are equal', 'The breathing muscles relax', 'The lungs and chest wall recoil', 'Pressure in the lungs rises above the air outside', 'Air flows out'], done: 'Now say which steps would change in a forced breath during exercise.' },
    oxy: { n: 'Oxygen from air to muscle', head: 'Oxygen is in the air around a runner', end: 'From the air to the mitochondria', c: ['Air with a PO\u2082 of about 159 mmHg is breathed in', 'It is warmed, moistened and mixed, so alveolar PO\u2082 is about 105 mmHg', 'Oxygen diffuses across the respiratory membrane into the blood', 'It binds to haemoglobin in the red blood cells', 'The pulmonary veins carry it to the left side of the heart', 'The left ventricle pumps it out through the aorta', 'Arteries and arterioles carry it to the working muscle', 'Acid, carbon dioxide and heat shift the curve right, so haemoglobin lets go', 'Oxygen diffuses into the muscle fibre', 'The mitochondria use it to make ATP'], done: 'Now name the four processes from step 1 along this chain.' }
  };
  let set = 'route', got = 0, miss = 0, order = [];
  const shuffle = () => { order = SETS[set].c.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } got = 0; miss = 0; };
  shuffle();
  function paint(el) {
    const S = SETS[set], L = S.c;
    el.innerHTML = '<div class="btabs">' + pickBtns('set', Object.entries(SETS).map(([k, s]) => [k, s.n]), set) + '</div><h3>' + S.head + '. Click the steps in the right order</h3><div class="pool">' + order.filter((i) => i >= got).map((i) => '<button type="button" data-c="' + i + '">' + L[i] + '</button>').join('') + '</div>'
      + '<h3>' + S.end + '</h3><ol class="chain">' + L.map((s, k) => '<li class="' + (k < got ? 'ok' : '') + '">' + (k < got ? s : '') + '</li>').join('') + '</ol>'
      + (got === L.length ? '<div class="done-msg"><strong>Done' + (miss ? '' : ', first time') + '!</strong> ' + S.done + '</div>' : '')
      + '<p style="margin-top:.8rem"><button type="button" class="btn ghost" id="again">Shuffle and start again</button></p>';
    el.querySelectorAll('[data-set]').forEach((b) => (b.onclick = () => { set = b.dataset.set; shuffle(); paint(el); }));
    el.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { if (+b.dataset.c === got) { got++; paint(el); } else { miss++; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); } }));
    el.querySelector('#again').onclick = () => { shuffle(); paint(el); };
  }
  const ref = (a, b, doi) => '<p>' + a + ' ' + b + (doi ? ' Available at: <a href="https://doi.org/' + doi + '" target="_blank" rel="noopener">doi.org/' + doi + '</a>' : '') + '</p>';
  return {
    title: 'Put it in order', board: true, paint,
    body: learn(['Put the route of air, one breath and the journey of oxygen in order', 'Link each stage to the structures and laws that explain it'])
      + '<p class="big">Can you follow the air, the breath and the oxygen all the way through without a diagram?</p>'
      + box('look', 'Run it as a class', '<p>Ask students to call out the next step before you click it. A wrong click shakes, so the room can see when they are off track. There are three chains to try.</p>')
      + keypts(['Air passes through the conducting zone (about 150 mL of dead space) before it reaches the alveoli.', 'Breathing in is active and quiet breathing out is passive. Volume changes drive pressure changes (Boyle&rsquo;s law).', 'Gases move by diffusion from high to low partial pressure (Dalton, Henry and Fick).', 'Haemoglobin loads oxygen on the flat top of the curve and unloads it on the steep part, helped by the Bohr effect in working muscle.', 'Spirometry and V&#775;O&#8322;max tests measure how well the system works, and the results must be checked for quality before they are interpreted.'])
      + askRoom('A 400 m runner crosses the line gasping. In 30 seconds, tell the story of their respiratory system from the start of the race to a minute after the finish.', 'A good answer includes central command raising breathing at the start, tidal volume then frequency rising, accessory and expiratory muscles joining in, rising carbon dioxide and acid driving the chemoreceptors, bigger gradients for gas exchange, a right-shifted dissociation curve releasing more oxygen in the muscle, and breathing staying high after the finish while extra carbon dioxide and acid are cleared.')
      + '<p>The matching lecture slides, with the lung function and V&#775;O&#8322;max practicals, are <a href="../resp-deck/" target="_blank" rel="noopener">The Respiratory System</a>.</p>'
      + '<details class="stuck"><summary>References</summary><div class="refs">'
      + '<p>Betts, J.G. et al. (2022) <em>Anatomy and physiology 2e</em>. Houston, TX: OpenStax. Available at: <a href="https://openstax.org/books/anatomy-and-physiology-2e/pages/22-introduction" target="_blank" rel="noopener">openstax.org</a> (Accessed: 18 December 2026).</p>'
      + ref('American Thoracic Society and American College of Chest Physicians (2003)', '&lsquo;ATS/ACCP statement on cardiopulmonary exercise testing&rsquo;, <em>American Journal of Respiratory and Critical Care Medicine</em>, 167(2), pp. 211&ndash;277.', '10.1164/rccm.167.2.211')
      + ref('Bowerman, C. et al. (2023)', '&lsquo;A race-neutral approach to the interpretation of lung function measurements&rsquo;, <em>American Journal of Respiratory and Critical Care Medicine</em>, 207(6), pp. 768&ndash;774.', '10.1164/rccm.202205-0963OC')
      + ref('Dempsey, J.A. and Wagner, P.D. (1999)', '&lsquo;Exercise-induced arterial hypoxemia&rsquo;, <em>Journal of Applied Physiology</em>, 87(6), pp. 1997&ndash;2006.', '10.1152/jappl.1999.87.6.1997')
      + ref('Graham, B.L. et al. (2019)', '&lsquo;Standardization of spirometry 2019 update. An official American Thoracic Society and European Respiratory Society technical statement&rsquo;, <em>American Journal of Respiratory and Critical Care Medicine</em>, 200(8), pp. e70&ndash;e88.', '10.1164/rccm.201908-1590ST')
      + ref('Hankinson, J.L., Odencrantz, J.R. and Fedan, K.B. (1999)', '&lsquo;Spirometric reference values from a sample of the general U.S. population&rsquo;, <em>American Journal of Respiratory and Critical Care Medicine</em>, 159(1), pp. 179&ndash;187.', '10.1164/ajrccm.159.1.9712108')
      + ref('Howley, E.T., Bassett, D.R. and Welch, H.G. (1995)', '&lsquo;Criteria for maximal oxygen uptake: review and commentary&rsquo;, <em>Medicine and Science in Sports and Exercise</em>, 27(9), pp. 1292&ndash;1301.')
      + ref('Midgley, A.W. et al. (2007)', '&lsquo;Criteria for determination of maximal oxygen uptake: a brief critique and recommendations for future research&rsquo;, <em>Sports Medicine</em>, 37(12), pp. 1019&ndash;1028.', '10.2165/00007256-200737120-00002')
      + ref('Parsons, J.P. et al. (2013)', '&lsquo;An official American Thoracic Society clinical practice guideline: exercise-induced bronchoconstriction&rsquo;, <em>American Journal of Respiratory and Critical Care Medicine</em>, 187(9), pp. 1016&ndash;1027.', '10.1164/rccm.201303-0437ST')
      + ref('P&eacute;ronnet, F. and Massicotte, D. (1991)', '&lsquo;Table of nonprotein respiratory quotient: an update&rsquo;, <em>Canadian Journal of Sport Sciences</em>, 16(1), pp. 23&ndash;29.')
      + ref('Quanjer, P.H. et al. (2012)', '&lsquo;Multi-ethnic reference values for spirometry for the 3&ndash;95-yr age range: the global lung function 2012 equations&rsquo;, <em>European Respiratory Journal</em>, 40(6), pp. 1324&ndash;1343.', '10.1183/09031936.00080312')
      + ref('Stanojevic, S. et al. (2022)', '&lsquo;ERS/ATS technical standard on interpretive strategies for routine lung function tests&rsquo;, <em>European Respiratory Journal</em>, 60(1), 2101499.', '10.1183/13993003.01499-2021')
      + ref('Tanaka, H., Monahan, K.D. and Seals, D.R. (2001)', '&lsquo;Age-predicted maximal heart rate revisited&rsquo;, <em>Journal of the American College of Cardiology</em>, 37(1), pp. 153&ndash;156.', '10.1016/s0735-1097(00)01054-8')
      + '<p>Journal article details from PubMed.</p></div></details>'
  };
})();

// ---------- page ----------
// Change the order of the steps here.
const ST = [S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14];
let cur = 0, T = 0, last = null, playing = true, lastNote = '';
function restart() { T = 0; if (ST[cur].reset) ST[cur].reset(); }
function bindVideos(root) {
  const box = root.querySelector('.vbox'); if (!box) return; const list = VIDS[cur], btns = root.querySelectorAll('.vb');
  const play = (i, from) => { const [id, t, by, , st] = list[i], s = from === undefined ? st || 0 : from;
    box.querySelector('.vframe').innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?rel=0' + (s ? '&start=' + s : '') + '" title="' + t + ', ' + by + '" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>';
    box.querySelector('.vcap').innerHTML = by + ', YouTube. ' + (s ? 'Starts at ' + clockOf(s) + '. <button type="button" class="linkish" id="vstart">Watch from the start</button> &middot; ' : '') + '<a href="https://www.youtube.com/watch?v=' + id + '" target="_blank" rel="noopener">Open on YouTube</a>';
    const b0 = box.querySelector('#vstart'); if (b0) b0.onclick = () => play(i, 0); };
  btns.forEach((b) => (b.onclick = () => { const i = +b.dataset.v, on = b.getAttribute('aria-pressed') === 'true'; btns.forEach((x) => x.setAttribute('aria-pressed', 'false'));
    if (on) { box.hidden = true; box.querySelector('.vframe').innerHTML = ''; return; } b.setAttribute('aria-pressed', 'true'); box.hidden = false; play(i); }));
}
function refreshCtrls() {
  const st = ST[cur]; if (st.board) return;
  $('ctrls').innerHTML = st.controls() + '<span class="grow"></span><button type="button" class="btn ghost" id="pp">' + (playing ? 'Pause' : 'Play') + '</button><button type="button" class="btn ghost" id="rp">Replay</button>';
  if (st.bind) st.bind($('ctrls'));
  $('pp').onclick = () => { playing = !playing; $('pp').textContent = playing ? 'Pause' : 'Play'; };
  $('rp').onclick = () => { restart(); playing = true; $('pp').textContent = 'Pause'; };
}
function render() {
  const st = ST[cur];
  $('progress').innerHTML = ST.map((s, k) => '<button type="button" data-s="' + k + '" class="' + (k === cur ? 'cur' : k < cur ? 'done' : '') + '">' + (k + 1) + '. ' + s.title + '</button>').join('');
  const now = $('progress').querySelector('.cur'); $('progress').scrollLeft = now.offsetLeft - $('progress').offsetLeft - 60;
  $('stepCount').textContent = 'Step ' + (cur + 1) + ' of ' + ST.length;
  $('stepTitle').textContent = st.title;
  const q = st.q;
  $('stepBody').innerHTML = st.body + vids(cur) + (q ? '<div class="quiz"><p class="q">Quick check: ' + q.q + '</p><div class="opts">' + q.o.map((o, k) => [Math.random(), '<button type="button" data-o="' + k + '">' + o + '</button>']).sort((m, n) => m[0] - n[0]).map((m) => m[1]).join('') + '</div><p class="fb" hidden></p></div>' : '');
  $('stepBody').querySelectorAll('[data-o]').forEach((b) => b.addEventListener('click', () => {
    const k = +b.dataset.o, fb = $('stepBody').querySelector('.fb');
    $('stepBody').querySelectorAll('[data-o]').forEach((o) => o.classList.remove('right', 'wrong'));
    b.classList.add(k === q.a ? 'right' : 'wrong'); fb.hidden = false; fb.innerHTML = (k === q.a ? '<strong>Yes.</strong> ' : '<strong>Not quite.</strong> ') + q.why;
  }));
  bindVideos($('stepBody')); lastNote = '';
  $('pre').hidden = !st.pre; if (st.pre) st.pre($('pre'));
  $('wrap').closest('.graphcard').classList.toggle('has-pre', !!st.pre);
  $('wrap').hidden = !!st.board; $('ctrls').hidden = !!st.board; $('board').hidden = !st.board;
  $('cv').style.cursor = st.click ? 'pointer' : 'default';
  if (st.board) st.paint($('board')); else refreshCtrls();
  $('back').disabled = cur === 0; $('next').disabled = cur === ST.length - 1;
  history.replaceState(null, '', '#' + (cur + 1));
}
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
$('progress').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) go(+b.dataset.s); });
$('back').addEventListener('click', () => go(cur - 1));
$('next').addEventListener('click', () => { go(cur + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); });
if ($('presentBtn')) $('presentBtn').addEventListener('click', () => setPresent(!document.body.classList.contains('present')));
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target.tagName || ''))) return;
  if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); }
  else if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); }
  else if (e.key === 'p' || e.key === 'P') setPresent(!document.body.classList.contains('present'));
});
window.addEventListener('hashchange', () => { const m = location.hash.match(/^#(\d+)$/); if (m && +m[1] - 1 !== cur) go(+m[1] - 1); });
const m0 = location.hash.match(/^#(\d+)$/); if (m0) cur = Math.max(0, Math.min(ST.length - 1, +m0[1] - 1));
if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) playing = false;
restart(); render(); requestAnimationFrame(frame);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
