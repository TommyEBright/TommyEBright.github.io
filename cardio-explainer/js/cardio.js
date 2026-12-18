// The Cardiovascular System.
// Big picture first, then the heart, the vessels and their control, then the whole system in exercise and training:
// why it matters -> heart map -> the route blood takes -> blood vessels -> venous return -> the heart's electrics ->
// the cardiac cycle -> controlling heart rate -> stroke volume and cardiac output -> blood pressure -> rest to max ->
// training the heart -> put it in order.
// Each step is a simplified, slowed-down animation drawn on an 800 x 500 canvas (same engine as endocrine-explainer/js/endocrine.js
// and emg-explainer/js/nervous.js), with learning points, key points, an "Ask the room" question and a common mistake.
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
function txt(x, s, X, Y, o = {}) { font(x, o); x.fillStyle = o.col || C.ink; x.textAlign = o.align || 'left'; x.textBaseline = 'alphabetic'; x.fillText(s, X, Y); }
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
// They load only when a student clicks one. Shortest first within each step.
const DM = 'Dr Matt and Dr Mike', KA = 'Khan Academy', AL = 'Alila Medical Media';
const VIDS = [
  [['fg8JQmivIzs', 'Introduction to the cardiac system', DM, 131], ['Vi1JK6IYVt8', 'Meet the heart', KA, 609]],
  [['uKrgEv7-rVM', 'Parts of the heart', DM, 477], ['UPOxrE79uCE', 'How to draw and label the heart', DM, 637]],
  [['jBt5jZSWhMI', 'Blood flow through the heart in 2 minutes', 'Neural Academy', 132], ['7XaftdE_h60', 'Flow through the heart', KA, 471], ['_vZ0lefPg_0', 'Circulatory system and the pathway of blood', 'Amoeba Sisters', 494], ['uqWQDVSsbE4', 'Blood flow of the heart', DM, 699]],
  [['6mfqH1wmJBw', 'Blood vessels', DM, 327], ['lXkfZYlnwl4', 'Arteries and veins compared', KA, 464], ['S8IMBEYhtUU', 'Understanding circulation and blood vessels', DM, 816]],
  [['RVYKlsoEEMU', 'How the respiratory pump helps venous return', AL, 152], ['FKJr5uqPv5s', 'Mechanisms of venous return', AL, 228]],
  [['NR8GvLBfABw', 'Cardiac conduction system', DM, 358], ['NijiLTONHxg', 'Heart conduction and reading an ECG', DM, 568], ['7K2icszdxQc', 'Electrical system of the heart', KA, 583]],
  [['PzVKE2AkatM', 'The cardiac cycle', DM, 1197]],
  [['KiouveG278Y', 'Autonomic nervous system effects on the heart', KA, 376], ['PfR8epq6Yac', 'Neural control of the heart', DM, 503]],
  [['IVSDvEEWgxE', 'Preload', DM, 229], ['WuGMqezV3eo', 'Cardiac output, preload and afterload', DM, 860], ['5SO58NndlPI', 'The Frank-Starling mechanism', KA, 858]],
  [['X3BCFOlk1oQ', 'Baroreflex regulation of blood pressure', AL, 186], ['oiGwAXp0CPo', 'Blood pressure', DM, 248], ['k-BWyBePu8Q', 'Blood pressure explained', DM, 669]],
  [['0k-YBNQwm7k', 'Exercise and blood pressure', DM, 616], ['0FID5qRGXGg', 'Cardiovascular response to exercise', DM, 1836]],
  [['RkQq23fSRcA', 'An athlete\'s heart', DM, 181], ['OM-AeVyW1kk', 'How the heart changes with exercise', 'Institute of Human Anatomy', 1125]],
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

// ---------- cardiovascular drawing helpers ----------
// Blue is always oxygen-poor blood and red is always oxygen-rich blood, in every step.
const OXY = '#ef4444', OXYd = '#991b1b', DEO = '#3b82f6', DEOd = '#1e3a8a', OXYl = '#fca5a5', DEOl = '#93c5fd', MUS = '#f2b8b5', MUSd = '#9f1239';
function tube(x, pts, col, edge, w) { line(x, pts, edge, w + 4); line(x, pts, col, w); }
const HEARTP = new Path2D('M0,30 C-60,-8 -30,-52 0,-22 C30,-52 60,-8 0,30 Z');
function heartIcon(x, X, Y, s, b) { x.save(); x.translate(X, Y); x.scale(s * (1 + 0.07 * (b || 0)), s * (1 + 0.07 * (b || 0))); x.fillStyle = '#e11d48'; x.fill(HEARTP); x.strokeStyle = '#9f1239'; x.lineWidth = 2 / s; x.stroke(HEARTP); x.restore(); }
function muscleIcon(x, X, Y, s, sq) { x.save(); x.translate(X, Y); x.scale(s / (1 + 0.25 * (sq || 0)), s * (1 + 0.25 * (sq || 0))); const p = new Path2D('M-48,0 C-26,-24 26,-24 48,0 C26,24 -26,24 -48,0 Z'); x.fillStyle = '#fca5a5'; x.fill(p); x.strokeStyle = '#dc2626'; x.lineWidth = 2; x.stroke(p); for (let i = -2; i <= 2; i++) line(x, [[i * 13, -14], [i * 13, 14]], 'rgba(185,28,28,.3)', 1.5); x.restore(); }
function lungsIcon(x, X, Y, s, breathe) { const b = 1 + 0.08 * (breathe || 0); [-1, 1].forEach((d) => { x.beginPath(); x.ellipse(X + d * 22 * s * b, Y + 6 * s, 18 * s * b, 28 * s * b, d * 0.15, 0, 7); x.fillStyle = '#fbcfe8'; x.fill(); x.strokeStyle = '#be185d'; x.lineWidth = 2; x.stroke(); }); line(x, [[X, Y - 30 * s], [X, Y - 6 * s]], '#be185d', 5 * s); }
// A plain sketch of the heart from the front, in its own units (about 440 wide). It is drawn as if you face the person,
// so their right side is on your left. Atria on top, ventricles below, the great vessels in the middle and at the sides.
const HP = {
  RA: new Path2D('M-150,-76 Q-150,-100 -126,-100 L-69,-100 Q-45,-100 -45,-76 L-45,-4 L-150,-4 Z'),
  LA: new Path2D('M45,-76 Q45,-100 69,-100 L126,-100 Q150,-100 150,-76 L150,-4 L45,-4 Z'),
  RV: new Path2D('M-150,8 L-8,8 L-8,150 Q-50,172 -100,132 Q-150,90 -150,8 Z'),
  LV: new Path2D('M8,8 L150,8 Q152,110 100,160 Q55,198 8,172 Z'),
  SEP: new Path2D('M-8,8 L8,8 L8,172 Q0,168 -8,150 Z'),
  AO: new Path2D('M7,6 L7,-160 Q7,-190 37,-190 L150,-190 Q190,-190 190,-150 L190,-118 L164,-118 L164,-150 Q164,-164 150,-164 L44,-164 Q37,-164 37,-157 L37,6 Z'),
  AOB: new Path2D('M60,-188 L60,-214 L72,-214 L72,-188 Z M92,-188 L92,-218 L104,-218 L104,-188 Z M122,-188 L122,-212 L134,-212 L134,-188 Z'),
  PA: new Path2D('M-37,6 L-37,-112 L-205,-112 L-205,-134 L205,-134 L205,-112 L-7,-112 L-7,6 Z'),
  SVC: new Path2D('M-118,-205 L-92,-205 L-92,-98 L-118,-98 Z'),
  IVC: new Path2D('M-215,-50 L-148,-50 L-148,-24 L-215,-24 Z'),
  PV: new Path2D('M148,-78 L225,-78 L225,-60 L148,-60 Z M148,-40 L225,-40 L225,-22 L148,-22 Z'),
  TRI: new Path2D('M-142,-10 L-52,-10 L-52,14 L-142,14 Z'), MIT: new Path2D('M52,-10 L142,-10 L142,14 L52,14 Z'),
  PUV: new Path2D('M-42,-22 L-2,-22 L-2,4 L-42,4 Z'), AOV: new Path2D('M2,-22 L42,-22 L42,4 L2,4 Z')
};
const ATRIA = new Path2D(); ATRIA.addPath(HP.RA); ATRIA.addPath(HP.LA);
const VENTS = new Path2D(); VENTS.addPath(HP.RV); VENTS.addPath(HP.LV); VENTS.addPath(HP.SEP);
// Two flaps hinged at a and b. dir is the way the valve opens (+1 down, -1 up). vert turns it on its side.
function valve(x, a, b, y, open, dir, vert) {
  const L = (b - a) / 2, m = (a + b) / 2, o = clamp(open), P = (u, v) => (vert ? [y + v, u] : [u, y + v]);
  const tipL = [lerp(m, a + L * 0.2, o), lerp(dir * 5, dir * L * 0.95, o)], tipR = [lerp(m, b - L * 0.2, o), tipL[1]];
  [[a, tipL], [b, tipR]].forEach(([h, tp]) => { const pts = [P(h, 0), P(tp[0], tp[1])]; line(x, pts, '#334155', 7); line(x, pts, '#fef3c7', 3.5); });
}
// o: { cx, cy, s, sqA, sqV (0 to 1 squeeze), vl: { tri, mit, pul, aor } open amounts, hi: part key, dim }
function heart(x, o) {
  x.save(); x.translate(o.cx, o.cy); x.scale(o.s, o.s);
  const vl = o.vl || { tri: 1, mit: 1, pul: 0, aor: 0 };
  const fillT = (k, f, s) => { x.fillStyle = f; x.fill(HP[k]); x.strokeStyle = s; x.lineWidth = 2; x.stroke(HP[k]); };
  fillT('AOB', OXY, OXYd); fillT('AO', OXY, OXYd); fillT('IVC', DEO, DEOd); fillT('PV', OXY, OXYd);
  const ch = (k, X, Y, sq, W, f) => { x.save(); x.translate(X, Y); x.scale(1 - 0.08 * sq, 1 - 0.08 * sq); x.translate(-X, -Y); x.lineJoin = 'round'; x.strokeStyle = MUSd; x.lineWidth = W + 3; x.stroke(HP[k]); x.strokeStyle = MUS; x.lineWidth = W; x.stroke(HP[k]); x.fillStyle = f; x.fill(HP[k]); x.restore(); };
  ch('RA', -97, -52, o.sqA || 0, 10, DEOl); ch('LA', 97, -52, o.sqA || 0, 10, OXYl); ch('RV', -79, 80, o.sqV || 0, 14, DEOl); ch('LV', 78, 92, o.sqV || 0, 32, OXYl);
  x.fillStyle = MUS; x.fill(HP.SEP);
  x.fillStyle = DEOl; x.fillRect(-138, -6, 82, 16); x.fillStyle = OXYl; x.fillRect(56, -6, 82, 16);
  fillT('PA', DEO, DEOd); fillT('SVC', DEO, DEOd);
  valve(x, -138, -56, 2, vl.tri, 1); valve(x, 56, 138, 2, vl.mit, 1); valve(x, -37, -7, -4, vl.pul, -1); valve(x, 7, 37, -4, vl.aor, -1);
  if (o.extra) o.extra(x);
  if (o.hi) { const w = 4 + 1.5 * Math.sin(performance.now() / 160); x.strokeStyle = '#facc15'; x.lineWidth = w + 5; x.stroke(HP[o.hi]); x.strokeStyle = '#0f172a'; x.lineWidth = 2.5; x.stroke(HP[o.hi]); }
  x.restore();
}
const toLocal = (o, X, Y) => [(X - o.cx) / o.s, (Y - o.cy) / o.s];
const toScreen = (o, p) => [o.cx + p[0] * o.s, o.cy + p[1] * o.s];
const cargo = (x, k, X, Y) => {
  if (k === 'o2') { dot(x, X, Y, 9, OXY); txt(x, 'O₂', X, Y + 4, { size: 10, w: 800, col: '#fff', align: 'center' }); }
  else if (k === 'co2') { dot(x, X, Y, 10, '#64748b'); txt(x, 'CO₂', X, Y + 4, { size: 9, w: 800, col: '#fff', align: 'center' }); }
  else if (k === 'heat') { dot(x, X, Y, 9, '#f97316', 'rgba(249,115,22,.3)'); }
  else if (k === 'glu') rr(x, X - 7, Y - 7, 14, 14, 3, '#16a34a', '#fff', 1.5);
  else { x.beginPath(); x.moveTo(X, Y - 10); x.lineTo(X + 9, Y + 7); x.lineTo(X - 9, Y + 7); x.closePath(); x.fillStyle = '#7c3aed'; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.stroke(); }
};

// ---------- 1. why the cardiovascular system matters ----------
const S1 = (() => {
  const HX = 400, HY = 228;
  const OR = { lungs: [400, 66, 'Lungs'], brain: [214, 96, 'Brain'], skin: [636, 96, 'Skin'], adr: [150, 240, 'Adrenal glands'], gut: [236, 360, 'Liver and gut'], muscle: [628, 316, 'Working muscle'] };
  const CG = [
    { k: 'o2', n: 'Oxygen', a: 'lungs', b: 'muscle', d: 'Picked up in the lungs, carried on haemoglobin in red cells, and released in working muscle.', cap: 'Oxygen goes from the lungs to the muscles that need it' },
    { k: 'co2', n: 'Carbon dioxide', a: 'muscle', b: 'lungs', d: 'Made by working muscle, carried mostly as bicarbonate in the plasma, and breathed out at the lungs.', cap: 'Carbon dioxide goes from the muscles to the lungs' },
    { k: 'heat', n: 'Heat', a: 'muscle', b: 'skin', d: 'Working muscle makes a lot of heat. Blood carries it to the skin, where it can be lost.', cap: 'Heat goes from the muscles to the skin' },
    { k: 'glu', n: 'Fuel', a: 'gut', b: 'muscle', d: 'Glucose from the liver and the gut, and fatty acids from fat stores, travel to working muscle.', cap: 'Fuel goes from the liver to the muscles' },
    { k: 'hor', n: 'Hormones', a: 'adr', b: 'muscle', d: 'Adrenaline from the adrenal glands reaches the heart, which beats faster and harder, and the muscles.', cap: 'Blood carries hormones, such as adrenaline, to their targets' }
  ];
  let pick = 0, mode = 'rest';
  const geo = (k) => { const [ox, oy] = OR[k], dx = ox - HX, dy = oy - HY, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, nx = -uy, ny = ux, g = 7;
    return { out: [[HX + ux * 52 + nx * g, HY + uy * 52 + ny * g], [ox - ux * 42 + nx * g, oy - uy * 42 + ny * g]], back: [[ox - ux * 42 - nx * g, oy - uy * 42 - ny * g], [HX + ux * 52 - nx * g, HY + uy * 52 - ny * g]] }; };
  const icon = (x, k, X, Y, t, ex) => {
    if (k === 'lungs') lungsIcon(x, X, Y, 1, Math.sin(t * (ex ? 3 : 1.4)));
    else if (k === 'brain') brainShape(x, X, Y, 0.34, '#e0e7ff', C.brain);
    else if (k === 'skin') { rr(x, X - 36, Y - 22, 72, 44, 6, '#ffedd5', '#c2410c', 2); line(x, [[X - 36, Y - 8], [X + 36, Y - 8]], '#fdba74', 3); if (ex) [-16, 4, 22].forEach((a, i) => dot(x, X + a, Y - 14 - 6 * ((t * 0.8 + i / 3) % 1), 3.5, '#38bdf8')); }
    else if (k === 'adr') { x.beginPath(); x.ellipse(X, Y + 6, 16, 24, 0, 0, 7); x.fillStyle = '#b91c1c'; x.fill(); shape(x, 'M' + (X - 16) + ',' + (Y - 12) + ' Q' + X + ',' + (Y - 40) + ' ' + (X + 16) + ',' + (Y - 12) + ' Z', '#fbbf24', '#b45309'); }
    else if (k === 'gut') { x.beginPath(); x.ellipse(X, Y, 40, 24, -0.2, 0, 7); x.fillStyle = '#b45309'; x.fill(); x.strokeStyle = '#78350f'; x.lineWidth = 2; x.stroke(); }
    else muscleIcon(x, X, Y, 1, ex ? Math.abs(Math.sin(t * 6)) : 0);
  };
  return {
    title: 'Why the cardiovascular system matters',
    controls: () => '<span class="lbl">Follow:</span>' + pickBtns('cg', CG.map((c, i) => [i, c.n]), pick) + '<span class="lbl">|</span>' + pickBtns('md', [['rest', 'Rest'], ['ex', 'Hard exercise']], mode),
    bind(el) { bindPick(el, 'cg', (v) => { pick = +v; restart(); }); bindPick(el, 'md', (v) => { mode = v; }); },
    draw(x, t) {
      const c = CG[pick], ex = mode === 'ex', hz = ex ? 2.8 : 1.15, b = Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * hz)), 3);
      const W = { lungs: ex ? 12 : 6, brain: 4, skin: ex ? 6 : 3, adr: 3, gut: ex ? 2.5 : 7, muscle: ex ? 13 : 4 };
      Object.keys(OR).forEach((k) => {
        const g = geo(k), on = k === c.a || k === c.b; x.globalAlpha = on ? 1 : 0.35;
        const lung = k === 'lungs'; tube(x, g.out, lung ? DEO : OXY, lung ? DEOd : OXYd, W[k]); tube(x, g.back, lung ? OXY : DEO, lung ? OXYd : DEOd, W[k]);
        arrow(x, along(g.out, 0.5), along(g.out, 0.58), '#fff', 2); arrow(x, along(g.back, 0.5), along(g.back, 0.58), '#fff', 2);
        x.globalAlpha = 1;
      });
      Object.entries(OR).forEach(([k, [X, Y, n]]) => { const on = k === c.a || k === c.b; x.globalAlpha = on ? 1 : 0.55; icon(x, k, X, Y, t, ex); txt(x, n, X, Y + (k === 'lungs' ? -40 : 44), { size: 13, w: 700, align: 'center', col: on ? C.ink : C.muted }); x.globalAlpha = 1; });
      heartIcon(x, HX, HY + 6, 1.45, b); txt(x, 'Heart', HX, HY + 62, { size: 13, w: 800, align: 'center', col: '#9f1239' });
      const p1 = geo(c.a).back, p2 = geo(c.b).out, path = [p1[0], p1[1], [HX, HY], p2[0], p2[1]];
      for (let i = 0; i < 7; i++) { const u = (t * (ex ? 0.3 : 0.12) + i / 7) % 1, p = along(path, u); cargo(x, c.k, p[0], p[1]); }
      rr(x, 14, 14, 170, 78, 12, '#fff', '#cbd5e1', 1.5); txt(x, 'Cardiac output', 26, 36, { size: 13, w: 800, col: C.muted });
      txt(x, ex ? '20 to 25 L/min' : 'about 5 L/min', 26, 62, { size: 20, w: 800, col: '#9f1239' }); txt(x, ex ? 'one lap of the body: about 12 s' : 'one lap of the body: about 1 min', 26, 82, { size: 12, col: C.muted });
      rr(x, 40, 410, 720, 48, 12, '#f8fafc', '#cbd5e1', 1.2); cargo(x, c.k, 66, 434); txt(x, c.n, 86, 431, { size: 16, w: 800 }); wrap(x, c.d, 86, 450, 660, 16, { size: 13, col: C.muted });
      caption(x, ex ? 'In hard exercise most of the blood goes to working muscle' : c.cap);
    },
    body: learn(['Describe the main jobs of the cardiovascular system', 'Explain why the demands on it rise so much in exercise'])
      + '<p class="big">The <strong>cardiovascular system</strong> is the heart, the blood vessels and the blood. It is the body&rsquo;s delivery service. At rest the heart pumps about 5 litres of blood a minute. In hard exercise it can pump four or five times as much.</p>'
      + box('look', 'Try it', '<p>Follow each cargo in turn. Then switch between <strong>Rest</strong> and <strong>Hard exercise</strong> and watch the lines to the muscle and to the gut. Which gets wider and which gets narrower?</p>')
      + keypts(['The heart is the pump, the blood vessels are the pipes and the blood is what carries everything.', 'Its main job is <strong>transport</strong>. It takes oxygen and fuel to the tissues and takes carbon dioxide, heat and waste away.', 'It also helps <strong>regulate</strong> body temperature, fluid balance and pH, and <strong>protects</strong> the body through clotting and white blood cells.', 'In hard exercise cardiac output rises from about 5 to 20 litres a minute or more, and most of it goes to working muscle.'])
      + askRoom('A runner finishes a hot 10 km. Name three things their blood carried, where each came from and where it went.', 'Oxygen from the lungs to the leg muscles. Carbon dioxide from the muscles to the lungs. Heat from the muscles to the skin, where sweating helps lose it. Glucose from the liver to the muscles, or adrenaline from the adrenal glands to the heart, also count.')
      + oops('Thinking arteries always carry oxygen-rich blood and veins always carry oxygen-poor blood. <strong>Arteries</strong> carry blood <strong>away</strong> from the heart and <strong>veins</strong> carry it <strong>towards</strong> the heart. The pulmonary artery carries oxygen-poor blood to the lungs.')
      + stuck('<p><strong>How fast does blood go round?</strong> An adult has about 5 litres of blood. At rest the heart pumps about 5 litres a minute, so on average the blood makes one full lap in about a minute. At 25 litres a minute, one lap takes about 12 seconds.</p><p><strong>What blood is made of.</strong> Red blood cells carry oxygen on <strong>haemoglobin</strong>. Plasma, the liquid part, carries glucose, hormones, heat and most of the carbon dioxide. Platelets help blood clot and white blood cells fight infection.</p><p><strong>Blue and red.</strong> In every diagram here, blue means oxygen-poor blood and red means oxygen-rich blood. Real oxygen-poor blood is a darker red, not blue.</p>')
      + '<details class="stuck lect"><summary>Lecturer notes on running this as a lecture</summary><div>'
      + '<p><strong>Session learning outcomes.</strong> By the end of the session, students should be able to:</p><ol><li>Describe the structure of the heart and the route blood takes through the pulmonary and systemic circuits</li><li>Describe the structure and function of arteries, capillaries and veins, and explain venous return</li><li>Explain how the conduction system and the cardiac cycle produce each heartbeat</li><li>Explain how heart rate, stroke volume and cardiac output are controlled</li><li>Explain how blood pressure is produced and controlled</li><li>Describe the cardiovascular response to exercise and how training changes it</li></ol>'
      + '<p><strong>A suggested order.</strong> Change the minutes to suit your session.</p><table class="sum"><tr><th>Steps</th><th>Topic</th><th>Minutes</th></tr><tr><td>1 to 3</td><td>What it does, the heart map, the route blood takes</td><td>12</td></tr><tr><td>4 to 5</td><td>Blood vessels and venous return</td><td>8</td></tr><tr><td>6 to 7</td><td>Conduction, the ECG and the cardiac cycle</td><td>12</td></tr><tr><td>8 to 10</td><td>Heart rate, cardiac output and blood pressure</td><td>14</td></tr><tr><td>11 to 13</td><td>Rest to max, training, put it in order</td><td>12</td></tr></table>'
      + '<p><strong>Tips.</strong> Press <kbd>P</kbd> (or the Presenter view button) for a large diagram on the projector, and use the <kbd>&larr;</kbd> <kbd>&rarr;</kbd> keys to change step. Steps 3, 6 and 7 have a one stage at a time mode. Step 2 has a find the part game that works well as a whole-class shout-out, and step 11 hides each line until the room has predicted it.</p>'
      + '<p>The matching lecture slides, with the blood pressure practical, are <a href="../cv-testing-deck/" target="_blank" rel="noopener">Cardiovascular Function and Testing</a>.</p></div></details>'
      + chips(['Cardiovascular system', 'Heart', 'Blood vessels', 'Blood', 'Cardiac output', 'Transport'])
      + say('<p>The cardiovascular system is the heart, the blood vessels and the blood. It carries oxygen and fuel to the tissues and takes carbon dioxide, heat and waste away. In exercise the heart pumps far more blood, and most of the extra goes to working muscle.</p>'),
    q: { q: 'During hard exercise, where does most of the blood pumped by the heart go?', o: ['To the working muscles', 'To the gut, to absorb more fuel', 'To the brain, to keep you alert'], a: 0, why: 'Arterioles in working muscle widen and those in the gut and kidneys narrow, so most of the cardiac output goes to the muscles that need the oxygen.' }
  };
})();

// ---------- 2. the heart map ----------
const S2 = (() => {
  const P = [
    { k: 'SVC', n: 'Superior vena cava', ty: 'Blood vessel', bl: 'poor', a: [-105, -180], s: 'l', d: 'Brings oxygen-poor blood back from the head, neck and arms into the right atrium.', sp: 'Together the two venae cavae return the whole cardiac output, more than 20 litres a minute in hard exercise.' },
    { k: 'IVC', n: 'Inferior vena cava', ty: 'Blood vessel', bl: 'poor', a: [-190, -37], s: 'l', d: 'Brings oxygen-poor blood back from the legs, trunk and gut into the right atrium. It is the widest vein in the body.', sp: 'Blood from the legs travels up against gravity, helped by the muscle pump (step 5).' },
    { k: 'RA', n: 'Right atrium', ty: 'Chamber', bl: 'poor', a: [-120, -60], s: 'l', d: 'Receives oxygen-poor blood from the body. The sinoatrial (SA) node, the heart\'s own pacemaker, sits in its wall.', sp: 'Every heartbeat in a race starts here, at the SA node (step 6).' },
    { k: 'PUV', n: 'Pulmonary valve', ty: 'Valve', bl: 'poor', a: [-22, -8], s: 'l', d: 'A semilunar valve between the right ventricle and the pulmonary artery. It stops blood falling back into the ventricle.', sp: 'It closes at the same time as the aortic valve. Together they make the second heart sound, the dub.' },
    { k: 'TRI', n: 'Tricuspid valve', ty: 'Valve', bl: 'poor', a: [-97, 4], s: 'l', d: 'The right atrioventricular (AV) valve, with three flaps. It lets blood pass from the right atrium to the right ventricle but not back.', sp: 'It closes at the same time as the mitral valve. Together they make the first heart sound, the lub.' },
    { k: 'RV', n: 'Right ventricle', ty: 'Chamber', bl: 'poor', a: [-85, 85], s: 'l', d: 'Pumps oxygen-poor blood to the lungs. The lungs are close and the pressure there is low, so its wall is thinner than the left.', sp: 'It pumps the same volume as the left ventricle every beat, just at a lower pressure.' },
    { k: 'SEP', n: 'Septum', ty: 'Wall', bl: '', a: [0, 120], s: 'l', d: 'The muscular wall between the right and left sides. It keeps oxygen-poor and oxygen-rich blood apart.', sp: 'The bundle branches of the conduction system run down it (step 6).' },
    { k: 'AO', n: 'Aorta', ty: 'Blood vessel', bl: 'rich', a: [120, -177], s: 'r', d: 'The largest artery. It carries oxygen-rich blood from the left ventricle to the whole body. Its elastic wall stretches with each beat and then recoils.', sp: 'Its first branches, the coronary arteries, supply the heart muscle itself.' },
    { k: 'PA', n: 'Pulmonary artery', ty: 'Blood vessel', bl: 'poor', a: [170, -123], s: 'r', d: 'Carries oxygen-poor blood from the right ventricle to both lungs. It is an artery because it carries blood away from the heart.', sp: 'All the blood passes through the lungs, so lung blood flow rises as much as cardiac output in exercise.' },
    { k: 'PV', n: 'Pulmonary veins', ty: 'Blood vessel', bl: 'rich', a: [205, -50], s: 'r', d: 'Bring oxygen-rich blood back from the lungs to the left atrium. There are usually four.', sp: 'They are the only veins that carry oxygen-rich blood.' },
    { k: 'LA', n: 'Left atrium', ty: 'Chamber', bl: 'rich', a: [112, -78], s: 'r', d: 'Receives oxygen-rich blood from the lungs and passes it to the left ventricle.', sp: 'Like the ventricle, it fills more when more blood returns to the heart in exercise.' },
    { k: 'AOV', n: 'Aortic valve', ty: 'Valve', bl: 'rich', a: [22, -8], s: 'r', d: 'A semilunar valve between the left ventricle and the aorta. It opens only when the ventricle pushes harder than the pressure in the aorta.', sp: 'The higher the blood pressure, the harder the left ventricle must push before this valve opens (afterload).' },
    { k: 'MIT', n: 'Mitral valve', ty: 'Valve', bl: 'rich', a: [97, 4], s: 'r', d: 'The left AV valve, also called the bicuspid valve because it has two flaps. It stops blood going back into the left atrium.', sp: 'Strong cords, the chordae tendineae, stop the flaps turning inside out when the ventricle squeezes hard.' },
    { k: 'LV', n: 'Left ventricle', ty: 'Chamber', bl: 'rich', a: [85, 95], s: 'r', d: 'Pumps oxygen-rich blood to the whole body. It has the thickest wall because it works against the highest pressure.', sp: 'Endurance training enlarges the chamber, so it holds and pumps more blood each beat (step 12).' }
  ];
  const Q = [['LV', 'the chamber that pumps blood to the whole body'], ['LA', 'the chamber that receives blood from the lungs'], ['RV', 'the chamber that pumps blood to the lungs'], ['RA', 'the chamber that receives blood from the body'], ['MIT', 'the valve between the left atrium and left ventricle'], ['TRI', 'the valve between the right atrium and right ventricle'], ['AOV', 'the valve that stops blood falling back from the aorta'], ['PUV', 'the valve at the start of the pulmonary artery'], ['PA', 'the vessel that takes oxygen-poor blood to the lungs'], ['PV', 'the vessels that bring oxygen-rich blood from the lungs'], ['AO', 'the largest artery in the body'], ['SVC', 'the vein that brings blood from the head and arms'], ['IVC', 'the vein that brings blood from the legs'], ['SEP', 'the wall that keeps the two sides apart']];
  const G = { cx: 276, cy: 238, s: 0.7 }, LY = [62, 118, 174, 230, 286, 342, 398], LW = 108, LX = { l: 6, r: 438 };
  const order = (s) => P.map((p, i) => i).filter((i) => P[i].s === s);
  const LP = {}; ['l', 'r'].forEach((s) => order(s).forEach((i, j) => (LP[i] = [LX[s], LY[j]])));
  const HITO = ['TRI', 'MIT', 'PUV', 'AOV', 'PV', 'IVC', 'SVC', 'PA', 'AO', 'SEP', 'RA', 'LA', 'RV', 'LV'];
  let mode = 'tour', sel = 0, qi = 0, right = 0, tries = 0, fb = '', fbT = 0, wrong = null, qs = Q.map((_, i) => i);
  const shuffle = () => { for (let i = qs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [qs[i], qs[j]] = [qs[j], qs[i]]; } qi = 0; right = 0; tries = 0; fb = ''; wrong = null; };
  const idx = (k) => P.findIndex((p) => p.k === k);
  return {
    title: 'The heart map',
    controls: () => pickBtns('md', [['tour', 'Take the tour'], ['pick', 'Explore'], ['find', 'Find the part']], mode) + (mode === 'find' ? '<span class="score">' + right + ' of ' + tries + ' right first time</span>' : ''),
    bind(el) { el.querySelectorAll('[data-md]').forEach((b) => (b.onclick = () => { mode = b.dataset.md; if (mode === 'find') shuffle(); restart(); refreshCtrls(); })); },
    click(X, Y) {
      let k = -1; Object.entries(LP).forEach(([i, [lx, ly]]) => { if (X >= lx && X <= lx + LW && Math.abs(Y - ly) < 16) k = +i; });
      if (k < 0) { const [lx, ly] = toLocal(G, X, Y); const h = HITO.find((q) => HIT.isPointInPath(HP[q], lx, ly)); if (h) k = idx(h); }
      if (k < 0) return;
      if (mode !== 'find') { if (mode !== 'pick') { mode = 'pick'; refreshCtrls(); } sel = k; return; }
      if (fb === 'yes' || qi >= qs.length) return;
      if (P[k].k === Q[qs[qi]][0]) { tries++; if (wrong === null) right++; fb = 'yes'; fbT = performance.now(); sel = k; refreshCtrls(); } else { wrong = k; fb = 'no'; }
    },
    draw(x, t) {
      if (mode === 'tour') sel = Math.floor(t / 4.5) % P.length;
      if (mode === 'find' && fb === 'yes' && performance.now() - fbT > 2600) { qi++; fb = ''; wrong = null; }
      const find = mode === 'find', show = !find || fb === 'yes', p = P[sel];
      txt(x, 'their RIGHT side', G.cx - 92, 34, { size: 13, w: 800, align: 'center', col: DEOd }); txt(x, 'their LEFT side', G.cx + 92, 34, { size: 13, w: 800, align: 'center', col: OXYd });
      heart(x, Object.assign({ hi: show ? p.k : null, vl: { tri: 1, mit: 1, pul: 0, aor: 0 } }, G));
      P.forEach((q, i) => {
        const [lx, ly] = LP[i], on = show && i === sel, bad = find && wrong === i && fb === 'no', a = toScreen(G, q.a), edge = q.s === 'l' ? lx + LW : lx;
        line(x, [[edge, ly], a], on ? '#0f172a' : 'rgba(100,116,139,.55)', on ? 2.5 : 1.1); dot(x, a[0], a[1], on ? 4.5 : 3, on ? '#0f172a' : '#64748b');
        rr(x, lx, ly - 15, LW, 30, 8, on ? '#0f172a' : bad ? '#fee2e2' : '#fff', bad ? C.bad : on ? '#0f172a' : '#94a3b8', 1.6);
        const n = find && !(fb === 'yes' && i === sel) ? '?' : q.n; font(x, { size: 12, w: 700 }); const fs = x.measureText(n).width > LW - 10 ? 10.5 : 12;
        txt(x, n, lx + LW / 2, ly + 4, { size: fs, w: 700, align: 'center', col: on ? '#fff' : bad ? C.bad : C.ink });
      });
      rr(x, 70, 430, 14, 14, 3, DEO); txt(x, 'oxygen-poor blood', 90, 442, { size: 12.5, col: C.muted }); rr(x, 220, 430, 14, 14, 3, OXY); txt(x, 'oxygen-rich blood', 240, 442, { size: 12.5, col: C.muted });
      txt(x, 'Drawn as if you are facing the person, so their right is on your left.', 70, 464, { size: 12, col: C.muted });
      const PX = 556, PW = 236; rr(x, PX, 16, PW, 456, 14, '#fff', '#cbd5e1', 1.6);
      if (find && qi >= qs.length) { txt(x, 'All done!', PX + PW / 2, 180, { size: 26, w: 800, align: 'center' }); txt(x, right + ' of ' + qs.length + ' right first time', PX + PW / 2, 214, { size: 16, w: 600, align: 'center', col: C.good }); wrap(x, 'Click Find the part to play again with the questions shuffled.', PX + 20, 254, PW - 40, 20, { size: 14, col: C.muted }); return; }
      if (find && fb !== 'yes') {
        txt(x, 'Question ' + (qi + 1) + ' of ' + qs.length, PX + 18, 48, { size: 14, w: 700, col: C.muted });
        txt(x, 'Click', PX + 18, 88, { size: 17, w: 600 }); wrap(x, Q[qs[qi]][1], PX + 18, 122, PW - 36, 30, { size: 23, w: 800, col: '#9f1239' });
        txt(x, 'on the heart or a label.', PX + 18, 300, { size: 13, col: C.muted });
        if (fb === 'no') wrap(x, 'Not the ' + P[wrong].n.toLowerCase() + '. Try again.', PX + 18, 340, PW - 36, 22, { size: 16, w: 700, col: C.bad });
        return;
      }
      if (find) txt(x, 'Yes!', PX + PW - 18, 44, { size: 18, w: 800, align: 'right', col: C.good });
      let y = 48 + 24 * wrap(x, p.n, PX + 18, 52, PW - 70, 24, { size: 20, w: 800 });
      tag(x, p.ty, PX + 18, y + 8, '#475569'); if (p.bl) { font(x, { w: 700, size: 15 }); tag(x, p.bl === 'poor' ? 'oxygen-poor' : 'oxygen-rich', PX + 34 + x.measureText(p.ty).width + 16, y + 8, p.bl === 'poor' ? DEOd : OXYd); }
      y += 42; y += 19 * wrap(x, p.d, PX + 18, y, PW - 36, 19, { size: 14 }) + 18;
      line(x, [[PX + 14, y - 10], [PX + PW - 14, y - 10]], '#e2e8f0', 1.5); txt(x, 'In sport', PX + 18, y + 12, { size: 14, w: 800, col: '#b45309' }); wrap(x, p.sp, PX + 18, y + 34, PW - 36, 19, { size: 14 });
    },
    body: learn(['Identify the four chambers, four valves and main blood vessels of the heart', 'Explain why the left ventricle wall is thicker than the right'])
      + '<p class="big">The heart is two pumps side by side. The <strong>right side</strong> pumps oxygen-poor blood to the lungs. The <strong>left side</strong> pumps oxygen-rich blood to the rest of the body.</p>'
      + box('look', 'Try it', '<p>Let the tour run once. Then click any part or label to explore. When you are ready, press <strong>Find the part</strong> and see how many you get right first time.</p>')
      + keypts(['Each side has an <strong>atrium</strong> on top, which receives blood, and a <strong>ventricle</strong> below, which pumps it out.', 'The <strong>AV valves</strong> (tricuspid on the right, mitral on the left) sit between each atrium and ventricle.', 'The <strong>semilunar valves</strong> (pulmonary and aortic) sit where blood leaves each ventricle.', 'Valves only open one way, so blood can only move forwards.', 'The <strong>left ventricle</strong> has the thickest wall because it pumps blood all round the body against a much higher pressure.'])
      + askRoom('The two ventricles pump the same volume of blood each beat. So why is the left ventricle wall so much thicker?', 'It has to push blood all round the body, against a pressure of about 120 mmHg at rest. The right ventricle only pushes blood to the lungs next door, against about 25 mmHg. Same volume, much more pressure, so more muscle.')
      + oops('Mixing up left and right on a diagram. Heart diagrams are drawn as if you are looking at the person, so their right side is on your left. Point to your own heart, then turn the page round in your head.')
      + stuck('<p><strong>Layers of the heart wall.</strong> The <strong>pericardium</strong> is a tough bag around the heart. The <strong>myocardium</strong> is the thick muscle layer that does the pumping. The <strong>endocardium</strong> is a smooth lining inside the chambers and over the valves.</p><p><strong>The heart feeds itself.</strong> The coronary arteries branch off the aorta just above the aortic valve and run over the surface of the heart. A blocked coronary artery starves part of the heart muscle of oxygen, which is a heart attack.</p><p><strong>How big is it?</strong> About the size of your clenched fist, sitting behind the sternum and tilted to the left.</p>')
      + chips(['Atrium', 'Ventricle', 'Septum', 'Tricuspid valve', 'Mitral (bicuspid) valve', 'Semilunar valves', 'Aorta', 'Venae cavae'])
      + say('<p>The heart has four chambers. The two atria receive blood and the two ventricles pump it out. The right side sends oxygen-poor blood to the lungs and the left side sends oxygen-rich blood to the body. Four valves keep blood moving one way, and the left ventricle has the thickest wall because it pumps against the highest pressure.</p>'),
    q: { q: 'Which chamber has the thickest wall?', o: ['Left ventricle', 'Right ventricle', 'Left atrium'], a: 0, why: 'The left ventricle pumps blood all round the body against the highest pressure, so it has the most muscle.' }
  };
})();

// ---------- 3. the route blood takes ----------
const S3 = (() => {
  const SEGS = [
    [[232, 417], [130, 417], [130, 190], [240, 190], [300, 190]],
    [[300, 190], [300, 290]],
    [[300, 290], [380, 250], [400, 230], [400, 96]],
    [[400, 96], [350, 82], [290, 66], [330, 40], [470, 40], [512, 62], [478, 84], [480, 96]],
    [[480, 96], [480, 150], [490, 190]],
    [[490, 190], [490, 290]],
    [[490, 290], [560, 290], [672, 290], [672, 417], [600, 417]],
    [[600, 417], [530, 400], [450, 432], [370, 400], [300, 432], [232, 417]]
  ];
  const len = (p) => { let s = 0; for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return s; };
  const SL = SEGS.map(len), TOT = SL.reduce((a, b) => a + b, 0);
  const at = (u) => { let s = ((u % 1) + 1) % 1 * TOT; for (let i = 0; i < SEGS.length; i++) { if (s <= SL[i]) return [i, s / SL[i]]; s -= SL[i]; } return [SEGS.length - 1, 1]; };
  const colAt = (i, f) => (i === 3 ? (f < 0.45 ? DEO : OXY) : i === 7 ? (f < 0.45 ? OXY : DEO) : i < 3 ? DEO : OXY);
  const ST = [
    { e: 3, h: 'Back from the body', b: 'Oxygen-poor blood returns from the body in the <strong>superior and inferior venae cavae</strong> and fills the <strong>right atrium</strong>.', tp: 'Veins carry blood <em>towards</em> the heart.' },
    { e: 6, h: 'Right atrium to right ventricle', b: 'Blood flows through the <strong>tricuspid valve</strong> into the right ventricle. Most of it flows in by itself. The atrium contracts at the end to top it up.', tq: 'What stops the blood going back the way it came?' },
    { e: 9, h: 'Right ventricle to the lungs', b: 'The right ventricle contracts. The <strong>pulmonary valve</strong> opens and blood goes along the <strong>pulmonary artery</strong> to the lungs.', tp: 'This is the only artery that carries oxygen-poor blood.' },
    { e: 12, h: 'Gas exchange in the lungs', b: 'In the lung capillaries, <strong>carbon dioxide</strong> leaves the blood and <strong>oxygen</strong> joins the haemoglobin in red cells. The blood is now oxygen-rich.', tq: 'Which way does each gas move, and why?' },
    { e: 15, h: 'Lungs to the left atrium', b: 'Oxygen-rich blood returns in the <strong>pulmonary veins</strong> to the <strong>left atrium</strong>.', tp: 'That is the <strong>pulmonary circuit</strong>: right heart, lungs, left heart.' },
    { e: 18, h: 'Left atrium to left ventricle', b: 'Blood flows through the <strong>mitral (bicuspid) valve</strong> into the left ventricle.' },
    { e: 21, h: 'Left ventricle to the body', b: 'The left ventricle contracts hard. The <strong>aortic valve</strong> opens and blood leaves in the <strong>aorta</strong>, which branches to every part of the body.', tq: 'Why does the left ventricle need a thicker wall than the right?' },
    { e: 24, h: 'Exchange in the body', b: 'In the body&rsquo;s capillaries, oxygen and fuel leave the blood and carbon dioxide and waste enter. The oxygen-poor blood heads back to the heart.', tp: 'That is the <strong>systemic circuit</strong>: left heart, body, right heart.' }
  ];
  const ph = phased(() => ST);
  const CH = [['Right atrium', 240, 150, 140, 78, DEOl], ['Left atrium', 420, 150, 140, 78, OXYl], ['Right ventricle', 240, 240, 150, 95, DEOl], ['Left ventricle', 410, 240, 150, 95, OXYl]];
  return {
    title: 'The route blood takes', ph,
    controls: () => ph.ctrls(), bind: (el) => ph.bind(el), reset: () => ph.reset(), tick: (dt) => ph.tick(dt), note: () => ph.note(),
    draw(x, t) {
      const k = ph.at(), u = ph.u(k);
      rr(x, 250, 18, 300, 92, 20, '#fdf2f8', '#be185d', 2); txt(x, 'Lungs', 262, 104, { size: 14, w: 800, col: '#9d174d' });
      rr(x, 200, 384, 400, 70, 16, '#fefce8', '#a16207', 2); txt(x, 'Body: muscles, brain, gut, skin', 400, 449, { size: 13, w: 800, align: 'center', col: '#854d0e' });
      line(x, SEGS[k], 'rgba(250,204,21,.55)', 26);
      tube(x, SEGS[0].slice(0, 4), DEO, DEOd, 12); tube(x, SEGS[6].slice(1), OXY, OXYd, 12); tube(x, [[480, 108], [480, 152]], OXY, OXYd, 12);
      for (let i = 1; i < SEGS[3].length; i++) line(x, [SEGS[3][i - 1], SEGS[3][i]], i < 4 ? '#a78bfa' : '#f472b6', 5);
      for (let i = 1; i < SEGS[7].length; i++) line(x, [SEGS[7][i - 1], SEGS[7][i]], i < 3 ? '#f472b6' : '#a78bfa', 5);
      CH.forEach(([n, X, Y, W, H, f], i) => { rr(x, X, Y, W, H, 14, f, MUSd, i === 3 ? 6 : 3); txt(x, n, X + W / 2, Y + (i < 2 ? 22 : H - 12), { size: 13, w: 800, align: 'center', col: i % 2 ? OXYd : DEOd }); });
      rr(x, 391, 240, 18, 95, 4, MUS, MUSd, 1.5);
      tube(x, [[372, 252], [400, 232], [400, 108]], DEO, DEOd, 12); tube(x, [[548, 290], [600, 290]], OXY, OXYd, 12);
      valve(x, 270, 330, 234, k === 1 ? 1 : 0, 1); valve(x, 460, 520, 234, k === 5 ? 1 : 0, 1); valve(x, 390, 410, 214, k === 2 ? 1 : 0, -1); valve(x, 278, 302, 576, k === 6 ? 1 : 0, 1, true);
      for (let i = 0; i < 44; i++) { const [s, f] = at(t / 18 + i / 44), p = along(SEGS[s], f); dot(x, p[0], p[1], 4.5, colAt(s, f)); }
      const me = along(SEGS[k], ease(u)); dot(x, me[0], me[1], 9, colAt(k, ease(u)), 'rgba(250,204,21,.6)');
      txt(x, 'venae cavae', 120, 300, { size: 12.5, w: 700, align: 'right', col: DEOd }); txt(x, 'pulmonary artery', 392, 134, { size: 12.5, w: 700, align: 'right', col: DEOd });
      txt(x, 'pulmonary veins', 490, 134, { size: 12.5, w: 700, col: OXYd }); txt(x, 'aorta', 682, 352, { size: 12.5, w: 700, col: OXYd });
      tag(x, 'Pulmonary circuit', 566, 70, '#9d174d'); tag(x, 'Systemic circuit', 794, 236, '#854d0e', 'right');
      txt(x, 'Step ' + (k + 1) + ' of 8', 30, 40, { size: 14, w: 700, col: C.muted }); wrap(x, ST[k].h, 30, 66, 190, 24, { size: 20, w: 800 });
      caption(x, ['Oxygen-poor blood returns to the right atrium', 'Through the tricuspid valve', 'Up the pulmonary artery to the lungs', 'Carbon dioxide out, oxygen in', 'Back to the left atrium', 'Through the mitral valve', 'Out through the aorta to the body', 'Oxygen out, carbon dioxide in'][k]);
    },
    body: learn(['Describe the route blood takes through the heart, lungs and body', 'Explain the difference between the pulmonary and systemic circuits'])
      + '<p class="big">Blood passes through the heart <strong>twice</strong> on every lap of the body. Once through the right side on its way to the lungs, and once through the left side on its way to the body. This is a <strong>double circulation</strong>.</p>'
      + NOW
      + box('look', 'Try it', '<p>Play it through once and follow the highlighted cell. Then switch to <strong>One stage at a time</strong> and get the room to call out the next chamber, valve or vessel before you click.</p>')
      + box('short', 'Say it as a chant', '<p>Body &rarr; venae cavae &rarr; right atrium &rarr; tricuspid &rarr; right ventricle &rarr; pulmonary valve &rarr; pulmonary artery &rarr; lungs &rarr; pulmonary veins &rarr; left atrium &rarr; mitral &rarr; left ventricle &rarr; aortic valve &rarr; aorta &rarr; body.</p>')
      + keypts(['The <strong>pulmonary circuit</strong> takes blood from the right ventricle to the lungs and back to the left atrium.', 'The <strong>systemic circuit</strong> takes blood from the left ventricle to the body and back to the right atrium.', 'Blood picks up oxygen in the lungs and gives it up in the body.', 'Both sides pump the same volume each beat, so the two circuits stay in step.'])
      + askRoom('A drop of blood leaves the left ventricle. Name the chambers it passes through before it is back in the left ventricle.', 'Right atrium, right ventricle, left atrium, then left ventricle. On the way it goes through the body capillaries (after the aorta) and the lung capillaries (after the pulmonary artery).')
      + oops('Thinking blood goes round the right side, then the left side, one after the other in time. Both atria contract together and both ventricles contract together. Each beat pushes blood into both circuits at once.')
      + stuck('<p><strong>Why two circuits?</strong> Lung capillaries are delicate, so they need a low pressure, while the body needs a high pressure to push blood a long way. Two pumps let each circuit have the pressure it needs.</p><p><strong>Before birth.</strong> A baby in the womb gets oxygen from the placenta, so most blood bypasses the lungs through two short cuts. They close soon after birth.</p>')
      + chips(['Double circulation', 'Pulmonary circuit', 'Systemic circuit', 'Gas exchange', 'Capillaries'])
      + say('<p>Oxygen-poor blood returns from the body to the right atrium, passes through the tricuspid valve to the right ventricle and is pumped to the lungs. It picks up oxygen and returns to the left atrium, passes through the mitral valve to the left ventricle and is pumped out through the aorta to the body.</p>'),
    q: { q: 'Which vessel carries blood from the lungs to the heart?', o: ['Pulmonary veins', 'Pulmonary artery', 'Vena cava'], a: 0, why: 'Veins carry blood towards the heart. The pulmonary veins bring oxygen-rich blood from the lungs to the left atrium.' }
  };
})();

// ---------- 4. blood vessels ----------
const S4 = (() => {
  const V = {
    art: { n: 'Artery', r: 40, m: 24, e: 12, x0: 0, x1: 0.24, rows: [['Job', 'Carry blood away from the heart at high pressure'], ['Wall', 'Thick, with elastic tissue and smooth muscle. It stretches with each beat, then recoils'], ['Pressure', 'High and pulsing, about 120/80 mmHg in the aorta at rest'], ['In sport', 'The pulse you feel at the wrist or neck is an artery stretching with each beat']] },
    arl: { n: 'Arteriole', r: 16, m: 20, e: 6, x0: 0.24, x1: 0.42, rows: [['Job', 'Control how much blood each tissue gets, and set the resistance to flow'], ['Wall', 'A thick layer of smooth muscle for its size, so it can narrow (vasoconstrict) or widen (vasodilate)'], ['Pressure', 'Falls most steeply here, because these vessels resist flow the most'], ['In sport', 'In exercise, arterioles in working muscle widen and those in the gut and kidneys narrow']] },
    cap: { n: 'Capillary', r: 22, m: 0, e: 0, x0: 0.42, x1: 0.58, rows: [['Job', 'Exchange. Oxygen, glucose and heat leave the blood, and carbon dioxide and waste enter'], ['Wall', 'One cell thick, so the distance for diffusion is tiny. Red cells pass in single file'], ['Pressure', 'Low, about 35 mmHg falling to about 15 mmHg'], ['In sport', 'Blood moves slowest here, giving time for exchange. Endurance training adds capillaries around each muscle fibre']] },
    vnl: { n: 'Venule', r: 22, m: 4, e: 5, x0: 0.58, x1: 0.72, rows: [['Job', 'Collect blood from the capillaries and join up to form veins'], ['Wall', 'Thin, with very little muscle'], ['Pressure', 'Low, about 15 to 10 mmHg'], ['In sport', 'White blood cells leave the blood here to reach damaged or infected tissue']] },
    vein: { n: 'Vein', r: 54, m: 7, e: 10, x0: 0.72, x1: 1, rows: [['Job', 'Return blood to the heart at low pressure, and act as a store of blood'], ['Wall', 'Thin, with a wide lumen. Veins in the limbs have one-way valves'], ['Pressure', 'Low, under about 10 mmHg'], ['In sport', 'At rest the veins hold about two thirds of the blood. In exercise they narrow a little and push more back to the heart']] }
  };
  const PM = spl([[0, 100], [0.24, 95], [0.33, 68], [0.42, 35], [0.58, 15], [0.72, 10], [0.86, 6], [1, 2]]), AMP = (u) => (u < 0.24 ? 20 : u < 0.42 ? 20 * (1 - (u - 0.24) / 0.18) : 0);
  const VEL = spl([[0, 0.92], [0.24, 0.62], [0.42, 0.14], [0.5, 0.04], [0.58, 0.12], [0.72, 0.36], [1, 0.62]]);
  let k = 'art', rad = 100;
  return {
    title: 'Blood vessels',
    controls: () => '<span class="lbl">Look at:</span>' + pickBtns('vs', Object.entries(V).map(([q, v]) => [q, v.n]), k) + (k === 'arl' ? '<label class="lbl" for="rad">Width</label><input type="range" id="rad" min="50" max="125" step="1" value="' + rad + '"><output id="rado">' + rad + '%</output>' : ''),
    bind(el) { bindPick(el, 'vs', (v) => { k = v; refreshCtrls(); }); const r = el.querySelector('#rad'); if (r) r.oninput = (e) => { rad = +e.target.value; el.querySelector('#rado').textContent = rad + '%'; }; },
    draw(x, t) {
      const v = V[k], CX = 148, CY = 148, sq = k === 'vein' ? 0.62 : 1, r = v.r * (k === 'arl' ? rad / 100 : 1) * (k === 'art' ? 1 + 0.05 * Math.max(0, Math.sin(t * 7)) : 1);
      const ring = (R, f) => { x.beginPath(); x.ellipse(CX, CY, R, R * sq, 0, 0, 7); x.fillStyle = f; x.fill(); };
      const R3 = r + 4 + v.m + v.e;
      if (v.e) ring(R3, '#fde68a'); if (v.m) ring(r + 4 + v.m, '#fca5a5');
      if (v.m) for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, R0 = r + 6, R1 = r + 2 + v.m; line(x, [[CX + R0 * Math.cos(a), CY + R0 * Math.sin(a) * sq], [CX + R1 * Math.cos(a + 0.08), CY + R1 * Math.sin(a + 0.08) * sq]], 'rgba(185,28,28,.35)', 2); }
      if (k === 'art') { x.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2, R = r + 4 + v.m * 0.55 + 2.5 * Math.sin(a * 22); i ? x.lineTo(CX + R * Math.cos(a), CY + R * Math.sin(a)) : x.moveTo(CX + R * Math.cos(a), CY + R * Math.sin(a)); } x.strokeStyle = '#facc15'; x.lineWidth = 2; x.stroke(); }
      ring(r + (k === 'cap' ? 7 : 4), '#fecdd3'); ring(r, k === 'vein' || k === 'vnl' ? '#dbeafe' : k === 'cap' ? '#ede9fe' : '#fee2e2');
      x.save(); x.beginPath(); x.ellipse(CX, CY, r, r * sq, 0, 0, 7); x.clip();
      const n = k === 'cap' ? 1 : Math.max(2, Math.round(r / 7)); for (let i = 0; i < n; i++) { const a = i * 2.4 + t * 0.4, d = k === 'cap' ? 0 : r * 0.55 * ((i * 37) % 10) / 10; x.beginPath(); x.ellipse(CX + d * Math.cos(a), CY + d * Math.sin(a) * sq, k === 'cap' ? 17 : 7, k === 'cap' ? 17 : 7, 0, 0, 7); x.fillStyle = k === 'vein' || k === 'vnl' ? '#b91c1c' : '#ef4444'; x.fill(); x.beginPath(); x.ellipse(CX + d * Math.cos(a), CY + d * Math.sin(a) * sq, k === 'cap' ? 8 : 3, k === 'cap' ? 8 : 3, 0, 0, 7); x.fillStyle = 'rgba(0,0,0,.18)'; x.fill(); }
      x.restore();
      if (k === 'vein') { [-1, 1].forEach((d) => { x.beginPath(); x.moveTo(CX + d * r * 0.95, CY - 6); x.quadraticCurveTo(CX + d * r * 0.4, CY + 18, CX, CY + 4); x.strokeStyle = '#1e3a8a'; x.lineWidth = 3; x.stroke(); }); txt(x, 'valve', CX, CY + 30, { size: 12, w: 700, align: 'center', col: '#1e3a8a' }); }
      txt(x, v.n, CX, 24, { size: 20, w: 800, align: 'center' }); txt(x, 'cross-section, not to scale', CX, 270, { size: 11.5, align: 'center', col: C.muted });
      const LG = [['#fecdd3', 'endothelium', true], ['#fca5a5', 'smooth muscle', !!v.m], ['#fde68a', 'outer layer', !!v.e]].filter((q) => q[2]);
      let lx = 14; LG.forEach(([c, l]) => { rr(x, lx, 234, 12, 12, 3, c, '#94a3b8', 1); txt(x, l, lx + 16, 245, { size: 11.5, col: C.muted }); font(x, { size: 11.5 }); lx += x.measureText(l).width + 28; });
      const PX = 300, PW = 488; rr(x, PX, 12, PW, 262, 14, '#fff', '#cbd5e1', 1.5);
      let y = 40; v.rows.forEach(([a, b]) => { txt(x, a, PX + 16, y, { size: 13.5, w: 800, col: a === 'In sport' ? '#b45309' : '#9f1239' }); y += 20 * wrap(x, b, PX + 96, y, PW - 112, 20, { size: 14 }) + 14; });
      if (k === 'arl') { const fl = Math.pow(rad / 100, 4) * 100; rr(x, PX + 16, 222, PW - 32, 40, 10, '#f0fdf4', '#86efac', 1.2); txt(x, 'Width ' + rad + '% gives a flow of about ' + Math.round(fl) + '% of normal', PX + 30, 247, { size: 15, w: 800, col: '#166534' }); }
      // pressure along the circulation
      const GX = 62, GW = 716, GY = 300, GH = 120, Y = (p) => GY + GH - GH * p / 125, X = (u) => GX + GW * u;
      x.fillStyle = 'rgba(250,204,21,.22)'; x.fillRect(X(v.x0), GY - 4, X(v.x1) - X(v.x0), GH + 4);
      axes(x, GX, GY, GW, GH, '', 'mmHg'); [0, 40, 80, 120].forEach((p) => txt(x, p, GX - 6, Y(p) + 4, { size: 11, align: 'right', col: C.muted }));
      const pts = []; for (let i = 0; i <= 400; i++) { const u = i / 400; pts.push([X(u), Y(PM(u) + AMP(u) * Math.sin(u * 120))]); } line(x, pts, '#9f1239', 3);
      const vp = []; for (let i = 0; i <= 100; i++) { const u = i / 100; vp.push([X(u), GY + GH - GH * VEL(u)]); } line(x, vp, '#0d9488', 2.5, [6, 5]);
      txt(x, 'blood pressure', X(0.05), Y(126), { size: 12, w: 800, col: '#9f1239' }); txt(x, 'speed of blood (relative)', X(0.83), GY + GH - GH * 0.7, { size: 12, w: 800, col: '#0f766e', align: 'center' });
      Object.values(V).forEach((q) => txt(x, ({ Artery: 'arteries', Capillary: 'capillaries' }[q.n] || q.n.toLowerCase() + 's'), X((q.x0 + q.x1) / 2), GY + GH + 17, { size: 12.5, w: q === v ? 800 : 500, align: 'center', col: q === v ? C.ink : C.muted }));
      caption(x, k === 'art' ? 'Thick, elastic walls take the full force of each beat' : k === 'arl' ? 'Small changes in width make big changes in flow' : k === 'cap' ? 'One cell thick, so exchange is quick' : k === 'vnl' ? 'Capillaries drain into venules' : 'Thin walls, a wide lumen and valves');
    },
    body: learn(['Describe the structure and function of arteries, arterioles, capillaries, venules and veins', 'Explain how the structure of each vessel suits its job'])
      + '<p class="big">Blood leaves the heart in <strong>arteries</strong>, is shared out by <strong>arterioles</strong>, does its work in <strong>capillaries</strong>, and comes back in <strong>venules</strong> and <strong>veins</strong>. Each vessel is built for its job.</p>'
      + box('look', 'Try it', '<p>Click through the five vessels from left to right and compare the walls. On the graph, find where the pressure falls most and where blood moves slowest. Then pick <strong>Arteriole</strong> and drag the width slider.</p>')
      + '<table class="sum txt"><tr><th></th><th>Arteries</th><th>Capillaries</th><th>Veins</th></tr><tr><td>Carry blood</td><td>Away from the heart</td><td>Through the tissues</td><td>Back to the heart</td></tr><tr><td>Wall</td><td>Thick, elastic and muscular</td><td>One cell thick</td><td>Thin, with little muscle</td></tr><tr><td>Lumen</td><td>Narrow for their size</td><td>Just wide enough for one red cell</td><td>Wide</td></tr><tr><td>Pressure</td><td>High and pulsing</td><td>Low</td><td>Very low</td></tr><tr><td>Valves</td><td>No</td><td>No</td><td>Yes, in the limbs</td></tr></table>'
      + keypts(['Arteries have thick, elastic walls to cope with high pressure. They stretch with each beat and recoil, which keeps blood moving between beats.', '<strong>Arterioles</strong> are the taps. Their smooth muscle widens or narrows them to direct blood where it is needed.', '<strong>Capillaries</strong> are where exchange happens. Their walls are one cell thick and blood moves slowly through them.', '<strong>Veins</strong> have thin walls, a wide lumen and one-way valves. They hold most of the blood at rest.'])
      + askRoom('Pressure falls most in the arterioles. Why is that useful for the capillaries downstream?', 'Capillary walls are one cell thick and would be damaged by full arterial pressure. The arterioles take most of the pressure out, so blood reaches the capillaries gently and slowly, which also gives more time for exchange.')
      + oops('Thinking blood moves fastest in the capillaries because they are so narrow. Each capillary is tiny, but there are billions of them. Their total cross-sectional area is huge, so blood moves slowest there.')
      + stuck('<p><strong>Why width matters so much.</strong> In a simple tube, flow changes with the radius to the fourth power. Narrow a vessel to 80% of its width and flow falls to about 41% (0.8 &times; 0.8 &times; 0.8 &times; 0.8). This is why arterioles control blood flow so well.</p><p><strong>Three layers.</strong> Arteries and veins have an inner lining (<strong>tunica intima</strong>, the endothelium), a middle layer of smooth muscle and elastic tissue (<strong>tunica media</strong>) and a tough outer layer (<strong>tunica externa</strong>). Capillaries only have the endothelium.</p>')
      + chips(['Artery', 'Arteriole', 'Capillary', 'Venule', 'Vein', 'Vasoconstriction', 'Vasodilation', 'Lumen'])
      + say('<p>Arteries carry blood away from the heart at high pressure, so they have thick, elastic, muscular walls. Arterioles narrow or widen to control where blood goes. Capillaries are one cell thick so exchange is fast. Veins carry blood back at low pressure, so they have thin walls, a wide lumen and valves.</p>'),
    q: { q: 'Why are capillary walls only one cell thick?', o: ['So oxygen and nutrients can diffuse across quickly', 'To cope with high blood pressure', 'To stop blood flowing backwards'], a: 0, why: 'A thin wall gives a very short diffusion distance, so oxygen, glucose and carbon dioxide can cross quickly.' }
  };
})();

// ---------- 5. venous return ----------
const S5 = (() => {
  const N = 16, Y0 = 432, Y1 = 92, VX = 190, VALV = [396, 322, 246, 172];
  let walk = false, breath = false, valves = true, pool = 0, ys = [], clk = 0, c = 0, inh = 0, vNow = 0;
  const vr = () => clamp(0.62 - 0.32 * pool + (walk && valves ? 0.3 : walk ? 0.05 : 0) + (breath ? 0.08 : 0), 0.2, 1);
  const vw = (y) => 22 - (y > 262 && y < 408 ? 9 * c : 0) + pool * 20 * clamp((y - 200) / 230);
  return {
    title: 'Getting blood back to the heart',
    controls: () => pickBtns('wk', [['0', 'Stand still'], ['1', 'Walk']], walk ? '1' : '0') + '<button type="button" class="btn ghost act' + (breath ? ' on' : '') + '" id="br">Deep breathing</button><button type="button" class="btn ghost warn' + (valves ? '' : ' on') + '" id="vv">' + (valves ? 'Break the valves' : 'Mend the valves') + '</button>',
    bind(el) { bindPick(el, 'wk', (v) => { walk = v === '1'; }); el.querySelector('#br').onclick = () => { breath = !breath; refreshCtrls(); }; el.querySelector('#vv').onclick = () => { valves = !valves; refreshCtrls(); }; },
    reset() { pool = 0; clk = 0; ys = Array.from({ length: N }, (_, i) => lerp(Y0, Y1, i / N)); },
    tick(dt) {
      clk += dt; c = walk ? Math.max(0, Math.sin(clk * Math.PI * 2 * 0.9)) : 0; inh = breath ? Math.max(0, Math.sin(clk * Math.PI * 2 * 0.22)) : 0;
      let v = 14 * (1 - pool * 0.6) + 34 * inh + (walk ? (c > 0.05 ? 170 * c : valves ? 0 : -120) : 0); if (valves) v = Math.max(v, 0); vNow = v;
      ys = ys.map((y) => { let n = y - v * dt; if (n < Y1) n += Y0 - Y1; if (n > Y0) n = Y0 - 2; return n; });
      const target = walk ? (valves ? 0 : 0.75) : 1; pool += (target - pool) * dt * (walk && valves ? 0.45 : 0.07);
    },
    note() { return '<h3>What is happening now</h3><p>' + (!valves && walk ? 'Each squeeze pushes blood up, but with no valves it falls straight back. Blood stays pooled in the legs, which is what happens in <strong>varicose veins</strong>.' : walk ? 'Each step squeezes the vein. The valve above opens and the valve below shuts, so blood can only go up. This is the <strong>muscle pump</strong>.' : pool > 0.75 ? 'Standing still, blood is <strong>pooling</strong> in the legs. Less returns to the heart, so it fills less and stroke volume falls. Some people feel faint.' : 'Standing still. Blood creeps up slowly against gravity, and a little more pools in the legs each minute.') + (breath ? ' Deep breathing adds the <strong>respiratory pump</strong>: each breath in lowers the pressure in the chest and draws blood towards the heart.' : '') + '</p>'; },
    draw(x, t) {
      const leg = new Path2D('M118,70 L262,70 Q258,170 246,250 Q268,330 236,410 L230,436 Q300,444 306,462 L160,462 Q152,440 156,410 Q114,330 136,250 Q122,170 118,70 Z');
      x.fillStyle = '#fde7d6'; x.fill(leg); x.strokeStyle = '#d6a77a'; x.lineWidth = 2; x.stroke(leg);
      const mus = (Y, rx, ry) => [-1, 1].forEach((d) => { x.beginPath(); x.ellipse(VX + d * (rx + 12 - 12 * c), Y, rx, ry, 0, 0, 7); x.fillStyle = walk ? hexA('#ef4444', 0.35 + 0.4 * c) : '#fecaca'; x.fill(); x.strokeStyle = '#dc2626'; x.lineWidth = 1.5; x.stroke(); });
      mus(336, 30, 64); mus(166, 30, 58);
      const L = [], R = []; for (let y = Y1; y <= Y0; y += 4) { const w = vw(y); L.push([VX - w / 2, y]); R.push([VX + w / 2, y]); }
      x.beginPath(); L.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); R.reverse().forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); x.fillStyle = hexA('#1d4ed8', 0.55 + 0.35 * pool); x.fill(); x.strokeStyle = DEOd; x.lineWidth = 2; x.stroke();
      VALV.forEach((y) => { const w = vw(y); if (valves) valve(x, VX - w / 2, VX + w / 2, y, vNow > 6 ? 1 : 0, -1); else [-1, 1].forEach((d) => line(x, [[VX + d * w / 2, y], [VX + d * w / 4, y + 12]], '#b91c1c', 3)); });
      ys.forEach((y, i) => dot(x, VX + 4 * Math.sin(i * 2.1), y, 4.5, '#93c5fd'));
      heartIcon(x, VX, 44, 0.75, Math.pow(Math.max(0, Math.sin(t * 7)), 3)); arrow(x, [VX, 92], [VX, 72], DEOd, 3);
      txt(x, 'calf muscle', 262, 336, { size: 12.5, w: 700, col: '#b91c1c' }); txt(x, 'thigh muscle', 262, 166, { size: 12.5, w: 700, col: '#b91c1c' }); txt(x, 'vein', VX - 30, 214, { size: 12.5, w: 700, align: 'right', col: DEOd });
      line(x, [[VX - 12, VALV[1]], [108, VALV[1] - 26]], '#64748b', 1); txt(x, valves ? 'one-way' : 'broken', 104, VALV[1] - 34, { size: 12.5, w: 700, align: 'right', col: valves ? C.ink : C.bad }); txt(x, 'valve', 104, VALV[1] - 19, { size: 12.5, w: 700, align: 'right', col: valves ? C.ink : C.bad });
      // chest and the respiratory pump
      rr(x, 340, 16, 210, 196, 14, breath ? '#fdf2f8' : '#f8fafc', breath ? '#be185d' : '#cbd5e1', 1.6); txt(x, 'Respiratory pump', 445, 40, { size: 14, w: 800, align: 'center', col: breath ? '#9d174d' : C.muted });
      x.globalAlpha = breath ? 1 : 0.45; lungsIcon(x, 445, 100, 1.2, inh); const dy = 160 + 16 * inh; x.beginPath(); x.moveTo(370, dy); x.quadraticCurveTo(445, dy - 34, 520, dy); x.strokeStyle = '#9d174d'; x.lineWidth = 4; x.stroke(); txt(x, 'diaphragm', 445, dy + 18, { size: 12, align: 'center', col: '#9d174d' }); x.globalAlpha = 1;
      wrap(x, breath ? (inh > 0.2 ? 'Breathing in lowers the pressure in the chest' : 'Breathing out') : 'Turn on deep breathing', 352, 202, 190, 16, { size: 12, w: 600, col: C.muted });
      // filling and stroke volume
      const r = vr(), EDV = Math.round(80 + 60 * r), SV = Math.round(EDV * 0.6);
      const bars = [['Venous return', r, Math.round(r * 100) + '%'], ['Filling (EDV)', (EDV - 60) / 100, EDV + ' mL'], ['Stroke volume', (SV - 30) / 70, SV + ' mL']];
      rr(x, 566, 16, 224, 196, 14, '#fff', '#cbd5e1', 1.6); bars.forEach(([n, q, l], i) => { const Y = 44 + i * 58; txt(x, n, 580, Y, { size: 13.5, w: 800 }); rr(x, 580, Y + 10, 196, 16, 8, '#e2e8f0'); rr(x, 580, Y + 10, Math.max(16, 196 * clamp(q)), 16, 8, i ? '#9f1239' : DEO); txt(x, l, 776, Y, { size: 13.5, w: 800, align: 'right' }); });
      // the three helpers
      rr(x, 340, 228, 450, 150, 14, '#f8fafc', '#cbd5e1', 1.2); txt(x, 'What gets blood back to the heart?', 356, 252, { size: 14, w: 800 });
      [['Muscle pump', 'Muscles squeeze the veins and the valves stop backflow', walk && valves], ['Respiratory pump', 'Breathing in lowers chest pressure and draws blood in', breath], ['Venoconstriction', 'Sympathetic nerves narrow the veins a little', walk]].forEach(([n, d, on], i) => { const Y = 278 + i * 33; dot(x, 362, Y - 5, 7, on ? C.good : '#cbd5e1'); txt(x, n, 376, Y, { size: 13, w: 800, col: on ? C.good : C.muted }); txt(x, d, 376, Y + 15, { size: 11.8, col: C.muted }); });
      if (pool > 0.75 && !walk) { rr(x, 340, 386, 450, 58, 12, '#fef2f2', '#dc2626', 2); wrap(x, 'Blood is pooling in the legs. Standing still for a long time, or stopping suddenly after hard exercise, can make you feel faint.', 356, 408, 420, 18, { size: 13.5, w: 700, col: '#991b1b' }); }
      caption(x, !valves && walk ? 'Without valves, blood falls back after every squeeze' : walk ? 'Squeeze, valve opens, blood moves up' : pool > 0.75 ? 'Blood pools, filling falls, stroke volume falls' : 'Standing still, blood returns slowly');
    },
    body: learn(['Describe how the muscle pump, the respiratory pump and venoconstriction return blood to the heart', 'Explain how venous return affects stroke volume', 'Explain why an active cool-down helps after hard exercise'])
      + '<p class="big">By the time blood reaches the veins, most of the pressure from the heart has gone. Blood in your feet still has to climb more than a metre to get back. The veins need help.</p>'
      + NOW
      + box('look', 'Try it', '<ol class="steps"><li>Stand still for a while and watch the filling and stroke volume bars.</li><li>Press <strong>Walk</strong>. What do the valves do with each squeeze?</li><li>Turn on <strong>Deep breathing</strong>.</li><li>Break the valves and walk again. Why does walking no longer help?</li></ol>')
      + keypts(['<strong>Venous return</strong> is the flow of blood back to the heart.', 'The <strong>muscle pump</strong>: contracting muscles squeeze the veins, and one-way <strong>valves</strong> stop the blood falling back.', 'The <strong>respiratory pump</strong>: breathing in lowers the pressure in the chest, which draws blood towards the heart.', '<strong>Venoconstriction</strong>: sympathetic nerves narrow the veins a little, pushing stored blood back into circulation.', 'More venous return means the heart fills more, and a fuller heart pumps more blood each beat (step 9).'])
      + askRoom('A sprinter finishes a 400 m and stands still with hands on knees. A minute later they feel dizzy. Explain why, and what they should do instead.', 'The leg muscles stop pumping, but the arterioles in the legs are still wide open, so blood pools in the leg veins. Venous return, stroke volume and blood pressure fall, so less blood reaches the brain. An active cool-down, such as walking or easy jogging, keeps the muscle pump going.')
      + oops('Thinking the heart sucks blood back in. Venous return is driven mainly by the pressure left over from the heart, helped by the muscle pump, the respiratory pump and venoconstriction.')
      + stuck('<p><strong>Varicose veins.</strong> When valves in the leg veins stop closing properly, blood pools and the veins stretch and bulge. Standing for long periods makes it worse.</p><p><strong>Soldiers on parade.</strong> People who stand still for a long time, especially in the heat, sometimes faint for the same reason. Gently tensing the calf muscles helps keep blood moving.</p><p><strong>Compression garments</strong> squeeze the legs from outside. They may help venous return, although the evidence for better performance is mixed.</p>')
      + chips(['Venous return', 'Muscle pump', 'Respiratory pump', 'Venoconstriction', 'Valves', 'Blood pooling', 'Cool-down'])
      + say('<p>Venous return is blood flowing back to the heart. Contracting muscles squeeze the veins and valves stop backflow. Breathing in lowers chest pressure and draws blood in, and sympathetic nerves narrow the veins. More venous return fills the heart more, so stroke volume rises. Stopping suddenly after hard exercise lets blood pool, which can cause dizziness.</p>'),
    q: { q: 'Why do veins in the legs have valves?', o: ['To stop blood flowing back down', 'To speed the blood up', 'To raise blood pressure'], a: 0, why: 'Pressure in the veins is low, so without valves blood would fall back down the legs between muscle contractions.' }
  };
})();

// ---------- 6. the heart's electrics ----------
const S6 = (() => {
  const TS = [0, 1.6, 3.6, 5.6, 7.2, 9.2, 12], ET = [0, 0.02, 0.11, 0.16, 0.175, 0.235, 0.5];
  const P = [
    { e: TS[1], h: 'The SA node fires', b: 'The <strong>sinoatrial (SA) node</strong> in the wall of the right atrium fires by itself. It is the heart&rsquo;s own <strong>pacemaker</strong>.', tp: 'No nerve is needed to start a beat. Nerves only speed it up or slow it down (step 8).' },
    { e: TS[2], h: 'The atria depolarise', b: 'The impulse spreads across both atria like a ripple. This makes the <strong>P wave</strong> on the ECG.', tq: 'Where does the impulse go next?' },
    { e: TS[3], h: 'The AV node delay', b: 'The <strong>atrioventricular (AV) node</strong> holds the impulse back for about a tenth of a second. Meanwhile the atria contract and finish filling the ventricles. On the ECG this is the flat line after the P wave.', tp: 'Without the delay, the atria and ventricles would contract at the same time.' },
    { e: TS[4], h: 'Down the septum', b: 'The impulse races down the <strong>bundle of His</strong> and the left and right <strong>bundle branches</strong> in the septum. The <strong>QRS complex</strong> begins.' },
    { e: TS[5], h: 'Purkinje fibres', b: '<strong>Purkinje fibres</strong> spread the impulse through the ventricle walls, from the apex upwards. The ventricles depolarise (<strong>QRS</strong>) and then contract, squeezing blood up and out. This is <strong>systole</strong>.', tq: 'Why is it useful that the ventricles contract from the bottom up?' },
    { e: TS[6], h: 'Recovery', b: 'The ventricles repolarise, which makes the <strong>T wave</strong>. Then they relax and fill again. This is <strong>diastole</strong>.', tp: 'The waves are electrical. Contraction follows each wave. It is not the wave itself.' }
  ];
  const ph = phased(() => P);
  const ecgT = (pt) => { for (let i = 1; i < TS.length; i++) if (pt <= TS[i]) return lerp(ET[i - 1], ET[i], (pt - TS[i - 1]) / (TS[i] - TS[i - 1])); return 0.5; };
  const g = (t, c, w) => Math.exp(-((t - c) * (t - c)) / (2 * w * w));
  const tT = (RR) => 0.19 + 0.21 * Math.sqrt(RR);
  const beatV = (tau, RR) => 0.15 * g(tau, 0.07, 0.022) - 0.1 * g(tau, 0.165, 0.007) + g(tau, 0.19, 0.009) - 0.25 * g(tau, 0.212, 0.009) + 0.3 * g(tau, tT(RR), 0.045);
  const ecg = (s, RR, st) => { const tau = (((s - st) % RR) + RR) % RR; return beatV(tau, RR) + beatV(tau + RR, RR); };
  const SA = [-112, -86], AV = [-52, -12], INTER = [SA, [-92, -52], AV], RBR = [AV, [-8, 8], [0, 26], [-3, 140]], LBR = [AV, [-8, 8], [0, 26], [4, 150]];
  const RP = [[-3, 140], [-40, 158], [-100, 130], [-140, 70], [-146, 20]], LP = [[4, 150], [50, 182], [110, 150], [146, 80], [150, 20]];
  const RH = { rest: ['Resting adult', 75], ath: ['Trained athlete at rest', 50], pre: ['Waiting for the start', 100], ex: ['Hard exercise', 150] };
  let mode = 'beat', rh = 'rest', rev = false;
  const G = { cx: 222, cy: 238, s: 0.72 };
  function drawBeat(x) {
    const k = ph.at(), te = ecgT(ph.t);
    const sqA = te > 0.06 && te < 0.16 ? Math.sin(Math.PI * (te - 0.06) / 0.1) : 0, sqV = te > 0.2 && te < 0.42 ? Math.sin(Math.PI * (te - 0.2) / 0.22) : 0;
    const avO = te < 0.18 || te > 0.45 ? 1 : 0, slO = te > 0.22 && te < 0.4 ? 1 : 0;
    heart(x, Object.assign({ sqA, sqV, vl: { tri: avO, mit: avO, pul: slO, aor: slO }, extra: (x) => {
      const aA = 1 - seg(te, 0.16, 0.3), aV = 1 - seg(te, 0.3, 0.45);
      if (te > 0 && aA > 0) { x.save(); x.clip(ATRIA); x.beginPath(); x.arc(SA[0], SA[1], 330 * seg(te, 0, 0.09), 0, 7); x.fillStyle = 'rgba(253,224,71,' + 0.38 * aA + ')'; x.fill(); x.restore(); }
      if (te > 0.175 && aV > 0) { x.save(); x.clip(VENTS); x.fillStyle = 'rgba(253,224,71,' + 0.38 * aV + ')'; x.fillRect(-170, 200 - 240 * seg(te, 0.175, 0.235), 340, 420); x.restore(); }
      [INTER, RBR, LBR, RP, LP].forEach((p) => line(x, p, 'rgba(217,119,6,.55)', 4));
      const hot = (p, u) => { line(x, p, '#d97706', 6); const q = along(p, u); dot(x, q[0], q[1], 8, '#f59e0b', 'rgba(245,158,11,.35)'); };
      if (k === 1) hot(INTER, seg(te, 0.02, 0.08)); if (k === 3) { hot(RBR, seg(te, 0.16, 0.175)); hot(LBR, seg(te, 0.16, 0.175)); } if (k === 4) { hot(RP, seg(te, 0.175, 0.235)); hot(LP, seg(te, 0.175, 0.235)); }
      dot(x, SA[0], SA[1], 9, '#f59e0b', k === 0 ? 'rgba(245,158,11,' + (0.3 + 0.3 * Math.sin(performance.now() / 90)) + ')' : null); dot(x, AV[0], AV[1], 8, '#d97706', k === 2 ? 'rgba(245,158,11,.5)' : null);
    } }, G));
    const LBL = [['SA node', SA], ['SA node to AV node', AV], ['AV node', AV], ['Bundle of His and bundle branches', [0, 80]], ['Purkinje fibres', [120, 140]], ['Ventricles relax', [60, 60]]][k], sp = toScreen(G, LBL[1]);
    tag(x, LBL[0], Math.min(Math.max(sp[0], 120), 330), sp[1] - 14, '#b45309', 'center');
    // ECG on a grid
    const GX = 440, GW = 340, GY = 60, GH = 200, X = (s) => GX + GW * s / 0.5, Y = (v) => GY + 132 - v * 112;
    x.fillStyle = '#fff7f7'; x.fillRect(GX, GY, GW, GH); for (let i = 0; i <= GW; i += 8.5) line(x, [[GX + i, GY], [GX + i, GY + GH]], (Math.round(i / 8.5) % 5 ? '#fde2e2' : '#fca5a5'), 1); for (let j = 0; j <= GH; j += 8.5) line(x, [[GX, GY + j], [GX + GW, GY + j]], (Math.round(j / 8.5) % 5 ? '#fde2e2' : '#fca5a5'), 1);
    txt(x, 'ECG, one beat (slowed right down)', GX, GY - 12, { size: 14, w: 800 });
    const full = []; for (let s = 0; s <= 0.5; s += 0.002) full.push([X(s), Y(beatV(s, 0.8))]); line(x, full, 'rgba(15,23,42,.15)', 2);
    const now = []; for (let s = 0; s <= te; s += 0.002) now.push([X(s), Y(beatV(s, 0.8))]); if (now.length > 1) line(x, now, '#0f172a', 3); dot(x, X(te), Y(beatV(te, 0.8)), 6, '#dc2626');
    [['P', 0.07, 0.15], ['Q', 0.165, -0.1], ['R', 0.19, 1], ['S', 0.212, -0.25], ['T', tT(0.8), 0.3]].forEach(([n, s, v]) => { if (te >= s) txt(x, n, X(s), Y(v) + (v < 0 ? 22 : -10), { size: 15, w: 800, align: 'center', col: '#b91c1c' }); });
    // electrical first, then mechanical
    const BY = 300; txt(x, 'What the muscle does', GX, BY - 10, { size: 14, w: 800 });
    [['Atria contract', 0.08, 0.16, '#7c3aed'], ['Ventricles contract (systole)', 0.2, 0.42, '#9f1239']].forEach(([n, a, b, col], i) => { const Y0 = BY + 26 + i * 40; txt(x, n, GX, Y0 - 6, { size: 12.5, w: 800, col }); rr(x, GX, Y0, GW, 16, 8, '#f1f5f9'); rr(x, X(a), Y0, X(b) - X(a), 16, 8, te > a ? hexA(col, te < b ? 0.85 : 0.35) : hexA(col, 0.12)); });
    line(x, [[X(te), GY], [X(te), BY + 86]], '#dc2626', 1.5, [4, 4]);
    txt(x, '0', X(0), BY + 104, { size: 11, align: 'center', col: C.muted }); txt(x, '0.25 s', X(0.25), BY + 104, { size: 11, align: 'center', col: C.muted }); txt(x, '0.5 s', X(0.5), BY + 104, { size: 11, align: 'center', col: C.muted });
    caption(x, ['The SA node fires', 'Atria depolarise: the P wave', 'The AV node delays the impulse', 'Down the septum', 'Ventricles depolarise (QRS), then contract', 'Ventricles repolarise (T wave) and relax'][k]);
  }
  function drawStrip(x, t) {
    const [nm, hr] = RH[rh], RR = 60 / hr, st = 0.4 - 0.19, GX = 30, GY = 70, GW = 740, GH = 250, X = (s) => GX + s * 125, Y = (v) => GY + 160 - v * 78, L = GW / 125;
    txt(x, nm, GX, 40, { size: 20, w: 800 }); txt(x, '1 small square = 0.04 s, 1 big square = 0.2 s', GX + GW, 40, { size: 13, align: 'right', col: C.muted });
    x.fillStyle = '#fff7f7'; x.fillRect(GX, GY, GW, GH); for (let i = 0; i <= GW; i += 5) line(x, [[GX + i, GY], [GX + i, GY + GH]], i % 25 ? '#fde2e2' : '#f87171', i % 25 ? 0.8 : 1.3); for (let j = 0; j <= GH; j += 5) line(x, [[GX, GY + j], [GX + GW, GY + j]], j % 25 ? '#fde2e2' : '#f87171', j % 25 ? 0.8 : 1.3);
    const p = []; for (let s = 0; s <= L; s += 0.003) p.push([X(s), Y(ecg(s, RR, st))]); line(x, p, '#0f172a', 2.2);
    const cur = (t * 0.9) % L; dot(x, X(cur), Y(ecg(cur, RR, st)), 6, '#dc2626', 'rgba(220,38,38,.25)');
    if (rev) {
      const a = X(0.4), b = X(0.4 + RR), yb = GY + 22; line(x, [[a, yb], [b, yb]], '#0f766e', 3); [a, b].forEach((q) => line(x, [[q, yb - 9], [q, Y(1) - 4]], '#0f766e', 2, [4, 3]));
      tag(x, Math.round(RR / 0.2 * 10) / 10 + ' big squares', (a + b) / 2, yb - 6, '#0f766e', 'center');
      rr(x, GX, 340, GW, 104, 14, '#f0fdf4', '#86efac', 1.5);
      txt(x, 'Heart rate = 300 ÷ big squares between two R waves', GX + 20, 372, { size: 16, w: 800, col: '#166534' });
      txt(x, '300 ÷ ' + Math.round(RR / 0.2 * 10) / 10 + ' = ' + hr + ' beats per minute', GX + 20, 402, { size: 22, w: 800 });
      txt(x, 'or 1500 ÷ ' + Math.round(RR / 0.04) + ' small squares = ' + hr, GX + 20, 430, { size: 14, col: C.muted });
    } else {
      rr(x, GX, 340, GW, 104, 14, '#fff7ed', '#fdba74', 1.5); txt(x, 'What is the heart rate?', GX + 20, 374, { size: 22, w: 800, col: '#9a3412' });
      wrap(x, 'Count the big squares between two R waves (the tall spikes), then divide 300 by that number. Press Reveal to check.', GX + 20, 402, GW - 40, 20, { size: 15 });
    }
    caption(x, rh === 'ath' ? 'A slow resting rate is normal in trained athletes' : rh === 'ex' ? 'The gaps between beats shrink as heart rate rises' : 'Each beat makes P, QRS and T');
  }
  return {
    title: 'The heart\'s electrics', ph,
    controls: () => pickBtns('em', [['beat', 'Follow one beat'], ['strip', 'Read a strip']], mode) + '<span class="lbl">|</span>' + (mode === 'beat' ? ph.ctrls() : pickBtns('rh', Object.entries(RH).map(([k, v]) => [k, v[0]]), rh) + '<button type="button" class="btn ghost act' + (rev ? ' on' : '') + '" id="rev">' + (rev ? 'Hide the answer' : 'Reveal') + '</button>'),
    bind(el) { bindPick(el, 'em', (v) => { mode = v; restart(); refreshCtrls(); }); if (mode === 'beat') ph.bind(el); else { bindPick(el, 'rh', (v) => { rh = v; rev = false; refreshCtrls(); }); el.querySelector('#rev').onclick = () => { rev = !rev; refreshCtrls(); }; } },
    reset() { ph.reset(); }, tick(dt) { if (mode === 'beat') ph.tick(dt); },
    note() { return mode === 'beat' ? ph.note() : '<h3>Reading a strip</h3><p>Standard ECG paper runs at 25 mm a second, so one small square is 0.04 s and one big square is 0.2 s. There are 300 big squares in a minute, so 300 divided by the big squares between two R waves gives the heart rate.</p>'; },
    draw(x, t) { if (mode === 'beat') drawBeat(x); else drawStrip(x, t); },
    body: learn(['Describe the route of the impulse through the conduction system', 'Explain why the AV node delay matters', 'Identify the P wave, QRS complex and T wave on an ECG and calculate heart rate from a strip'])
      + '<p class="big">Heart muscle starts its own beat. A small patch of special cells, the <strong>SA node</strong>, fires about 100 times a minute if nothing slows it down. The impulse then follows a set route so that the heart squeezes in the right order.</p>'
      + NOW
      + box('look', 'Try it', '<p>Use <strong>One stage at a time</strong> and say what each stage does before you click on. Watch the bars under the ECG: the electrical wave always comes first. Then switch to <strong>Read a strip</strong> and work out each heart rate before you reveal it.</p>')
      + '<table class="sum txt"><tr><th>ECG</th><th>What it shows</th></tr><tr><td>P wave</td><td>The atria depolarise</td></tr><tr><td>PR interval</td><td>Mostly the AV node delay</td></tr><tr><td>QRS complex</td><td>The ventricles depolarise (atrial repolarisation is hidden inside it)</td></tr><tr><td>T wave</td><td>The ventricles repolarise</td></tr></table>'
      + keypts(['The route is <strong>SA node &rarr; atria &rarr; AV node &rarr; bundle of His &rarr; bundle branches &rarr; Purkinje fibres</strong>.', 'The <strong>AV node delay</strong>, about 0.1 s, lets the atria finish emptying before the ventricles contract.', 'Purkinje fibres conduct very fast, so the ventricles contract together, from the apex upwards.', 'An <strong>ECG</strong> records the electrical activity. Contraction follows each wave.', 'Heart rate = 300 &divide; big squares between two R waves.'])
      + askRoom('A trained cyclist has a resting heart rate of 45 beats per minute. How many big squares would you expect between R waves?', '300 &divide; 45 is about 6.7 big squares. A slow resting rate like this is common and healthy in trained endurance athletes. It is called training bradycardia.')
      + oops('Thinking the QRS complex <em>is</em> the ventricles contracting. It is the electrical signal. The muscle contracts a moment later, which is why the bars under the ECG start after the waves.')
      + stuck('<p><strong>Why the SA node leads.</strong> The SA node, AV node and Purkinje fibres can all fire by themselves, but the SA node is the fastest, so it sets the pace. If it fails, the AV node can take over at about 40 to 60 beats per minute.</p><p><strong>Athletes&rsquo; ECGs.</strong> Training can cause harmless changes such as a slow rate and larger QRS waves. Screening in sport uses guidance written for athletes, so that these normal changes are not mistaken for disease.</p>')
      + chips(['SA node', 'AV node', 'Bundle of His', 'Purkinje fibres', 'Depolarisation', 'P wave', 'QRS complex', 'T wave'])
      + say('<p>The SA node fires and the impulse spreads across the atria, which makes the P wave. The AV node delays it so the atria can finish emptying. It then passes down the bundle of His and bundle branches to the Purkinje fibres, and the ventricles depolarise (QRS) and contract from the apex up. The T wave is the ventricles repolarising.</p>'),
    q: { q: 'On an ECG, two R waves are 4 big squares apart. What is the heart rate?', o: ['75 beats per minute', '40 beats per minute', '120 beats per minute'], a: 0, why: '300 &divide; 4 = 75 beats per minute.' }
  };
})();

// ---------- 7. the cardiac cycle ----------
const S7 = (() => {
  const SC = 12.5, B = [0, 0.1, 0.15, 0.4, 0.47, 0.8];
  const P = [
    { e: B[1] * SC, h: 'Atrial systole', b: 'The atria contract and push the last of the blood into the ventricles, a small top up at rest. The <strong>AV valves are open</strong> and the semilunar valves are shut.' },
    { e: B[2] * SC, h: 'Isovolumetric contraction', b: 'The ventricles start to contract. Their pressure rises above the atria, so the <strong>AV valves slam shut</strong>. This is the first heart sound, <strong>lub</strong>. All four valves are shut, so the volume cannot change yet.', tp: 'Iso means same and volumetric means volume.' },
    { e: B[3] * SC, h: 'Ejection', b: 'Ventricular pressure rises above the pressure in the aorta (about 80 mmHg), so the <strong>aortic and pulmonary valves open</strong> and blood is pushed out. Volume falls from about 120 to 50 mL.', tq: 'How much blood left the ventricle in this beat?' },
    { e: B[4] * SC, h: 'Isovolumetric relaxation', b: 'The ventricles relax and their pressure falls below the aorta, so the <strong>semilunar valves shut</strong>. This is the second heart sound, <strong>dub</strong>. All four valves are shut again.' },
    { e: B[5] * SC, h: 'Filling', b: 'Ventricular pressure falls below the atria, so the <strong>AV valves open</strong> and blood flows in. Most filling happens now, before the atria contract.', tp: 'At high heart rates it is mostly this phase that gets shorter.' }
  ];
  const ph = phased(() => P);
  const LVP = spl([[0, 6], [0.06, 9], [0.1, 10], [0.12, 32], [0.15, 82], [0.2, 112], [0.25, 121], [0.3, 118], [0.36, 106], [0.4, 97], [0.43, 42], [0.47, 7], [0.52, 3], [0.62, 4], [0.72, 5], [0.8, 6]]);
  const AOP = spl([[0, 84], [0.08, 82], [0.15, 80], [0.2, 108], [0.25, 119], [0.3, 117], [0.36, 106], [0.4, 98], [0.415, 94], [0.43, 99], [0.5, 96], [0.6, 91], [0.7, 87], [0.8, 84]]);
  const LAP = spl([[0, 6], [0.05, 10], [0.1, 7], [0.15, 4], [0.3, 8], [0.4, 11], [0.47, 12], [0.52, 6], [0.7, 7], [0.8, 6]]);
  const LVV = lin([[0, 108], [0.04, 110], [0.08, 116], [0.1, 120], [0.15, 120], [0.18, 112], [0.22, 96], [0.27, 78], [0.32, 64], [0.37, 54], [0.4, 50], [0.47, 50], [0.5, 66], [0.54, 82], [0.58, 92], [0.64, 99], [0.72, 104], [0.8, 108]]);
  return {
    title: 'The cardiac cycle', ph,
    controls: () => ph.ctrls(), bind: (el) => ph.bind(el), reset: () => ph.reset(), tick: (dt) => ph.tick(dt), note: () => ph.note(),
    draw(x) {
      const tc = Math.min(0.8, ph.t / SC), k = ph.at(), av = k === 0 || k === 4 ? 1 : 0, sl = k === 2 ? 1 : 0;
      heart(x, { cx: 150, cy: 196, s: 0.5, sqA: k === 0 ? Math.sin(Math.PI * tc / 0.1) : 0, sqV: tc > 0.1 && tc < 0.42 ? Math.sin(Math.PI * (tc - 0.1) / 0.32) : 0, vl: { tri: av, mit: av, pul: sl, aor: sl } });
      [['AV valves', 'tricuspid and mitral', av], ['Semilunar valves', 'pulmonary and aortic', sl]].forEach(([n, d, o], i) => { const Y = 330 + i * 40; dot(x, 30, Y - 5, 8, o ? C.good : C.bad); txt(x, n + (o ? ' open' : ' shut'), 46, Y, { size: 14, w: 800, col: o ? C.good : C.bad }); txt(x, d, 46, Y + 16, { size: 12, col: C.muted }); });
      txt(x, 'Left ventricle ' + Math.round(LVV(tc)) + ' mL, ' + Math.round(LVP(tc)) + ' mmHg', 22, 424, { size: 13.5, w: 700 }); txt(x, 'Aorta ' + Math.round(AOP(tc)) + ' mmHg', 22, 444, { size: 13.5, w: 700, col: OXYd });
      const near = (a) => Math.abs(tc - a) < 0.03; if (near(0.1) || near(0.4)) txt(x, near(0.1) ? 'LUB' : 'DUB', 254, 60, { size: 30, w: 900, align: 'center', col: '#b45309' });
      const GX = 330, GW = 450, X = (s) => GX + GW * s / 0.8, PY = 40, PH = 200, Yp = (p) => PY + PH - PH * p / 130, VY = 292, VH = 110, Yv = (v) => VY + VH - VH * (v - 40) / 90;
      const bandC = ['#ede9fe', '#fef3c7', '#fee2e2', '#fef3c7', '#dbeafe'];
      B.slice(0, 5).forEach((a, i) => { x.fillStyle = hexA(bandC[i] === '#fee2e2' ? '#fecaca' : bandC[i], i === k ? 0.95 : 0.4); x.fillRect(X(a), PY, X(B[i + 1]) - X(a), VY + VH - PY); txt(x, i + 1, (X(a) + X(B[i + 1])) / 2, PY - 6, { size: 13, w: 800, align: 'center', col: i === k ? C.ink : C.muted }); });
      axes(x, GX, PY, GW, PH, '', 'pressure (mmHg)'); axes(x, GX, VY, GW, VH, 'time (s)', 'volume (mL)');
      [0, 40, 80, 120].forEach((p) => txt(x, p, GX - 5, Yp(p) + 4, { size: 11, align: 'right', col: C.muted })); [50, 120].forEach((v) => txt(x, v, GX - 5, Yv(v) + 4, { size: 11, align: 'right', col: C.muted }));
      [0, 0.2, 0.4, 0.6].forEach((s) => txt(x, s, X(s), VY + VH + 16, { size: 11, align: 'center', col: C.muted }));
      const draw = (fn, Yf, col, w) => { const a = [], b = []; for (let s = 0; s <= 0.8; s += 0.004) { a.push([X(s), Yf(fn(s))]); if (s <= tc) b.push([X(s), Yf(fn(s))]); } line(x, a, hexA(col, 0.2), w); if (b.length > 1) line(x, b, col, w); };
      draw(AOP, Yp, OXYd, 3); draw(LAP, Yp, '#7c3aed', 2.5); draw(LVP, Yp, '#0f172a', 3.5); draw(LVV, Yv, DEOd, 3.5);
      txt(x, 'aorta', X(0.62), Yp(92), { size: 12.5, w: 800, col: OXYd }); txt(x, 'left ventricle', X(0.155), Yp(112), { size: 12.5, w: 800, align: 'right' }); txt(x, 'left atrium', X(0.6), Yp(13), { size: 12.5, w: 800, col: '#7c3aed' });
      txt(x, 'EDV 120', X(0.125), Yv(120) - 6, { size: 12, w: 800, align: 'center', col: DEOd }); txt(x, 'ESV 50', X(0.435), Yv(50) + 16, { size: 12, w: 800, align: 'center', col: DEOd });
      [['lub', 0.1], ['dub', 0.4]].forEach(([n, s]) => tag(x, n, X(s), 270, '#b45309', 'center'));
      line(x, [[X(tc), PY], [X(tc), VY + VH]], '#dc2626', 1.5, [4, 4]); dot(x, X(tc), Yp(LVP(tc)), 5.5, '#0f172a'); dot(x, X(tc), Yv(LVV(tc)), 5.5, DEOd);
      caption(x, ['1. The atria top up the ventricles', '2. AV valves shut (lub), pressure builds', '3. Semilunar valves open, blood is ejected', '4. Semilunar valves shut (dub)', '5. AV valves open, the ventricles fill'][k]);
    },
    body: learn(['Describe the five phases of the cardiac cycle', 'Explain what opens and closes each valve', 'Calculate stroke volume and ejection fraction from EDV and ESV'])
      + '<p class="big">One heartbeat at rest takes about 0.8 s. Valves are not pushed open by muscles. They open and close only because of <strong>pressure differences</strong>: blood always moves from high pressure to low pressure.</p>'
      + NOW
      + box('look', 'Try it', '<p>Use <strong>One stage at a time</strong>. At each stage, ask which pressure is higher, the one before the valve or the one after it. That tells you whether the valve is open.</p>')
      + '<table class="sum txt"><tr><th>Phase</th><th>AV valves</th><th>Semilunar valves</th><th>Volume</th></tr><tr><td>1 Atrial systole</td><td>Open</td><td>Shut</td><td>Rising a little</td></tr><tr><td>2 Isovolumetric contraction</td><td>Shut (lub)</td><td>Shut</td><td>Same</td></tr><tr><td>3 Ejection</td><td>Shut</td><td>Open</td><td>Falling</td></tr><tr><td>4 Isovolumetric relaxation</td><td>Shut</td><td>Shut (dub)</td><td>Same</td></tr><tr><td>5 Filling</td><td>Open</td><td>Shut</td><td>Rising</td></tr></table>'
      + keypts(['<strong>Systole</strong> is contraction and <strong>diastole</strong> is relaxation and filling. At rest, diastole takes about two thirds of each beat.', 'A valve opens when the pressure behind it is higher than the pressure in front of it.', 'The <strong>lub</strong> is the AV valves closing and the <strong>dub</strong> is the semilunar valves closing.', '<strong>End-diastolic volume (EDV)</strong> is the most blood in the ventricle, about 120 mL. <strong>End-systolic volume (ESV)</strong> is what is left after the beat, about 50 mL.', 'Stroke volume = EDV &minus; ESV = 70 mL. Ejection fraction = 70 &divide; 120 = about 58%.'])
      + askRoom('Heart rate rises from 60 to 180 beats per minute. Which part of each beat shrinks the most, and why could that limit stroke volume?', 'Diastole, the filling time, shrinks the most. Less time to fill could mean less blood in the ventricle. In exercise this is offset by stronger, faster relaxation and better venous return, which is one reason trained hearts can keep stroke volume high.')
      + oops('Thinking the ventricle empties completely. About 40% of the blood is left at the end of each beat at rest. A stronger contraction in exercise leaves less behind.')
      + stuck('<p><strong>Ejection fraction</strong> is SV &divide; EDV &times; 100, normally about 55 to 70%. It rises in exercise as the heart contracts more strongly.</p><p><strong>The right side does the same thing</strong> at the same time, just at lower pressures, about 25 mmHg at most in the right ventricle.</p><p><strong>The dip in the aorta line</strong> just after the aortic valve shuts is the dicrotic notch. A little blood bounces back against the shut valve.</p>')
      + chips(['Systole', 'Diastole', 'Isovolumetric', 'EDV', 'ESV', 'Ejection fraction', 'Heart sounds'])
      + say('<p>The atria contract to top up the ventricles. The ventricles contract and the AV valves close (lub), then pressure rises until the semilunar valves open and blood is ejected. The ventricles relax, the semilunar valves close (dub), and the AV valves open so the ventricles fill again. Valves open and close because of pressure differences.</p>'),
    q: { q: 'What causes the aortic valve to open?', o: ['Pressure in the left ventricle rises above pressure in the aorta', 'A nerve signal from the SA node', 'The atria contracting'], a: 0, why: 'Valves open and close because of pressure. When the ventricle pushes harder than the pressure in the aorta, the valve is forced open.' }
  };
})();

// ---------- 8. controlling heart rate ----------
const S8 = (() => {
  const PR = { rest: ['At rest', 0.5, 0.1], pre: ['Waiting for the start', 0.25, 0.4], jog: ['Easy jog', 0.1, 0.35], hard: ['Hard exercise', 0, 0.95], ath: ['Trained athlete at rest', 0.8, 0.05], tx: ['Transplanted heart', 0, 0] };
  const NOTE = { rest: 'At rest, the vagus nerve keeps a steady brake on the SA node (<strong>vagal tone</strong>). That is why resting heart rate is below the SA node&rsquo;s own rate of about 100.', pre: 'Heart rate rises <strong>before</strong> the start, as the brain prepares for the race. This is the <strong>anticipatory rise</strong>: less vagal brake and more sympathetic drive.', jog: 'At the start of exercise, heart rate first rises by <strong>lifting the vagal brake</strong>. Above about 100 beats per minute, sympathetic nerves and adrenaline take over.', hard: 'In hard exercise the vagal brake is almost off and sympathetic drive is high. Heart rate heads towards its maximum, which depends mainly on age.', ath: 'Endurance training raises vagal tone and enlarges the heart, so each beat pumps more and fewer beats are needed at rest. This is <strong>training bradycardia</strong>.', tx: 'A transplanted heart has no nerves. It beats at about the SA node&rsquo;s own rate, and can only speed up in exercise as adrenaline in the blood rises, which is slower.' };
  let ps = 'rest', vg = 0.5, sy = 0.1, cut = false, phs = 0, hist = [], acc = 0, clk = 0;
  const HR = () => clamp(100 * (1 - 0.65 * (cut ? 0 : vg)) * (1 + 0.95 * sy), 30, 210);
  const mem = (p) => { const s = -60 - 8 * (cut ? 0 : vg); return p < 0.72 ? s + (-40 - s) * Math.pow(p / 0.72, 1.15) : p < 0.8 ? -40 + 50 * ease((p - 0.72) / 0.08) : 10 - (10 - s) * ease((p - 0.8) / 0.2); };
  const set = (k) => { ps = k; vg = PR[k][1]; sy = PR[k][2]; cut = k === 'tx'; };
  return {
    title: 'Controlling heart rate',
    controls: () => pickBtns('pr', Object.entries(PR).map(([k, v]) => [k, v[0]]), ps) + '<span class="grow"></span><label class="lbl" for="vg">Vagus (brake)</label><input type="range" id="vg" min="0" max="100" value="' + Math.round(vg * 100) + '"><label class="lbl" for="sy">Sympathetic and adrenaline (accelerator)</label><input type="range" id="sy" min="0" max="100" value="' + Math.round(sy * 100) + '">',
    bind(el) { bindPick(el, 'pr', (v) => { set(v); refreshCtrls(); }); el.querySelector('#vg').oninput = (e) => { vg = +e.target.value / 100; cut = false; ps = ''; syncPick(el, 'pr', ''); }; el.querySelector('#sy').oninput = (e) => { sy = +e.target.value / 100; ps = cut ? 'tx' : ''; syncPick(el, 'pr', ps); }; },
    reset() { hist = []; acc = 0; clk = 0; },
    tick(dt) { clk += dt; phs += dt * HR() / 60; acc += dt; while (acc > 0.02) { acc -= 0.02; hist.push([clk, mem(phs % 1)]); } while (hist.length && clk - hist[0][0] > 3.1) hist.shift(); },
    note() { return '<h3>' + (ps ? PR[ps][0] : 'Your own settings') + ', ' + Math.round(HR()) + ' beats per minute</h3><p>' + (ps ? NOTE[ps] : 'More vagal activity slows the SA node. More sympathetic activity and adrenaline speed it up. Heart rate depends on the balance of the two.') + '</p>'; },
    draw(x, t) {
      const hr = HR(), p = phs % 1, fire = p > 0.72 && p < 0.86, b = Math.pow(Math.max(0, Math.sin((p - 0.8) * Math.PI * 2 + Math.PI / 2)), 6);
      brainShape(x, 140, 62, 0.55, '#e0e7ff', C.brain); txt(x, 'Cardiovascular centre', 140, 116, { size: 13, w: 800, align: 'center', col: '#3730a3' }); txt(x, 'in the medulla', 140, 132, { size: 12, align: 'center', col: C.muted });
      const VAG = [[112, 140], [92, 206], [98, 268], [118, 306]], SYM = [[168, 140], [192, 206], [188, 268], [166, 304]];
      const nerve = (pts, col, a, lbl, side) => { line(x, pts, hexA(col, 0.3), 8); line(x, pts, col, 3); const n = Math.round(a * 6); if (!cut) for (let i = 0; i < n; i++) pulse(x, along(pts, (t * 0.9 + i / n) % 1), col); txt(x, lbl, pts[1][0] + side * 10, pts[1][1] + 30, { size: 12.5, w: 800, align: side < 0 ? 'right' : 'left', col }); if (cut) { const m = along(pts, 0.5); txt(x, '✕', m[0], m[1] + 9, { size: 28, w: 900, align: 'center', col: C.bad }); } };
      nerve(VAG, '#0d9488', vg, 'vagus nerve', -1); nerve(SYM, '#ea580c', sy, 'sympathetic', 1);
      txt(x, '(brake)', 82, 252, { size: 12, align: 'right', col: '#0f766e' }); txt(x, '(accelerator)', 202, 252, { size: 12, col: '#c2410c' });
      heartIcon(x, 140, 370, 1.6, b); dot(x, 106, 316, 8, '#f59e0b', fire ? 'rgba(245,158,11,.6)' : null); txt(x, 'SA node', 98, 300, { size: 12, w: 800, align: 'right', col: '#b45309' });
      x.beginPath(); x.ellipse(262, 440, 16, 22, 0, 0, 7); x.fillStyle = '#b91c1c'; x.fill(); shape(x, 'M246,426 Q262,398 278,426 Z', '#fbbf24', '#b45309'); txt(x, 'adrenal', 262, 478, { size: 12, align: 'center', col: C.muted });
      const n = Math.round(sy * 6); for (let i = 0; i < n; i++) { const q = along([[262, 404], [240, 380], [196, 372]], (t * 0.5 + i / n) % 1); x.beginPath(); x.moveTo(q[0], q[1] - 7); x.lineTo(q[0] + 6, q[1] + 5); x.lineTo(q[0] - 6, q[1] + 5); x.closePath(); x.fillStyle = '#7c3aed'; x.fill(); }
      // pacemaker potential
      const GX = 340, GW = 440, GY = 40, GH = 190, Y = (v) => GY + GH * (1 - (v + 75) / 95), X = (ti) => GX + GW - (clk - ti) / 3 * GW;
      txt(x, 'SA node: voltage over the last 3 seconds', GX, GY - 12, { size: 14, w: 800 }); axes(x, GX, GY, GW, GH, '', 'mV');
      [-60, -40, 0].forEach((v) => txt(x, v, GX - 6, Y(v) + 4, { size: 11, align: 'right', col: C.muted })); line(x, [[GX, Y(-40)], [GX + GW, Y(-40)]], '#b91c1c', 1.5, [6, 5]); txt(x, 'threshold', GX + GW - 4, Y(-40) - 6, { size: 12, w: 700, align: 'right', col: C.bad });
      if (hist.length > 1) line(x, hist.map(([ti, v]) => [X(ti), Y(v)]), '#b45309', 3);
      // read-out
      rr(x, GX, 256, GW, 196, 14, '#fff', '#cbd5e1', 1.5); heartIcon(x, GX + 64, 336, 1.1, b);
      txt(x, Math.round(hr), GX + 230, 336, { size: 54, w: 900, align: 'center', col: '#9f1239' }); txt(x, 'beats per minute', GX + 230, 362, { size: 14, w: 700, align: 'center', col: C.muted });
      [['Vagal brake', cut ? 0 : vg, '#0d9488'], ['Sympathetic and adrenaline', sy, '#ea580c']].forEach(([nm, q, col], i) => { const Yb = 392 + i * 30; txt(x, nm, GX + 20, Yb, { size: 12.5, w: 700 }); rr(x, GX + 210, Yb - 12, 200, 14, 7, '#e2e8f0'); if (q > 0.01) rr(x, GX + 210, Yb - 12, Math.max(14, 200 * q), 14, 7, col); });
      txt(x, 'SA node alone: about 100', GX + GW - 16, 286, { size: 12.5, align: 'right', col: C.muted });
      caption(x, cut ? 'No nerves, so the SA node runs at its own rate' : hr < 65 ? 'A strong vagal brake gives a slow resting rate' : hr > 150 ? 'Brake off, accelerator down' : 'Heart rate is a balance of brake and accelerator');
    },
    body: learn(['Explain how the parasympathetic and sympathetic nervous systems and adrenaline change heart rate', 'Describe how heart rate changes before, during and after exercise', 'Calculate an estimate of maximum heart rate'])
      + '<p class="big">The SA node sets the beat, but the brain decides how fast. The <strong>cardiovascular centre</strong> in the medulla works the heart like a car, with a <strong>brake</strong> and an <strong>accelerator</strong>.</p>'
      + NOW
      + box('look', 'Try it', '<p>Click through the presets in order, from <strong>At rest</strong> to <strong>Hard exercise</strong>, and watch the slope of the voltage line before each spike. Then try <strong>Trained athlete at rest</strong> and <strong>Transplanted heart</strong>. Finally, use the sliders yourself.</p>')
      + '<table class="sum txt"><tr><th></th><th>Parasympathetic</th><th>Sympathetic</th></tr><tr><td>Nerve</td><td>Vagus nerve</td><td>Cardiac sympathetic nerves</td></tr><tr><td>Chemical</td><td>Acetylcholine</td><td>Noradrenaline, plus adrenaline in the blood</td></tr><tr><td>Heart rate</td><td>Slower</td><td>Faster</td></tr><tr><td>Force of contraction</td><td>Little effect on the ventricles</td><td>Stronger, so stroke volume rises too</td></tr></table>'
      + keypts(['Left alone, the SA node fires at about <strong>100 beats per minute</strong>.', 'At rest the <strong>vagus nerve</strong> brakes it, which is why resting heart rate is lower.', 'Heart rate rises <strong>before</strong> exercise (anticipation), then quickly at the start as the brake comes off, then more slowly as <strong>sympathetic nerves and adrenaline</strong> take over.', 'Maximum heart rate falls with age. 220 &minus; age is easy to use but often out by 10 beats or more. 208 &minus; 0.7 &times; age is a little better for adults (Tanaka, Monahan and Seals, 2001).', 'Training lowers resting heart rate but does not raise maximum heart rate.'])
      + askRoom('Use 208 &minus; 0.7 &times; age to estimate the maximum heart rate of a 20 year old and a 50 year old.', '20 years: 208 &minus; 14 = 194 beats per minute. 50 years: 208 &minus; 35 = 173 beats per minute. Both are estimates, and a real person could be well above or below.')
      + oops('Thinking the brain sends a signal for every heartbeat. The SA node makes every beat by itself. Nerves and hormones only change how often it fires.')
      + stuck('<p><strong>Why the slope changes.</strong> SA node cells slowly leak positive charge, so their voltage drifts up until it reaches threshold and the cell fires. Sympathetic nerves and adrenaline make the drift steeper, so threshold is reached sooner. Acetylcholine from the vagus makes it shallower and starts it from a lower voltage.</p><p><strong>Other things that raise heart rate.</strong> Heat, dehydration, caffeine, stress and illness all raise heart rate at rest and at the same exercise intensity. Keep this in mind when using heart rate to judge training intensity.</p>')
      + chips(['Vagus nerve', 'Vagal tone', 'Sympathetic', 'Adrenaline', 'Anticipatory rise', 'Training bradycardia', 'Maximum heart rate'])
      + say('<p>The SA node fires by itself at about 100 beats per minute. At rest the vagus nerve slows it. Before and during exercise the vagal brake comes off and sympathetic nerves and adrenaline speed it up and make each beat stronger. Training raises vagal tone at rest, so resting heart rate falls.</p>'),
    q: { q: 'Why is resting heart rate usually below 100 beats per minute?', o: ['The vagus nerve slows the SA node', 'Adrenaline slows the heart at rest', 'The AV node blocks some beats'], a: 0, why: 'At rest, parasympathetic activity through the vagus nerve (vagal tone) slows the SA node below its own rate.' }
  };
})();

// ---------- 9. stroke volume and cardiac output ----------
const S9 = (() => {
  const SVf = (e, s) => (s ? 240 * (1 - Math.exp(-(e - 40) / 150)) : 140 * (1 - Math.exp(-(e - 40) / 110)));
  const PR = { rest: ['At rest', 120, false, 70], jog: ['Steady jog', 140, true, 130], unt: ['Flat out, untrained', 140, true, 195], eli: ['Flat out, elite endurance athlete', 240, true, 188] };
  let ps = 'rest', edv = 120, sym = false, hr = 70;
  const set = (k) => { ps = k; [, edv, sym, hr] = PR[k]; };
  return {
    title: 'Stroke volume and cardiac output',
    controls: () => pickBtns('pr', Object.entries(PR).map(([k, v]) => [k, v[0]]), ps) + '<button type="button" class="btn ghost act' + (sym ? ' on' : '') + '" id="sym">Sympathetic drive ' + (sym ? 'on' : 'off') + '</button><span class="grow"></span><label class="lbl" for="edv">Filling (EDV)</label><input type="range" id="edv" min="80" max="240" value="' + edv + '"><label class="lbl" for="hr">Heart rate</label><input type="range" id="hr" min="40" max="200" value="' + hr + '">',
    bind(el) { bindPick(el, 'pr', (v) => { set(v); refreshCtrls(); }); el.querySelector('#sym').onclick = () => { sym = !sym; ps = ''; refreshCtrls(); }; el.querySelector('#edv').oninput = (e) => { edv = +e.target.value; ps = ''; syncPick(el, 'pr', ''); }; el.querySelector('#hr').oninput = (e) => { hr = +e.target.value; ps = ''; syncPick(el, 'pr', ''); }; },
    draw(x, t) {
      const sv = SVf(edv, sym), esv = edv - sv, ef = sv / edv * 100, q = sv * hr / 1000, ψ = (t * Math.min(hr, 120) / 60 * 0.5) % 1;
      const vol = ψ < 0.35 ? lerp(edv, esv, ease(ψ / 0.35)) : ψ < 0.45 ? esv : lerp(esv, edv, ease((ψ - 0.45) / 0.55));
      // the ventricle as a cup
      txt(x, 'Left ventricle', 130, 32, { size: 15, w: 800, align: 'center' });
      const cup = new Path2D('M60,60 L60,240 Q60,300 130,300 Q200,300 200,240 L200,60'), Yv = (v) => 300 - 230 * v / 260;
      x.save(); x.beginPath(); x.moveTo(60, 60); x.lineTo(60, 240); x.quadraticCurveTo(60, 300, 130, 300); x.quadraticCurveTo(200, 300, 200, 240); x.lineTo(200, 60); x.closePath(); x.clip(); x.fillStyle = OXYl; x.fillRect(50, Yv(vol), 160, 300); x.restore();
      x.strokeStyle = MUSd; x.lineWidth = 3; x.stroke(cup); line(x, [[56, 60], [204, 60]], '#94a3b8', 1);
      [[edv, 'EDV ' + Math.round(edv)], [esv, 'ESV ' + Math.round(esv)]].forEach(([v, l]) => { line(x, [[204, Yv(v)], [222, Yv(v)]], DEOd, 2); txt(x, l, 226, Yv(v) + 4, { size: 12, w: 800, col: DEOd }); });
      line(x, [[40, Yv(edv)], [40, Yv(esv)]], '#9f1239', 3); txt(x, 'SV', 34, (Yv(edv) + Yv(esv)) / 2 + 4, { size: 13, w: 800, align: 'right', col: '#9f1239' });
      txt(x, 'Ejection fraction ' + Math.round(ef) + '%', 130, 326, { size: 14, w: 800, align: 'center' });
      // Frank-Starling curve
      const GX = 300, GW = 240, GY = 40, GH = 250, X = (e) => GX + GW * (e - 60) / 190, Y = (s) => GY + GH - GH * s / 200;
      txt(x, 'Frank–Starling curve', GX, GY - 14, { size: 14, w: 800 }); axes(x, GX, GY, GW, GH, '', 'stroke volume (mL)'); txt(x, 'filling, EDV (mL)', GX + GW / 2, GY + GH + 32, { size: 12, w: 600, align: 'center', col: C.muted });
      [100, 150, 200, 250].forEach((e) => txt(x, e, X(e), GY + GH + 14, { size: 11, align: 'center', col: C.muted })); [50, 100, 150].forEach((s) => txt(x, s, GX - 5, Y(s) + 4, { size: 11, align: 'right', col: C.muted }));
      [[false, '#64748b', 'normal'], [true, '#ea580c', 'sympathetic drive']].forEach(([s, col, l]) => { const p = []; for (let e = 60; e <= 250; e += 2) p.push([X(e), Y(SVf(e, s))]); line(x, p, s === sym ? col : hexA(col, 0.3), s === sym ? 3.5 : 2, s ? [7, 5] : []); txt(x, l, s ? X(205) : X(250) - 2, s ? Y(SVf(200, s)) + 20 : Y(SVf(250, s)) + 18, { size: 12, w: 800, align: 'right', col }); });
      line(x, [[X(edv), Y(0)], [X(edv), Y(sv)], [GX, Y(sv)]], '#94a3b8', 1.5, [4, 4]); dot(x, X(edv), Y(sv), 8, '#9f1239', 'rgba(159,18,57,.2)');
      // cardiac output
      rr(x, 566, 16, 222, 300, 14, '#fff', '#cbd5e1', 1.5); txt(x, 'Cardiac output', 677, 44, { size: 15, w: 800, align: 'center' });
      txt(x, 'Q = SV × HR', 677, 74, { size: 17, w: 800, align: 'center', col: C.muted });
      [['Stroke volume', Math.round(sv) + ' mL'], ['Heart rate', Math.round(hr) + ' bpm']].forEach(([a, b], i) => { txt(x, a, 586, 112 + i * 34, { size: 14, w: 700 }); txt(x, b, 772, 112 + i * 34, { size: 15, w: 800, align: 'right' }); });
      line(x, [[586, 162], [770, 162]], '#e2e8f0', 2); txt(x, q.toFixed(1), 677, 218, { size: 46, w: 900, align: 'center', col: '#9f1239' }); txt(x, 'litres per minute', 677, 242, { size: 13, w: 700, align: 'center', col: C.muted });
      wrap(x, Math.round(sv) + ' mL × ' + Math.round(hr) + ' = ' + Math.round(sv * hr) + ' mL', 586, 280, 190, 18, { size: 13, col: C.muted });
      const BX = 40, BW = 740, BY = 380, QX = (v) => BX + BW * v / 42;
      txt(x, 'Cardiac output (L/min)', BX, BY - 10, { size: 13, w: 800 }); rr(x, BX, BY, BW, 22, 11, '#e2e8f0'); rr(x, BX, BY, Math.max(22, QX(q) - BX), 22, 11, '#9f1239');
      [[5, 'rest'], [20, 'untrained max'], [35, 'elite max']].forEach(([v, l]) => { line(x, [[QX(v), BY - 4], [QX(v), BY + 28]], '#0f172a', 2); txt(x, l, QX(v), BY + 44, { size: 12, w: 700, align: 'center', col: C.muted }); });
      [0, 10, 20, 30, 40].forEach((v) => txt(x, v, QX(v), BY + 60, { size: 11, align: 'center', col: C.muted }));
      caption(x, sym ? 'Sympathetic drive lifts the whole curve: more out from the same filling' : 'More filling, more stretch, a stronger beat');
    },
    body: learn(['Define stroke volume, end-diastolic volume, ejection fraction and cardiac output', 'Explain the Frank&ndash;Starling mechanism', 'Calculate cardiac output from stroke volume and heart rate'])
      + '<p class="big">How much blood the heart pumps each minute is <strong>cardiac output</strong> (Q). It depends on two things: how much leaves each beat (<strong>stroke volume</strong>, SV) and how many beats there are (<strong>heart rate</strong>, HR).</p>'
      + '<div class="box eq"><p class="eqn">Q = SV &times; HR</p><p class="small muted" style="text-align:center;margin:0">At rest, 70 mL &times; 70 beats per minute = 4900 mL, about 5 litres a minute</p></div>'
      + box('look', 'Try it', '<p>Click the four presets in order. Then drag the <strong>filling</strong> slider and watch the dot climb the curve. Turn on <strong>sympathetic drive</strong> and see the whole curve move up.</p>')
      + keypts(['<strong>Stroke volume</strong> = EDV &minus; ESV, about 70 mL at rest.', '<strong>Frank&ndash;Starling mechanism</strong>: more filling stretches the heart muscle, which then contracts more strongly. The heart pumps out what it receives.', '<strong>Sympathetic drive</strong> and adrenaline make each contraction stronger (contractility), so more blood is ejected from the same filling.', 'In exercise both SV and HR rise, so cardiac output can rise from about 5 to 20 L/min or more.', 'The biggest difference between trained and untrained people is maximum <strong>stroke volume</strong>, not maximum heart rate.'])
      + askRoom('Two runners each have a cardiac output of 5 L/min at rest. One has a resting heart rate of 50, the other 72. What is each one&rsquo;s stroke volume?', '5000 &divide; 50 = 100 mL for the first runner. 5000 &divide; 72 = about 69 mL for the second. The first runner&rsquo;s bigger stroke volume means fewer beats are needed for the same output.')
      + oops('Thinking a faster heart rate always means more cardiac output. If heart rate rises but stroke volume falls, for example when someone is dehydrated, cardiac output can stay the same or even fall.')
      + stuck('<p><strong>Three things set stroke volume.</strong> <strong>Preload</strong> is how much the ventricle is stretched by filling (EDV). <strong>Contractility</strong> is how strongly it contracts for a given stretch. <strong>Afterload</strong> is the pressure it must push against to open the aortic valve, so high blood pressure makes ejection harder.</p><p><strong>Why the stretch helps.</strong> A little more stretch gives a better overlap of actin and myosin in the heart muscle cells, so the contraction is stronger.</p><p><strong>The highest values.</strong> Some elite endurance athletes have reached a cardiac output of about 40 L/min (Ekblom and Hermansen, 1968). The curve here stops a little lower.</p>')
      + chips(['Cardiac output', 'Stroke volume', 'End-diastolic volume', 'Ejection fraction', 'Preload', 'Contractility', 'Afterload', 'Frank&ndash;Starling'])
      + say('<p>Cardiac output is stroke volume times heart rate, about 5 L/min at rest. Stroke volume is EDV minus ESV. More filling stretches the heart so it contracts harder (Frank&ndash;Starling), and sympathetic drive makes it contract harder for the same filling. In exercise both stroke volume and heart rate rise.</p>'),
    q: { q: 'Stroke volume is 80 mL and heart rate is 150 beats per minute. What is cardiac output?', o: ['12 L/min', '1.9 L/min', '230 L/min'], a: 0, why: '80 mL &times; 150 = 12 000 mL a minute, which is 12 L/min.' }
  };
})();

// ---------- 10. blood pressure and the baroreflex ----------
const S10 = (() => {
  const SET = 93, SV0 = 75, HR0 = 65, TPR0 = SET / (SV0 * HR0 / 1000);
  let stand = false, weak = false, pool = 0, r = 0, ang = 0, hist = [], ev = [], acc = 0, clk = 0, V = { s: 120, d: 80, m: 93, h: 65, e: 0 };
  return {
    title: 'Blood pressure and the baroreflex',
    controls: () => pickBtns('po', [['0', 'Lie down'], ['1', 'Stand up']], stand ? '1' : '0') + '<span class="lbl">|</span>' + pickBtns('rf', [['0', 'Normal baroreflex'], ['1', 'Weak baroreflex']], weak ? '1' : '0'),
    bind(el) { bindPick(el, 'po', (v) => { const s = v === '1'; if (s !== stand) ev.push([clk, s ? 'stand' : 'lie']); stand = s; }); bindPick(el, 'rf', (v) => { weak = v === '1'; }); },
    reset() { pool = stand ? 1 : 0; r = 0; ev = []; acc = 0; clk = 60; hist = []; for (let k = 0; k <= 600; k++) hist.push([k / 10, V.s, V.d, V.h]); },
    tick(dt) {
      clk += dt; ang += ((stand ? 1 : 0) - ang) * Math.min(1, dt * 4); pool += ((stand ? 1 : 0) - pool) * Math.min(1, dt / 0.8);
      const sv = SV0 * (1 - 0.3 * pool), h = HR0 * (1 + 0.25 * r), tpr = TPR0 * (1 + 0.3 * r), m = sv * h / 1000 * tpr, e = (SET - m) / SET;
      r = clamp(r + ((weak ? 1.5 : 25) * e - r) * dt / 3, -0.5, 2); const pp = 40 * (0.75 + 0.25 * sv / SV0); V = { s: m + 2 * pp / 3, d: m - pp / 3, m, h, e };
      acc += dt; while (acc > 0.1) { acc -= 0.1; hist.push([clk, V.s, V.d, V.h]); } while (hist.length && clk - hist[0][0] > 60) hist.shift();
    },
    note() { const dip = V.m < SET - 6; return '<h3>' + (stand ? 'Standing' : 'Lying down') + ', ' + Math.round(V.s) + '/' + Math.round(V.d) + ' mmHg</h3><p>' + (stand && dip ? (weak ? 'With a weak reflex, heart rate and resistance hardly rise, so blood pressure stays low. A fall of at least 20 mmHg systolic or 10 mmHg diastolic within 3 minutes of standing is called <strong>orthostatic hypotension</strong> (Freeman et al., 2011).' : 'Blood pools in the legs, so venous return, stroke volume and blood pressure fall. The baroreceptors detect less stretch and the medulla raises heart rate and narrows the arterioles.') : stand ? 'Blood pressure has recovered. Heart rate is a little higher and the arterioles are a little narrower than when lying down. This happens every time you stand up.' : 'Lying down, blood returns to the heart easily and blood pressure is steady.') + '</p>'; },
    draw(x, t) {
      // the person
      const ox = lerp(232, 126, ang), oy = lerp(196, 220, ang), th = lerp(-Math.PI / 2, 0, ang), legC = 'rgb(' + Math.round(lerp(253, 96, pool)) + ',' + Math.round(lerp(186, 140, pool)) + ',' + Math.round(lerp(140, 230, pool)) + ')';
      line(x, [[16, 214], [250, 214]], '#cbd5e1', 3);
      x.save(); x.translate(ox, oy); x.rotate(th);
      line(x, [[-9, 0], [-5, -78]], legC, 12); line(x, [[9, 0], [5, -78]], legC, 12); line(x, [[0, -78], [0, -142]], '#fdba74', 20); line(x, [[-8, -134], [-20, -88]], '#fdba74', 8); line(x, [[8, -134], [20, -88]], '#fdba74', 8);
      dot(x, 0, -160, 16, '#fdba74'); heartIcon(x, 4, -116, 0.22, Math.pow(Math.max(0, Math.sin(t * Math.PI * 2 * V.h / 60)), 3));
      const sig = Math.abs(V.e) > 0.02; [[6, -146], [2, -128]].forEach((p) => { dot(x, p[0], p[1], 4.5, '#16a34a', sig ? 'rgba(22,163,74,.4)' : null); if (sig) line(x, [p, [0, -164]], 'rgba(22,163,74,.7)', 2, [3, 3]); });
      x.restore();
      if (V.m < 82) tag(x, 'dizzy', ang > 0.5 ? 150 : 40, ang > 0.5 ? 34 : 160, C.bad);
      txt(x, 'baroreceptors', 16, 230, { size: 12, w: 800, col: '#15803d' }); txt(x, 'in the carotid arteries and aortic arch', 16, 244, { size: 11.5, col: C.muted });
      // the reflex loop
      const act = Math.abs(V.e) > 0.02, BX = [276, 404, 532, 660], BWd = 120, by = 20;
      [['Change', V.e > 0.02 ? 'Blood pressure falls' : 'Blood pressure steady'], ['Sensors', 'Baroreceptors detect the stretch'], ['Control centre', 'Medulla'], ['Effectors', weak ? 'Hardly respond (weak reflex)' : 'Heart rate up, arterioles narrow']].forEach(([h, b], i) => {
        const on = act && !(weak && i === 3); rr(x, BX[i], by, BWd, 78, 12, on ? '#f0fdf4' : '#f8fafc', on ? C.good : '#cbd5e1', on ? 2.5 : 1.5);
        txt(x, h, BX[i] + BWd / 2, by + 22, { size: 13.5, w: 800, align: 'center', col: on ? '#166534' : C.ink }); wrap(x, b, BX[i] + 10, by + 44, BWd - 20, 16, { size: 12, col: C.muted });
        if (i < 3) arrow(x, [BX[i] + BWd + 2, by + 39], [BX[i + 1] - 3, by + 39], on ? C.good : '#94a3b8', 2.5);
      });
      line(x, [[720, by + 80], [720, by + 98], [336, by + 98], [336, by + 82]], act && !weak ? C.good : '#94a3b8', 2.5); arrow(x, [336, by + 92], [336, by + 82], act && !weak ? C.good : '#94a3b8', 2.5); txt(x, 'negative feedback: the response cancels the change', 528, by + 116, { size: 12, w: 700, align: 'center', col: C.muted });
      // read-outs
      rr(x, 276, 150, 504, 74, 12, '#fff', '#cbd5e1', 1.4);
      [['Blood pressure', Math.round(V.s) + '/' + Math.round(V.d), 'mmHg', V.s < 105 ? C.bad : '#9f1239'], ['Mean arterial pressure', Math.round(V.m), 'mmHg', C.ink], ['Heart rate', Math.round(V.h), 'bpm', '#0f766e']].forEach(([a, b, u, col], i) => { const X = 296 + i * 166; txt(x, a, X, 172, { size: 12, w: 700, col: C.muted }); txt(x, b, X, 204, { size: 26, w: 900, col }); font(x, { size: 26, w: 900 }); txt(x, u, X + x.measureText(b).width + 6, 204, { size: 12, col: C.muted }); });
      // the last minute
      const GX = 56, GW = 724, GY = 258, GH = 176, X = (ti) => GX + GW - (clk - ti) / 60 * GW, Yp = (p) => GY + GH - GH * (p - 40) / 100, Yh = (h) => GY + GH - GH * (h - 40) / 100;
      axes(x, GX, GY, GW, GH, 'the last 60 seconds', 'mmHg  and  bpm'); [60, 100, 140].forEach((p) => txt(x, p, GX - 5, Yp(p) + 4, { size: 11, align: 'right', col: C.muted }));
      ev.filter((e) => clk - e[0] < 60).forEach(([ti, l]) => { line(x, [[X(ti), GY], [X(ti), GY + GH]], '#64748b', 1.5, [4, 4]); const nearR = X(ti) > GX + GW - 80; txt(x, l === 'stand' ? 'stands up' : 'lies down', X(ti) + (nearR ? -4 : 4), GY + 12, { size: 12, w: 700, align: nearR ? 'right' : 'left', col: '#475569' }); });
      if (hist.length > 1) { line(x, hist.map((h) => [X(h[0]), Yp(h[1])]), '#9f1239', 3); line(x, hist.map((h) => [X(h[0]), Yp(h[2])]), OXY, 2.5); line(x, hist.map((h) => [X(h[0]), Yh(h[3])]), '#0d9488', 2.5, [6, 4]); }
      [['systolic', '#9f1239', []], ['diastolic', OXY, []], ['heart rate', '#0d9488', [6, 4]]].forEach(([l, col, d], k) => { const lx = GX + k * 110, ly = GY + GH + 22; line(x, [[lx, ly - 4], [lx + 24, ly - 4]], col, 3, d); txt(x, l, lx + 30, ly, { size: 12, w: 800, col }); });
      caption(x, !stand ? 'Press Stand up and watch the first few seconds' : V.e > 0.03 ? (weak ? 'A weak reflex leaves blood pressure low' : 'Pressure dips, the reflex kicks in') : 'Back in balance within seconds');
    },
    body: learn(['Define systolic, diastolic and mean arterial pressure', 'Explain how blood pressure depends on cardiac output and resistance', 'Explain how the baroreflex keeps blood pressure steady when you stand up'])
      + '<p class="big"><strong>Blood pressure</strong> is the push of blood against the artery walls. It is written as <strong>systolic</strong> over <strong>diastolic</strong>, for example 120/80 mmHg.</p>'
      + '<div class="box eq"><p class="eqn">Mean arterial pressure = cardiac output &times; total peripheral resistance</p><p class="small muted" style="text-align:center;margin:.2rem 0 0">MAP &asymp; diastolic + &frac13; (systolic &minus; diastolic). For 120/80, MAP &asymp; 80 + 13 = 93 mmHg</p></div>'
      + NOW
      + box('look', 'Try it', '<p>Press <strong>Stand up</strong> and watch the first ten seconds closely. Then lie down, switch to a <strong>Weak baroreflex</strong> and stand up again. Compare the two dips.</p>')
      + keypts(['<strong>Systolic</strong> is the highest pressure, when the ventricles contract. <strong>Diastolic</strong> is the lowest, while the heart relaxes and refills.', 'Blood pressure goes up if cardiac output rises or if the arterioles narrow (more resistance).', '<strong>Baroreceptors</strong> in the carotid arteries and the aortic arch sense stretch and report to the medulla.', 'When pressure falls, the medulla raises heart rate and narrows the arterioles. When it rises, it does the opposite. This is <strong>negative feedback</strong>.', 'It acts within seconds, which is why most people do not feel faint every time they stand up.'])
      + askRoom('Someone has been in bed with a fever for a week. Why might they feel faint when they first get up?', 'Bed rest reduces blood volume, and the baroreflex has had little practice. When they stand, blood pools in the legs and the reflex cannot raise heart rate and resistance enough, so blood pressure falls and less blood reaches the brain.')
      + oops('Mixing up the baroreflex with hormones. The baroreflex is a nervous reflex and acts in seconds. Hormones such as aldosterone and ADH control blood volume, which changes blood pressure over hours to days.')
      + stuck('<p><strong>Blood pressure categories.</strong> Below 120/80 mmHg is optimal. Repeated readings of 140/90 or more suggest high blood pressure (hypertension). One high reading is not a diagnosis. The lecture slides show how to measure it.</p><p><strong>Fainting.</strong> In <strong>vasovagal syncope</strong>, triggers such as pain, the sight of blood or long standing in the heat cause a sudden rise in vagal activity and a loss of sympathetic tone. Heart rate and blood pressure both fall and the person faints. Lying them down with the legs raised brings blood back to the brain.</p><p><strong>Training helps.</strong> Endurance training lowered resting blood pressure by about 3.5/2.5 mmHg on average, and by more, about 8/5 mmHg, in people with high blood pressure (Cornelissen and Smart, 2013).</p>')
      + chips(['Systolic', 'Diastolic', 'Mean arterial pressure', 'Peripheral resistance', 'Baroreceptors', 'Baroreflex', 'Orthostatic hypotension'])
      + say('<p>Blood pressure is the force of blood on the artery walls, written systolic over diastolic. It depends on cardiac output and peripheral resistance. When you stand, blood pools in the legs and pressure falls. Baroreceptors detect less stretch and the medulla raises heart rate and narrows the arterioles, so pressure recovers. This is negative feedback.</p>'),
    q: { q: 'Where are the baroreceptors?', o: ['In the carotid arteries and the aortic arch', 'In the SA node', 'In the leg veins'], a: 0, why: 'Baroreceptors sit in the walls of the carotid arteries (in the neck) and the aortic arch, where they sense how much the walls are stretched.' }
  };
})();

// ---------- 11. from rest to max ----------
const S11 = (() => {
  const CH = ['Rises steadily', 'Rises, then levels off', 'Stays about the same'];
  const H = [
    { k: 'hr', n: 'Heart rate', u: 'bpm', col: '#0d9488', f: (i) => 70 + 120 * i, lo: 50, hi: 200, a: 0, j: 'It rises roughly in a straight line with intensity, up to its maximum.' },
    { k: 'sv', n: 'Stroke volume', u: 'mL', col: '#9f1239', f: (i) => 70 + 40 * (1 - Math.exp(-i / 0.18)), lo: 40, hi: 130, a: 1, j: 'It rises at first, as more blood returns and the heart contracts harder, then levels off at about 40 to 60% of maximum in most people.' },
    { k: 'q', n: 'Cardiac output', u: 'L/min', col: '#7c3aed', f: (i) => (70 + 120 * i) * (70 + 40 * (1 - Math.exp(-i / 0.18))) / 1000, lo: 0, hi: 25, a: 0, j: 'It rises steadily, from about 5 to 20 L/min or more. Once stroke volume levels off, heart rate does the rest.', d: 1 },
    { k: 'sbp', n: 'Systolic pressure', u: 'mmHg', col: '#dc2626', f: (i) => 120 + 70 * i, lo: 60, hi: 200, a: 0, j: 'It rises steadily with cardiac output, to about 180 to 200 mmHg.' },
    { k: 'dbp', n: 'Diastolic pressure', u: 'mmHg', col: '#f97316', f: (i) => 80 - 5 * i, lo: 60, hi: 200, a: 2, j: 'It stays about the same or falls a little, because the arterioles in working muscle widen and resistance falls.' },
    { k: 'av', n: 'a−v O₂ difference', u: 'mL per 100 mL', col: '#2563eb', f: (i) => 5 + 10 * Math.pow(i, 0.8), lo: 0, hi: 18, a: 0, j: 'Working muscle takes more oxygen out of each 100 mL of blood, from about 5 mL at rest to about 15 mL near maximum.', d: 1 }
  ];
  let i = 0, seen = {}, qi = 0, score = 0, msg = '', hold = 0;
  const allSeen = () => qi >= H.length, val = (h) => h.f(i);
  return {
    title: 'From rest to maximum',
    controls: () => (allSeen() ? '<span class="score">' + (score >= 0 ? score + ' of ' + H.length + ' predicted correctly' : 'All shown') + '</span><button type="button" class="btn ghost" id="hid">Hide and predict again</button>' : '<span class="lbl">Predict. As intensity rises, ' + H[qi].n.toLowerCase() + '</span>' + CH.map((c, k) => '<button type="button" class="btn ghost act" data-pr="' + k + '">' + c + '</button>').join('') + '<button type="button" class="btn ghost" id="all">Show all</button>') + '<label class="lbl" for="it">Intensity</label><input type="range" id="it" min="0" max="100" value="' + Math.round(i * 100) + '">',
    bind(el) {
      el.querySelectorAll('[data-pr]').forEach((b) => (b.onclick = () => { const h = H[qi], ok = +b.dataset.pr === h.a; if (ok) score++; msg = (ok ? '<strong>Yes.</strong> ' : '<strong>Not quite.</strong> ') + h.n + ': ' + CH[h.a].toLowerCase() + '. ' + h.j; seen[h.k] = 1; qi++; refreshCtrls(); }));
      const a = el.querySelector('#all'); if (a) a.onclick = () => { H.forEach((h) => (seen[h.k] = 1)); qi = H.length; score = -1; msg = 'All six are on the graph.'; refreshCtrls(); };
      const h = el.querySelector('#hid'); if (h) h.onclick = () => { seen = {}; qi = 0; score = 0; msg = ''; refreshCtrls(); };
      el.querySelector('#it').oninput = (e) => { i = +e.target.value / 100; hold = 4; };
    },
    reset() { i = 0; hold = 0; },
    tick(dt) { if (hold > 0) { hold -= dt; return; } if (i < 1) { i = Math.min(1, i + dt / 12); if (i >= 1) hold = 4; } else i = 0; const r = $('it'); if (r && document.activeElement !== r) r.value = Math.round(i * 100); },
    note() { const p = i < 0.05 ? ['At rest', 'Cardiac output is about 5 L/min and muscle gets about a fifth of it.'] : i < 0.45 ? ['Easy to moderate', 'Heart rate and stroke volume both rise. Arterioles in working muscle widen, so more of the blood goes there.'] : i < 0.85 ? ['Hard', 'Stroke volume has levelled off in most people, so heart rate now drives the rise in cardiac output.'] : ['Near maximum', 'Heart rate is close to its maximum. Over 80% of cardiac output goes to working muscle, and the muscles take out about three quarters of the oxygen.']; return (msg ? '<p class="tp">' + msg + '</p>' : '') + '<h3>' + p[0] + ', ' + Math.round(i * 100) + '% of the way to maximum</h3><p>' + p[1] + '</p>'; },
    draw(x) {
      const GX = 60, GW = 450, GY = 40, GH = 300, X = (q) => GX + GW * q, Y = (v) => GY + GH - GH * v;
      txt(x, 'From rest to maximal exercise', GX, 26, { size: 15, w: 800 }); axes(x, GX, GY, GW, GH, '', '');
      txt(x, 'rest', X(0), GY + GH + 16, { size: 12, w: 700, align: 'center', col: C.muted }); txt(x, 'maximum', X(1), GY + GH + 16, { size: 12, w: 700, align: 'center', col: C.muted }); txt(x, 'exercise intensity', X(0.5), GY + GH + 16, { size: 12, align: 'center', col: C.muted });
      const ends = []; H.forEach((h) => { if (!seen[h.k]) return; const nf = (q) => (h.f(q) - h.lo) / (h.hi - h.lo); const full = [], now = []; for (let q = 0; q <= 1.0001; q += 0.01) { full.push([X(q), Y(nf(q))]); if (q <= i) now.push([X(q), Y(nf(q))]); } line(x, full, hexA(h.col, 0.2), 3); now.push([X(i), Y(nf(i))]); if (now.length > 1) line(x, now, h.col, 4, h.d ? [8, 5] : []); dot(x, X(i), Y(nf(i)), 6, h.col); ends.push([h, Y(nf(1))]); });
      ends.sort((a, b) => a[1] - b[1]); ends.forEach((e, k) => { if (k && e[1] - ends[k - 1][1] < 16) e[1] = ends[k - 1][1] + 16; txt(x, e[0].n, X(1) + 8, e[1] + 4, { size: 12, w: 800, col: e[0].col }); });
      if (!ends.length) { txt(x, 'Up, levels off or same?', X(0.5), 170, { size: 24, w: 800, align: 'center', col: '#94a3b8' }); txt(x, 'Predict each line with the buttons below', X(0.5), 198, { size: 14, align: 'center', col: '#94a3b8' }); }
      line(x, [[X(i), GY], [X(i), GY + GH]], '#0f172a', 1.5, [4, 4]);
      // values
      const PX = 610, PW = 180; rr(x, PX, 16, PW, 236, 12, '#fff', '#cbd5e1', 1.4);
      H.forEach((h, k) => { const Yr = 40 + k * 32, v = val(h), s = seen[h.k]; txt(x, h.n, PX + 10, Yr, { size: 11.5, w: 700, col: h.col }); txt(x, s ? (h.k === 'q' ? v.toFixed(1) : Math.round(v)) : '?', PX + PW - 10, Yr + 14, { size: 16, w: 900, align: 'right', col: s ? C.ink : '#94a3b8' }); txt(x, h.u, PX + 10, Yr + 14, { size: 11, col: C.muted }); });
      const q = H[2].f(i), av = H[5].f(i), vo = q * av * 10, sh = seen.q && seen.av;
      rr(x, 530, 262, 260, 76, 12, '#f0fdf4', '#86efac', 1.4); txt(x, 'Fick: VO₂ = Q × (a−v O₂ difference)', 544, 284, { size: 12.5, w: 800, col: '#166534' });
      txt(x, sh ? q.toFixed(1) + ' L/min × ' + Math.round(av * 10) + ' mL/L' : 'Reveal both lines first', 544, 306, { size: 13.5, w: 700 }); if (sh) txt(x, '= ' + (vo / 1000).toFixed(2) + ' L of oxygen a minute', 544, 328, { size: 14, w: 900, col: '#166534' });
      // where the blood goes
      const f = Math.pow(i, 1.1), parts = [['Working muscle', lerp(20, 84, f), '#9f1239'], ['Gut, liver and kidneys', lerp(45, 4, f), '#b45309'], ['Brain, heart, skin and the rest', lerp(35, 12, f), '#64748b']];
      txt(x, 'Where the blood goes', 60, 384, { size: 13.5, w: 800 }); let bx = 230; parts.forEach(([n, p, col]) => { const w = 540 * p / 100; rr(x, bx, 370, Math.max(1, w - 2), 24, 5, col); if (w > 70) txt(x, Math.round(p) + '%', bx + w / 2, 387, { size: 12.5, w: 800, align: 'center', col: '#fff' }); bx += w; });
      parts.forEach(([n, , col], k) => { rr(x, 230 + k * 190, 404, 12, 12, 3, col); txt(x, n, 248 + k * 190, 415, { size: 12, col: C.muted }); });
      txt(x, 'muscle gets about ' + (q * parts[0][1] / 100).toFixed(1) + ' L/min', 60, 404, { size: 12, col: C.muted });
      caption(x, i < 0.05 ? 'At rest' : i < 0.5 ? 'Stroke volume and heart rate both rise' : 'Heart rate keeps rising, stroke volume levels off');
    },
    body: learn(['Predict and explain how heart rate, stroke volume, cardiac output, blood pressure and oxygen extraction change from rest to maximal exercise', 'Apply the Fick equation to explain what limits VO&#8322;max'])
      + '<p class="big">Imagine a step test on a bike, a little harder every minute until the rider cannot go on. What does each part of the cardiovascular system do?</p>'
      + NOW
      + box('look', 'Try it', '<p>Predict each line before you see it. Take a show of hands for each one. When all six are up, drag the intensity slider and tell the story from rest to maximum.</p>')
      + '<table class="sum txt"><tr><th></th><th>Rest</th><th>Maximum, untrained</th></tr><tr><td>Heart rate</td><td>70 bpm</td><td>about 190 bpm</td></tr><tr><td>Stroke volume</td><td>70 mL</td><td>about 110 mL</td></tr><tr><td>Cardiac output</td><td>5 L/min</td><td>about 20 L/min</td></tr><tr><td>Blood pressure</td><td>120/80</td><td>about 190/75</td></tr><tr><td>a&minus;v O&#8322; difference</td><td>5 mL per 100 mL</td><td>about 15 mL per 100 mL</td></tr><tr><td>VO&#8322;</td><td>0.25 L/min</td><td>about 3 L/min</td></tr></table>'
      + keypts(['Heart rate rises roughly in a straight line with intensity.', 'Stroke volume rises, then levels off at about 40 to 60% of maximum in most untrained people.', 'Cardiac output rises from about 5 to 20 L/min or more.', 'Systolic pressure rises. Diastolic stays about the same, because the arterioles in working muscle widen.', 'Blood is redistributed to working muscle, from about 20% of cardiac output at rest to over 80% near maximum.', '<strong>Fick equation:</strong> VO&#8322; = Q &times; (a&minus;v O&#8322; difference). Oxygen uptake depends on delivery and extraction.'])
      + askRoom('During a test, a participant&rsquo;s systolic pressure starts to fall as the workload rises. What should the tester do, and why?', 'Stop the test. Systolic pressure should rise with workload. A fall can mean the heart cannot keep up with demand, which is one of the standard reasons to stop an exercise test.')
      + oops('Thinking diastolic pressure rises as much as systolic in exercise. In dynamic exercise such as running and cycling, diastolic pressure stays about the same or falls slightly. Heavy lifting is different, because straining briefly raises both.')
      + stuck('<p><strong>Do trained athletes level off?</strong> In one study, the stroke volume of endurance-trained men kept rising all the way to maximum, while that of untrained men levelled off at a heart rate of about 120 (Gledhill, Cox and Jamnik, 1994). The trained hearts filled faster.</p><p><strong>Cardiovascular drift.</strong> In long exercise at the same pace, especially in the heat, heart rate slowly rises and stroke volume falls. A faster heart rate shortens filling time, which may be the main cause (Coyle and Gonz&aacute;lez-Alonso, 2001).</p><p><strong>What limits VO&#8322;max?</strong> In most people, mainly the delivery of oxygen, which depends on maximal cardiac output (Levine, 2008).</p>')
      + '<p class="srcnote">The lines are simplified patterns for an untrained young adult. Read the direction and the shape, not exact values.</p>'
      + chips(['Cardiac output', 'Redistribution', 'a&minus;v O&#8322; difference', 'Fick equation', 'VO&#8322;max', 'Cardiovascular drift'])
      + say('<p>As exercise intensity rises, heart rate rises steadily, stroke volume rises then levels off, and cardiac output rises from about 5 to 20 L/min. Systolic pressure rises but diastolic stays about the same. Blood is sent to working muscle, which takes out more of the oxygen, so oxygen uptake rises.</p>'),
    q: { q: 'Why does diastolic pressure stay about the same during running?', o: ['Arterioles in working muscle widen, so resistance falls', 'The heart stops relaxing between beats', 'Stroke volume falls'], a: 0, why: 'Cardiac output rises a lot, but resistance falls as muscle arterioles widen, so the lowest pressure between beats changes little.' }
  };
})();

// ---------- 12. training the heart ----------
const S12 = (() => {
  const PF = { u: ['Untrained', { rHR: 72, rSV: 70, mHR: 195, mSV: 110, aV: 15, BV: 5.0, cav: 1, wall: 1 }], t: ['After 12 weeks of endurance training', { rHR: 63, rSV: 80, mHR: 194, mSV: 125, aV: 15.5, BV: 5.5, cav: 1.08, wall: 1.06 }], e: ['Elite endurance athlete', { rHR: 45, rSV: 110, mHR: 185, mSV: 190, aV: 16.5, BV: 6.5, cav: 1.3, wall: 1.15 }] };
  const ROWS = [['Resting heart rate', 'bpm', (p) => p.rHR, 0], ['Resting stroke volume', 'mL', (p) => p.rSV, 0], ['Resting cardiac output', 'L/min', (p) => p.rHR * p.rSV / 1000, 1], ['Maximum heart rate', 'bpm', (p) => p.mHR, 0], ['Maximum stroke volume', 'mL', (p) => p.mSV, 0], ['Maximum cardiac output', 'L/min', (p) => p.mHR * p.mSV / 1000, 1], ['Max a−v O₂ difference', 'mL per 100 mL', (p) => p.aV, 1], ['VO₂max', 'L/min', (p) => p.mHR * p.mSV * p.aV / 100000, 2], ['Blood volume', 'L', (p) => p.BV, 1]];
  let pk = 'u', cur = Object.assign({}, PF.u[1]);
  return {
    title: 'Training the heart',
    controls: () => '<span class="lbl">Show:</span>' + pickBtns('pf', Object.entries(PF).map(([k, v]) => [k, v[0]]), pk),
    bind(el) { bindPick(el, 'pf', (v) => { pk = v; }); },
    tick(dt) { const g = PF[pk][1]; Object.keys(cur).forEach((k) => (cur[k] += (g[k] - cur[k]) * Math.min(1, dt * 3))); },
    draw(x, t) {
      const b = Math.pow(Math.max(0, Math.sin(t * Math.PI * cur.rHR / 60)), 2), CX = 150, CY = 190, rc = 46 * cur.cav * (1 - 0.18 * b), w = 22 * cur.wall * (1 + 0.15 * b);
      txt(x, 'Left ventricle, cut across', CX, 34, { size: 14, w: 800, align: 'center' });
      x.beginPath(); x.arc(CX, CY, 46 + 22, 0, 7); x.strokeStyle = '#94a3b8'; x.lineWidth = 1.5; x.setLineDash([5, 5]); x.stroke(); x.setLineDash([]);
      x.beginPath(); x.arc(CX, CY, rc + w, 0, 7); x.fillStyle = MUS; x.fill(); x.strokeStyle = MUSd; x.lineWidth = 2; x.stroke(); x.beginPath(); x.arc(CX, CY, rc, 0, 7); x.fillStyle = OXYl; x.fill();
      txt(x, 'dashed: untrained', CX, 300, { size: 12, align: 'center', col: C.muted }); txt(x, PF[pk][0], CX, 330, { size: 15, w: 800, align: 'center', col: '#9f1239' });
      wrap(x, 'A bigger chamber fills with more blood, so more is pumped each beat. The wall thickens a little to match.', 30, 362, 250, 18, { size: 13, col: C.muted });
      const LX = 300, BX0 = 500, BW = 210, mx = ROWS.map((r) => Math.max(...Object.values(PF).map(([, p]) => r[2](p))));
      txt(x, 'Typical values', LX, 30, { size: 14, w: 800 }); txt(x, 'grey line: untrained', 790, 30, { size: 12, align: 'right', col: C.muted });
      ROWS.forEach(([n, u, fn, dp], k) => { const Y = 58 + k * 44, v = fn(cur), v0 = fn(PF.u[1]), up = v > v0 * 1.02, dn = v < v0 * 0.98;
        txt(x, n, LX, Y + 4, { size: 13, w: 700 }); txt(x, u, LX, Y + 20, { size: 11, col: C.muted });
        rr(x, BX0, Y - 8, BW, 18, 9, '#e2e8f0'); rr(x, BX0, Y - 8, Math.max(18, BW * v / mx[k]), 18, 9, up ? '#16a34a' : dn ? '#2563eb' : '#94a3b8'); line(x, [[BX0 + BW * v0 / mx[k], Y - 12], [BX0 + BW * v0 / mx[k], Y + 14]], '#334155', 2.5);
        txt(x, v.toFixed(dp), 790, Y + 6, { size: 15, w: 800, align: 'right' }); });
      caption(x, pk === 'u' ? 'The starting point' : pk === 't' ? 'Bigger stroke volume, lower resting heart rate, same maximum heart rate' : 'A much bigger stroke volume is the main difference');
    },
    body: learn(['Describe the main cardiovascular adaptations to endurance training', 'Explain why VO&#8322;max rises with training', 'Explain why resting heart rate falls but resting cardiac output does not'])
      + '<p class="big">Endurance training changes the heart and blood vessels in ways you can measure within weeks. The biggest change is a larger <strong>stroke volume</strong>.</p>'
      + box('look', 'Try it', '<p>Switch between the three profiles. Which numbers go up, which go down and which stay the same? Why does resting cardiac output hardly change?</p>')
      + keypts(['The left ventricle gets bigger and fills more (<strong>eccentric hypertrophy</strong>), so stroke volume rises at rest and at maximum.', 'Plasma volume rises within days to weeks, and red cell volume rises more slowly, so blood volume goes up (Convertino, 1991).', 'More blood and a bigger chamber mean more filling, and Frank&ndash;Starling does the rest.', 'Resting heart rate falls (<strong>training bradycardia</strong>) because each beat pumps more. Resting cardiac output stays about 5 L/min.', 'Maximum heart rate does not rise, so a higher maximal cardiac output comes from stroke volume.', 'More capillaries around muscle fibres help extraction, so the a&minus;v O&#8322; difference rises a little (Hellsten and Nyberg, 2015).'])
      + askRoom('Two athletes have the same VO&#8322;max, but one has a much higher maximum heart rate. Using the Fick equation, what must be different about the other athlete?', 'VO&#8322; = HR &times; SV &times; a&minus;v O&#8322; difference. If maximum heart rate is lower, the other athlete must have a larger stroke volume, a larger a&minus;v O&#8322; difference, or both.')
      + oops('Thinking a low resting heart rate means the heart is weak. In a trained athlete it usually means each beat pumps more blood, so fewer beats are needed. A low rate only needs checking if it comes with symptoms such as dizziness or fainting.')
      + stuck('<p><strong>Endurance and strength athletes.</strong> A review of 59 studies found that endurance-trained athletes tend to have a larger left ventricle chamber, while strength-trained athletes tend to have a relatively thicker wall (Pluim et al., 2000). Both had normal heart function.</p><p><strong>Blood vessels adapt too.</strong> Training widens the large arteries, adds capillaries in muscle and can improve the ability of arterioles to widen, especially in people whose vessels worked poorly before (Hellsten and Nyberg, 2015).</p><p><strong>Use it or lose it.</strong> When training stops, blood volume and stroke volume fall within weeks.</p>')
      + '<p class="srcnote">Typical rounded values for a young man, to show the pattern. Women&rsquo;s values are usually lower, mainly because of smaller hearts and blood volume. Elite values vary a lot.</p>'
      + chips(['Eccentric hypertrophy', 'Stroke volume', 'Training bradycardia', 'Plasma volume', 'Capillarisation', 'VO&#8322;max'])
      + say('<p>Endurance training enlarges the left ventricle and raises blood volume, so the heart fills more and stroke volume rises. Resting heart rate falls because each beat pumps more, while resting cardiac output stays about the same. Maximum heart rate does not change, so the higher maximal cardiac output and VO&#8322;max come mainly from the bigger stroke volume, helped by more capillaries in muscle.</p>'),
    q: { q: 'After endurance training, which of these usually stays about the same?', o: ['Maximum heart rate', 'Maximum stroke volume', 'Blood volume'], a: 0, why: 'Maximum heart rate depends mainly on age and does not rise with training. Stroke volume and blood volume both rise.' }
  };
})();

// ---------- 13. put it in order ----------
const S13 = (() => {
  const SETS = {
    route: { n: 'The route blood takes', head: 'A red cell has just delivered its oxygen to a muscle', end: 'From the body, through the heart and lungs, and back', c: ['Oxygen-poor blood returns in the venae cavae', 'Right atrium', 'Tricuspid valve', 'Right ventricle', 'Pulmonary valve', 'Pulmonary artery', 'Capillaries in the lungs', 'Pulmonary veins', 'Left atrium', 'Mitral valve', 'Left ventricle', 'Aortic valve', 'Aorta'], done: 'Now point to where the blood changes from oxygen-poor to oxygen-rich.' },
    beat: { n: 'One heartbeat', head: 'The heart is between beats', end: 'From the SA node to the next beat', c: ['The SA node fires', 'The impulse spreads across the atria (P wave)', 'The AV node delays the impulse', 'The atria contract and top up the ventricles', 'The impulse runs down the bundle of His and bundle branches', 'Purkinje fibres spread it through the ventricle walls (QRS)', 'The AV valves close (lub)', 'The semilunar valves open and blood is ejected', 'The ventricles repolarise (T wave) and relax', 'The semilunar valves close (dub)', 'The AV valves open and the ventricles fill'], done: 'Now mark which steps are electrical and which are mechanical.' },
    stand: { n: 'Standing up', head: 'An athlete stands up after lying on the physio couch', end: 'The baroreflex from start to finish', c: ['They stand up', 'Blood pools in the leg veins', 'Venous return and stroke volume fall', 'Blood pressure falls', 'Baroreceptors detect less stretch', 'The cardiovascular centre in the medulla responds', 'Vagal activity falls and sympathetic activity rises', 'Heart rate rises and arterioles narrow', 'Blood pressure recovers'], done: 'Now label each step as change, sensor, control centre, effector or feedback.' }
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
    body: learn(['Put the stages of blood flow, one heartbeat and the baroreflex in order', 'Link each stage to the structures that carry it out'])
      + '<p class="big">Can you follow the blood, the beat and the reflex all the way through without a diagram?</p>'
      + box('look', 'Run it as a class', '<p>Ask students to call out the next step before you click it. A wrong click shakes, so the room can see when they are off track. There are three chains to try.</p>')
      + keypts(['Blood passes through the heart twice on every lap: right side to the lungs, left side to the body.', 'Every beat starts at the SA node, and the electrical event always comes before the contraction.', 'Valves open and close because of pressure differences.', 'Cardiac output = stroke volume &times; heart rate, and blood pressure = cardiac output &times; resistance.', 'The baroreflex is negative feedback that keeps blood pressure steady within seconds.'])
      + askRoom('A rower goes from sitting still to a hard 2000 m piece. In 30 seconds, tell the story of their cardiovascular system from the start line to the finish.', 'A good answer includes the anticipatory rise in heart rate, the vagal brake coming off then sympathetic drive and adrenaline, more venous return from the muscle and respiratory pumps, a bigger stroke volume through Frank&ndash;Starling and stronger contraction, cardiac output rising four to five times, blood redirected to working muscle, systolic pressure rising and more oxygen extracted. After the finish, an active cool-down stops blood pooling.')
      + '<p>The matching lecture slides, with the blood pressure practical, are <a href="../cv-testing-deck/" target="_blank" rel="noopener">Cardiovascular Function and Testing</a>.</p>'
      + '<details class="stuck"><summary>References</summary><div class="refs">'
      + '<p>Betts, J.G. et al. (2022) <em>Anatomy and physiology 2e</em>. Houston, TX: OpenStax. Available at: <a href="https://openstax.org/books/anatomy-and-physiology-2e/pages/19-introduction" target="_blank" rel="noopener">openstax.org</a> (Accessed: 18 December 2026).</p>'
      + ref('Convertino, V.A. (1991)', '&lsquo;Blood volume: its adaptation to endurance training&rsquo;, <em>Medicine and Science in Sports and Exercise</em>, 23(12), pp. 1338&ndash;1348.')
      + ref('Cornelissen, V.A. and Smart, N.A. (2013)', '&lsquo;Exercise training for blood pressure: a systematic review and meta-analysis&rsquo;, <em>Journal of the American Heart Association</em>, 2(1), e004473.', '10.1161/JAHA.112.004473')
      + ref('Coyle, E.F. and Gonz&aacute;lez-Alonso, J. (2001)', '&lsquo;Cardiovascular drift during prolonged exercise: new perspectives&rsquo;, <em>Exercise and Sport Sciences Reviews</em>, 29(2), pp. 88&ndash;92.', '10.1097/00003677-200104000-00009')
      + ref('Ekblom, B. and Hermansen, L. (1968)', '&lsquo;Cardiac output in athletes&rsquo;, <em>Journal of Applied Physiology</em>, 25(5), pp. 619&ndash;625.', '10.1152/jappl.1968.25.5.619')
      + ref('Freeman, R. et al. (2011)', '&lsquo;Consensus statement on the definition of orthostatic hypotension, neurally mediated syncope and the postural tachycardia syndrome&rsquo;, <em>Clinical Autonomic Research</em>, 21(2), pp. 69&ndash;72.', '10.1007/s10286-011-0119-5')
      + ref('Gledhill, N., Cox, D. and Jamnik, R. (1994)', '&lsquo;Endurance athletes&rsquo; stroke volume does not plateau: major advantage is diastolic function&rsquo;, <em>Medicine and Science in Sports and Exercise</em>, 26(9), pp. 1116&ndash;1121.')
      + ref('Hellsten, Y. and Nyberg, M. (2015)', '&lsquo;Cardiovascular adaptations to exercise training&rsquo;, <em>Comprehensive Physiology</em>, 6(1), pp. 1&ndash;32.', '10.1002/cphy.c140080')
      + ref('Levine, B.D. (2008)', '&lsquo;VO2max: what do we know, and what do we still need to know?&rsquo;, <em>The Journal of Physiology</em>, 586(1), pp. 25&ndash;34.', '10.1113/jphysiol.2007.147629')
      + ref('Pluim, B.M. et al. (2000)', '&lsquo;The athlete&rsquo;s heart. A meta-analysis of cardiac structure and function&rsquo;, <em>Circulation</em>, 101(3), pp. 336&ndash;344.', '10.1161/01.cir.101.3.336')
      + ref('Tanaka, H., Monahan, K.D. and Seals, D.R. (2001)', '&lsquo;Age-predicted maximal heart rate revisited&rsquo;, <em>Journal of the American College of Cardiology</em>, 37(1), pp. 153&ndash;156.', '10.1016/s0735-1097(00)01054-8')
      + '<p>Journal article details from PubMed.</p></div></details>'
  };
})();

// ---------- page ----------
// Change the order of the steps here.
const ST = [S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13];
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
