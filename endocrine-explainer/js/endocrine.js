// The Endocrine System.
// Big picture first, then down to one hormone and back up to the whole body in exercise: why it matters -> fast and slow
// control -> gland map -> hormone types -> lock and key -> feedback -> hypothalamus and pituitary -> thyroid and calcium ->
// adrenals and stress -> pancreas and glucose -> a three hour ride -> training -> put it in order.
// Each step is a simplified, slowed-down animation drawn on an 800 x 500 canvas (same engine as emg-explainer/js/nervous.js),
// with learning points, key points, an "Ask the room" question and a common mistake for teaching it in a lecture.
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
const DM = 'Dr Matt and Dr Mike';
const VIDS = [
  [['gpK5EC_Zme8', 'Introduction to the endocrine system', 'Ben Jane', 420], ['vLCg_kyuyw4', 'Overview of the endocrine system', DM, 1058, 439]],
  [['b6m35PlH7t8', 'Endocrine system and nervous system compared', DM, 238]],
  [['czS7-JF1kOE', 'Endocrine glands and cells', DM, 353]],
  [['f_Z1zsR9lFM', 'Introduction to the endocrine system', 'Khan Academy', 576], ['91Gzi3-xxzY', 'Principles of endocrine physiology', DM, 1159, 845]],
  [['emvHaBiRY8Q', 'The endocrine system and receptors', 'Amoeba Sisters', 563]],
  [['5Hq4eoqsVbk', 'Control of hormone release', DM, 190], ['YE-a7XiEYB4', 'FSH and LH (gonadotropins)', DM, 657]],
  [['FDatRYxlgQI', 'The anterior pituitary gland', DM, 259], ['fqz4WOwfz4Q', 'The hypothalamic pituitary axis', DM, 264], ['JBUA1NcRchs', 'Dehydration and ADH', DM, 584], ['2JNrEnUWX4s', 'Hypothalamic and pituitary hormones', DM, 1688], ['zJu6CsuFSpg', 'Introduction to the endocrine system', DM, 2040, 1855]],
  [['uxCw4qovZXE', 'Calcium and phosphate balance', DM, 690], ['0kbKre47qdk', 'Calcium and phosphate absorption', DM, 1022], ['BsXMjOK5IR8', 'PTH and vitamin D', DM, 1268], ['FCngwKqLaT0', 'The thyroid gland and its hormones', DM, 2185], ['C4q4YkRokVs', 'Thyroid hormone explained', DM, 2321]],
  [['FOxJIDCyaPY', 'ACTH and the adrenal gland', DM, 313], ['-6MFCy_dFew', 'Corticosteroids (glucocorticoids)', DM, 323], ['e7uGKpRTk1U', 'Anti-inflammatory steroids', DM, 327], ['T5ScIqPnqf8', 'Stress physiology and cortisol', DM, 1822]],
  [['-hTWA2SKYbM', 'Type 2 diabetes', DM, 489], ['ksomgJMqxgI', 'Insulin secretion', DM, 900], ['ECAZ8hjeASI', 'Types of diabetes', DM, 913], ['r-sDGEswYQY', 'Type 1 and type 2 diabetes compared', DM, 2723]],
  [], [],
  [['jkFfuSV5jNQ', 'The whole endocrine system, a podcast for revision', DM, 9567]]
];
const clockOf = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const lengthOf = (s) => { const m = Math.round(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' hr ' + (m % 60) + ' min'; };
const vids = (k) => !VIDS[k] || !VIDS[k].length ? '' : '<section class="vids" aria-labelledby="vh' + k + '"><h3 id="vh' + k + '">Videos for this step</h3><p class="small muted">Optional. Pick one to watch it here.</p><div class="vbtns">'
  + VIDS[k].map(([id, t, by, len, st], i) => '<button type="button" class="vb" data-v="' + i + '" aria-pressed="false"><span>' + t + '</span><small>' + lengthOf(len) + ' &middot; ' + by + '</small></button>').join('')
  + '</div><div class="vbox" hidden><div class="vframe"></div><p class="small muted vcap"></p></div></section>';

// ---------- endocrine drawing helpers ----------
// Each hormone type keeps one shape and colour all the way through: peptide = blue circle, steroid = orange hexagon, amine = purple triangle.
const HC = { pep: C.pep, ster: C.ster, amine: C.amine };
function horm(x, kind, X, Y, r, col) {
  const c = col || HC[kind]; r = r || 8; x.beginPath();
  if (kind === 'ster') { for (let i = 0; i < 6; i++) x.lineTo(X + r * 1.1 * Math.cos(i * Math.PI / 3), Y + r * 1.1 * Math.sin(i * Math.PI / 3)); x.closePath(); }
  else if (kind === 'amine') { x.moveTo(X, Y - r * 1.15); x.lineTo(X + r * 1.1, Y + r * 0.85); x.lineTo(X - r * 1.1, Y + r * 0.85); x.closePath(); }
  else x.arc(X, Y, r, 0, 7);
  x.fillStyle = c; x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 1.5; x.stroke();
}
const shape = (x, d, fill, stroke, lw) => { const p = new Path2D(d); if (fill) { x.fillStyle = fill; x.fill(p); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw || 2; x.stroke(p); } };
// Simple organ pictures, each drawn about 80 px wide around (0, 0).
const ORG = {
  heart: (x) => shape(x, 'M0,30 C-60,-8 -30,-52 0,-22 C30,-52 60,-8 0,30 Z', '#e11d48', '#9f1239'),
  liver: (x) => shape(x, 'M-44,-6 C-46,-30 -10,-30 10,-26 C30,-24 48,-20 46,-8 C40,4 14,6 0,14 C-14,26 -40,26 -44,-6 Z', '#b45309', '#78350f'),
  kidney: (x) => { shape(x, 'M-22,-28 C6,-34 6,34 -22,28 C-34,26 -30,12 -28,0 C-30,-12 -34,-26 -22,-28 Z', '#b91c1c', '#7f1d1d'); shape(x, 'M22,-28 C-6,-34 -6,34 22,28 C34,26 30,12 28,0 C30,-12 34,-26 22,-28 Z', '#b91c1c', '#7f1d1d'); },
  adrenal: (x) => { ORG.kidney(x); shape(x, 'M-30,-24 Q-18,-50 -2,-24 Q-16,-34 -30,-24 Z', '#fbbf24', '#b45309'); shape(x, 'M30,-24 Q18,-50 2,-24 Q16,-34 30,-24 Z', '#fbbf24', '#b45309'); },
  bone: (x) => { shape(x, 'M-30,-8 L30,-8 A10,10 0 1 1 40,0 A10,10 0 1 1 30,8 L-30,8 A10,10 0 1 1 -40,0 A10,10 0 1 1 -30,-8 Z', '#fafaf9', '#a8a29e'); },
  muscle: (x) => { shape(x, 'M-48,0 C-26,-24 26,-24 48,0 C26,24 -26,24 -48,0 Z', '#fca5a5', '#dc2626'); for (let i = -2; i <= 2; i++) line(x, [[i * 13, -14], [i * 13, 14]], 'rgba(185,28,28,.3)', 1.5); },
  pancreas: (x) => shape(x, 'M-42,4 C-44,-14 -24,-16 -12,-8 C6,-4 22,-18 44,-14 C46,-6 26,2 10,8 C-6,16 -20,22 -30,20 C-40,18 -42,12 -42,4 Z', '#fbbf24', '#b45309'),
  thyroid: (x) => shape(x, 'M-6,-2 C-10,-30 -34,-32 -32,-4 C-32,18 -18,28 -8,12 L8,12 C18,28 32,18 32,-4 C34,-32 10,-30 6,-2 Z', '#f87171', '#b91c1c'),
  para: (x) => { x.globalAlpha *= 0.45; ORG.thyroid(x); x.globalAlpha /= 0.45; [[-20, -14], [20, -14], [-20, 8], [20, 8]].forEach(([a, b]) => { dot(x, a, b, 5.5, '#15803d'); }); },
  brain: (x) => brainShape(x, 0, 0, 0.42, '#e0e7ff', C.brain),
  pituitary: (x) => { line(x, [[0, -30], [0, -8]], '#6366f1', 7); x.beginPath(); x.ellipse(-9, 8, 17, 16, 0, 0, 7); x.fillStyle = '#a78bfa'; x.fill(); x.beginPath(); x.ellipse(13, 8, 11, 14, 0, 0, 7); x.fillStyle = '#c4b5fd'; x.fill(); },
  ovary: (x) => [-24, 24].forEach((a) => { x.beginPath(); x.ellipse(a, 0, 17, 12, 0, 0, 7); x.fillStyle = '#f9a8d4'; x.fill(); x.strokeStyle = '#be185d'; x.lineWidth = 2; x.stroke(); dot(x, a - 4, -2, 3.5, '#be185d'); dot(x, a + 6, 3, 2.5, '#be185d'); }),
  testis: (x) => [-14, 14].forEach((a) => { x.beginPath(); x.ellipse(a, 0, 11, 15, 0, 0, 7); x.fillStyle = '#bae6fd'; x.fill(); x.strokeStyle = '#0369a1'; x.lineWidth = 2; x.stroke(); }),
  uterus: (x) => shape(x, 'M-30,-22 C-12,-34 12,-34 30,-22 C24,0 12,10 8,30 L-8,30 C-12,10 -24,0 -30,-22 Z', '#f9a8d4', '#be185d'),
  gut: (x) => { const p = []; for (let i = 0; i <= 40; i++) p.push([-38 + i * 1.9, 14 * Math.sin(i / 3)]); line(x, p, '#b45309', 13); line(x, p, '#fbbf24', 9); },
  fat: (x) => [[-18, 6], [16, 8], [0, -14]].forEach(([a, b]) => { dot(x, a, b, 17, '#fde68a'); x.strokeStyle = '#d97706'; x.lineWidth = 1.5; x.stroke(); }),
  cells: (x) => [[-26, -8], [0, 8], [26, -10], [-12, 20], [18, 20]].forEach(([a, b]) => { x.beginPath(); x.ellipse(a, b, 15, 10, 0, 0, 7); x.fillStyle = '#ef4444'; x.fill(); x.beginPath(); x.ellipse(a, b, 7, 4, 0, 0, 7); x.fillStyle = '#b91c1c'; x.fill(); })
};
function organ(x, k, X, Y, s, dim) { x.save(); x.translate(X, Y); x.scale(s || 1, s || 1); if (dim) x.globalAlpha = dim; ORG[k](x); x.restore(); }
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
function axes(x, X, Y, W, H, xl, yl) { line(x, [[X, Y], [X, Y + H], [X + W, Y + H]], '#334155', 2); if (xl) txt(x, xl, X + W, Y + H + 18, { size: 12, align: 'right', col: C.muted, w: 600 }); if (yl) { x.save(); x.translate(X - 9, Y + H / 2); x.rotate(-Math.PI / 2); txt(x, yl, 0, 0, { size: 12, align: 'center', col: C.muted, w: 600 }); x.restore(); } return (u, v) => [X + u * W, Y + H - v * H]; }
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

// ---------- 1. why hormones matter ----------
const S1 = (() => {
  const SC = [
    { k: 'On the start line', m: 'Stress', d: 1, i: 'The brain senses the stress of the race', g: 'adrenal', gn: 'Adrenal medulla', h: 'Adrenaline', kind: 'amine', o: 'heart', r: 'The heart beats faster and harder and glycogen is broken down', w: 'Seconds', tf: 0.08 },
    { k: 'Two hours into a ride', m: 'Blood glucose', d: -1, i: 'Blood glucose starts to fall', g: 'pancreas', gn: 'Pancreas', h: 'Glucagon', kind: 'pep', o: 'liver', r: 'The liver releases glucose back into the blood', w: 'Minutes', tf: 0.3 },
    { k: 'A hot match', m: 'Body water', d: -1, i: 'Sweating makes the blood more concentrated', g: 'pituitary', gn: 'Posterior pituitary', h: 'Antidiuretic hormone', kind: 'pep', o: 'kidney', r: 'The kidneys hold on to more water', w: 'Minutes', tf: 0.36 },
    { k: 'Training at altitude', m: 'Oxygen', d: -1, i: 'Less oxygen reaches the kidneys', g: 'kidney', gn: 'Kidneys', h: 'Erythropoietin (EPO)', kind: 'pep', o: 'cells', r: 'Bone marrow makes more red blood cells', w: 'Days to weeks', tf: 0.86 }
  ];
  let pick = 0; const CYC = 9, BX = [30, 290, 550], BW = 220;
  return {
    title: 'Why hormones matter in sport',
    controls: () => '<span class="lbl">Pick a moment:</span>' + pickBtns('sc', SC.map((s, i) => [i, s.k]), pick),
    bind(el) { bindPick(el, 'sc', (v) => { pick = +v; restart(); }); },
    draw(x, t) {
      const ph = t % CYC, s = SC[pick], act = ph < 2 ? 0 : ph < 4 ? 1 : ph < 5.6 ? 1.5 : 2;
      txt(x, s.k, VW / 2, 34, { w: 800, size: 22, align: 'center' });
      [['1. Something changes', s.i, C.sens], ['2. A gland responds', s.gn + (s.g === 'kidney' ? ' release ' : ' releases ') + s.h[0].toLowerCase() + s.h.slice(1), HC[s.kind]], ['3. The target acts', s.r, C.mot]].forEach(([h, b, col], i) => {
        const on = act === i, X = BX[i]; rr(x, X, 52, BW, 230, 16, on ? hexA(col, 0.1) : '#f8fafc', on ? col : '#cbd5e1', on ? 3 : 1.5);
        txt(x, h, X + BW / 2, 80, { w: 800, size: 17, align: 'center', col: on ? col : C.ink });
        wrap(x, b, X + 16, 218, BW - 32, 20, { size: 15, w: on ? 600 : 400, col: on ? C.ink : C.muted });
      });
      dial(x, BX[0] + BW / 2, 152, 48, s.d * 0.95 * ease(seg(ph, 0.3, 1.5)), s.m);
      organ(x, s.g, BX[1] + BW / 2, 142, 1.15 + (act === 1 ? 0.08 * Math.sin(ph * 9) : 0), act === 1 ? 1 : 0.6);
      const beat = act === 2 ? 1.2 + 0.14 * Math.abs(Math.sin(ph * (s.o === 'heart' ? 9 : 3))) : 1.15;
      organ(x, s.o, BX[2] + BW / 2, 140, beat, act === 2 ? 1 : 0.6);
      vessel(x, 20, 780, 316, 372, t, 55); txt(x, 'Bloodstream', 32, 308, { size: 13, w: 700, col: '#b91c1c' });
      for (let i = 0; i < 9; i++) {
        const u = seg(ph, 2.3 + i * 0.2, 5 + i * 0.2); if (u <= 0 || u >= 1) continue;
        const p = along([[400, 262], [400, 344 - (i % 3) * 9 + 9], [660, 344 - (i % 3) * 9 + 9], [660, 270]], ease(u)); horm(x, s.kind, p[0], p[1], 8);
      }
      txt(x, 'How long does it take?', 30, 424, { size: 13, w: 700 });
      line(x, [[200, 419], [770, 419]], '#cbd5e1', 6);
      ['seconds', 'minutes', 'hours', 'days', 'weeks'].forEach((l, i) => { const X = 222 + i * 131; dot(x, X, 419, 5, '#94a3b8'); txt(x, l, X, 444, { size: 12, align: 'center', col: C.muted }); });
      const mx = lerp(222, 746, s.tf); dot(x, mx, 419, 9, HC[s.kind], hexA(HC[s.kind], 0.25)); tag(x, s.w, mx, 401, HC[s.kind], mx < 280 ? 'left' : 'center');
      caption(x, act === 0 ? 'Something moves away from its normal range' : act === 1 ? 'An endocrine gland releases a hormone into the blood' : act === 1.5 ? 'The blood carries it all around the body' : 'Only cells with the right receptor respond');
    },
    body: learn(['Describe what a hormone is and what the endocrine system does', 'Explain how hormones help the body cope with exercise, using examples from sport'])
      + '<p class="big">You cannot feel most of it happening, but every training session is run by chemistry. A <strong>hormone</strong> is a chemical messenger released into the blood by an <strong>endocrine gland</strong>. It travels everywhere but only changes cells with a matching <strong>receptor</strong>.</p>'
      + box('look', 'Try it', '<p>Pick each moment in turn. The three stages are always the same. What changes is the gland, the hormone, the target and how long it takes.</p>')
      + keypts(['The <strong>endocrine system</strong> is a set of glands that release hormones into the blood.', 'It works with the nervous system to keep the body in balance (<strong>homeostasis</strong>).', 'Exercise pushes the body out of balance. Hormones release fuel, protect fluid and later help the body adapt.', 'Some effects take seconds (adrenaline). Others take days or weeks (EPO).'])
      + askRoom('A midfielder plays 90 minutes on a hot day without drinking much. Name the change, the gland, the hormone and the target.', 'Change: sweating lowers body water, so the blood becomes more concentrated. Gland: the posterior pituitary releases antidiuretic hormone (ADH), which is made in the hypothalamus. Target: the kidneys hold on to more water, so there is less, darker urine.')
      + oops('Mixing up endocrine and exocrine. <strong>Endocrine</strong> glands release hormones into the blood. <strong>Exocrine</strong> glands release their product through a duct onto a surface, such as sweat or digestive enzymes. The pancreas does both.')
      + stuck('<p><strong>Not just glands.</strong> The heart, kidneys, fat tissue, gut and even contracting muscle also release hormones or hormone-like messengers. The classic glands are the ones whose main job is making hormones.</p><p><strong>Tiny amounts.</strong> Hormones work at very low concentrations in the blood. Step 5 shows how one molecule can still have a large effect.</p>')
      + '<details class="stuck lect"><summary>Lecturer notes on running this as a lecture</summary><div>'
      + '<p><strong>Session learning outcomes.</strong> By the end of the session, students should be able to:</p><ol><li>Describe how hormonal control differs from nervous control</li><li>Identify the main endocrine glands, their hormones and their effects</li><li>Explain how peptide, steroid and amine hormones travel and act on their target cells</li><li>Explain negative and positive feedback using examples</li><li>Describe how the hypothalamus and pituitary control other glands</li><li>Explain how hormones control blood glucose and blood calcium</li><li>Describe how hormones respond to exercise and apply this to training</li></ol>'
      + '<p><strong>A suggested order.</strong> Change the minutes to suit your session.</p><table class="sum"><tr><th>Steps</th><th>Topic</th><th>Minutes</th></tr><tr><td>1 to 3</td><td>What hormones do, nerves or hormones, gland map</td><td>10</td></tr><tr><td>4 to 6</td><td>Hormone types (card sort), lock and key, feedback</td><td>14</td></tr><tr><td>7 to 8</td><td>Hypothalamus and pituitary, thyroid and calcium</td><td>8</td></tr><tr><td>9 to 10</td><td>Adrenals and stress, pancreas and glucose</td><td>12</td></tr><tr><td>11 to 13</td><td>The three hour ride, training, put it in order</td><td>12</td></tr></table>'
      + '<p><strong>Tips.</strong> Press <kbd>P</kbd> (or the Presenter view button) for a large diagram on the projector, and use the <kbd>&larr;</kbd> <kbd>&rarr;</kbd> keys to change step. Steps 5 and 7 have a one stage at a time mode. Step 3 has a find the gland game that works well as a whole-class shout-out, and step 11 hides each hormone until the room has predicted it.</p></div></details>'
      + chips(['Hormone', 'Endocrine gland', 'Target cell', 'Receptor', 'Homeostasis'])
      + say('<p>The endocrine system is a group of glands that release hormones into the blood. The blood carries each hormone around the whole body, but only target cells with the matching receptor respond. Hormones help keep the body in balance, which matters most when exercise disturbs it.</p>'),
    q: { q: 'A hormone reaches almost every cell in the body. Why do only some cells respond?', o: ['Only target cells have the matching receptor', 'The blood only takes it to some cells', 'The hormone chooses which cells to enter'], a: 0, why: 'The blood carries hormones everywhere. A cell only responds if it has a receptor that fits that hormone.' }
  };
})();

// ---------- 2. nerves or hormones ----------
const S2 = (() => {
  let show = 'both'; const CYC = 14, ON = 1, OFF = 5;
  const nv = (t) => seg(t, ON + 0.1, ON + 0.25) * (1 - seg(t, OFF, OFF + 0.2)), hv = (t) => ease(seg(t, 3, 6)) * (1 - ease(seg(t, 7.5, 13)));
  return {
    title: 'Nerves or hormones',
    controls: () => '<span class="lbl">Show:</span>' + pickBtns('sh', [['both', 'Both'], ['n', 'Nerve signal'], ['h', 'Hormone signal']], show),
    bind(el) { bindPick(el, 'sh', (v) => { show = v; restart(); }); },
    draw(x, t) {
      const p = t % CYC, N = show !== 'h', H = show !== 'n', sig = p > ON && p < OFF;
      // nerve lane
      x.globalAlpha = N ? 1 : 0.18;
      txt(x, 'Nervous system', 24, 30, { w: 800, size: 16, col: '#b45309' }); txt(x, 'a private wire to one target', 166, 30, { size: 13, col: C.muted });
      line(x, [[92, 82], [640, 82]], '#fde68a', 12); line(x, [[92, 82], [640, 82]], '#d97706', 2);
      dot(x, 78, 82, 26, '#fde68a'); x.strokeStyle = '#d97706'; x.lineWidth = 2; x.stroke(); dot(x, 78, 82, 9, '#f59e0b');
      if (sig && N) for (let i = 0; i < 3; i++) { const u = ((p - ON) * 1.9 + i / 3) % 1; pulse(x, [lerp(100, 640, u), 82]); }
      const sq = 1 + 0.35 * nv(p); x.save(); x.translate(704, 82); x.scale(1.3 / sq, 1.3 * sq); ORG.muscle(x); x.restore();
      txt(x, 'One muscle', 704, 132, { size: 13, w: 700, align: 'center', col: '#b91c1c' });
      // hormone lane
      x.globalAlpha = H ? 1 : 0.18;
      txt(x, 'Endocrine system', 24, 164, { w: 800, size: 16, col: C.pep }); txt(x, 'a broadcast through the blood to every cell', 180, 164, { size: 13, col: C.muted });
      vessel(x, 120, 780, 186, 234, t, 45); organ(x, 'thyroid', 66, 210, 1.1);
      if (H) for (let i = 0; i < 16; i++) { const t0 = ON + i * 0.26, u = seg(p, t0, t0 + 6.4); if (u <= 0 || u >= 1) continue; horm(x, 'pep', lerp(90, 790, u), 210 + 13 * Math.sin(i * 2.4 + u * 5), 7); }
      for (let i = 0; i < 7; i++) {
        const X = 160 + i * 94, hit = i % 2 === 1 || i === 4, on = hit ? hv(p - (i - 3) * 0.25) : 0;
        rr(x, X - 36, 250, 72, 38, 12, on > 0.05 ? hexA(C.good, 0.15 + 0.5 * on) : '#f1f5f9', hit ? C.good : '#cbd5e1', hit ? 2.5 : 1.5);
        if (hit) { x.beginPath(); x.arc(X, 250, 9, 0, Math.PI); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = C.pep; x.lineWidth = 3; x.stroke(); }
        txt(x, hit ? (on > 0.3 ? 'responds' : 'receptor') : 'no receptor', X, 278, { size: 11, w: 600, align: 'center', col: hit ? '#14532d' : C.muted });
      }
      x.globalAlpha = 1;
      // response over time
      const f = axes(x, 60, 316, 710, 120, 'time (not to scale)', 'response');
      const a = f(ON / CYC, 0)[0], b = f(OFF / CYC, 0)[0]; x.fillStyle = '#f1f5f9'; x.fillRect(a, 316, b - a, 119); txt(x, 'signal on', (a + b) / 2, 429, { size: 12, w: 700, align: 'center', col: C.muted });
      const u = p / CYC; if (N) line(x, curve(f, (q) => 0.78 * nv(q * CYC), u, 400), '#d97706', 4); if (H) line(x, curve(f, (q) => 0.7 * hv(q * CYC), u), C.pep, 4);
      if (N && p > 2) txt(x, 'nerve', f(0.25, 0.83)[0], f(0, 0.83)[1], { size: 13, w: 700, col: '#b45309' }); if (H && p > 7) txt(x, 'hormone', f(0.46, 0.76)[0], f(0, 0.76)[1], { size: 13, w: 700, col: C.pep });
      line(x, [[f(u, 0)[0], 316], [f(u, 0)[0], 436]], '#94a3b8', 1.5, [4, 4]);
      caption(x, p < ON ? 'Ready' : p < 3 ? (N ? 'The nerve has already done its job' : 'The hormone is still travelling in the blood') : p < OFF ? 'Hormone effects build up as it reaches more cells' : p < 8 ? 'The signal stops. The nerve response ends at once' : 'The hormone effect carries on long after the signal stops');
    },
    body: learn(['Describe how nervous and hormonal control differ in speed, reach and duration', 'Explain why sport needs both'])
      + '<p class="big">A nerve is like a phone call, direct and instant. A hormone is like a radio broadcast. It goes out everywhere, but only cells tuned to that station pick it up.</p>'
      + box('look', 'Try it', '<p>Watch both lanes, then show one at a time. Ask the room which one is finished first and which one lasts longer, and look at what happens on the graph when the signal stops.</p>')
      + '<table class="sum txt"><tr><th></th><th>Nervous system</th><th>Endocrine system</th></tr><tr><td>Message</td><td>Action potentials and neurotransmitters</td><td>Hormones</td></tr><tr><td>Route</td><td>Along neurons to one place</td><td>In the blood, to every cell</td></tr><tr><td>Speed</td><td>Milliseconds</td><td>Seconds to days</td></tr><tr><td>Lasts</td><td>Stops almost at once</td><td>Minutes to weeks</td></tr><tr><td>Sport example</td><td>Reacting to the gun</td><td>Releasing fuel over a marathon</td></tr></table>'
      + keypts(['Nervous control is <strong>fast, precise and short</strong>.', 'Hormonal control is usually <strong>slower, widespread and longer lasting</strong>.', 'A hormone is broadcast to every cell, but only cells with the receptor respond.', 'The two systems meet at the <strong>hypothalamus</strong> (step 7) and the <strong>adrenal medulla</strong> (step 9).'])
      + askRoom('You trip on a trail run and catch yourself. Your heart is still pounding a minute later. Which part was nerves and which part was hormones?', 'Catching yourself was nervous control, over in a fraction of a second. The pounding heart began with sympathetic nerves and was kept going by adrenaline in the blood, which takes a little while to clear.')
      + oops('Thinking all hormones are slow. Adrenaline acts within seconds because nerves trigger its release directly and it works on receptors that are already there.')
      + stuck('<p><strong>Where the two overlap.</strong> Noradrenaline is a neurotransmitter when a sympathetic neuron releases it at a synapse, and a hormone when the adrenal medulla releases it into the blood. The molecule is the same. What differs is how it is delivered.</p>')
      + chips(['Nervous control', 'Hormonal control', 'Target cell', 'Duration', 'Specificity'])
      + say('<p>Nerves send fast, precise messages to one place and the effect stops almost at once. Hormones travel in the blood to the whole body, take longer to act and last longer. Sport needs both, nerves to move and hormones to manage fuel, fluid and recovery.</p>'),
    q: { q: 'Which job suits hormonal control best?', o: ['Keeping glucose available during a three hour ride', 'Pulling your hand away from a hot pan', 'Timing a volleyball block'], a: 0, why: 'Supplying fuel over hours needs a widespread, long lasting signal. The other two need a fast, precise response from the nervous system.' }
  };
})();

// ---------- 3. gland map ----------
const S3 = (() => {
  // p = where it sits on the body, l = label position, s = label side
  const G = [
    { k: 'hyp', n: 'Hypothalamus', o: 'brain', p: [214, 52], l: [10, 46], s: 'l', h: [['Releasing hormones', 'pep', 'tell the pituitary what to do'], ['ADH and oxytocin', 'pep', 'made here, stored in the pituitary']], sp: 'Links the brain to the endocrine system. It senses temperature, body water and stress during exercise.' },
    { k: 'pit', n: 'Pituitary', o: 'pituitary', p: [222, 66], l: [330, 46], s: 'r', h: [['Growth hormone', 'pep', 'growth, repair and using fat as fuel'], ['TSH, ACTH, LH, FSH', 'pep', 'switch on other glands'], ['ADH', 'pep', 'kidneys keep water']], sp: 'Growth hormone rises in deep sleep and in hard exercise. ADH protects body water when you sweat.' },
    { k: 'thy', n: 'Thyroid', o: 'thyroid', p: [214, 112], l: [10, 106], s: 'l', h: [['T3 and T4', 'amine', 'set the metabolic rate'], ['Calcitonin', 'pep', 'lowers blood calcium']], sp: 'Sets how much energy you use at rest. Too little thyroid hormone causes tiredness and poor recovery.' },
    { k: 'par', n: 'Parathyroids', o: 'para', p: [224, 120], l: [330, 106], s: 'r', h: [['Parathyroid hormone', 'pep', 'raises blood calcium']], sp: 'Four tiny glands behind the thyroid. Blood calcium must stay steady for muscles to contract and nerves to fire.' },
    { k: 'adr', n: 'Adrenals', o: 'adrenal', p: [200, 212], l: [10, 196], s: 'l', h: [['Adrenaline, noradrenaline', 'amine', 'from the medulla, fight or flight'], ['Cortisol', 'ster', 'from the cortex, releases fuel'], ['Aldosterone', 'ster', 'from the cortex, keeps sodium']], sp: 'The stress glands. They raise heart rate, release fuel and help hold on to salt and water.' },
    { k: 'pan', n: 'Pancreas', o: 'pancreas', p: [232, 226], l: [330, 196], s: 'r', h: [['Insulin', 'pep', 'lowers blood glucose'], ['Glucagon', 'pep', 'raises blood glucose']], sp: 'Keeps blood glucose steady after a meal and during long exercise.' },
    { k: 'kid', n: 'Kidneys', o: 'kidney', p: [198, 246], l: [10, 250], s: 'l', h: [['Erythropoietin (EPO)', 'pep', 'bone marrow makes red blood cells'], ['Renin', 'pep', 'an enzyme that leads to aldosterone']], sp: 'Not a classic gland, but EPO raises red blood cells at altitude. Synthetic EPO is banned in sport.' },
    { k: 'ova', n: 'Ovaries', o: 'ovary', p: [196, 284], l: [10, 304], s: 'l', h: [['Oestrogen', 'ster', 'menstrual cycle and bone health'], ['Progesterone', 'ster', 'prepares the uterus']], sp: 'Oestrogen protects bone. Too little energy for the training load can disturb the cycle and raise injury risk.' },
    { k: 'tes', n: 'Testes', o: 'testis', p: [214, 314], l: [330, 304], s: 'r', h: [['Testosterone', 'ster', 'muscle, bone and sperm production']], sp: 'Testosterone helps build muscle protein. The ovaries and adrenals also make small amounts.' }
  ];
  const Q = [['adr', 'adrenaline'], ['pan', 'insulin'], ['adr', 'cortisol'], ['pit', 'growth hormone'], ['thy', 'T3 and T4'], ['par', 'parathyroid hormone'], ['pan', 'glucagon'], ['kid', 'erythropoietin (EPO)'], ['tes', 'most of the testosterone in men'], ['ova', 'most of the oestrogen in women before the menopause'], ['thy', 'calcitonin'], ['adr', 'aldosterone'], ['hyp', 'the releasing hormones that control the pituitary'], ['pit', 'ACTH']];
  let mode = 'tour', sel = 0, qi = 0, right = 0, tries = 0, fb = '', fbT = 0, wrong = null, qs = Q.map((_, i) => i);
  const shuffle = () => { for (let i = qs.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [qs[i], qs[j]] = [qs[j], qs[i]]; } qi = 0; right = 0; tries = 0; fb = ''; wrong = null; };
  const LW = 104;
  function body(x) {
    const limb = (pts, w) => { line(x, pts, '#94a3b8', w + 4); }, fill = (pts, w) => line(x, pts, '#eef2f7', w);
    const L = [[[[214, 84], [214, 120]], 30], [[[166, 152], [146, 220], [138, 296]], 25], [[[262, 152], [282, 220], [290, 296]], 25], [[[190, 310], [184, 384], [182, 448]], 36], [[[238, 310], [244, 384], [246, 448]], 36]];
    const torso = new Path2D('M160,142 Q214,120 268,142 Q274,160 262,200 Q256,240 262,272 Q264,312 256,322 L172,322 Q164,312 166,272 Q172,240 166,200 Q154,160 160,142 Z');
    L.forEach(([p, w]) => limb(p, w)); x.strokeStyle = '#94a3b8'; x.lineWidth = 4; x.stroke(torso); x.beginPath(); x.ellipse(214, 58, 30, 36, 0, 0, 7); x.stroke();
    L.forEach(([p, w]) => fill(p, w)); x.fillStyle = '#eef2f7'; x.fill(torso); x.beginPath(); x.ellipse(214, 58, 30, 36, 0, 0, 7); x.fill();
  }
  const SC = { hyp: 0.42, pit: 0.3, thy: 0.42, par: 0.3, adr: 0.75, pan: 0.6, kid: 0.75, ova: 0.6, tes: 0.5 };
  const name = (k) => G.find((g) => g.k === k).n;
  return {
    title: 'The gland map',
    controls: () => pickBtns('md', [['tour', 'Take the tour'], ['pick', 'Explore'], ['find', 'Find the gland']], mode) + (mode === 'find' ? '<span class="score">' + right + ' of ' + tries + ' right first time</span>' : ''),
    bind(el) { el.querySelectorAll('[data-md]').forEach((b) => (b.onclick = () => { mode = b.dataset.md; if (mode === 'find') shuffle(); restart(); refreshCtrls(); })); },
    click(X, Y) {
      let k = G.findIndex((g) => Math.abs(X - (g.l[0] + LW / 2)) < LW / 2 + 4 && Math.abs(Y - g.l[1]) < 18);
      if (k < 0) { let d = 18; G.forEach((g, i) => { const e = Math.hypot(X - g.p[0], Y - g.p[1]); if (e < d) { d = e; k = i; } }); }
      if (k < 0) return;
      if (mode !== 'find') { if (mode !== 'pick') { mode = 'pick'; refreshCtrls(); } sel = k; return; }
      if (fb === 'yes' || qi >= qs.length) return;
      if (G[k].k === Q[qs[qi]][0]) { tries++; if (wrong === null) right++; fb = 'yes'; fbT = performance.now(); sel = k; refreshCtrls(); } else { wrong = k; fb = 'no'; }
    },
    draw(x, t) {
      if (mode === 'tour') sel = Math.floor(t / 5) % G.length;
      if (mode === 'find' && fb === 'yes' && performance.now() - fbT > 2600) { qi++; fb = ''; wrong = null; }
      const find = mode === 'find', show = !find || fb === 'yes', g = G[sel];
      body(x);
      [1, 0, 2, 3, 6, 4, 5, 7, 8].forEach((i) => { const q = G[i], on = show && i === sel; if (q.k === 'hyp') organ(x, 'brain', 214, 46, 0.6, 0.5); organ(x, q.o, q.k === 'adr' || q.k === 'kid' ? 214 : q.p[0], q.k === 'adr' ? 238 : q.p[1], SC[q.k] * (on ? 1.15 : 1), on ? 1 : show && !find ? 0.5 : 0.85); });
      if (show) { const r = 15 + 4 * Math.sin(t * 5); x.beginPath(); x.arc(g.p[0], g.p[1], r, 0, 7); x.strokeStyle = '#dc2626'; x.lineWidth = 3; x.stroke(); }
      G.forEach((q, i) => {
        const on = show && i === sel, bad = find && wrong === i && fb === 'no', edge = q.s === 'l' ? q.l[0] + LW : q.l[0];
        line(x, [[edge, q.l[1]], q.p], on ? '#dc2626' : '#cbd5e1', on ? 2.5 : 1.2);
        rr(x, q.l[0], q.l[1] - 15, LW, 30, 8, on ? '#0f172a' : bad ? '#fee2e2' : '#fff', bad ? C.bad : on ? '#0f172a' : '#94a3b8', 1.8);
        txt(x, q.n, q.l[0] + LW / 2, q.l[1] + 5, { size: 13, w: 700, align: 'center', col: on ? '#fff' : bad ? C.bad : C.ink });
      });
      txt(x, 'Ovaries in women, testes in men', 214, 490, { size: 12, align: 'center', col: C.muted });
      const PX = 452, PW = 338; rr(x, PX, 16, PW, 440, 14, '#fff', '#cbd5e1', 1.6);
      if (find && qi >= qs.length) { txt(x, 'All done!', PX + PW / 2, 180, { size: 26, w: 800, align: 'center' }); txt(x, right + ' of ' + qs.length + ' right first time', PX + PW / 2, 214, { size: 17, w: 600, align: 'center', col: C.good }); wrap(x, 'Click Find the gland to play again with the questions shuffled.', PX + 30, 254, PW - 60, 20, { size: 14, col: C.muted }); return; }
      if (find && fb !== 'yes') {
        txt(x, 'Question ' + (qi + 1) + ' of ' + qs.length, PX + 20, 48, { size: 14, w: 700, col: C.muted });
        txt(x, 'Click the gland that releases', PX + 20, 92, { size: 17, w: 600 }); wrap(x, Q[qs[qi]][1], PX + 20, 130, PW - 40, 32, { size: 26, w: 800, col: C.pep });
        if (fb === 'no') wrap(x, 'Not the ' + name(G[wrong].k).toLowerCase() + '. Try again.', PX + 20, 250, PW - 40, 22, { size: 17, w: 700, col: C.bad });
        return;
      }
      organ(x, g.o, PX + 50, 60, 0.85); if (find) txt(x, 'Yes!', PX + PW - 20, 46, { size: 18, w: 800, align: 'right', col: C.good });
      txt(x, g.n, PX + 104, 68, { size: 22, w: 800 });
      let y = 124; g.h.forEach(([n, kind, e]) => { horm(x, kind, PX + 28, y - 5, 8); txt(x, n, PX + 46, y, { size: 16, w: 700 }); y += 20 * wrap(x, e, PX + 46, y + 20, PW - 62, 20, { size: 14, col: C.muted }) + 34; });
      y = Math.max(y, 296); line(x, [[PX + 16, y - 12], [PX + PW - 16, y - 12]], '#e2e8f0', 1.5); txt(x, 'In sport', PX + 20, y + 14, { size: 14, w: 800, col: '#b45309' }); wrap(x, g.sp, PX + 20, y + 38, PW - 40, 20, { size: 14.5 });
      [['pep', 'peptide'], ['ster', 'steroid'], ['amine', 'amine']].forEach(([k, l], i) => { horm(x, k, 500 + i * 98, 478, 7); txt(x, l, 512 + i * 98, 483, { size: 13, col: C.muted }); });
    },
    body: learn(['Identify the main endocrine glands and where they are', 'Match each gland to its main hormones and their effects'])
      + '<p class="big">There are only a handful of glands to learn. Place each one on the body first, then add its hormones, then what it does in sport.</p>'
      + box('look', 'Try it', '<p>Let the tour run once. Then click any gland or label to explore. When you are ready, press <strong>Find the gland</strong> and see how many you get right first time.</p>')
      + keypts(['<strong>Brain:</strong> hypothalamus and pituitary, the control centre.', '<strong>Neck:</strong> thyroid (metabolic rate) and parathyroids (calcium).', '<strong>Abdomen:</strong> adrenals (stress), pancreas (glucose) and kidneys (EPO).', '<strong>Pelvis and below:</strong> ovaries and testes (sex hormones).', 'Blue circles are peptides, orange hexagons are steroids and purple triangles are amines. The same shapes are used in every step.'])
      + askRoom('Which glands are working hardest in the first minute of a 100 m race, and which matter most three hours into a marathon?', 'First minute: the adrenal medulla (adrenaline and noradrenaline). Three hours in: the pancreas (glucagon up, insulin down), the adrenal cortex (cortisol and aldosterone) and the pituitary (growth hormone and ADH) are all working to protect fuel and fluid.')
      + oops('Mixing up the thyroid and the parathyroids. The parathyroids sit behind the thyroid but do a different job. Their hormone raises blood calcium.')
      + stuck('<p><strong>Pineal gland.</strong> A small gland deep in the brain that releases melatonin in the dark and helps set the sleep cycle. It matters for athletes who travel across time zones.</p><p><strong>Low energy availability.</strong> When athletes do not eat enough for their training, the hypothalamus turns down its signals to the pituitary. Oestrogen or testosterone can fall, and bone and recovery can suffer. You will meet this again in nutrition.</p>')
      + chips(['Hypothalamus', 'Pituitary', 'Thyroid', 'Parathyroids', 'Adrenals', 'Pancreas', 'Gonads'])
      + say('<p>The hypothalamus and pituitary in the brain control many other glands. The thyroid sets metabolic rate and the parathyroids raise calcium. The adrenals handle stress, the pancreas controls glucose, and the ovaries and testes make the sex hormones.</p>'),
    q: { q: 'Which gland sits on top of the kidneys and releases cortisol?', o: ['Adrenal gland', 'Pancreas', 'Parathyroid gland'], a: 0, why: 'Ad-renal means next to the kidney. The outer cortex releases cortisol and the inner medulla releases adrenaline.' }
  };
})();

// ---------- 4. hormone types and how they travel ----------
const S4 = (() => {
  const T4 = {
    pep: { n: 'Peptides and proteins', ex: 'insulin, glucagon, growth hormone, ADH', made: 'Chains of amino acids', tr: 'Dissolve in blood and travel free', rec: 'On the cell membrane', hl: 'Usually minutes', f: (u) => Math.pow(0.5, u * 60 / 6) },
    ster: { n: 'Steroids', ex: 'cortisol, aldosterone, testosterone, oestrogen', made: 'Built from cholesterol', tr: 'Do not mix with water, so ride on carrier proteins', rec: 'Inside the cell', hl: 'Cortisol, about 60 to 90 minutes', f: (u) => Math.pow(0.5, u * 60 / 75) },
    amine: { n: 'Amines', ex: 'adrenaline, noradrenaline, T3 and T4', made: 'Made from one amino acid, tyrosine', tr: 'Adrenaline travels free. Thyroid hormones need a carrier', rec: 'Adrenaline on the membrane, T3 and T4 inside the cell', hl: 'Adrenaline, about 1 minute. T4, several days', f: (u) => Math.pow(0.5, u * 60 / 1) }
  };
  let k = 'pep';
  const CARDS = [
    ['Insulin and glucagon', 0, 'Both are protein hormones from the pancreas.'], ['Growth hormone', 0, 'A large protein from the anterior pituitary.'], ['A chain of amino acids', 0, 'Short chains are peptides, long chains are proteins.'], ['The most common type of hormone', 0, 'Most hormones are peptides or proteins.'],
    ['Cortisol and aldosterone', 1, 'Both come from the adrenal cortex.'], ['Testosterone and oestrogen', 1, 'Steroids from the testes and ovaries.'], ['Made from cholesterol', 1, 'All steroid hormones start as cholesterol.'], ['Passes straight through the cell membrane', 1, 'Steroids are lipid soluble, and so is the membrane.'],
    ['Adrenaline and noradrenaline', 2, 'The catecholamines, made from tyrosine in the adrenal medulla.'], ['T3 and T4', 2, 'Thyroid hormones are made from tyrosine and iodine.'], ['Made from a single amino acid', 2, 'Usually tyrosine.']
  ];
  const TAB = '<table class="sum txt"><tr><th></th><th>Peptides</th><th>Steroids</th><th>Amines</th></tr><tr><td>Made from</td><td>Amino acid chains</td><td>Cholesterol</td><td>Tyrosine</td></tr><tr><td>Travel</td><td>Free in the blood</td><td>On carrier proteins</td><td>Adrenaline free, T3 and T4 on carriers</td></tr><tr><td>Receptor</td><td>On the membrane</td><td>Inside the cell</td><td>Adrenaline on the membrane, T3 and T4 inside</td></tr><tr><td>Examples</td><td>Insulin, glucagon, GH</td><td>Cortisol, testosterone</td><td>Adrenaline, T3, T4</td></tr></table>';
  const carrier = (x, X, Y) => { rr(x, X - 17, Y - 9, 34, 22, 9, '#e7e5e4', '#78716c', 1.8); };
  return {
    title: 'Three types of hormone',
    pre: sorter('Sort it first, peptide, steroid or amine?', CARDS, [['Peptides', C.pep], ['Steroids', C.ster], ['Amines', C.amine]], [5, 8, 2, 9, 0, 6, 3, 10, 4, 7, 1], 'Think about what it is made from.', TAB),
    controls: () => '<span class="lbl">Follow:</span>' + pickBtns('ty', [['pep', 'Peptide'], ['ster', 'Steroid'], ['amine', 'Amine']], k),
    bind(el) { bindPick(el, 'ty', (v) => { k = v; restart(); }); },
    draw(x, t) {
      const D = T4[k], col = HC[k];
      horm(x, k, 34, 34, 13); txt(x, D.n, 58, 41, { size: 21, w: 800, col }); txt(x, D.ex, 58, 62, { size: 14, col: C.muted });
      vessel(x, 0, 800, 84, 196, t, 34); txt(x, 'Blood', 14, 104, { size: 13, w: 700, col: '#b91c1c' });
      x.fillStyle = '#fffbeb'; x.fillRect(0, 199, 800, 62); txt(x, 'Out in the tissues', 14, 252, { size: 13, w: 700, col: '#92400e' });
      [260, 520, 760].forEach((X) => { x.fillStyle = '#fffbeb'; x.fillRect(X - 16, 192, 32, 9); });
      const N = 10, P = 10;
      for (let i = 0; i < N; i++) {
        const s = (t / P + i / N) % 1, Y0 = 106 + ((i * 29) % 68), bound = k === 'ster' || (k === 'amine' && i % 2 === 0), gap = [260, 520, 760][i % 3], kindHere = k;
        const X = s * 860 - 30, let_ = gap, go_ = i % 3 !== 2 || !bound;
        if (bound) {
          carrier(x, X, Y0); const free = go_ && X > let_ - 70;
          if (!free) horm(x, kindHere, X, Y0 - 6, 8); else { const u = seg(X, let_ - 70, let_ + 60); const p = along([[let_ - 70, Y0 - 6], [let_, 186], [let_ + 6, 232]], ease(u)); if (u < 1) horm(x, kindHere, p[0], p[1], 8); }
        } else { if (X > let_ - 70) { const u = seg(X, let_ - 70, let_ + 70); const p = along([[let_ - 70, Y0], [let_, 186], [let_ + 10, 234]], ease(u)); if (u < 1) horm(x, kindHere, p[0], p[1], 8); } else horm(x, kindHere, X, Y0 + 3 * Math.sin(t * 3 + i), 8); }
      }
      if (k !== 'pep') { carrier(x, 600, 226); horm(x, k, 600, 219, 7); txt(x, 'on its carrier, not active', 626, 230, { size: 12, w: 600, col: C.muted }); }
      horm(x, k, 600, 248, 7); txt(x, 'free, can leave the blood', 626, 253, { size: 12, w: 600, col: C.good });
      const R = [['Made from', D.made], ['Travels', D.tr], ['Receptor', D.rec], ['Half-life', D.hl]];
      R.forEach(([a, b], i) => { const Y = 278 + i * 45; rr(x, 14, Y, 420, 40, 8, '#f8fafc', '#e2e8f0', 1.2); txt(x, a, 26, Y + 25, { size: 13, w: 800, col }); wrap(x, b, 112, b.length > 46 ? Y + 17 : Y + 25, 314, 16, { size: 13.5 }); });
      const f = axes(x, 480, 296, 300, 130, '60 minutes', 'amount left'); txt(x, 'After the gland stops releasing it', 630, 288, { size: 13, w: 700, align: 'center' });
      const u = seg(t % 9, 0.5, 6); [['pep', 'peptide'], ['ster', 'cortisol'], ['amine', 'adrenaline']].forEach(([q]) => line(x, curve(f, T4[q].f, u), q === k ? HC[q] : hexA(HC[q], 0.25), q === k ? 4 : 2));
      txt(x, 'cortisol', 776, 334, { size: 12, w: 700, align: 'right', col: C.ster }); txt(x, 'a peptide', 590, 388, { size: 12, w: 700, col: C.pep }); txt(x, 'adrenaline', 506, 414, { size: 12, w: 700, col: C.amine });
      caption(x, k === 'pep' ? 'Peptides dissolve in blood, act quickly and are soon broken down' : k === 'ster' ? 'Only a free steroid can leave the blood and act' : 'Amines come in two groups that behave very differently');
    },
    body: learn(['Describe the three chemical types of hormone and give examples', 'Explain how each type travels in the blood and how long it lasts'])
      + '<p class="big">What a hormone is made from decides nearly everything else. It sets how it travels, where its receptor is and how long it lasts.</p>'
      + box('look', 'Try it', '<p><strong>Part A:</strong> sort the cards in pairs. <strong>Part B:</strong> follow each type along the blood. Watch which ones need a carrier, and compare how quickly each one disappears on the graph.</p>')
      + keypts(['<strong>Peptides and proteins</strong> are the most common. They dissolve in blood and last minutes.', '<strong>Steroids</strong> are made from cholesterol. They do not mix with water, so they travel on <strong>carrier proteins</strong> made by the liver.', '<strong>Amines</strong> are made from tyrosine. Adrenaline behaves like a peptide, thyroid hormones behave more like steroids.', 'Only the <strong>free</strong> part of a hormone is active. The bound part is a reserve, which gives a longer <strong>half-life</strong>.'])
      + askRoom('Only a small share of the testosterone in blood is free. Why would a blood test that only reports total testosterone miss part of the story?', 'Free testosterone is the part that can leave the blood and act on muscle. Two athletes could have the same total but different amounts of carrier protein, so different amounts of active hormone.')
      + oops('Thinking all amines behave the same way. Adrenaline works on the membrane and is gone in a couple of minutes. Thyroid hormones go inside the cell and last for days.')
      + stuck('<p><strong>What half-life means.</strong> It is the time for half of the hormone to be removed. With a half-life of 1 minute, 100 units of adrenaline become 50 after 1 minute, 25 after 2 minutes and about 3 after 5 minutes. Cortisol has a half-life of about 60 to 90 minutes, so it is still raised long after a session ends (Betts et al., 2022).</p><p>The peptide line on the graph uses a half-life of 6 minutes as an example. Real peptides vary.</p><p><strong>Exceptions to the pattern.</strong> Some peptides also travel on binding proteins, such as IGF-1 (step 12). Melatonin is an amine made from a different amino acid, tryptophan. The idea that only free hormone is active is called the free hormone hypothesis, and how well it holds for testosterone is still debated (Goldman et al., 2017).</p>')
      + chips(['Peptide', 'Steroid', 'Amine', 'Catecholamine', 'Carrier protein', 'Half-life', 'Cholesterol', 'Tyrosine'])
      + say('<p>Peptide hormones are chains of amino acids that dissolve in blood. Steroids are made from cholesterol and travel on carrier proteins, so they last longer. Amines are made from tyrosine. Adrenaline travels free and thyroid hormones need a carrier.</p>'),
    q: { q: 'Why do steroid hormones need carrier proteins in the blood?', o: ['They are lipid soluble and do not mix with water', 'They are too heavy to float', 'They would act too quickly without one'], a: 0, why: 'Blood is mostly water. Steroids are made from cholesterol, a lipid, so they need a protein to carry them.' }
  };
})();

// ---------- 5. lock and key ----------
const S5 = (() => {
  let way = 'pep'; const R = rng(5);
  const free = Array.from({ length: 5 }, (_, i) => ({ a: R() * 6, x: 60 + i * 150 + R() * 40, y: 46 + R() * 50 }));
  const camp = Array.from({ length: 10 }, (_, i) => ({ x: 360 + R() * 130, y: 250 + R() * 70 }));
  const kin = [[470, 300], [520, 250], [520, 340]], enz = Array.from({ length: 9 }, (_, i) => [590 + (i % 3) * 52, 262 + Math.floor(i / 3) * 42]);
  const gl = Array.from({ length: 26 }, (_, i) => ({ e: i % 9, dx: (R() - 0.5) * 60, d: R() * 0.6, y: 40 + R() * 90 }));
  const PEP = [
    { e: 3.5, h: 'Arrive', b: 'Glucagon arrives at a liver cell. It cannot pass through the membrane, so it needs a receptor on the <strong>outside</strong>. A steroid drifts past too, but its shape does not fit this receptor.', tp: 'Shape decides everything. A receptor binds its own hormone tightly (<strong>affinity</strong>) and ignores others (<strong>specificity</strong>).', tq: 'What would happen to this cell if it had no glucagon receptors?' },
    { e: 6, h: 'Bind', b: 'The key fits the lock. Glucagon is the <strong>first messenger</strong>. It stays outside and changes the shape of the receptor.', tp: 'The hormone never enters the cell. It only delivers the message at the door.' },
    { e: 9, h: 'Relay', b: 'The receptor switches on a <strong>G protein</strong>, which slides along the membrane and switches on an enzyme called <strong>adenylyl cyclase</strong>.', tp: 'This is a relay. Each part passes the message to the next.' },
    { e: 12, h: 'Second messenger', b: 'The enzyme turns ATP into many molecules of <strong>cyclic AMP (cAMP)</strong>, the <strong>second messenger</strong>, which spreads the message inside the cell.', tp: 'One hormone molecule leads to many cAMP molecules. This is the first step of <strong>amplification</strong>.', tq: 'Why is it useful for one molecule to make many?' },
    { e: 15, h: 'Switch on', b: 'cAMP switches on <strong>protein kinases</strong>. Each one switches on many more enzymes by adding a phosphate group.', tp: 'The enzymes were <strong>already in the cell</strong>, waiting. Nothing new has to be built, so the response is quick.' },
    { e: 19, h: 'Respond', b: 'The enzymes break glycogen down into glucose, and it leaves the cell for the blood. The whole process takes seconds to minutes.', tp: 'One glucagon molecule can lead to the release of a very large number of glucose molecules.', tq: 'Where else in this resource does a small signal have a large effect?' }
  ];
  const STER = [
    { e: 3.5, h: 'Let go', b: 'Testosterone reaches a muscle cell on its <strong>carrier protein</strong>. Only when it lets go can it leave the blood.', tp: 'Free hormone is active hormone. The bound part is a reserve.' },
    { e: 6, h: 'Cross', b: 'Testosterone is lipid soluble, so it passes <strong>straight through</strong> the cell membrane. It does not need a door.', tp: 'The membrane is made of lipid. Like mixes with like.', tq: 'Why could insulin never do this?' },
    { e: 9, h: 'Bind', b: 'Inside the cell it binds to an <strong>androgen receptor</strong>. Hormone and receptor now move as one unit, the <strong>hormone&ndash;receptor complex</strong>.', tp: 'Same lock and key idea, but the lock is inside the house.' },
    { e: 12, h: 'Switch on a gene', b: 'The complex enters the nucleus and attaches to a specific stretch of <strong>DNA</strong>.', tp: 'This is called <strong>direct gene activation</strong>.' },
    { e: 15.5, h: 'Copy', b: 'The gene is copied into <strong>messenger RNA (mRNA)</strong>, which leaves the nucleus carrying the instructions.', tp: 'Copying a gene is <strong>transcription</strong>.' },
    { e: 20, h: 'Build', b: '<strong>Ribosomes</strong> read the mRNA and build <strong>new protein</strong>, for example part of a muscle fibre. This takes hours to days.', tp: 'The response is slow to start because something new has to be built, but it lasts because the new protein stays.', tq: 'Why do steroid effects last after the hormone has gone?' }
  ];
  const WRONG = [
    { e: 5, h: 'Drift past', b: 'Plenty of hormone reaches this cell, but the cell has <strong>no matching receptor</strong>.', tp: 'The hormone is not aimed at anything. The target decides whether it responds.' },
    { e: 10, h: 'Nothing happens', b: 'The hormone bounces off and drifts away. The cell carries on as before.', tp: 'A cell can change how many receptors it has. Fewer receptors (<strong>down-regulation</strong>) makes it less sensitive, more receptors (<strong>up-regulation</strong>) makes it more sensitive.', tq: 'If a hormone stays high for weeks, what might the target cells do?' }
  ];
  const ph = phased(() => (way === 'pep' ? PEP : way === 'ster' ? STER : WRONG));
  // a cup-shaped receptor in the membrane (y = 170)
  const recep = (x, X, kind, col, glow) => { if (glow) dot(x, X, 168, 26, hexA(col, 0.25 * glow)); rr(x, X - 17, 150, 34, 56, 8, '#fff', col, 3); x.save(); x.beginPath(); x.rect(X - 20, 140, 40, 40); x.clip(); horm(x, kind, X, 152, 11, '#fff'); x.restore(); x.beginPath(); if (kind === 'pep') x.arc(X, 150, 11, 0, Math.PI); else { x.moveTo(X - 11, 150); x.lineTo(X - 6, 162); x.lineTo(X + 6, 162); x.lineTo(X + 11, 150); } x.fillStyle = '#e0f2fe'; x.fill(); x.strokeStyle = col; x.lineWidth = 3; x.stroke(); };
  function cell(x, t) {
    x.fillStyle = '#fff7ed'; x.fillRect(0, 0, 800, 170); x.fillStyle = '#f0fdf4'; x.fillRect(0, 186, 800, 274);
    for (let i = 0; i < 67; i++) { const X = 6 + i * 12; dot(x, X, 168, 5, '#fcd34d'); dot(x, X, 190, 5, '#fcd34d'); line(x, [[X, 172], [X, 186]], '#fbbf24', 1.5); }
    txt(x, 'Outside the cell', 14, 24, { size: 14, w: 700, col: '#92400e' }); txt(x, 'Inside the cell', 14, 452, { size: 14, w: 700, col: '#166534' }); txt(x, 'membrane', 788, 158, { size: 12, w: 600, align: 'right', col: '#92400e' });
  }
  return {
    title: 'Lock and key', ph,
    controls: () => pickBtns('wy', [['pep', 'Peptide route'], ['ster', 'Steroid route'], ['no', 'No receptor']], way) + '<span class="lbl">|</span>' + ph.ctrls(),
    bind(el) { bindPick(el, 'wy', (v) => { way = v; restart(); if (el.querySelector('#pstep').classList.contains('on')) ph.jump(0); }); ph.bind(el); },
    reset: ph.reset, tick: ph.tick, note: ph.note,
    draw(x, t) {
      const k = ph.at(); cell(x, t);
      if (way === 'no') {
        rr(x, 383, 150, 34, 56, 8, '#fff', C.ster, 3); x.beginPath(); x.moveTo(389, 150); x.lineTo(394, 162); x.lineTo(406, 162); x.lineTo(411, 150); x.fillStyle = '#ffedd5'; x.fill(); x.strokeStyle = C.ster; x.lineWidth = 3; x.stroke(); txt(x, 'a receptor for a different hormone', 400, 228, { size: 13, w: 600, align: 'center', col: C.ster });
        for (let i = 0; i < 9; i++) { const u = (ph.t / 10 + i / 9) % 1, X = u * 860 - 30, b = Math.abs(((u * 4 + i * 0.3) % 1) - 0.5) * 2; horm(x, 'pep', X, lerp(134, 50, b), 10); }
        organ(x, 'muscle', 400, 330, 2, 0.55); txt(x, 'no change', 400, 400, { size: 16, w: 700, align: 'center', col: C.muted });
        caption(x, k === 0 ? 'The hormone is here, but nothing fits' : 'No receptor means no response'); return;
      }
      if (way === 'pep') {
        // glycogen store and enzymes
        free.forEach((f, i) => { if (i > 1) horm(x, 'pep', f.x + 12 * Math.sin(t + f.a), f.y + 8 * Math.cos(t * 1.3 + f.a), 10); });
        if (k === 0) { const u = ph.u(0, 0, 1), p = along([[40, 30], [250, 128], [330, 90], [520, 30]], u); horm(x, 'ster', p[0], p[1], 11); if (u > 0.3 && u < 0.6) txt(x, 'does not fit', 268, 112, { size: 13, w: 700, col: C.ster }); }
        recep(x, 220, 'pep', C.pep, k === 1 ? 1 : k > 1 ? 0.5 : 0);
        const hb = k > 0 ? 1 : ease(ph.u(0, 0.55, 1)); horm(x, 'pep', lerp(140, 220, hb), lerp(50, 152, hb), 10);
        txt(x, 'receptor', 208, 224, { size: 12, w: 600, align: 'center', col: C.pep });
        const gu = k < 2 ? 0 : k > 2 ? 1 : ease(ph.u(2, 0.1, 0.6)), gx = lerp(256, 318, gu); rr(x, gx - 15, 190, 30, 22, 9, gu > 0 ? '#fb923c' : '#fed7aa', '#c2410c', 2); if (k <= 2) txt(x, 'G protein', gx + 24, 230, { size: 12, w: 600, align: 'center', col: '#9a3412' });
        const aOn = k > 2 || (k === 2 && ph.u(2) > 0.65); rr(x, 342, 158, 42, 44, 10, aOn ? '#a3e635' : '#ecfccb', '#4d7c0f', 2.5); if (k >= 2 && k <= 3) txt(x, 'adenylyl cyclase', 394, 224, { size: 12, w: 600, col: '#3f6212' });
        if (k >= 3) camp.forEach((c, i) => { const u = k > 3 ? 1 : ease(ph.u(3, i * 0.06, 0.4 + i * 0.06)); if (u > 0) { const fade = k > 4 ? 0.4 : 1; x.globalAlpha = fade; dot(x, lerp(363, c.x, u), lerp(206, c.y, u), 7, '#65a30d'); x.globalAlpha = 1; } });
        if (k === 3) txt(x, 'cAMP, the second messenger', 440, 384, { size: 13, w: 700, align: 'center', col: '#3f6212' });
        if (k >= 3) kin.forEach(([a, b], i) => { const on = k > 4 || (k === 4 && ph.u(4) > 0.15 + i * 0.1); rr(x, a - 15, b - 12, 30, 24, 7, on ? '#8b5cf6' : '#ede9fe', '#6d28d9', 2); }); if (k === 4) txt(x, 'protein kinases', 488, 388, { size: 13, w: 700, align: 'center', col: '#5b21b6' });
        if (k >= 4) enz.forEach(([a, b], i) => { const on = k > 4 || ph.u(4) > 0.45 + i * 0.05; if (k === 4 && on && ph.u(4) < 0.95) line(x, [kin[i % 3], [a, b]], 'rgba(109,40,217,.35)', 2); dot(x, a, b, 12, on ? '#f59e0b' : '#fef3c7'); x.strokeStyle = '#b45309'; x.lineWidth = 2; x.stroke(); }); if (k >= 4) txt(x, 'enzymes that split glycogen', 664, 388, { size: 13, w: 700, align: 'center', col: '#92400e' });
        if (k === 5) { gl.forEach((g) => { const u = ph.u(5, g.d * 0.6, g.d * 0.6 + 0.6); if (u <= 0) return; const [a, b] = enz[g.e], p = along([[a, b], [a + g.dx * 0.4, 196], [a + g.dx, g.y]], ease(u)); rr(x, p[0] - 5, p[1] - 5, 10, 10, 2, '#16a34a', '#fff', 1); }); txt(x, 'glucose into the blood', 640, 24, { size: 14, w: 800, align: 'center', col: C.good }); }
        // amplification ladder
        const LAD = [['1', 'hormone', 1], ['many', 'cAMP', 3], ['more', 'enzymes', 4], ['far more', 'glucose', 5]]; LAD.forEach(([a, b, s], i) => { const on = k >= s, X = 108 + i * 128; rr(x, X, 412, 116, 26 , 8, on ? '#dcfce7' : '#f8fafc', on ? C.good : '#cbd5e1', 1.5); txt(x, a + ' ' + b, X + 58, 430, { size: i === 3 ? 11.5 : 12.5, w: 700, align: 'center', col: on ? '#14532d' : C.muted }); });
        caption(x, ['1. Only the right key fits the receptor', '2. The hormone binds and stays outside', '3. The message is relayed through the membrane', '4. Many cAMP molecules carry it inside', '5. Enzymes that were already there switch on', '6. Glycogen is split and glucose leaves the cell'][k]);
        return;
      }
      // steroid route
      x.beginPath(); x.ellipse(580, 330, 190, 112, 0, 0, 7); x.fillStyle = '#e0e7ff'; x.fill(); x.strokeStyle = '#6366f1'; x.lineWidth = 3; x.stroke(); txt(x, 'Nucleus', 580, 240, { size: 14, w: 700, align: 'center', col: '#3730a3' });
      const on = k >= 3, dna = (c) => { const p = []; for (let i = 0; i <= 60; i++) p.push([430 + i * 5, 330 + c * 16 * Math.sin(i / 4)]); return p; };
      for (let i = 1; i < 30; i++) { const X = 430 + i * 10, h = 16 * Math.sin(i / 2); line(x, [[X, 330 - h], [X, 330 + h]], 'rgba(99,102,241,.4)', 2); } line(x, dna(1), '#4338ca', 3.5); line(x, dna(-1), '#818cf8', 3.5); if (on) rr(x, 520, 308, 110, 44, 8, 'rgba(250,204,21,.35)', '#ca8a04', 2); txt(x, 'DNA', 442, 366, { size: 13, w: 700, col: '#3730a3' });
      const P0 = [110, 70], P1 = [220, 92], P2 = [230, 290], P3 = [575, 300];
      let hp; if (k === 0) hp = along([P0, P1], ease(ph.u(0, 0.45, 1))); else if (k === 1) hp = along([P1, [226, 180], [230, 268]], ease(ph.u(1))); else if (k === 2) hp = along([[230, 268], P2], ease(ph.u(2, 0, 0.5))); else hp = along([P2, [380, 320], P3], k === 3 ? ease(ph.u(3, 0, 0.7)) : 1);
      const cx = k === 0 ? lerp(40, 110, ease(ph.u(0, 0, 0.35))) : 110; if (k === 0 && ph.u(0) < 0.45) hp = [cx, 62];
      rr(x, cx - 26, 64, 52, 32, 12, '#e7e5e4', '#78716c', 2); txt(x, 'carrier protein', cx, 116, { size: 12, w: 600, align: 'center', col: C.muted });
      const rp = k < 3 ? P2 : [hp[0], hp[1]]; x.beginPath(); x.arc(rp[0], rp[1] + 8, 23, 0.15, Math.PI - 0.15); x.lineTo(rp[0] - 11, rp[1]); x.lineTo(rp[0] + 11, rp[1]); x.closePath(); x.fillStyle = k >= 2 ? '#fdba74' : '#ffedd5'; x.fill(); x.strokeStyle = C.ster; x.lineWidth = 2.5; x.stroke(); if (k < 3) txt(x, 'androgen receptor', rp[0], rp[1] + 52, { size: 13, w: 600, align: 'center', col: '#9a3412' });
      horm(x, 'ster', hp[0], hp[1], 12);
      const mr = (X, Y, u) => { const p = []; for (let i = 0; i <= 30 * u; i++) p.push([X + i * 3.4, Y + 5 * Math.sin(i / 1.6)]); if (p.length > 1) line(x, p, '#db2777', 4); };
      if (k === 4) { const a = ph.u(4, 0, 0.5), b = ease(ph.u(4, 0.5, 1)); mr(lerp(524, 250, b), lerp(364, 400, b), Math.max(0.05, a)); txt(x, 'mRNA', lerp(576, 300, b), lerp(388, 424, b), { size: 13, w: 700, align: 'center', col: '#9d174d' }); }
      if (k === 5) { mr(150, 400, 1); const u = ph.u(5), X = lerp(158, 246, u); dot(x, X, 394, 15, '#94a3b8'); dot(x, X, 410, 11, '#64748b'); const n = Math.floor(u * 15); for (let i = 0; i < n; i++) dot(x, 170 + (i % 8) * 17, 350 - Math.floor(i / 8) * 17 - (i % 2) * 5, 7.5, ['#f87171', '#fb923c', '#facc15'][i % 3]); txt(x, 'new protein', 300, 340, { size: 14, w: 800, col: '#b91c1c' }); txt(x, 'ribosome', 278, 424, { size: 12, w: 600, col: C.muted }); }
      caption(x, ['1. The steroid lets go of its carrier', '2. It passes straight through the membrane', '3. It finds its receptor inside the cell', '4. Hormone and receptor attach to the DNA', '5. The gene is copied into mRNA', '6. Ribosomes build new protein'][k]);
    },
    body: learn(['Explain the lock and key idea using the terms receptor, affinity and specificity', 'Describe how peptide hormones act through a second messenger', 'Describe how steroid hormones act directly on genes'])
      + '<p class="big">The hormone is the key and the receptor is the lock. Where the lock is, on the membrane or inside the cell, decides how fast the cell responds and how long it lasts.</p>'
      + NOW
      + box('look', 'Try it', '<p>Play the <strong>peptide route</strong>, then the <strong>steroid route</strong>. Use <strong>One stage at a time</strong> to stop and explain each stage, or click a stage name in the blue box to jump to it.</p>')
      + '<table class="sum txt"><tr><th></th><th>Peptide route</th><th>Steroid route</th></tr><tr><td>Receptor</td><td>On the membrane</td><td>Inside the cell</td></tr><tr><td>Messenger</td><td>Second messenger (cAMP)</td><td>The hormone itself</td></tr><tr><td>What it does</td><td>Switches on enzymes already there</td><td>Switches on genes to build new protein</td></tr><tr><td>Speed</td><td>Seconds to minutes</td><td>Hours to days</td></tr></table>'
      + keypts(['A hormone only acts on cells with a matching receptor (<strong>specificity</strong>).', 'Peptides and adrenaline bind <strong>on the membrane</strong> and use a <strong>second messenger</strong>.', 'Each stage switches on many more molecules. This is <strong>amplification</strong>.', 'Steroids go <strong>through the membrane</strong> and switch on <strong>genes</strong>.', 'Cells can change their number of receptors (<strong>up-regulation</strong> and <strong>down-regulation</strong>).'])
      + askRoom('Adrenaline can make the heart beat faster within seconds, but testosterone takes weeks to change muscle size. Use the two routes to explain why.', 'Adrenaline uses membrane receptors and a second messenger to switch on proteins that are already in the cell, so the effect is quick and short. Testosterone works through genes, so new protein has to be built, which takes much longer but lasts longer.')
      + oops('Saying that peptide hormones enter the cell. They stay outside. Only their message goes in.')
      + stuck('<p><strong>Thyroid hormones are a special case.</strong> T3 and T4 are amines, but they enter the cell through a transporter in the membrane and bind to receptors already attached to the DNA. So they act more like steroids.</p><p><strong>Not every membrane route uses cAMP.</strong> Some hormones use calcium as the second messenger. Insulin uses a receptor that is itself an enzyme (a tyrosine kinase).</p><p><strong>Steroids can also act quickly.</strong> Some fast effects that do not involve genes have been described, but gene activation is the main route to know.</p>')
      + chips(['Receptor', 'Affinity', 'Specificity', 'Second messenger', 'cAMP', 'Amplification', 'Direct gene activation', 'Down-regulation'])
      + say('<p>Peptide hormones bind to receptors on the cell membrane and trigger a second messenger such as cAMP, which switches on enzymes already in the cell. The effect is fast. Steroid hormones pass through the membrane, bind to a receptor inside and switch on genes so new proteins are made. The effect is slower but lasts longer.</p>'),
    q: { q: 'Why is the response to glucagon faster than the response to testosterone?', o: ['It switches on enzymes that are already in the cell', 'It travels through the blood more quickly', 'It goes straight into the nucleus'], a: 0, why: 'Glucagon uses a second messenger to switch on existing enzymes. Testosterone has to switch on genes and wait for new protein to be built.' }
  };
})();

// ---------- 6. feedback ----------
const S6 = (() => {
  let kind = 'neg', fbOn = true, v = 0, h = 0, hist = [], acc = 0, clk = 0, auto = false, born = 0;
  const NEGN = [['Change', 'glucose moves'], ['Sensor', 'pancreas detects it'], ['Hormone', 'is released'], ['Target', 'responds']], POSN = [['Follicle', 'grows in the ovary'], ['Oestrogen', 'rises and stays high'], ['Pituitary', 'is switched on'], ['LH', 'is released']];
  const push = (d) => { v = clamp(v + d, -1.5, 1.5); auto = true; };
  return {
    title: 'Feedback loops',
    controls: () => pickBtns('kd', [['neg', 'Negative feedback'], ['pos', 'Positive feedback']], kind) + (kind === 'neg' ? '<span class="lbl">|</span><button type="button" class="btn ghost act" data-push="0.9">Push glucose up</button><button type="button" class="btn ghost act" data-push="-0.9">Push glucose down</button><button type="button" class="btn ghost warn' + (fbOn ? '' : ' on') + '" id="cut">' + (fbOn ? 'Cut the feedback' : 'Restore the feedback') + '</button>' : ''),
    bind(el) { el.querySelectorAll('[data-kd]').forEach((b) => (b.onclick = () => { kind = b.dataset.kd; restart(); refreshCtrls(); })); el.querySelectorAll('[data-push]').forEach((b) => (b.onclick = () => push(+b.dataset.push))); const c = el.querySelector('#cut'); if (c) c.onclick = () => { fbOn = !fbOn; refreshCtrls(); }; },
    reset() { v = 0; h = 0; hist = []; acc = 0; clk = 0; auto = false; born = 0; },
    tick(dt) {
      clk += dt;
      if (kind === 'neg') { if (!auto && clk > 1.2) push(0.9); h += (v - h) * 1.7 * dt; if (fbOn) v -= 1.05 * h * dt; v = clamp(v, -1.5, 1.5); }
      else { if (born) { v = Math.max(0, v - dt * 1.3); if (clk - born > 4.5) { v = 0; born = 0; clk = 0; hist = []; } } else if (clk > 0.8) { v = Math.min(1.35, Math.max(v, 0.05) * Math.exp(dt * 0.42)); if (v >= 1.35) born = clk; } }
      acc += dt; while (acc > 0.05) { acc -= 0.05; hist.push([v, h]); if (hist.length > 240) hist.shift(); }
    },
    draw(x, t) {
      const neg = kind === 'neg', N = neg ? NEGN : POSN, cx = 200, cy = 232, r = 126, act = neg ? Math.abs(v) > 0.06 : !born && v > 0.03, col = neg ? C.pep : '#db2777';
      txt(x, neg ? 'Negative feedback' : 'Positive feedback', cx, 36, { size: 20, w: 800, align: 'center', col });
      x.beginPath(); x.arc(cx, cy, r, 0, 7); x.strokeStyle = act ? hexA(col, 0.5) : '#e2e8f0'; x.lineWidth = 8; x.stroke();
      if (neg && !fbOn) { x.beginPath(); x.arc(cx, cy, r, Math.PI + 0.35, Math.PI * 1.5 - 0.5); x.strokeStyle = '#fff'; x.lineWidth = 12; x.stroke(); txt(x, '✕', cx - 94, cy - 84, { size: 34, w: 800, align: 'center', col: C.bad }); }
      if (act) for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + ((t * (neg ? 0.22 : 0.16 + 0.3 * v) + i / 3) % 1) * Math.PI * 2, w = ((a + Math.PI / 2) / (Math.PI * 2)); if (neg && !fbOn && w > 0.75) continue; pulse(x, [cx + r * Math.cos(a), cy + r * Math.sin(a)], col); }
      N.forEach(([a, b], i) => { const an = -Math.PI / 2 + i * Math.PI / 2, X = cx + r * Math.cos(an), Y = cy + r * Math.sin(an); rr(x, X - 62, Y - 25, 124, 50, 12, '#fff', act ? col : '#94a3b8', 2.2); txt(x, a, X, Y - 4, { size: 15, w: 800, align: 'center' }); txt(x, b, X, Y + 14, { size: 11.5, align: 'center', col: C.muted }); });
      [neg ? (fbOn ? 'cancels' : 'the loop') : 'adds to', neg && !fbOn ? 'is broken' : 'the change'].forEach((s, i) => txt(x, s, cx, cy - 18 + i * 19, { size: 15, w: 800, align: 'center', col: neg && !fbOn ? C.bad : col })); txt(x, neg ? (fbOn ? '(−)' : '') : '(+)', cx, cy + 26, { size: 20, w: 800, align: 'center', col });
      const f = axes(x, 420, 70, 350, 320, 'time', neg ? 'blood glucose' : 'LH in the blood (simplified)'), Y = (q) => (neg ? f(0, 0.5 + q / 3.2)[1] : f(0, 0.06 + q / 1.5)[1]);
      if (neg) { x.fillStyle = '#dcfce7'; x.fillRect(422, Y(0.32), 348, Y(-0.32) - Y(0.32)); line(x, [[422, Y(0)], [770, Y(0)]], C.good, 2, [6, 5]); txt(x, 'set point', 766, Y(0) - 6, { size: 12, w: 700, align: 'right', col: C.good }); txt(x, 'too high', 430, 90, { size: 12, w: 700, col: C.bad }); txt(x, 'too low', 430, 382, { size: 12, w: 700, col: C.bad }); }
      else { line(x, [[422, Y(1.35)], [770, Y(1.35)]], '#db2777', 2, [6, 5]); txt(x, 'LH peak, then ovulation', 766, Y(1.35) - 8, { size: 13, w: 700, align: 'right', col: '#9d174d' }); }
      if (hist.length > 1) { line(x, hist.map((q, i) => [422 + i * 1.45, Y(q[0])]), col, 4); const l = hist[hist.length - 1]; dot(x, 422 + (hist.length - 1) * 1.45, Y(l[0]), 7, col, hexA(col, 0.25)); }
      if (neg) { const ins = clamp(h, 0, 1.2), glg = clamp(-h, 0, 1.2); [['insulin', ins, 452], ['glucagon', glg, 612]].forEach(([n, q, X]) => { txt(x, n, X, 430, { size: 13, w: 700 }); rr(x, X + 72, 418, 80, 14, 7, '#e2e8f0'); if (q > 0.03) rr(x, X + 72, 418, Math.max(12, 80 * Math.min(1, q)), 14, 7, C.pep); }); }
      caption(x, neg ? (!fbOn ? 'With the loop cut, every push stays. Nothing brings it back' : Math.abs(v) < 0.08 ? 'In balance, so only a little hormone is needed' : v > 0 ? 'Glucose is high, so insulin brings it back down' : 'Glucose is low, so glucagon brings it back up') : born ? 'Ovulation follows, oestrogen drops and the loop stops' : v > 0.6 ? 'Now LH surges. This burst triggers ovulation' : 'High oestrogen makes the pituitary release more LH, not less');
    },
    body: learn(['Explain negative feedback using the terms set point, sensor, hormone and target', 'Explain positive feedback and why it is rare'])
      + '<p class="big">A thermostat turns the heating off when the room is warm enough. Most hormones work the same way. The response <strong>cancels</strong> the change that started it. This is <strong>negative feedback</strong>.</p>'
      + box('look', 'Try it', '<p>Push glucose up or down and watch the body bring it back. Then press <strong>Cut the feedback</strong> and push again. What happens now? Finish with positive feedback, the LH surge in the middle of the menstrual cycle, and compare the two graphs.</p>')
      + keypts(['<strong>Negative feedback</strong> reverses a change and brings the body back to its <strong>set point</strong>.', 'It controls most hormones, including insulin, glucagon, cortisol and T3 and T4.', 'The level always moves a little above and below the set point. That is normal.', '<strong>Positive feedback</strong> adds to a change until an event ends it. High oestrogen causes a surge of LH, and ovulation ends it.'])
      + askRoom('A cyclist takes a synthetic hormone for several months. Using negative feedback, what might happen to the gland that normally makes it?', 'The sensors detect plenty of hormone, so the signals telling the gland to work are turned down. The gland makes less of its own and can shrink. This is why natural testosterone production falls when someone takes anabolic steroids.')
      + oops('Thinking negative means bad and positive means good. Negative means the response goes in the opposite direction to the change. It is what keeps you healthy.')
      + stuck('<p><strong>A closer look at the LH surge.</strong> For most of the menstrual cycle oestrogen holds luteinising hormone (LH) back, which is negative feedback. Just before ovulation the main follicle makes so much oestrogen that the effect switches, and the pituitary releases a large burst of LH (Betts et al., 2022). This is the only point in the cycle when it happens. The combined contraceptive pill keeps hormone levels steady, so there is no surge and usually no ovulation.</p><p><strong>Why it matters in sport.</strong> LH is normally released in pulses. In a study of 29 women, five days of very low energy availability disrupted those pulses (Loucks and Thuma, 2003). Missed periods in an athlete can be a sign of eating too little for the training load, so they should be checked and not ignored.</p><p><strong>What else can switch a gland on?</strong> Three kinds of signal. A change in the blood, such as glucose (<strong>humoral</strong>). Another hormone, such as ACTH (<strong>hormonal</strong>). A nerve, such as the sympathetic nerves to the adrenal medulla (<strong>neural</strong>).</p><p><strong>Hormones come in pulses.</strong> Many are released in bursts, not as a steady flow. One blood sample can catch a peak or a dip, so researchers often take several.</p>')
      + chips(['Homeostasis', 'Set point', 'Negative feedback', 'Positive feedback', 'Humoral', 'Hormonal', 'Neural'])
      + say('<p>In negative feedback, a change is detected, a hormone is released and the target responds in a way that reverses the change. Once the level is back near its set point, the hormone falls. In positive feedback, the response adds to the change until something ends it.</p>'),
    q: { q: 'Blood glucose rises after a meal and insulin brings it back down. What happens to insulin next?', o: ['It falls, because the change that triggered it has gone', 'It keeps rising until the next meal', 'It turns into glucagon'], a: 0, why: 'This is negative feedback. As glucose returns towards its set point, the signal for insulin gets weaker and insulin falls.' }
  };
})();

// ---------- 7. hypothalamus and pituitary ----------
const S7 = (() => {
  const AX = {
    stress: { n: 'Stress', trig: 'hard exercise or worry', rh: 'CRH', rhf: 'corticotropin-releasing hormone', p: 'ACTH', pf: 'adrenocorticotropic hormone', g: 'adrenal', gn: 'Adrenal cortex', h: 'Cortisol', hk: 'ster', o: 'liver', on: 'Liver, muscle and fat', eff: 'release fuel into the blood' },
    thy: { n: 'Metabolic rate', trig: 'low T3 and T4 in the blood', rh: 'TRH', rhf: 'thyrotropin-releasing hormone', p: 'TSH', pf: 'thyroid-stimulating hormone', g: 'thyroid', gn: 'Thyroid', h: 'T3 and T4', hk: 'amine', o: 'muscle', on: 'Almost every cell', eff: 'use more energy and make more heat' },
    gro: { n: 'Growth and repair', trig: 'deep sleep or hard exercise', rh: 'GHRH', rhf: 'growth hormone-releasing hormone', p: 'Growth hormone', pf: 'growth hormone (GH)', g: 'liver', gn: 'Liver', h: 'IGF-1', hk: 'pep', o: 'bone', on: 'Bone, muscle and tendon', eff: 'grow and repair' },
    sex: { n: 'Sex hormones', trig: 'a regular pulse from the brain', rh: 'GnRH', rhf: 'gonadotropin-releasing hormone', p: 'LH and FSH', pf: 'luteinising hormone and follicle-stimulating hormone', g: 'gon', gn: 'Ovaries or testes', h: 'Oestrogen or testosterone', ht: 'Sex steroids', hk: 'ster', o: 'muscle', on: 'Reproductive tissue, bone and muscle', eff: 'develop and are maintained' },
    adh: { n: 'Body water', post: true, trig: 'sweating, so the blood is more concentrated', p: 'ADH', pf: 'antidiuretic hormone', o: 'kidney', on: 'Kidneys', eff: 'hold on to more water' }
  };
  let ax = 'stress';
  const PH = (a) => (a.post ? [
    { e: 3, h: 'Detect', b: 'The hypothalamus detects the trigger, <strong>' + a.trig + '</strong>.', tp: 'The hypothalamus is nervous tissue that also makes hormones. It is where the two systems meet.' },
    { e: 7, h: 'Nerve signal', b: 'Neurons run from the hypothalamus <strong>down into the posterior pituitary</strong>. They carry ADH, which was made in the hypothalamus.', tp: 'The posterior pituitary does not make hormones. It <strong>stores and releases</strong> two, ADH and oxytocin.', tq: 'How is this different from the anterior pituitary?' },
    { e: 10.5, h: 'Release', b: '<strong>ADH</strong> is released straight into the blood. No other gland is needed.', tp: 'This route has fewer stages, so it is quicker.' },
    { e: 14, h: 'Target', b: 'The kidneys <strong>' + a.eff + '</strong>, so there is less urine and it is darker.', tp: 'This is why urine colour is used as a simple check of hydration.' },
    { e: 18, h: 'Feedback', b: 'When the blood is back to its normal concentration, the hypothalamus turns the signal down.', tp: 'Negative feedback, just like step 6.' }
  ] : [
    { e: 3, h: 'Detect', b: 'The hypothalamus responds to the trigger, <strong>' + a.trig + '</strong>.', tp: 'The hypothalamus is often called the master control centre. It links the brain to the hormones.' },
    { e: 6.5, h: 'Releasing hormone', b: 'It sends <strong>' + a.rh + '</strong> (' + a.rhf + ') down short blood vessels to the anterior pituitary.', tp: 'Names that end in <strong>releasing hormone</strong> come from the hypothalamus.', tq: 'Why is a private blood supply useful here?' },
    { e: 10, h: 'Pituitary hormone', b: 'The anterior pituitary releases <strong>' + a.p + '</strong>' + (a.p === 'Growth hormone' ? '' : ' (' + a.pf + ')') + ' into the main bloodstream.', tp: 'A <strong>tropic</strong> hormone is one that tells another gland to release its hormone.' },
    { e: 13.5, h: 'Gland hormone', b: 'The ' + a.gn.toLowerCase() + ' responds' + (ax === 'sex' ? ' (each person has one or the other)' : '') + ' by releasing <strong>' + a.h + '</strong>.', tp: 'Each stage releases more hormone than the one before, so the signal is amplified.' },
    { e: 17, h: 'Target', b: '<strong>' + a.on + '</strong> ' + a.eff + '.', tp: 'This is the effect the whole chain was for.', tq: 'Which link in this chain would a drug company or a cheating athlete try to copy?' },
    { e: 21.5, h: 'Feedback', b: 'Rising ' + a.h + ' tells the hypothalamus and pituitary to <strong>ease off</strong>.', tp: 'Negative feedback. If someone takes the final hormone as a drug, the whole chain above it goes quiet.' }
  ]);
  const ph = phased(() => PH(AX[ax]));
  const lev = (k, s, e) => { const L = PH(AX[ax]), a = L[s - 1] ? L[s - 1].e : 0, end = L[L.length - 1].e; return (t) => ease(seg(t, a, a + 3.2)) * (1 - 0.72 * ease(seg(t, L[e].e + 0.4, end))); };
  return {
    title: 'The control centre', ph,
    controls: () => pickBtns('ax', Object.entries(AX).map(([k, a]) => [k, a.n]), ax) + '<span class="lbl">|</span>' + ph.ctrls(),
    bind(el) { bindPick(el, 'ax', (v) => { ax = v; restart(); if (el.querySelector('#pstep').classList.contains('on')) ph.jump(0); }); ph.bind(el); },
    reset: ph.reset, tick: ph.tick, note: ph.note,
    draw(x, t) {
      const a = AX[ax], k = ph.at(), post = a.post, CX = 250;
      const rows = post ? [[58, 'Hypothalamus', 'brain'], [196, 'Posterior pituitary', 'pituitary'], [372, a.on, a.o]] : [[48, 'Hypothalamus', 'brain'], [158, 'Anterior pituitary', 'pituitary'], [276, a.gn, a.g], [402, a.on, a.o]];
      const active = post ? [0, 0, 1, 2, 0] : [0, 0, 1, 2, 3, 0];
      // feedback path
      const fbOn = k === (post ? 4 : 5), x0 = CX - 128, y0 = rows[rows.length - (post ? 1 : 2)][0];
      line(x, [[x0, y0], [60, y0], [60, rows[0][0]], [x0, rows[0][0]]], fbOn ? C.bad : '#e2e8f0', fbOn ? 4 : 2.5, [9, 7]); if (!post) line(x, [[60, rows[1][0]], [x0, rows[1][0]]], fbOn ? C.bad : '#e2e8f0', fbOn ? 4 : 2.5, [9, 7]);
      if (fbOn) { for (let i = 0; i < 2; i++) pulse(x, along([[x0, y0], [60, y0], [60, rows[0][0]], [x0, rows[0][0]]], (t * 0.45 + i / 2) % 1), C.bad); txt(x, '(−)', x0 - 6, rows[0][0] - 12, { size: 17, w: 800, align: 'right', col: C.bad }); if (!post) txt(x, '(−)', x0 - 6, rows[1][0] - 12, { size: 17, w: 800, align: 'right', col: C.bad }); }
      x.save(); x.translate(44, (y0 + rows[0][0]) / 2); x.rotate(-Math.PI / 2); txt(x, 'negative feedback', 0, 0, { size: 13, w: 700, align: 'center', col: fbOn ? C.bad : '#94a3b8' }); x.restore();
      // links
      const L = post ? [['nerve', 'ADH', 1], ['pep', 'ADH', 2]] : [['pep', a.rh, 1], ['pep', a.p, 2], [a.hk, a.ht || a.h, 3]];
      L.forEach(([kind, n, s], i) => {
        const yA = rows[i][0] + 33, yB = rows[i + 1][0] - 33, on = k === s || (post && s === 2 && k === 3) || (!post && s === 3 && k === 4);
        arrow(x, [CX, yA], [CX, yB], k >= s ? (kind === 'nerve' ? C.nerve : HC[kind]) : '#cbd5e1', 3);
        if (on) for (let j = 0; j < 3 + i; j++) { const u = (t * 0.55 + j / (3 + i)) % 1; kind === 'nerve' ? pulse(x, [CX, lerp(yA, yB, u)]) : horm(x, kind, CX + (j % 2 ? 7 : -7), lerp(yA, yB - 6, u), 8); }
        if (k >= s) tag(x, n, CX + 18, (yA + yB) / 2 + 6, kind === 'nerve' ? '#b45309' : HC[kind]);
      });
      rows.forEach(([Y, n, o], i) => { const on = active[k] === i && !(fbOn && i > 0); rr(x, CX - 128, Y - 32, 256, 64, 14, on ? '#eff6ff' : '#fff', on ? C.sel : '#94a3b8', on ? 3 : 1.6); if (o === 'gon') { organ(x, 'ovary', CX - 102, Y, 0.42); organ(x, 'testis', CX - 66, Y, 0.62); } else organ(x, o, CX - 88, Y, o === 'brain' ? 0.8 : 0.66); wrap(x, n, CX - 42, n.length > 20 ? Y - 4 : Y + 5, 164, 18, { size: 15, w: 800 }); });
      if (k === 0) tag(x, 'trigger', CX + 138, rows[0][0] + 5, '#b45309');
      // levels over time
      const P = PH(a), end = P[P.length - 1].e, f = axes(x, 478, 92, 296, 250, 'time', 'level in the blood'); txt(x, 'Each hormone follows the one before', 626, 76, { size: 14, w: 700, align: 'center' });
      (post ? [['ADH', C.pep, lev('a', 2, 3), 0.85]] : [[a.rh, '#64748b', lev('a', 1, 4), 0.4], [a.p, C.pep, lev('b', 2, 4), 0.62], [a.h, HC[a.hk] === C.pep ? C.good : HC[a.hk], lev('c', 3, 4), 0.9]]).forEach(([n, col, fn, m], i) => { line(x, curve(f, (u) => 0.04 + m * fn(u * end), ph.t / end), col, 4); rr(x, 486, 366 + i * 26 - 10, 22, 6, 3, col); txt(x, n, 516, 366 + i * 26, { size: 14, w: 700, col }); });
      txt(x, 'simplified', 774, 384, { size: 12, align: 'right', col: C.muted });
      caption(x, P[k].h === 'Detect' ? '1. Trigger, ' + a.trig : (k + 1) + '. ' + (post ? ['', 'A nerve signal runs to the posterior pituitary', 'ADH is released into the blood', 'The kidneys ' + a.eff, 'The signal is turned down again'] : ['', 'The hypothalamus releases ' + a.rh, 'The pituitary releases ' + (a.p === 'Growth hormone' ? 'growth hormone' : a.p), a.gn + ' releases ' + (a.hk === 'ster' ? a.h.toLowerCase() : a.h), a.on + ' ' + a.eff, 'Feedback turns the chain down'])[k]);
    },
    body: learn(['Describe how the hypothalamus controls the pituitary', 'Distinguish the anterior from the posterior pituitary', 'Explain how one chain (axis) is controlled by negative feedback'])
      + '<p class="big">Think of a football club. The hypothalamus is the manager, the pituitary is the captain and the other glands are the players. The message is passed down, and the result is reported back up.</p>'
      + NOW
      + box('look', 'Try it', '<p>Start with <strong>Stress</strong> and follow the chain. Then try each of the others and notice that the pattern is the same. Finish with <strong>Body water</strong>, which takes a different route.</p>')
      + '<table class="sum txt"><tr><th>Anterior pituitary hormone</th><th>What it does</th></tr><tr><td>Growth hormone (GH)</td><td>Growth, repair, use of fat as fuel</td></tr><tr><td>Thyroid-stimulating hormone (TSH)</td><td>Thyroid releases T3 and T4</td></tr><tr><td>Adrenocorticotropic hormone (ACTH)</td><td>Adrenal cortex releases cortisol</td></tr><tr><td>Luteinising hormone (LH)</td><td>Ovulation and progesterone, or testosterone from the Leydig cells</td></tr><tr><td>Follicle-stimulating hormone (FSH)</td><td>Egg development and oestrogen, or sperm production with the Sertoli cells</td></tr><tr><td>Prolactin</td><td>Milk production</td></tr><tr><th>Posterior pituitary hormone</th><th></th></tr><tr><td>Antidiuretic hormone (ADH)</td><td>Kidneys hold on to water</td></tr><tr><td>Oxytocin</td><td>Contractions in childbirth, release of milk</td></tr></table>'
      + keypts(['The <strong>hypothalamus</strong> links the nervous and endocrine systems.', 'The <strong>anterior</strong> pituitary <strong>makes</strong> its hormones and is controlled by releasing hormones in the blood.', 'The <strong>posterior</strong> pituitary makes no hormones of its own. It <strong>stores and releases</strong> ADH and oxytocin, and is controlled by nerves.', 'The end product turns the chain down (<strong>negative feedback</strong>).', 'An axis is named after its glands, for example the <strong>HPA axis</strong> (hypothalamus, pituitary, adrenal).'])
      + askRoom('An athlete injects testosterone. Follow the sex hormone chain back up. What happens to GnRH, LH and the testes?', 'The hypothalamus and pituitary sense plenty of testosterone, so GnRH, LH and FSH fall. Without LH the testes make less of their own testosterone, and without FSH sperm production falls. Recovery after stopping can take months.')
      + oops('Mixing up the releasing hormone with the pituitary hormone. Corticotropin-<strong>releasing</strong> hormone (CRH) comes from the hypothalamus. Corticotropin (ACTH) comes from the pituitary.')
      + stuck('<p><strong>Stop signals.</strong> The hypothalamus can also hold the pituitary back. Somatostatin (growth hormone-inhibiting hormone) reduces GH, and dopamine reduces prolactin.</p><p><strong>What the ending -tropin tells you.</strong> These hormones act on another gland. Thyro<em>tropin</em> goes to the thyroid, cortico<em>tropin</em> to the adrenal cortex and gonado<em>tropins</em> to the gonads.</p><p><strong>Growth hormone does two jobs.</strong> It acts directly on fat and muscle, and it also tells the liver to release IGF-1 (step 12).</p>')
      + chips(['Hypothalamus', 'Anterior pituitary', 'Posterior pituitary', 'Releasing hormone', 'Tropic hormone', 'HPA axis'])
      + say('<p>The hypothalamus sends releasing hormones to the anterior pituitary, which releases its own hormones to control other glands. The final hormone feeds back to turn the chain down. The posterior pituitary is different. It stores ADH and oxytocin made in the hypothalamus and releases them when nerves tell it to.</p>'),
    q: { q: 'Where is antidiuretic hormone (ADH) made?', o: ['In the hypothalamus', 'In the posterior pituitary', 'In the kidneys'], a: 0, why: 'ADH is made in the hypothalamus, carried down neurons, then stored and released by the posterior pituitary. It acts on the kidneys.' }
  };
})();

// ---------- 8. thyroid, parathyroids and calcium ----------
const S8 = (() => {
  let view = 'ca', v = 0, pth = 0, cal = 0, clk = 0, auto = false, th = 0.5, flow = 0;
  const push = (d) => { v = clamp(v + d, -1, 1); auto = true; };
  const ST_ = [['Too little', 0.1], ['Normal', 0.5], ['Too much', 0.92]];
  return {
    title: 'Thyroid and calcium',
    controls: () => pickBtns('vw', [['ca', 'Calcium control'], ['mr', 'Metabolic rate']], view) + '<span class="lbl">|</span>' + (view === 'ca' ? '<button type="button" class="btn ghost act" data-ca="-0.85">Blood calcium falls</button><button type="button" class="btn ghost act" data-ca="0.85">Blood calcium rises</button>' : '<label class="lbl" for="th">T3 and T4</label><input type="range" id="th" min="0" max="100" value="' + Math.round(th * 100) + '">' + ST_.map(([l, q]) => '<button type="button" class="btn ghost" data-th="' + q + '">' + l + '</button>').join('')),
    bind(el) {
      el.querySelectorAll('[data-vw]').forEach((b) => (b.onclick = () => { view = b.dataset.vw; restart(); refreshCtrls(); }));
      el.querySelectorAll('[data-ca]').forEach((b) => (b.onclick = () => push(+b.dataset.ca)));
      const r = el.querySelector('#th'); if (r) { r.oninput = () => (th = r.value / 100); el.querySelectorAll('[data-th]').forEach((b) => (b.onclick = () => { th = +b.dataset.th; r.value = th * 100; })); }
    },
    reset() { v = 0; pth = 0; cal = 0; clk = 0; auto = false; flow = 0; },
    tick(dt) { clk += dt; flow += dt; if (view === 'ca' && !auto && clk > 1.5) push(-0.85); pth += (clamp(-v * 1.2, 0, 1) - pth) * 1.3 * dt; cal += (clamp(v * 1.2, 0, 1) - cal) * 1.3 * dt; v += (0.3 * pth - 0.2 * cal - 0.07 * Math.max(0, v)) * dt; if (Math.abs(v) < 0.02) v *= 0.9; },
    draw(x, t) {
      if (view === 'mr') {
        const act = 0.3 + 1.4 * th, lo = th < 0.3, hi = th > 0.72, col = lo ? '#0369a1' : hi ? C.bad : C.good;
        organ(x, 'thyroid', 110, 110, 1.9 + 0.06 * Math.sin(t * 3 * act)); txt(x, 'Thyroid', 110, 190, { size: 16, w: 800, align: 'center' });
        const n = Math.round(3 + 14 * th); for (let i = 0; i < n; i++) { const u = (t * 0.22 * (0.7 + act * 0.4) + i / n) % 1, p = along([[160, 110], [290, 92 + (i % 5) * 12], [390, 110 + (i % 3) * 14]], u); horm(x, 'amine', p[0], p[1], 8); }
        txt(x, 'T3 and T4', 275, 66, { size: 14, w: 700, align: 'center', col: C.amine });
        // the cell as a furnace
        rr(x, 400, 26, 370, 210, 40, '#fff7ed', '#d97706', 3); txt(x, 'Inside almost every cell', 585, 52, { size: 15, w: 700, align: 'center', col: '#92400e' });
        [[480, 130], [590, 108], [690, 140], [560, 186]].forEach(([X, Y], i) => { x.save(); x.translate(X, Y); x.rotate(0.2 * Math.sin(t * 2 * act + i)); x.beginPath(); x.ellipse(0, 0, 38, 20, 0, 0, 7); x.fillStyle = '#fed7aa'; x.fill(); x.strokeStyle = '#c2410c'; x.lineWidth = 2; x.stroke(); const z = []; for (let j = 0; j <= 10; j++) z.push([-28 + j * 5.6, j % 2 ? -9 : 9]); line(x, z, '#c2410c', 2); x.restore(); const fl = (8 + 26 * th) * (0.85 + 0.15 * Math.sin(t * 9 + i)); x.beginPath(); x.moveTo(X - 8, Y - 22); x.quadraticCurveTo(X - 10, Y - 22 - fl * 0.6, X, Y - 22 - fl); x.quadraticCurveTo(X + 10, Y - 22 - fl * 0.6, X + 8, Y - 22); x.fillStyle = 'rgba(249,115,22,.8)'; x.fill(); });
        [['Energy used at rest', th], ['Heat made', th], ['Resting heart rate', 0.2 + 0.65 * th], ['TSH from the pituitary', 1 - th]].forEach(([l, q], i) => { const X = i < 2 ? 40 : 420, Y = 280 + (i % 2) * 56; txt(x, l, X, Y, { size: 15, w: 700 }); rr(x, X, Y + 8, 330, 16, 8, '#e2e8f0'); rr(x, X, Y + 8, 330 * clamp(q, 0.06, 1), 16, 8, i === 3 ? C.pep : col); line(x, [[X + 165, Y + 4], [X + 165, Y + 28]], '#0f172a', 2); });
        wrap(x, lo ? 'Hypothyroidism. Often tired, cold, with weight gain and a slow heart rate. Training feels hard and recovery is poor.' : hi ? 'Hyperthyroidism. Often hot, restless, with weight loss and a fast heart rate, even at rest.' : 'Normal range. Enough energy is used at rest to keep warm, recover and stay alert.', 40, 410, 720, 22, { size: 16, w: 600, col });
        caption(x, lo ? 'Too little T3 and T4, so TSH rises to push the thyroid harder' : hi ? 'Too much T3 and T4, so TSH falls' : 'T3 and T4 set how fast cells use energy'); return;
      }
      const low = pth > 0.08 && pth > cal, high = cal > 0.08 && cal > pth;
      organ(x, 'para', 120, 78, 1.25); txt(x, 'Parathyroids', 120, 134, { size: 15, w: 800, align: 'center', col: low ? C.good : C.ink }); txt(x, 'parathyroid hormone (PTH)', 120, 152, { size: 12, align: 'center', col: C.muted });
      organ(x, 'thyroid', 680, 78, 1.25); txt(x, 'Thyroid', 680, 134, { size: 15, w: 800, align: 'center', col: high ? C.bad : C.ink }); txt(x, 'calcitonin', 680, 152, { size: 12, align: 'center', col: C.muted });
      [[60, pth, C.good], [620, cal, C.bad]].forEach(([X, q, c]) => { rr(x, X, 160, 120, 12, 6, '#e2e8f0'); if (q > 0.04) rr(x, X, 160, Math.max(12, 120 * q), 12, 6, c); });
      dial(x, 400, 104, 74, v * 0.95, 'Blood calcium');
      vessel(x, 0, 800, 196, 258, t, 40); const n = Math.round(11 + 8 * v); for (let i = 0; i < n; i++) { const X = (i * 73 + t * 40) % 830 - 15; ion(x, X, 212 + (i * 23) % 34, C.ca, '2+', 9); }
      txt(x, 'Blood', 12, 190, { size: 12, w: 700, col: '#b91c1c' });
      const O = [[140, 'bone', 'Bone', low ? 'Breaks down a little and releases calcium' : high ? 'Releases less calcium' : 'The calcium bank'], [400, 'kidney', 'Kidneys', low ? 'Keep calcium and switch on vitamin D' : high ? 'Lose more calcium in urine' : 'Balance what is lost'], [660, 'gut', 'Gut', low ? 'Active vitamin D helps it absorb more' : high ? 'Absorbs less calcium' : 'Absorbs calcium from food']];
      O.forEach(([X, o, nme, s], i) => {
        const up = low, on = low || high, c = low ? C.good : C.bad; if (on) { arrow(x, up ? [X - 40, 312] : [X - 40, 270], up ? [X - 40, 270] : [X - 40, 312], c, 4); for (let j = 0; j < 2; j++) { const u = (flow * 0.6 + j / 2 + i * 0.2) % 1; ion(x, X + 34, up ? lerp(314, 268, u) : lerp(268, 314, u), C.ca, '2+', 8); } }
        organ(x, o, X, 346, 1.15); txt(x, nme, X, 400, { size: 16, w: 800, align: 'center' }); wrap(x, s, X, 420, 220, 17, { size: 13.5, align: 'center', col: on ? c : C.muted, w: on ? 600 : 400 });
      });
      caption(x, low ? 'Low calcium. Parathyroid hormone raises it' : high ? 'High calcium. Calcitonin helps lower it and PTH falls' : 'Calcium is steady, so only a little of each hormone is needed');
    },
    body: learn(['Describe the roles of T3, T4 and calcitonin from the thyroid', 'Explain how parathyroid hormone raises blood calcium', 'Apply this to bone health and training'])
      + '<p class="big">Two neighbours in the neck with very different jobs. The <strong>thyroid</strong> sets how fast your cells use energy. The four <strong>parathyroids</strong> behind it keep blood calcium steady.</p>'
      + box('look', 'Try it', '<p>In <strong>Calcium control</strong>, make blood calcium fall and name the three places the calcium comes from. Then switch to <strong>Metabolic rate</strong> and slide T3 and T4 up and down. What does TSH do, and why?</p>')
      + keypts(['<strong>T3 and T4</strong> raise the metabolic rate of almost every cell. They are made from tyrosine and <strong>iodine</strong>.', '<strong>T4</strong> is released in larger amounts. Cells turn it into <strong>T3</strong>, the more active form.', '<strong>Parathyroid hormone (PTH)</strong> raises blood calcium using bone, kidneys and, through vitamin D, the gut.', '<strong>Calcitonin</strong> lowers blood calcium, but plays only a small part in day to day control in adults (Betts et al., 2022).', 'Muscles and nerves need steady calcium, so the body will take it from bone if it has to.'])
      + askRoom('A distance runner eats little dairy, trains indoors all winter and has a stress fracture. How could PTH and vitamin D be involved?', 'Low calcium intake and low vitamin D mean less calcium absorbed from the gut. PTH rises to keep blood calcium steady and takes calcium from bone. Over time bone can weaken. Low energy intake can make this worse, so diet, energy and training load should all be checked.')
      + oops('Thinking low calcium in the diet shows up as low calcium in the blood. PTH usually keeps blood calcium normal by taking it from bone, so a normal blood test does not prove bone is healthy.')
      + stuck('<p><strong>Why does calcium matter so much?</strong> It triggers muscle contraction, makes nerve endings release neurotransmitter and helps blood to clot. You met it at the synapse in <a href="../emg-explainer/nervous-system.html#7" target="_blank" rel="noopener">The Nervous System, step 7</a>.</p><p><strong>Load helps.</strong> Bone responds to impact and resistance training by becoming stronger, as long as there is enough energy, calcium and vitamin D to build it.</p>')
      + chips(['T3', 'T4', 'TSH', 'Metabolic rate', 'Iodine', 'PTH', 'Calcitonin', 'Vitamin D'])
      + say('<p>The thyroid releases T3 and T4, which set the metabolic rate, and calcitonin, which helps lower blood calcium. The parathyroids release PTH when calcium is low. PTH releases calcium from bone, makes the kidneys keep it and switches on vitamin D so the gut absorbs more.</p>'),
    q: { q: 'Blood calcium falls slightly. Which response comes next?', o: ['PTH rises and calcium is released from bone', 'Calcitonin rises and calcium is stored in bone', 'T3 rises and the gut absorbs less'], a: 0, why: 'PTH raises blood calcium by acting on bone and kidneys, and on the gut through vitamin D. Calcitonin does the opposite.' }
  };
})();

// ---------- 9. adrenals and stress ----------
const S9 = (() => {
  let view = 'gl', z = 0, auto = true, gas = 'one'; const Z = [
    { n: 'Outer cortex', h: 'Aldosterone', kind: 'ster', col: '#fcd34d', lat: 'zona glomerulosa', j: 'Salt', d: 'Tells the kidneys to keep sodium, and water follows. This protects blood volume and blood pressure when you sweat.' },
    { n: 'Middle cortex', h: 'Cortisol', kind: 'ster', col: '#fbbf24', lat: 'zona fasciculata', j: 'Sugar', d: 'Releases fuel. The liver makes new glucose, fat is broken down and some protein is broken down into amino acids. It also calms inflammation.' },
    { n: 'Inner cortex', h: 'Androgens', kind: 'ster', col: '#f59e0b', lat: 'zona reticularis', j: 'Sex', d: 'Weak sex hormones that other tissues can turn into testosterone or oestrogen. More important in women, whose other sources are smaller.' },
    { n: 'Medulla', h: 'Adrenaline and noradrenaline', kind: 'amine', col: '#f87171', lat: 'centre of the gland', j: 'Speed', d: 'Released within seconds when sympathetic nerves fire. Heart rate and force rise, airways widen and glycogen and fat are broken down.' }
  ];
  const HILL = [['Rest', -6.6, '#94a3b8'], ['40%', 5.7, '#fdba74'], ['60%', 39.9, '#fb923c'], ['80%', 83.1, '#c2410c']], RAD = [[168, 118], [146, 98], [108, 68], [80, 46]];
  return {
    title: 'Adrenals and stress',
    controls: () => pickBtns('vw', [['gl', 'Inside the gland'], ['tm', 'Stress over time'], ['in', 'Cortisol and intensity']], view) + (view === 'tm' ? '<span class="lbl">|</span>' + pickBtns('gs', [['one', 'One hard session'], ['wk', 'Weeks of stress']], gas) : ''),
    bind(el) { el.querySelectorAll('[data-vw]').forEach((b) => (b.onclick = () => { view = b.dataset.vw; auto = true; restart(); refreshCtrls(); })); el.querySelectorAll('[data-gs]').forEach((b) => (b.onclick = () => { gas = b.dataset.gs; restart(); refreshCtrls(); })); },
    click(X, Y) { if (view !== 'gl') return; let k = -1; RAD.forEach(([a, b], i) => { if (((X - 210) / a) ** 2 + ((Y - 240) / b) ** 2 <= 1) k = i; }); if (k < 0 && X > 400 && Y > 24 && Y < 84) k = Math.floor((X - 404) / 97); if (k >= 0 && k < 4) { z = k; auto = false; } },
    draw(x, t) {
      if (view === 'gl') {
        if (auto) z = Math.floor(t / 4.5) % 4; const q = Z[z];
        txt(x, 'A slice through one adrenal gland', 210, 44, { size: 17, w: 800, align: 'center' }); txt(x, 'click a layer', 210, 66, { size: 13, align: 'center', col: C.muted });
        x.beginPath(); x.ellipse(210, 240, 176, 126, 0, 0, 7); x.fillStyle = '#e7e5e4'; x.fill();
        RAD.forEach(([a, b], i) => { x.beginPath(); x.ellipse(210, 240, a, b, 0, 0, 7); x.fillStyle = Z[i].col; x.fill(); x.strokeStyle = z === i ? '#0f172a' : '#fff'; x.lineWidth = z === i ? 4 : 2; x.stroke(); });
        txt(x, 'Medulla', 210, 246, { size: 16, w: 800, align: 'center', col: '#7f1d1d' }); txt(x, 'Cortex', 210, 160, { size: 15, w: 800, align: 'center', col: '#78350f' });
        const R = RAD[z], R2 = RAD[z + 1] || [0, 0]; for (let i = 0; i < 7; i++) { const an = -0.9 + i * 0.3, u = (t * 0.35 + i / 7) % 1, d = lerp((R[0] + R2[0]) / 2 / R[0], 1.35 * 168 / R[0], u); const X = 210 + R[0] * d * Math.cos(an), Y = 240 + R[0] * d * 0.72 * Math.sin(an); if (X < 398) { x.globalAlpha = 1 - u * 0.6; horm(x, q.kind, X, Y, 8); x.globalAlpha = 1; } }
        txt(x, 'Salt, sugar, sex, then speed', 210, 412, { size: 17, w: 800, align: 'center', col: '#92400e' }); txt(x, 'from the outside in', 210, 434, { size: 13, align: 'center', col: C.muted });
        Z.forEach((w, i) => { const X = 404 + i * 97; rr(x, X, 28, 91, 48, 10, i === z ? '#0f172a' : '#fff', '#94a3b8', 1.6); txt(x, w.j, X + 45, 48, { size: 15, w: 800, align: 'center', col: i === z ? '#fff' : C.ink }); txt(x, w.n, X + 45, 66, { size: 10.5, align: 'center', col: i === z ? '#cbd5e1' : C.muted }); });
        rr(x, 404, 92, 382, 342, 14, '#fff', '#cbd5e1', 1.6); horm(x, q.kind, 432, 128, 13); wrap(x, q.h, 456, 135, 320, 26, { size: 21, w: 800, col: HC[q.kind] }); txt(x, q.n + ' (' + q.lat + ')', 424, 178, { size: 14, col: C.muted, w: 600 }); wrap(x, q.d, 424, 212, 344, 24, { size: 16.5 });
        txt(x, q.kind === 'ster' ? 'Steroid, switched on by ' + (z === 0 ? 'angiotensin II and potassium' : 'ACTH') : 'Amine, switched on by sympathetic nerves', 424, 412, { size: 13.5, w: 700, col: HC[q.kind] });
        caption(x, z < 3 ? 'The cortex makes steroids from cholesterol' : 'The medulla is really part of the nervous system'); return;
      }
      if (view === 'in') {
        txt(x, 'Change in cortisol after 30 minutes of exercise', 400, 40, { size: 19, w: 800, align: 'center' }); txt(x, '12 trained men, percentage change from before (Hill et al., 2008)', 400, 62, { size: 13.5, align: 'center', col: C.muted });
        const Y = (v) => 372 - v * 3.1; line(x, [[120, Y(0)], [720, Y(0)]], '#334155', 2); [0, 25, 50, 75].forEach((v) => { if (v) line(x, [[120, Y(v)], [720, Y(v)]], '#e2e8f0', 1.2); txt(x, v + '%', 110, Y(v) + 5, { size: 12, align: 'right', col: C.muted }); });
        HILL.forEach(([l, v, c], i) => { const u = ease(seg(t, 0.4 + i * 0.9, 1.4 + i * 0.9)), X = 160 + i * 145, h = v * u; rr(x, X, Math.min(Y(0), Y(h)), 96, Math.max(2, Math.abs(Y(h) - Y(0))), 5, c); if (u > 0.9) txt(x, (v > 0 ? '+' : '−') + Math.abs(v) + '%', X + 48, v > 0 ? Y(v) - 10 : Y(0) - 10, { size: 18, w: 800, align: 'center' }); txt(x, l, X + 48, 426, { size: 16, w: 700, align: 'center' }); }); txt(x, 'percentage of VO₂max', 450, 450, { size: 13, align: 'center', col: C.muted });
        caption(x, t < 2.2 ? 'Easy exercise hardly changes cortisol' : 'Cortisol rises once exercise is moderate to hard'); return;
      }
      if (gas === 'one') {
        const D = 12, p = Math.min(t % (D + 3), D) / D, M = p * 120; txt(x, 'One hard 40 minute session', 400, 40, { size: 19, w: 800, align: 'center' });
        const f = axes(x, 80, 70, 660, 320, '', 'level in the blood (simplified)'); txt(x, 'minutes', 410, 430, { size: 13, w: 600, align: 'center', col: C.muted }); const a = f(0, 0)[0], b = f(40 / 120, 0)[0]; x.fillStyle = '#fef3c7'; x.fillRect(a + 1, 70, b - a, 319); txt(x, 'exercise', (a + b) / 2, 90, { size: 14, w: 700, align: 'center', col: '#92400e' }); [0, 40, 80, 120].forEach((m) => txt(x, m, f(m / 120, 0)[0], 408, { size: 12, align: 'center', col: C.muted }));
        line(x, [[80, f(0, 0.12)[1]], [740, f(0, 0.12)[1]]], '#94a3b8', 1.5, [5, 5]); txt(x, 'resting level', 736, f(0, 0.12)[1] + 16, { size: 12, align: 'right', col: C.muted });
        const A = (u) => { const m = u * 120; return 0.12 + 0.7 * ease(seg(m, 0, 3)) * (0.75 + 0.25 * seg(m, 3, 40)) * (m > 40 ? Math.pow(0.5, (m - 40) / 2.5) : 1); }, K = (u) => { const m = u * 120; return 0.12 + 0.52 * ease(seg(m, 6, 48)) * (m > 52 ? Math.pow(0.5, (m - 52) / 55) : 1); };
        line(x, curve(f, A, p, 240), C.amine, 4.5); line(x, curve(f, K, p), C.ster, 4.5); const qa = f(p, A(p)), qk = f(p, K(p)); horm(x, 'amine', qa[0], qa[1], 9); horm(x, 'ster', qk[0], qk[1], 9);
        if (M > 12) txt(x, 'adrenaline', f(0.12, 0)[0], f(0, 0.84)[1], { size: 15, w: 800, col: C.amine }); if (M > 60) txt(x, 'cortisol', f(0.58, 0)[0], f(0, 0.62)[1], { size: 15, w: 800, col: C.ster });
        caption(x, M < 5 ? 'Adrenaline jumps within seconds' : M < 40 ? 'Cortisol builds more slowly, through the HPA axis' : M < 60 ? 'Exercise stops and adrenaline is gone in minutes' : 'Cortisol stays raised for longer'); return;
      }
      const p = Math.min(t % 15, 12) / 12; txt(x, 'Weeks of stress, the general adaptation syndrome', 400, 40, { size: 19, w: 800, align: 'center' });
      const f = axes(x, 80, 70, 660, 320, 'weeks', 'ability to cope'); [['1. Alarm', 0, 0.2, '#fee2e2'], ['2. Resistance', 0.2, 0.62, '#dcfce7'], ['3. Exhaustion', 0.62, 1, '#e2e8f0']].forEach(([l, a, b, c]) => { x.fillStyle = c; x.fillRect(f(a, 0)[0] + 1, 70, f(b, 0)[0] - f(a, 0)[0], 319); txt(x, l, f((a + b) / 2, 0)[0], 94, { size: 16, w: 800, align: 'center' }); });
      const G = (u) => 0.5 - 0.26 * Math.sin(Math.PI * seg(u, 0, 0.2)) + 0.28 * ease(seg(u, 0.18, 0.4)) - 0.62 * ease(seg(u, 0.6, 1)), Rr = (u) => 0.5 - 0.26 * Math.sin(Math.PI * seg(u, 0, 0.2)) + 0.28 * ease(seg(u, 0.18, 0.4)) + 0.02 * seg(u, 0.6, 1);
      line(x, [[80, f(0, 0.5)[1]], [740, f(0, 0.5)[1]]], '#94a3b8', 1.5, [5, 5]); txt(x, 'normal', 88, f(0, 0.5)[1] - 6, { size: 12, col: C.muted });
      if (p > 0.6) { const r = []; for (let u = 0.6; u <= p; u += 0.01) r.push(f(u, Rr(u))); line(x, r, C.good, 4, [8, 7]); if (p > 0.85) txt(x, 'with enough recovery', 734, f(0, 0.7)[1], { size: 14, w: 700, align: 'right', col: C.good }); }
      line(x, curve(f, G, p), '#b91c1c', 4.5); const q = f(p, G(p)); dot(x, q[0], q[1], 8, '#b91c1c', 'rgba(185,28,28,.2)'); if (p > 0.95) txt(x, 'without it', 734, f(0, 0.3)[1], { size: 14, w: 700, align: 'right', col: '#b91c1c' });
      caption(x, p < 0.2 ? 'Alarm. Fight or flight, led by adrenaline' : p < 0.62 ? 'Resistance. The body adapts and copes better' : 'Exhaustion. The stress goes on with too little recovery');
    },
    body: learn(['Describe the hormones of the adrenal cortex and medulla', 'Explain the short-term and long-term responses to stress', 'Describe how exercise intensity affects cortisol'])
      + '<p class="big">The adrenals are two glands in one. The <strong>medulla</strong> in the middle gives the instant response. The <strong>cortex</strong> around it gives the slower, longer one.</p>'
      + box('look', 'Try it', '<p>Click each layer of the gland. Then look at <strong>Stress over time</strong> and compare one session with weeks of stress. Before you open <strong>Cortisol and intensity</strong>, ask the room to predict the four bars.</p>')
      + box('short', 'Remember it', '<p>Salt, sugar, sex, then speed. The deeper you go, the sweeter it gets, until the medulla.</p>')
      + keypts(['<strong>Adrenaline and noradrenaline</strong> act in seconds and fade in minutes.', '<strong>Cortisol</strong> takes longer to rise. It releases fuel and helps control inflammation.', '<strong>Aldosterone</strong> keeps sodium and water, which protects blood volume.', 'In one study cortisol barely changed at 40% of VO&#8322;max but rose by about 40% at 60% and 83% at 80% (Hill et al., 2008).', 'Stress without recovery can move from <strong>alarm</strong> to <strong>resistance</strong> to <strong>exhaustion</strong>.'])
      + askRoom('Is cortisol bad for athletes?', 'No. A rise in cortisol during exercise is normal and useful because it helps supply fuel and controls inflammation. The concern is when training, poor sleep, low energy intake and life stress keep the body under strain for weeks without recovery.')
      + oops('Calling cortisol the stress hormone and stopping there. It also follows a daily rhythm, highest around waking and lowest at night, so the time of day matters when you measure it.')
      + stuck('<p><strong>How the kidneys join in.</strong> When blood pressure or volume falls, the kidneys release renin. This leads to angiotensin II, which narrows blood vessels and tells the adrenal cortex to release aldosterone. This is the renin&ndash;angiotensin&ndash;aldosterone system.</p><p><strong>Trained adrenals.</strong> Some endurance-trained athletes release more adrenaline than untrained people during very hard exercise at the same relative intensity. This has been called the sports adrenal medulla (Zouhal et al., 2008). Evidence in women is limited.</p><p><strong>About the general adaptation syndrome.</strong> Hans Selye described it in the 1930s and 1940s. It is a useful way to think about overload and recovery, not a precise prediction for one athlete.</p>')
      + chips(['Medulla', 'Cortex', 'Adrenaline', 'Noradrenaline', 'Cortisol', 'Aldosterone', 'HPA axis', 'General adaptation syndrome'])
      + say('<p>The adrenal medulla releases adrenaline and noradrenaline within seconds for fight or flight. The cortex releases cortisol, which frees up fuel over a longer time, and aldosterone, which keeps sodium and water. Short bursts of stress help the body adapt, but long-term stress without recovery can lead to exhaustion.</p>'),
    q: { q: 'A runner finishes a hard 40 minute session. Which hormone is likely to stay raised for longest afterwards?', o: ['Cortisol', 'Adrenaline', 'Noradrenaline'], a: 0, why: 'Cortisol has a half-life of about 60 to 90 minutes. Adrenaline and noradrenaline are cleared within minutes.' }
  };
})();

// ---------- 10. pancreas and blood glucose ----------
// A small simulation: one second on screen is about six minutes. The numbers show the pattern, not a real patient.
const S10 = (() => {
  let who = 'ok', run = false, G = 5, gut = 0, ins = 0, glg = 0, store = 12, doors = 0, hist = [], acc = 0, clk = 0, started = false, ev = [], mins = 0;
  const FULL = 12, WHO = { ok: 'Healthy', t1: 'Type 1 diabetes', t2: 'Type 2 diabetes' };
  const sens = () => (who === 't2' ? 0.3 : 1);
  const eat = () => { gut = Math.min(14, gut + 7); ev.push([mins, 'meal']); started = true; };
  const note = () => {
    const st = run && store < 0.4 ? 'The liver store is empty and the athlete has not eaten. Glucose is falling. This is often called <strong>hitting the wall</strong>.'
      : who === 't1' && !run && G > 8 ? 'The beta cells cannot make insulin. Glucose is stuck in the blood and the GLUT4 doors stay shut. This person needs insulin from an injection or pump.'
      : who === 't2' && !run && G > 7.5 ? 'There is plenty of insulin, but the cells respond poorly to it (<strong>insulin resistance</strong>). Only a few doors open, so glucose stays high for longer. Over time the beta cells may also struggle to keep up.'
      : run && who !== 'ok' ? 'Look at the doors. Muscle contraction opens them <strong>without insulin</strong>, so glucose still enters the cell. This is one reason exercise is so useful in diabetes.'
      : run ? 'Insulin falls and glucagon rises, so the liver releases glucose. <strong>Muscle contraction</strong> opens the GLUT4 doors by itself.'
      : G > 5.7 ? 'Glucose is high. <strong>Beta cells</strong> release insulin. Insulin opens the GLUT4 doors, and glucose is used or stored as glycogen.'
      : G < 4.6 ? 'Glucose is low. <strong>Alpha cells</strong> release glucagon, and the liver breaks down glycogen.' : 'In balance. A little insulin and a little glucagon hold glucose steady.';
    return '<h3>What is happening now</h3><p>' + st + '</p>';
  };
  return {
    title: 'Pancreas and blood glucose',
    controls: () => '<button type="button" class="btn ghost act" id="eat">Eat a meal</button><button type="button" class="btn ghost act' + (run ? ' on' : '') + '" id="run">' + (run ? 'Stop running' : 'Go for a run') + '</button><span class="lbl">|</span>' + pickBtns('wh', Object.entries(WHO), who),
    bind(el) { el.querySelector('#eat').onclick = eat; el.querySelector('#run').onclick = () => { run = !run; started = true; ev.push([mins, run ? 'run' : 'stop']); refreshCtrls(); }; bindPick(el, 'wh', (v) => { who = v; run = false; restart(); refreshCtrls(); }); },
    reset() { G = who === 't1' ? 7.5 : who === 't2' ? 6.6 : 5; gut = 0; ins = who === 't1' ? 0 : who === 't2' ? 0.35 : 0.08; glg = 0.08; store = 9; doors = 0; hist = []; acc = 0; clk = 0; started = run; ev = []; mins = 0; },
    note,
    tick(dt) {
      clk += dt; if (!started && clk > 2) eat();
      const m = dt * 6; mins += m;
      const ab = gut * (1 - Math.exp(-m * 0.028)); gut -= ab; G += ab;
      const it = who === 't1' ? 0 : clamp((G - 4.9) / 2.2 * (run ? 0.45 : 1), 0, 1), gt = clamp((5.1 - G) / 0.9 + (run ? 0.3 : 0) + (who === 't1' ? 0.15 : 0), 0, 1), k = 1 - Math.exp(-m / 9);
      ins += (it - ins) * k; glg += (gt - glg) * k;
      const up = 0.16 * ins * sens() * (G / 6) * m, ex = run ? 0.075 * Math.min(1.6, G / 5) * clamp((G - 2.8) / 1.2) * m : 0, out = Math.min(store, 0.14 * glg * m);
      G += out - up - ex - (G > 10 ? 0.012 * (G - 10) * m : 0); store = clamp(store - out + up * 0.6, 0, FULL);
      if (!run && G < 4.4 && store <= 0.4) G += (4.4 - G) * 0.02 * m; G = clamp(G, 2.4, 19);
      doors += (clamp(ins * sens() + (run ? 0.6 : 0)) - doors) * Math.min(1, dt * 2.2);
      acc += m; while (acc > 1.5) { acc -= 1.5; hist.push([mins, G]); if (hist.length > 200) hist.shift(); }
    },
    draw(x, t) {
      // glucose trace
      const f = axes(x, 46, 40, 420, 170, 'time (minutes)', ''), Y = (g) => f(0, (Math.min(16, g) - 2) / 14)[1], t0 = Math.max(0, mins - 300), X = (m) => f((m - t0) / 300, 0)[0];
      txt(x, 'Blood glucose (mmol/L)', 46, 28, { size: 14, w: 800 }); x.fillStyle = '#dcfce7'; x.fillRect(48, Y(7.8), 418, Y(4) - Y(7.8)); txt(x, 'usual range', 460, Y(4) - 5, { size: 11.5, w: 600, align: 'right', col: C.good });
      [4, 8, 12, 16].forEach((g) => txt(x, g, 40, Y(g) + 4, { size: 11, align: 'right', col: C.muted }));
      ev = ev.filter((e) => e[0] >= t0); ev.forEach(([m, l]) => { line(x, [[X(m), 46], [X(m), 209]], l === 'meal' ? '#16a34a' : '#2563eb', 1.5, [3, 4]); txt(x, l, X(m) + 4, 54, { size: 11.5, w: 700, col: l === 'meal' ? '#15803d' : '#1d4ed8' }); });
      const bad = G > 10 || G < 3.9, gc = bad ? C.bad : C.ink; if (hist.length > 1) line(x, hist.filter((h) => h[0] >= t0).map((h) => [X(h[0]), Y(h[1])]), '#1d4ed8', 4); dot(x, X(mins), Y(G), 7, '#1d4ed8', 'rgba(29,78,216,.2)'); txt(x, G.toFixed(1), 466, 28, { size: 20, w: 800, align: 'right', col: gc });
      // pancreas
      rr(x, 492, 14, 296, 200, 14, '#fffbeb', '#d97706', 1.8); organ(x, 'pancreas', 552, 52, 1.05); txt(x, 'Pancreas', 612, 46, { size: 17, w: 800 }); txt(x, 'islets of Langerhans', 612, 65, { size: 12.5, col: C.muted });
      [['Beta cells', 'insulin', ins, '#2563eb', 108], ['Alpha cells', 'glucagon', glg, '#ea580c', 166]].forEach(([c, h, q, col, yy], i) => { dot(x, 518, yy, 12, hexA(col, 0.25 + 0.6 * q)); x.strokeStyle = col; x.lineWidth = 2; x.stroke(); if (i === 0 && who === 't1') txt(x, '✕', 518, yy + 9, { size: 25, w: 800, align: 'center', col: C.bad }); txt(x, c, 540, yy - 4, { size: 14, w: 700 }); txt(x, h, 620, yy - 4, { size: 14, w: 700, col }); rr(x, 540, yy + 4, 232, 14, 7, '#e2e8f0'); if (q > 0.02) rr(x, 540, yy + 4, Math.max(14, 232 * Math.min(1, q)), 14, 7, col); });
      // blood, liver and muscle cell
      vessel(x, 0, 800, 244, 290, t, 45); const n = Math.round(clamp(G * 1.7, 3, 30)); for (let i = 0; i < n; i++) { const a = (i * 97 + t * 45) % 830 - 15; rr(x, a - 5, 250 + (i * 17) % 32, 10, 10, 2, '#16a34a', '#fff', 1); } txt(x, 'Blood', 10, 238, { size: 12, w: 700, col: '#b91c1c' }); rr(x, 64, 228, 10, 10, 2, '#16a34a'); txt(x, 'glucose', 80, 238, { size: 12, w: 600, col: C.good });
      organ(x, 'liver', 110, 366, 1.75); txt(x, 'Liver', 110, 362, { size: 15, w: 800, align: 'center', col: '#fff' }); txt(x, 'glycogen store', 34, 424, { size: 12.5, w: 700 }); rr(x, 34, 432, 170, 14, 7, '#e2e8f0'); if (store > 0.2) rr(x, 34, 432, 170 * store / FULL, 14, 7, store < 3 ? C.bad : '#b45309');
      if (glg > 0.2) { arrow(x, [172, 330], [172, 296], '#ea580c', 4); for (let i = 0; i < 3; i++) rr(x, 187, lerp(330, 292, (t * 0.7 + i / 3) % 1), 9, 9, 2, '#16a34a'); txt(x, 'out', 204, 318, { size: 12, w: 700, col: '#c2410c' }); }
      const filling = ins * sens() > 0.2 && store < FULL - 0.2; if (filling) { arrow(x, [46, 296], [46, 330], '#2563eb', 4); txt(x, 'in', 24, 318, { size: 12, w: 700, col: '#1d4ed8' }); }
      rr(x, 270, 322, 516, 132, 26, '#fff1f2', '#dc2626', 3); txt(x, 'Muscle cell', 292, 440, { size: 15, w: 800, col: '#991b1b' }); if (run) { const c = Math.abs(Math.sin(t * 5)); x.save(); x.translate(716, 424); x.scale(0.9 - 0.15 * c, 0.75 + 0.25 * c); ORG.muscle(x); x.restore(); txt(x, 'contracting', 660, 436, { size: 12.5, w: 700, align: 'right', col: '#b91c1c' }); }
      const nd = 7, open = doors * nd; txt(x, 'GLUT4 doors', 780, 312, { size: 12.5, w: 700, align: 'right', col: '#0f766e' });
      for (let i = 0; i < nd; i++) { const o = clamp(open - i), dx = 316 + i * 66, dy = lerp(388, 322, ease(o)); if (o < 0.98) dot(x, dx, dy, 21, 'rgba(13,148,136,.12)'); rr(x, dx - 15, dy - 14, 9, 28, 3, '#0d9488'); rr(x, dx + 6, dy - 14, 9, 28, 3, '#0d9488'); if (o > 0.9) for (let j = 0; j < 2; j++) { const u = (t * 0.9 + j / 2 + i * 0.17) % 1; x.globalAlpha = 1 - u * 0.6; rr(x, dx - 5, lerp(294, 402, u), 10, 10, 2, '#16a34a', '#fff', 1); x.globalAlpha = 1; } }
      if (open < 0.5) txt(x, 'doors stored inside the cell', 516, 430, { size: 13, w: 600, align: 'center', col: '#0f766e' });
      caption(x, run && store < 0.4 ? 'Stores are empty. Time to eat' : run ? 'Contracting muscle opens its own doors' : G > 7.8 && who === 't1' ? 'No insulin, so the doors stay shut' : G > 7.2 && who === 't2' ? 'Insulin is there, but the cell hardly listens' : ins > 0.3 ? 'Insulin opens the GLUT4 doors' : glg > 0.3 ? 'Glucagon tells the liver to release glucose' : 'Glucose is steady');
    },
    body: learn(['Explain how insulin and glucagon keep blood glucose steady', 'Describe how GLUT4 lets glucose into muscle, with and without insulin', 'Apply this to exercise and to type 1 and type 2 diabetes'])
      + '<p class="big">Insulin and glucagon work like two hands on a steering wheel. <strong>Insulin</strong> brings glucose down after a meal. <strong>Glucagon</strong> brings it up when it starts to fall.</p>'
      + NOW
      + box('look', 'Try it', '<ol class="steps"><li>Eat a meal and watch insulin rise. How long until glucose is back in the green?</li><li>Go for a run and watch the doors. Is insulin high or low?</li><li>Keep running until the liver store is empty.</li><li>Switch to type 1, eat, then run. What opens the doors now?</li></ol>')
      + '<table class="sum txt"><tr><th></th><th>Insulin</th><th>Glucagon</th></tr><tr><td>Made by</td><td>Beta cells</td><td>Alpha cells</td></tr><tr><td>Released when</td><td>Glucose is high</td><td>Glucose is low, or in exercise</td></tr><tr><td>Main targets</td><td>Muscle, fat and liver</td><td>Liver</td></tr><tr><td>What it does</td><td>GLUT4 to the membrane, glycogen is built (<strong>glycogenesis</strong>)</td><td>Glycogen is split (<strong>glycogenolysis</strong>), new glucose is made (<strong>gluconeogenesis</strong>)</td></tr></table>'
      + keypts(['<strong>Insulin</strong> lowers blood glucose. <strong>Glucagon</strong> raises it. They are <strong>antagonistic</strong>.', 'Insulin moves <strong>GLUT4</strong> transporters to the muscle membrane so glucose can enter.', '<strong>Muscle contraction</strong> also moves GLUT4, without needing insulin (Richter and Hargreaves, 2013).', 'During exercise insulin falls and glucagon rises, so the liver supplies glucose.', 'Type 1 means too little insulin is made. Type 2 means cells respond poorly to it, and over time the beta cells may not make enough.'])
      + askRoom('Insulin falls during exercise, yet muscle takes up much more glucose. How can both be true?', 'Contracting muscle moves GLUT4 to the membrane by itself, and blood flow to the muscle rises. Lower insulin is useful too, because it lets the liver keep releasing glucose and lets fat be broken down.')
      + oops('Mixing up gluca<strong>gon</strong>, the hormone, with glyco<strong>gen</strong>, the stored fuel. A quick way to remember is that gluca<em>gon</em> is released when glucose is <em>gone</em>.')
      + stuck('<p><strong>Insulin helps build too.</strong> It supports the storage of glycogen and fat and helps protect muscle protein, which is one reason eating after training helps recovery.</p><p><strong>Training changes the system.</strong> Training increases the amount of GLUT4 in muscle, which may help improve insulin action and glycogen storage (Richter and Hargreaves, 2013).</p><p><strong>Safety.</strong> People who use insulin can go too low during or after exercise because contraction and injected insulin add together. With too little insulin, hard exercise can push glucose higher instead. They should follow the plan agreed with their diabetes team. This simulation shows the pattern only. It is not for making decisions about anyone&rsquo;s treatment.</p>')
      + chips(['Insulin', 'Glucagon', 'Beta cells', 'Alpha cells', 'GLUT4', 'Glycogenesis', 'Glycogenolysis', 'Gluconeogenesis'])
      + say('<p>When blood glucose rises, beta cells release insulin. Insulin moves GLUT4 to the membrane so muscle takes glucose in, and the liver stores glycogen. When glucose falls, alpha cells release glucagon and the liver breaks down glycogen. In exercise, muscle contraction moves GLUT4 without insulin.</p>'),
    q: { q: 'Someone with type 1 diabetes goes for a walk. How can glucose still enter their working muscles?', o: ['Muscle contraction moves GLUT4 to the membrane', 'Walking makes the beta cells release insulin', 'Glucagon opens the GLUT4 doors'], a: 0, why: 'Contraction has its own route to GLUT4 that does not need insulin. They still need insulin treatment for the rest of the day.' }
  };
})();

// ---------- 11. a three hour ride ----------
// Curve shapes: muscle glycogen, blood glucose and glucagon follow the graph in the lecture slides (cycling at 65% VO2max).
// The others are simplified patterns (Galbo et al., 1975; Godfrey et al., 2003; Hill et al., 2008).
const spl = (P) => (m) => { let i = 0; while (i < P.length - 2 && m > P[i + 1][0]) i++; const a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(P.length - 1, i + 2)], u = clamp((m - b[0]) / (c[0] - b[0])), h = c[0] - b[0]; const s = (p, q) => (q[0] === p[0] ? 0 : (q[1] - p[1]) / (q[0] - p[0])); const m0 = i ? s(a, c) * h : s(b, c) * h, m1 = s(b, d) * h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * b[1] + (u3 - 2 * u2 + u) * m0 + (3 * u2 - 2 * u3) * c[1] + (u3 - u2) * m1; };
const S11 = (() => {
  const H = [
    { k: 'a', n: 'Adrenaline', kind: 'amine', col: '#7c3aed', up: 1, f: spl([[0, 0], [6, 0.2], [30, 0.28], [90, 0.5], [180, 0.95]]), j: 'Speeds up the heart and breaks down glycogen and fat. It keeps climbing as fuel runs low.' },
    { k: 'n', n: 'Noradrenaline', kind: 'amine', col: '#a21caf', up: 1, f: spl([[0, 0], [8, 0.42], [40, 0.54], [100, 0.66], [180, 0.78]]), j: 'Sends blood to working muscle and helps break down fat. It rises early.' },
    { k: 'g', n: 'Glucagon', kind: 'pep', col: '#ea580c', up: 1, f: spl([[0, 0], [15, 0.5], [60, 0.68], [90, 0.66], [120, 0.58], [180, 0.61]]), j: 'Tells the liver to release glucose, so blood glucose holds steady.' },
    { k: 'c', n: 'Cortisol', kind: 'ster', col: '#b45309', up: 1, f: spl([[0, 0], [15, 0.06], [45, 0.34], [90, 0.4], [180, 0.46]]), j: 'Supports making new glucose and releasing fat. It takes longer to rise.' },
    { k: 'h', n: 'Growth hormone', kind: 'pep', col: '#0f766e', up: 1, f: spl([[0, 0], [12, 0.06], [45, 0.46], [80, 0.56], [180, 0.44]]), j: 'Helps release fat, which spares glycogen.' },
    { k: 'i', n: 'Insulin', kind: 'pep', col: '#2563eb', up: -1, f: spl([[0, 0], [20, -0.3], [60, -0.5], [120, -0.6], [180, -0.66]]), j: 'Falls, so the liver can keep releasing glucose and fat can be used.' }
  ];
  const GLY = spl([[0, 168], [22, 112], [60, 75], [90, 60], [120, 43], [150, 33], [180, 22]]), BG = spl([[0, 5.1], [12, 5.3], [22, 5.42], [38, 5.46], [60, 5.44], [90, 5.39], [120, 5.35], [180, 5.31]]);
  let m = 0, seen = {}, qi = 0, score = 0, msg = '', hold = 0;
  const allSeen = () => qi >= H.length;
  return {
    title: 'A three hour ride',
    controls: () => (allSeen() ? '<span class="score">' + (score >= 0 ? score + ' of ' + H.length + ' predicted correctly' : 'All shown') + '</span><button type="button" class="btn ghost" id="hid">Hide and predict again</button>' : '<span class="lbl">Predict. During the ride, ' + H[qi].n.toLowerCase() + ' goes</span><button type="button" class="btn ghost act" data-pr="1">Up</button><button type="button" class="btn ghost act" data-pr="-1">Down</button><button type="button" class="btn ghost" id="all">Show all</button>') + '<label class="lbl" for="mn">Minute</label><input type="range" id="mn" min="0" max="180" value="' + Math.round(m) + '">',
    bind(el) {
      el.querySelectorAll('[data-pr]').forEach((b) => (b.onclick = () => { const h = H[qi], ok = +b.dataset.pr === h.up; if (ok) score++; msg = (ok ? '<strong>Yes.</strong> ' : '<strong>Not quite.</strong> ') + h.n + ' goes ' + (h.up > 0 ? 'up' : 'down') + '. ' + h.j; seen[h.k] = 1; qi++; if (m < 60) m = 60; refreshCtrls(); }));
      const a = el.querySelector('#all'); if (a) a.onclick = () => { H.forEach((h) => (seen[h.k] = 1)); qi = H.length; score = -1; msg = 'All six hormones are on the graph. Five rise and one falls.'; refreshCtrls(); };
      const h = el.querySelector('#hid'); if (h) h.onclick = () => { seen = {}; qi = 0; score = 0; msg = ''; refreshCtrls(); };
      el.querySelector('#mn').oninput = (e) => { m = +e.target.value; hold = 4; };
    },
    reset() { m = 0; hold = 0; },
    tick(dt) { if (hold > 0) { hold -= dt; return; } if (m < 180) { m = Math.min(180, m + dt * 9); if (m >= 180) hold = 5; } else m = 0; const r = $('mn'); if (r && document.activeElement !== r) r.value = m; },
    note() { const p = m < 15 ? ['The first minutes', 'Adrenaline and noradrenaline rise straight away. Muscle uses its <strong>own glycogen</strong> quickly.'] : m < 60 ? ['Settling in', 'Glucagon is up and insulin is down, so the <strong>liver</strong> releases glucose to match what muscle uses.'] : m < 120 ? ['The long middle', 'Muscle glycogen keeps falling. Cortisol, growth hormone and adrenaline help release <strong>fat</strong> as fuel.'] : ['The last hour', 'Muscle glycogen is very low. The rider depends more on blood glucose and fat, so eating <strong>carbohydrate</strong> during the ride really helps.']; return (msg ? '<p class="tp">' + msg + '</p>' : '') + '<h3>' + p[0] + ', minute ' + Math.round(m / 5) * 5 + '</h3><p>' + p[1] + '</p>'; },
    draw(x, t) {
      txt(x, 'Hormones during three hours of cycling at 65% VO₂max', 60, 26, { size: 16, w: 800 });
      const f = axes(x, 60, 40, 460, 290, '', 'below rest          above rest'), Y = (v) => 40 + 290 * (1 - (v + 0.8) / 1.85), X = (q) => 60 + 460 * q / 180; line(x, [[60, Y(0)], [520, Y(0)]], '#475569', 2, [6, 5]); txt(x, 'rest', 66, Y(0) + 15, { size: 12, w: 700, col: C.muted });
      [0, 30, 60, 90, 120, 150, 180].forEach((q) => { txt(x, q, X(q), 346, { size: 12, align: 'center', col: C.muted }); }); txt(x, 'minutes', 520, 360, { size: 11.5, align: 'right', col: C.muted });
      const ends = []; H.forEach((h) => { if (!seen[h.k]) return; const full = []; for (let q = 0; q <= 180; q += 2) full.push([X(q), Y(h.f(q))]); line(x, full, hexA(h.col, 0.18), 3); const p = []; for (let q = 0; q < m; q += 1.5) p.push([X(q), Y(h.f(q))]); p.push([X(m), Y(h.f(m))]); if (p.length > 1) line(x, p, h.col, 4); horm(x, h.kind, X(m), Y(h.f(m)), 8, h.col); ends.push([h, Y(h.f(180))]); });
      ends.sort((a, b) => a[1] - b[1]); ends.forEach((e, i) => { if (i && e[1] - ends[i - 1][1] < 17) e[1] = ends[i - 1][1] + 17; txt(x, e[0].n, 526, e[1] + 5, { size: 13.5, w: 800, col: e[0].col }); });
      if (!ends.length) { txt(x, 'Up or down?', 290, 160, { size: 26, w: 800, align: 'center', col: '#94a3b8' }); txt(x, 'Predict each hormone with the buttons below', 290, 190, { size: 15, align: 'center', col: '#94a3b8' }); }
      line(x, [[X(m), 40], [X(m), 330]], '#0f172a', 1.5, [4, 4]);
      // fuel panel
      const FX = 650; rr(x, FX, 40, 138, 290, 14, '#f8fafc', '#cbd5e1', 1.5); txt(x, 'Muscle glycogen', FX + 69, 62, { size: 13.5, w: 800, align: 'center' }); const g = GLY(m), gf = g / 175; rr(x, FX + 44, 74, 50, 120, 9, '#fff', '#334155', 2.5); const gh = 112 * gf; rr(x, FX + 48, 190 - gh, 42, gh, 5, gf < 0.3 ? C.bad : gf < 0.55 ? '#f59e0b' : '#16a34a'); txt(x, Math.round(g) + ' mmol/kg', FX + 69, 214, { size: 13.5, w: 700, align: 'center' });
      line(x, [[FX + 12, 226], [FX + 126, 226]], '#e2e8f0', 1.5); txt(x, 'Blood glucose', FX + 69, 250, { size: 13.5, w: 800, align: 'center' }); txt(x, BG(m).toFixed(1), FX + 69, 288, { size: 30, w: 800, align: 'center', col: C.good }); txt(x, 'mmol/L, steady', FX + 69, 310, { size: 12.5, align: 'center', col: C.muted });
      // rider on a road
      const ry = 436, rx = 80 + 640 * m / 180, w = t * (playing ? 7 : 0); line(x, [[30, ry + 18], [770, ry + 18]], '#94a3b8', 4); [0, 60, 120, 180].forEach((q) => { const X0 = 80 + 640 * q / 180; line(x, [[X0, ry + 12], [X0, ry + 24]], '#64748b', 3); txt(x, (q / 60) + ' h', X0 + 6, ry + 10, { size: 12, w: 700, col: C.muted }); });
      [[-20], [20]].forEach(([d]) => { x.beginPath(); x.arc(rx + d, ry, 15, 0, 7); x.strokeStyle = '#0f172a'; x.lineWidth = 3; x.stroke(); line(x, [[rx + d - 13 * Math.cos(w), ry - 13 * Math.sin(w)], [rx + d + 13 * Math.cos(w), ry + 13 * Math.sin(w)]], '#94a3b8', 1.5); });
      line(x, [[rx - 20, ry], [rx - 6, ry - 20], [rx + 14, ry - 20], [rx + 20, ry]], '#dc2626', 3); line(x, [[rx - 6, ry - 20], [rx, ry], [rx + 14, ry - 20]], '#dc2626', 3); const a = w * 0.8, fx = rx + 7 * Math.cos(a), fy = ry + 7 * Math.sin(a); line(x, [[rx - 8, ry - 26], [rx + 8, ry - 14], [fx, fy]], '#1e3a8a', 5); line(x, [[rx - 8, ry - 26], [rx + 8, ry - 44]], '#1d4ed8', 7); line(x, [[rx + 8, ry - 42], [rx + 17, ry - 24]], '#fdba74', 4); dot(x, rx + 15, ry - 51, 7.5, '#fdba74'); x.beginPath(); x.arc(rx + 15, ry - 53, 8, Math.PI, 0); x.fillStyle = '#facc15'; x.fill();
      caption(x, m < 15 ? 'Fast hormones first' : m < 60 ? 'Glucagon up and insulin down protect blood glucose' : m < 120 ? 'More fat is used as muscle glycogen falls' : 'Glycogen is running out, yet blood glucose holds');
    },
    body: learn(['Predict how six hormones change during prolonged exercise', 'Explain how they work together to keep blood glucose steady', 'Apply this to fuelling a long event'])
      + '<p class="big">Three hours on a bike at 65% of VO&#8322;max. Muscle glycogen drops from full to nearly empty, yet blood glucose hardly moves. Six hormones make that possible.</p>'
      + NOW
      + box('look', 'Try it', '<p>Predict whether each hormone goes <strong>up</strong> or <strong>down</strong> before you see it. Ask for a show of hands. When all six are on the graph, drag the minute slider and tell the story of the ride.</p>')
      + '<table class="sum txt"><tr><th>Hormone</th><th>Change</th><th>Why it helps</th></tr>' + H.map((h) => '<tr><td>' + h.n + '</td><td>' + (h.up > 0 ? 'Up' : 'Down') + '</td><td>' + h.j + '</td></tr>').join('') + '</table>'
      + keypts(['The goal is to <strong>protect blood glucose</strong>, because the brain depends on it.', 'Adrenaline, noradrenaline, glucagon, cortisol and growth hormone <strong>rise</strong>. Insulin <strong>falls</strong>.', 'The liver releases glucose to match what muscle uses.', 'More <strong>fat</strong> is used as time goes on, which spares glycogen.', 'Once the stores are low, <strong>carbohydrate taken during exercise</strong> becomes important.'])
      + askRoom('How would the graph change if the rider did repeated all-out sprints instead?', 'Adrenaline and noradrenaline would rise much more and much faster. Muscle glycogen would be used very quickly. Blood glucose often rises, because the liver releases more than the muscles take up.')
      + oops('Thinking hormones act one at a time. During exercise they overlap. If one is blocked, the others often cover for it.')
      + stuck('<p><strong>What the research measured.</strong> When eight men ran to exhaustion at 76% of VO&#8322;max, glucagon rose to about three times its resting level. Adrenaline and noradrenaline rose several fold, and insulin was lower than at rest (Galbo, Holst and Christensen, 1975).</p><p><strong>Growth hormone</strong> responds most to exercise above the lactate threshold lasting at least 10 minutes (Godfrey, Madgwick and Whyte, 2003).</p><p><strong>Training changes the response.</strong> After endurance training, the same absolute pace usually causes a smaller rise in adrenaline and noradrenaline, because it is now easier for the body.</p>')
      + '<p class="srcnote">Muscle glycogen, blood glucose and glucagon follow the graph in the lecture slides. The other lines are simplified patterns, so read the direction and the order, not exact values. Real responses vary with fitness, food, heat and sex.</p>'
      + chips(['Prolonged exercise', 'Glycogen', 'Lipolysis', 'Gluconeogenesis', 'Glycogen sparing'])
      + say('<p>During prolonged exercise, adrenaline, noradrenaline, glucagon, cortisol and growth hormone rise and insulin falls. Together they release glucose from the liver and fat from fat stores. This keeps blood glucose steady even though muscle glycogen falls, until the stores run low.</p>'),
    q: { q: 'Why is a fall in insulin helpful during a long ride?', o: ['It lets the liver release glucose and fat stores release fat', 'It stops muscle from taking up glucose', 'It raises muscle glycogen'], a: 0, why: 'Insulin is a storage hormone. With less of it, the liver and fat stores can release fuel. Muscle can still take up glucose because contraction moves GLUT4.' }
  };
})();

// ---------- 12. training ----------
const S12 = (() => {
  let view = 'igf', ses = 'big';
  const arm = (x, X, Y, g, t, col) => { const c = 0.5 + 0.5 * Math.sin(t * 2.2), a = lerp(0.35, -1.25, c), ex = X, ey = Y + 108, hx = ex + 92 * Math.cos(a), hy = ey + 92 * Math.sin(a), w = 11 + 5 * c + 8 * g;
    line(x, [[X, Y], [ex, ey]], '#fdba74', 36); line(x, [[ex, ey], [hx, hy]], '#fdba74', 27); x.beginPath(); x.ellipse(X + 8, Y + 52, w, 38 - 6 * c, 0, 0, 7); x.fillStyle = col; x.fill();
    dot(x, hx, hy, 22, '#334155'); dot(x, hx, hy, 15, '#64748b'); dot(x, hx, hy, 5, '#0f172a'); dot(x, X, Y - 4, 24, '#e2e8f0'); };
  return {
    title: 'Hormones and training',
    controls: () => pickBtns('vw', [['igf', 'GH to IGF-1'], ['ses', 'One session'], ['mus', 'After 15 weeks']], view) + (view === 'ses' ? '<span class="lbl">|</span>' + pickBtns('se', [['big', 'Squats, many sets, short rests'], ['arm', 'Arm curls only']], ses) : ''),
    bind(el) { el.querySelectorAll('[data-vw]').forEach((b) => (b.onclick = () => { view = b.dataset.vw; restart(); refreshCtrls(); })); bindPick(el, 'se', (v) => { ses = v; restart(); }); },
    draw(x, t) {
      if (view === 'igf') {
        const p = t % 13, s = p < 3 ? 0 : p < 6 ? 1 : p < 9.5 ? 2 : 3;
        const B = [[110, 130, 'Anterior pituitary', 'pituitary'], [400, 130, 'Liver', 'liver'], [690, 130, 'Muscle, bone, tendon', 'muscle']]; txt(x, 'The growth hormone route', 400, 34, { size: 19, w: 800, align: 'center' });
        B.forEach(([X, Y, n, o], i) => { const on = s === i || (s === 3 && i === 2); rr(x, X - 92, Y - 66, 184, 132, 16, on ? '#eff6ff' : '#fff', on ? C.sel : '#cbd5e1', on ? 3 : 1.5); organ(x, o, X, Y - 10, 1.05); txt(x, n, X, Y + 52, { size: 14, w: 800, align: 'center' }); });
        [[204, 306, 'GH', C.pep, s >= 1], [494, 596, 'IGF-1', C.good, s >= 2]].forEach(([a, b, n, c, on], i) => { arrow(x, [a, 130], [b, 130], on ? c : '#cbd5e1', 3); txt(x, n, (a + b) / 2, 112, { size: 16, w: 800, align: 'center', col: on ? c : C.muted }); if (on) for (let j = 0; j < 3; j++) horm(x, 'pep', lerp(a, b - 8, (t * 0.6 + j / 3) % 1), 130, 7, c); });
        txt(x, 'in the session', 255, 158, { size: 11.5, align: 'center', col: C.muted }); txt(x, 'hours later', 545, 158, { size: 11.5, align: 'center', col: C.muted });
        line(x, [[110, 200], [110, 236], [620, 236]], s >= 1 ? hexA(C.pep, 0.6) : '#e2e8f0', 2.5, [7, 6]); arrow(x, [620, 236], [650, 202], s >= 1 ? hexA(C.pep, 0.6) : '#e2e8f0', 2.5); txt(x, 'GH also acts directly, mainly to release fat as fuel', 350, 228, { size: 13, w: 600, align: 'center', col: C.pep });
        rr(x, 30, 268, 740, 176, 16, s === 3 ? '#f0fdf4' : '#f8fafc', s === 3 ? C.good : '#cbd5e1', s === 3 ? 3 : 1.5); txt(x, 'The local route', 54, 298, { size: 19, w: 800, col: s === 3 ? C.good : C.ink }); wrap(x, 'Muscle that is stretched and loaded makes its own IGF-1. This acts on the spot and does not depend on the blood.', 54, 326, 350, 22, { size: 15.5 });
        const c = 0.5 + 0.5 * Math.sin(t * 3); x.save(); x.translate(590, 356); x.scale(2.6 + 0.35 * c, 2.3 - 0.35 * c); ORG.muscle(x); x.restore(); arrow(x, [462, 356], [434 - 6 * c, 356], '#334155', 4); arrow(x, [718, 356], [744 + 6 * c, 356], '#334155', 4); if (s === 3) for (let i = 0; i < 9; i++) horm(x, 'pep', 520 + i * 18, 356 + 18 * Math.sin(t * 2 + i * 1.7), 6, C.good);
        caption(x, s === 0 ? 'Sleep and hard exercise release growth hormone' : s === 1 ? 'Growth hormone travels to the liver' : s === 2 ? 'The liver releases IGF-1 hours later' : 'Loaded muscle also makes its own IGF-1'); return;
      }
      if (view === 'ses') {
        const D = 10, p = Math.min(t % (D + 4), D) / D, M = -40 + p * 140, big = ses === 'big'; txt(x, big ? 'Large muscles, high volume, short rests' : 'One small muscle group', 400, 40, { size: 19, w: 800, align: 'center' });
        const f = axes(x, 80, 66, 660, 326, '', 'level in the blood (simplified)'); txt(x, 'minutes after the session', 410, 432, { size: 13, w: 600, align: 'center', col: C.muted }); const a = f(0, 0)[0], b = f(40 / 140, 0)[0]; x.fillStyle = '#fef3c7'; x.fillRect(a + 1, 66, b - a, 325); txt(x, 'session', (a + b) / 2, 88, { size: 14, w: 700, align: 'center', col: '#92400e' }); [0, 30, 60, 90].forEach((m) => txt(x, m, f((m + 40) / 140, 0)[0], 410, { size: 12, align: 'center', col: C.muted }));
        const c = (pk, r) => (u) => { const m = u * 140 - 40; return 0.15 + (big ? pk : pk * 0.03) * ease(seg(m, -32, 8)) * (m > 12 ? Math.pow(0.5, (m - 12) / r) : 1); }, GH = c(0.72, 17), TE = c(0.2, 15); line(x, [[80, f(0, 0.15)[1]], [740, f(0, 0.15)[1]]], '#94a3b8', 1.5, [5, 5]); txt(x, 'resting level', 736, f(0, 0.15)[1] + 16, { size: 12, align: 'right', col: C.muted });
        line(x, curve(f, GH, p), C.pep, 4.5); line(x, curve(f, TE, p), C.ster, 4.5); const q1 = f(p, GH(p)), q2 = f(p, TE(p)); horm(x, 'pep', q1[0], q1[1], 9); horm(x, 'ster', q2[0], q2[1], 9); if (big && M > 18) { txt(x, 'growth hormone', f(0.46, 0)[0], f(0, 0.78)[1], { size: 15, w: 800, col: C.pep }); txt(x, 'testosterone (men)', f(0.31, 0)[0], f(0, 0.07)[1], { size: 15, w: 800, col: C.ster }); }
        if (!big && p > 0.5) txt(x, 'hardly any change', 430, 260, { size: 20, w: 800, align: 'center', col: C.muted });
        caption(x, !big ? 'A small muscle group gives little or no rise' : M < 0 ? 'Both rise during the session' : M < 35 ? 'The peak comes just after the last set' : 'Within about an hour both are close to resting levels'); return;
      }
      const g = ease(seg(t, 1, 6)), Yb = (v) => 384 - v * 15; txt(x, 'Does that rise build more muscle?', 400, 34, { size: 20, w: 800, align: 'center' }); txt(x, '12 young men trained each arm differently for 15 weeks (West et al., 2010)', 400, 57, { size: 13.5, align: 'center', col: C.muted });
      [[150, 'Arm curls only', 'no rise in hormones', 12, '#0f766e', 280], [480, 'Arm curls, then leg exercise', 'large rise in hormones', 10, '#b45309', 620]].forEach(([X, n, s, v, col, bx]) => { arm(x, X, 118, g, t, hexA(col, 0.8)); txt(x, n, X + 66, 410, { size: 15, w: 800, align: 'center' }); txt(x, s, X + 66, 430, { size: 13, align: 'center', col }); rr(x, bx, Yb(v * g), 76, 384 - Yb(v * g) + 0.1, 5, col); txt(x, '+' + Math.round(v * g) + '%', bx + 38, Yb(v * g) - 10, { size: 22, w: 800, align: 'center', col }); });
      line(x, [[80, 385], [740, 385]], '#334155', 2); txt(x, 'gain in muscle size', 400, 452, { size: 13, w: 700, align: 'center', col: C.muted }); caption(x, g < 0.9 ? 'Same arm training, very different hormone levels' : 'No clear difference, so the short rise did not add muscle');
    },
    body: learn(['Describe how testosterone, growth hormone and IGF-1 respond to resistance exercise', 'Explain how testosterone helps muscle grow', 'Explain what the evidence says about short-term hormone rises and muscle growth'])
      + '<p class="big">Heavy, high volume training raises testosterone and growth hormone for a short time. For years people thought that rise was what built the muscle. The evidence now tells a more interesting story.</p>'
      + box('look', 'Try it', '<p>Follow <strong>GH to IGF-1</strong>. Then compare the two sessions under <strong>One session</strong>. Before you open <strong>After 15 weeks</strong>, ask the room which arm grew more.</p>')
      + keypts(['The rise is greatest with <strong>large muscle groups, high volume, moderate to high load and short rests</strong> (Kraemer and Ratamess, 2005).', 'It is <strong>short</strong>, about 15 to 30 minutes after training. Resting levels usually change little.', '<strong>GH</strong> makes the liver release <strong>IGF-1</strong>. Loaded muscle also makes its own.', '<strong>Testosterone</strong> binds to androgen receptors, increases protein synthesis and helps add muscle nuclei (Kadi, 2008).', 'The short rise after training does <strong>not</strong> appear to explain who gains most muscle (West et al., 2010; Morton et al., 2016).'])
      + askRoom('If the short rise after training is not what matters, why do anabolic steroids work?', 'The dose and the time are completely different. Steroids keep testosterone far above normal all day for weeks. In one trial, 600 mg a week for 10 weeks increased muscle size and strength, even without training, and more so with training (Bhasin et al., 1996). A natural rise lasts minutes and stays within or close to the normal range.')
      + oops('Designing a programme to chase a hormone spike. Train hard enough, with enough volume, protein, energy and sleep. Those have better support than the size of the spike.')
      + box('analogy', 'Anabolic steroids and health', '<p>Anabolic steroids are banned in sport. They can reduce natural testosterone and fertility, and are linked with harm to the heart, liver and mental health. Growth hormone and EPO are banned too.</p>')
      + stuck('<p><strong>What the studies found.</strong> In West et al. (2010) the muscle in the low hormone arm grew by 12% and in the high hormone arm by 10%, with no clear difference. In Morton et al. (2016), 49 trained men lifted for 12 weeks, and the rise after exercise was not related to gains in size or strength. Both studies were in young men, so be careful about applying them to women or older adults.</p><p><strong>Free testosterone.</strong> Only a small percentage is free in the blood. Women have much lower levels than men but still gain muscle and strength well with training.</p><p><strong>Time of day.</strong> Testosterone is highest in the morning, so studies test people at the same time each day.</p><p><strong>Binding proteins.</strong> Most IGF-1 travels on binding proteins (IGFBP-1 to IGFBP-6), which work as a store and control how much is free. A form made in loaded muscle is often called mechano growth factor.</p>')
      + chips(['Testosterone', 'Growth hormone', 'IGF-1', 'Androgen receptor', 'Satellite cells', 'Hypertrophy', 'Anabolic'])
      + say('<p>High volume work with large muscles briefly raises testosterone and growth hormone. Growth hormone leads the liver to release IGF-1, and loaded muscle makes its own. Testosterone helps build protein through the androgen receptor. The short rise after a session does not seem to decide how much muscle is gained. The training itself matters more.</p>'),
    q: { q: 'In the 15 week study, why did both arms grow by a similar amount?', o: ['Both arms did the same arm training, and that was the main stimulus', 'Both arms had the same hormone rise', 'Leg exercise trains the arms directly'], a: 0, why: 'The loading on the muscle was the same. The extra hormones from leg exercise made no clear difference to muscle size or strength.' }
  };
})();

// ---------- 13. put it in order ----------
const S13 = (() => {
  const SETS = {
    glu: { n: 'Fuelling a long ride', head: 'Two hours in and fuel is running low', end: 'From falling glucose back to balance', c: ['Working muscle uses glucose from the blood', 'Blood glucose starts to fall below its set point', 'Alpha cells in the pancreas detect the fall', 'Glucagon is released into the blood', 'Glucagon binds to receptors on the membrane of liver cells', 'cAMP, the second messenger, switches on enzymes inside the cell', 'Glycogen is broken down and glucose enters the blood', 'Blood glucose recovers and glucagon release falls'], done: 'Now label each step, <em>detect</em> (1 to 3), <em>signal</em> (4 to 6), <em>respond</em> (7) and <em>feedback</em> (8).' },
    str: { n: 'A hard session', head: 'The intervals are getting tough', end: 'The HPA axis from start to finish', c: ['The brain senses the stress of hard exercise', 'The hypothalamus releases CRH', 'The anterior pituitary releases ACTH', 'ACTH travels in the blood to the adrenal cortex', 'The adrenal cortex releases cortisol', 'Cortisol enters target cells and switches on genes', 'More fuel is released into the blood', 'Rising cortisol turns down CRH and ACTH'], done: 'Now explain why this takes longer than the adrenaline response.' }
  };
  let set = 'glu', got = 0, miss = 0, order = [];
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
    body: learn(['Put the stages of a hormonal response in order', 'Link each stage to detection, signal, response and feedback'])
      + '<p class="big">Can you follow one message all the way from the first change to the moment the body is back in balance?</p>'
      + box('look', 'Run it as a class', '<p>Ask students to call out the next step before you click it. A wrong click shakes, so the room can see when they are off track. There are two chains to try.</p>')
      + box('short', 'Say it as a chant', '<p>Change &rarr; sensor &rarr; gland &rarr; hormone &rarr; blood &rarr; receptor &rarr; response &rarr; feedback.</p>')
      + keypts(['Every hormone story has the same stages. Only the names change.', 'The <strong>receptor</strong> decides which cells respond.', 'The <strong>type</strong> of hormone decides how fast.', '<strong>Negative feedback</strong> decides when it stops.'])
      + askRoom('Pick any hormone from today. Can you tell its whole story in 30 seconds, from trigger to feedback?', 'A good answer names the trigger, the gland, the hormone and its type, the target and its receptor, the effect and what switches it off. For example, sweating raises blood concentration, the posterior pituitary releases ADH, the kidneys keep water, and the signal falls as the blood returns to normal.')
      + '<div class="box look"><h3>Now play it</h3><p>Take over the control room in <strong>Homeostasis HQ</strong>. Release the right hormone at the right time and keep an athlete in balance to the finish.</p><p><a class="btn" href="game.html">Play Homeostasis HQ</a></p></div>'
      + '<details class="stuck"><summary>References</summary><div class="refs">'
      + '<p>Betts, J.G. et al. (2022) <em>Anatomy and physiology 2e</em>. Houston, TX: OpenStax. Available at: <a href="https://openstax.org/books/anatomy-and-physiology-2e/pages/17-1-an-overview-of-the-endocrine-system" target="_blank" rel="noopener">openstax.org</a> (Accessed: 16 December 2026).</p>'
      + ref('Bhasin, S. et al. (1996)', '&lsquo;The effects of supraphysiologic doses of testosterone on muscle size and strength in normal men&rsquo;, <em>The New England Journal of Medicine</em>, 335(1), pp. 1&ndash;7.', '10.1056/NEJM199607043350101')
      + ref('Galbo, H., Holst, J.J. and Christensen, N.J. (1975)', '&lsquo;Glucagon and plasma catecholamine responses to graded and prolonged exercise in man&rsquo;, <em>Journal of Applied Physiology</em>, 38(1), pp. 70&ndash;76.', '10.1152/jappl.1975.38.1.70')
      + ref('Godfrey, R.J., Madgwick, Z. and Whyte, G.P. (2003)', '&lsquo;The exercise-induced growth hormone response in athletes&rsquo;, <em>Sports Medicine</em>, 33(8), pp. 599&ndash;613.', '10.2165/00007256-200333080-00005')
      + ref('Goldman, A.L. et al. (2017)', '&lsquo;A reappraisal of testosterone&rsquo;s binding in circulation: physiological and clinical implications&rsquo;, <em>Endocrine Reviews</em>, 38(4), pp. 302&ndash;324.', '10.1210/er.2017-00025')
      + ref('Hill, E.E. et al. (2008)', '&lsquo;Exercise and circulating cortisol levels: the intensity threshold effect&rsquo;, <em>Journal of Endocrinological Investigation</em>, 31(7), pp. 587&ndash;591.', '10.1007/BF03345606')
      + ref('Kadi, F. (2008)', '&lsquo;Cellular and molecular mechanisms responsible for the action of testosterone on human skeletal muscle. A basis for illegal performance enhancement&rsquo;, <em>British Journal of Pharmacology</em>, 154(3), pp. 522&ndash;528.', '10.1038/bjp.2008.118')
      + ref('Kraemer, W.J. and Ratamess, N.A. (2005)', '&lsquo;Hormonal responses and adaptations to resistance exercise and training&rsquo;, <em>Sports Medicine</em>, 35(4), pp. 339&ndash;361.', '10.2165/00007256-200535040-00004')
      + ref('Loucks, A.B. and Thuma, J.R. (2003)', '&lsquo;Luteinizing hormone pulsatility is disrupted at a threshold of energy availability in regularly menstruating women&rsquo;, <em>The Journal of Clinical Endocrinology and Metabolism</em>, 88(1), pp. 297&ndash;311.', '10.1210/jc.2002-020369')
      + ref('Morton, R.W. et al. (2016)', '&lsquo;Neither load nor systemic hormones determine resistance training-mediated hypertrophy or strength gains in resistance-trained young men&rsquo;, <em>Journal of Applied Physiology</em>, 121(1), pp. 129&ndash;138.', '10.1152/japplphysiol.00154.2016')
      + ref('Richter, E.A. and Hargreaves, M. (2013)', '&lsquo;Exercise, GLUT4, and skeletal muscle glucose uptake&rsquo;, <em>Physiological Reviews</em>, 93(3), pp. 993&ndash;1017.', '10.1152/physrev.00038.2012')
      + ref('West, D.W.D. et al. (2010)', '&lsquo;Elevations in ostensibly anabolic hormones with resistance exercise enhance neither training-induced muscle hypertrophy nor strength of the elbow flexors&rsquo;, <em>Journal of Applied Physiology</em>, 108(1), pp. 60&ndash;67.', '10.1152/japplphysiol.01147.2009')
      + ref('Zouhal, H. et al. (2008)', '&lsquo;Catecholamines and the effects of exercise, training and gender&rsquo;, <em>Sports Medicine</em>, 38(5), pp. 401&ndash;423.', '10.2165/00007256-200838050-00004')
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
