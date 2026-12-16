// Homeostasis HQ, the game for The Endocrine System.
// Students release hormones to keep an athlete in balance through three races. The numbers are tuned for play, not physiology.
// The simulation (top half) knows nothing about the screen, so the races can be tuned in RACES, EVENTS and HORM alone.

// ---------- drawing helpers, shared with endocrine.js ----------
const $ = (id) => document.getElementById(id);
const C = { pep: '#0284c7', ster: '#c2410c', amine: '#7c3aed', good: '#15803d', bad: '#b91c1c', ink: '#0f172a', muted: '#64748b', brain: '#6366f1', nerve: '#f59e0b', sens: '#0284c7', mot: '#d97706', inter: '#7c3aed', fibre: '#fecaca', na: '#2563eb', k: '#0d9488', ca: '#9333ea', cl: '#65a30d', glu: '#16a34a', sel: '#2563eb' };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const seg = (t, a, b) => clamp((t - a) / (b - a));
function rr(x, X, Y, W, H, r, fill, stroke, lw) { x.beginPath(); x.roundRect(X, Y, W, H, r); if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.strokeStyle = stroke; x.lineWidth = lw || 1.5; x.stroke(); } }
function dot(x, X, Y, r, fill, halo) { if (halo) { x.beginPath(); x.arc(X, Y, r * 2.2, 0, 7); x.fillStyle = halo; x.fill(); } x.beginPath(); x.arc(X, Y, r, 0, 7); x.fillStyle = fill; x.fill(); }
function font(x, o) { x.font = (o.w || 400) + ' ' + (o.size || 14) + 'px system-ui, -apple-system, "Segoe UI", sans-serif'; }
function txt(x, s, X, Y, o = {}) { font(x, o); x.fillStyle = o.col || C.ink; x.textAlign = o.align || 'left'; x.textBaseline = 'alphabetic'; x.fillText(s, X, Y); }
function line(x, pts, col, lw, dash) { x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.strokeStyle = col; x.lineWidth = lw || 1.5; x.setLineDash(dash || []); x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(); x.setLineDash([]); }
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };
function brainShape(x, cx, cy, sc, fill, stroke) {
  x.beginPath(); x.ellipse(cx, cy, 100 * sc, 56 * sc, 0, 0, 7); x.fillStyle = fill; x.fill(); x.strokeStyle = stroke; x.lineWidth = 2; x.stroke();
  [[-70, -20, -40, -40, -10, -18], [10, -42, 35, -20, 65, -35], [-60, 25, -20, 5, 10, 28], [25, 30, 50, 10, 75, 20]].forEach((c) => { x.beginPath(); x.moveTo(cx + c[0] * sc, cy + c[1] * sc); x.quadraticCurveTo(cx + c[2] * sc, cy + c[3] * sc, cx + c[4] * sc, cy + c[5] * sc); x.strokeStyle = hexA(stroke, 0.35); x.lineWidth = 2; x.stroke(); });
}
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

// ---------- the body ----------
const GREEN = [40, 60], RED = [22, 78];
const DIAL = {
  glu: { n: 'Blood glucose', lo: 'low', hi: 'high', unit: 'fuel for brain and muscle', col: '#34d399' },
  wat: { n: 'Body water', lo: 'dry', hi: 'diluted', unit: 'protects blood volume', col: '#38bdf8' },
  cal: { n: 'Blood calcium', lo: 'low', hi: 'high', unit: 'for muscle and nerve', col: '#c084fc' },
  drv: { n: 'Drive', lo: 'flat', hi: 'jittery', unit: 'fight or flight', col: '#fb7185' }
};
// tau is how slowly the hormone acts (seconds to its peak). pow scales the effect.
const HORM = {
  insulin: { n: 'Insulin', kind: 'pep', d: 'glu', dir: -1, tau: 2, pow: 1, does: 'lowers blood glucose', how: 'Insulin moves GLUT4 to the muscle membrane, so glucose leaves the blood.' },
  glucagon: { n: 'Glucagon', kind: 'pep', d: 'glu', dir: 1, tau: 2, pow: 1, does: 'raises blood glucose', how: 'Glucagon tells the liver to break down glycogen and release glucose.' },
  cortisol: { n: 'Cortisol', kind: 'ster', d: 'glu', dir: 1, tau: 6.5, pow: 1.25, does: 'raises glucose, slow but long', how: 'Cortisol helps the liver make new glucose. It is slow to start and lasts longer.' },
  aldo: { n: 'Aldosterone', kind: 'ster', d: 'wat', dir: 1, tau: 5, pow: 1.15, does: 'keeps sodium and water, slower', how: 'Aldosterone makes the kidneys keep sodium, and water follows. It takes longer than ADH.' },
  adh: { n: 'ADH', kind: 'pep', d: 'wat', dir: 1, tau: 2.4, pow: 1, does: 'keeps water in the body', how: 'ADH makes the kidneys hold on to water, so less is lost in urine.' },
  gh: { n: 'Growth hormone', kind: 'pep', d: null, does: 'growth, repair and fat release', how: 'Growth hormone helps release fat and supports repair, but not fast enough to rescue a dial now.' },
  pth: { n: 'PTH', kind: 'pep', d: 'cal', dir: 1, tau: 2.6, pow: 1, does: 'raises blood calcium', how: 'PTH releases calcium from bone and makes the kidneys keep it.' },
  calci: { n: 'Calcitonin', kind: 'pep', d: 'cal', dir: -1, tau: 2.8, pow: 0.8, does: 'lowers blood calcium', how: 'Calcitonin slows the release of calcium from bone.' },
  thy: { n: 'T3 and T4', kind: 'amine', d: null, does: 'set the metabolic rate', how: 'T3 and T4 change metabolic rate over days. They cannot help during a race.' },
  adr: { n: 'Adrenaline', kind: 'amine', d: 'drv', dir: 1, tau: 0.7, pow: 1, side: 0.2, does: 'raises drive within seconds', how: 'Adrenaline speeds up the heart almost at once. It also frees a little glucose.' }
};
const GLAND = [
  { k: 'pan', n: 'Pancreas', o: 'pancreas', h: ['insulin', 'glucagon'], p: [232, 226] },
  { k: 'med', n: 'Adrenal medulla', o: 'adrenal', h: ['adr'], p: [228, 210] },
  { k: 'cor', n: 'Adrenal cortex', o: 'adrenal', h: ['cortisol', 'aldo'], p: [200, 210] },
  { k: 'pit', n: 'Pituitary', o: 'pituitary', h: ['adh', 'gh'], p: [222, 66] },
  { k: 'par', n: 'Parathyroids', o: 'para', h: ['pth'], p: [224, 120] },
  { k: 'thy', n: 'Thyroid', o: 'thyroid', h: ['calci', 'thy'], p: [206, 110] }
];
const DOSE = { s: ['Small', 7], m: ['Medium', 14], l: ['Large', 34] };

// ---------- the races ----------
// rate events: [dial, change per second, seconds]. tag is shown on the course.
const EVENTS = {
  gel: { h: 'Two gels at once', b: 'Glucose is pouring in from the gut.', r: [['glu', 4.6, 6]] },
  hill: { h: 'A long climb', b: 'Muscles are burning through glucose.', r: [['glu', -1.5, 12]] },
  heat: { h: 'The sun comes out', b: 'Sweat rate climbs. Watch body water.', r: [['wat', -1.5, 13]], sun: 14 },
  miss: { h: 'Missed the drinks station', b: 'No water for this stretch.', r: [['wat', -3.6, 5]] },
  drink: { h: 'Drank far too much', b: 'The blood is getting diluted. Let the kidneys clear it.', r: [['wat', 4.4, 5]] },
  rival: { h: 'A rival pulls alongside', b: 'Sympathetic nerves trigger a burst of adrenaline.', r: [['drv', 5.2, 5]] },
  lull: { h: 'Nobody around', b: 'A quiet, lonely stretch. Drive is fading.', r: [['drv', -2.2, 8]] },
  calup: { h: 'Calcium arrives from the gut', b: 'Blood calcium is climbing.', r: [['cal', 3.8, 6]] },
  caldn: { h: 'Calcium is dropping', b: 'Muscles and nerves need it steady.', r: [['cal', -2.2, 8]] },
  cut: { h: 'The feedback loops are cut', b: 'Every automatic loop is off. You are back in control.', cut: true },
  glyc: { h: 'Liver glycogen is running low', b: 'Glucagon now has only half its effect. What else raises glucose?', r: [], glyc: true },
  kick: { h: 'The final kick', b: 'Everything is used faster from here to the line.', r: [['glu', -0.9, 60], ['drv', -1.2, 60]] }
};
const RACES = [
  { n: 'Training run', km: 5, secs: 110, dials: ['glu'], drift: { glu: -1.1 }, start: { glu: 64 }, ghost: true, tut: true, waste: 2, intro: 'One dial and plenty of hints. Learn how a dose works before it counts.', ev: [[0, { h: 'Breakfast is still being absorbed', b: 'Glucose is rising before the run has even started.', r: [['glu', 3.1, 7]] }], [0.34, 'gel'], [0.56, 'hill'], [0.76, 'cut']] },
  { n: 'Hot 10K', km: 10, secs: 210, dials: ['glu', 'wat', 'drv'], drift: { glu: -0.95, wat: -0.85, drv: -1.05 }, start: { glu: 52, wat: 54, drv: 50 }, waste: 4, intro: 'Three dials, rising heat and a drinks station that does not go to plan.', ev: [[0.1, 'heat'], [0.25, 'gel'], [0.37, 'miss'], [0.45, 'cut'], [0.54, 'rival'], [0.65, 'hill'], [0.76, 'cut'], [0.88, 'kick']] },
  { n: 'The marathon', km: 42.2, secs: 270, dials: ['glu', 'wat', 'cal', 'drv'], drift: { glu: -0.9, wat: -0.78, cal: -0.62, drv: -0.9 }, start: { glu: 52, wat: 54, cal: 52, drv: 52 }, waste: 6, intro: 'All four dials and surprise events. No two marathons are the same.', pool: ['gel', 'hill', 'heat', 'miss', 'drink', 'rival', 'lull', 'calup', 'caldn'], slots: [0.08, 0.17, 0.27, 0.43, 0.52, 0.75], ev: [[0.36, 'cut'], [0.6, 'cut'], [0.69, 'glyc'], [0.8, 'cut'], [0.91, 'kick']] }
];
const LOOP_SECS = 24, STRAIN_MAX = 10;

// ---------- the simulation ----------
const left = (a, tau) => (1 + a / tau) * Math.exp(-a / tau);     // share of a dose still to act
function newRun(i, rnd) {
  const R = RACES[i]; let ev = R.ev.map(([at, e]) => ({ at, e: typeof e === 'string' ? EVENTS[e] : e }));
  if (R.pool) { const p = R.pool.slice(); R.slots.forEach((at) => ev.push({ at, e: EVENTS[p.splice(Math.floor((rnd || Math.random)() * p.length), 1)[0]] })); ev.sort((a, b) => a.at - b.at); }
  const D = {}; R.dials.forEach((d) => (D[d] = { v: R.start[d], loop: 0, on: false, touched: false, green: 0, out: 0 }));
  return { i, R, ev, D, p: 0, t: 0, cp: 0, strain: 0, speed: 1, doses: [], mods: [], hist: [], wasted: {}, released: {}, used: 0, stops: 0, loops: 0, worst: null, glyc: false, sun: 0, now: null, log: [], over: false, failed: false };
}
const pending = (S, d) => S.doses.reduce((s, q) => s + (q.d === d ? q.amt * left(q.a, q.tau) : 0), 0);
function waste(S, h) { S.wasted[h] = (S.wasted[h] || 0) + 1; }
// Release a dose. Returns { ok, msg } so the screen can explain what happened.
function release(S, h, size) {
  const q = HORM[h], amt = DOSE[size][1]; S.used++; S.released[h] = (S.released[h] || 0) + 1;
  if (!q.d) { waste(S, h); return { ok: false, msg: q.how }; }
  if (!S.D[q.d]) { waste(S, h); return { ok: false, msg: q.n + ' ' + q.does + '. That dial is not part of this race.' }; }
  const x = S.D[q.d], pre = x.v + pending(S, q.d), name = DIAL[q.d].n.toLowerCase(), k = h === 'glucagon' && S.glyc ? 0.5 : 1;
  S.doses.push({ h, d: q.d, amt: amt * q.pow * q.dir * k, tau: q.tau, a: 0 }); if (q.side && S.D.glu) S.doses.push({ h, d: 'glu', amt: amt * q.side, tau: 1.5, a: 0, side: true });
  x.touched = true;
  const wrong = q.dir > 0 ? x.v > 60 : x.v < 40, heavy = q.dir > 0 ? pre > 58 : pre < 42, early = q.dir > 0 ? pre + amt * q.pow * k > 70 : pre - amt * q.pow < 30;
  if (wrong) { waste(S, h); return { ok: false, msg: q.n + ' ' + q.does.split(',')[0] + '. The ' + name + ' dial was already too ' + (q.dir > 0 ? 'high' : 'low') + '.' }; }
  if (heavy) { waste(S, h); return { ok: false, msg: 'There is already enough at work on ' + name + '. Give it time, or you will overshoot.' }; }
  if (early) { waste(S, h); return { ok: false, msg: 'That is a lot of ' + (h === 'adh' || h === 'pth' ? q.n : q.n.toLowerCase()) + '. Watch for an overshoot.' }; }
  return { ok: true, msg: h === 'glucagon' && S.glyc ? 'Liver glycogen is low, so glucagon does less. Cortisol can help make new glucose.' : q.how };
}
// Move the race on by dt seconds. Returns a list of things that just happened.
function step(S, dt) {
  const out = [], R = S.R; if (S.over || S.failed) return out;
  S.t += dt; S.sun = Math.max(0, S.sun - dt);
  S.ev.forEach((e) => { if (!e.done && S.p >= e.at) { e.done = true; const on = Object.values(S.D).some((d) => d.on); if (e.e.cut) { if (on) { Object.values(S.D).forEach((d) => { if (d.on) { d.on = false; d.loop = 0.2; } }); } else return; } if (e.e.glyc) S.glyc = true; if (e.e.sun) S.sun = e.e.sun; (e.e.r || []).forEach(([d, r, s]) => { if (S.D[d]) S.mods.push({ d, r, s }); }); out.push(['event', e.e]); } });
  let amber = 0, red = 0;
  R.dials.forEach((d) => {
    const x = S.D[d]; let r = R.drift[d]; S.mods.forEach((m) => { if (m.d === d) r += m.r; });
    if (x.on) r = r * 0.55 + (50 - x.v) * 0.1;                  // a loop steadies the dial but a big event can still push it out
    if (x.v > 60 && r < 0) r *= 1.5;                                // what is in excess is cleared faster
    let dv = r * dt; S.doses.forEach((q) => { if (q.d === d) dv += q.amt * (left(q.a, q.tau) - left(q.a + dt, q.tau)); });
    x.v = clamp(x.v + dv, 2, 98);
    const g = x.v >= GREEN[0] && x.v <= GREEN[1], isRed = x.v < RED[0] || x.v > RED[1]; if (g) x.green += dt; else x.out += dt; if (isRed) red++; else if (!g) amber++;
    if (!x.on) { x.loop = clamp(x.loop + (g && x.touched ? dt / LOOP_SECS : g ? 0 : -dt / 30)); if (x.loop >= 1) { x.on = true; S.loops++; out.push(['loop', d]); } }
    if (x.on && (x.v < 28 || x.v > 72)) { x.on = false; x.loop = 0.35; out.push(['broke', d]); }
    const off = Math.abs(x.v - 50); if (!S.worst || off > S.worst.off) S.worst = { off, d, v: x.v, p: S.p };
  });
  S.mods.forEach((m) => (m.s -= dt)); S.mods = S.mods.filter((m) => m.s > 0); S.doses.forEach((q) => (q.a += dt)); S.doses = S.doses.filter((q) => left(q.a, q.tau) > 0.02);
  S.strain = clamp(S.strain + (red ? red * 1.1 : -0.6) * dt, 0, STRAIN_MAX); S.speed = Math.max(0.45, 1 - 0.07 * amber - 0.2 * red);
  S.p = Math.min(1, S.p + S.speed * dt / R.secs);
  S.acc = (S.acc || 0) + dt; if (S.acc > 0.5) { S.acc = 0; S.hist.push([S.p, ...R.dials.map((d) => S.D[d].v)]); }
  [1 / 3, 2 / 3].forEach((c) => { if (S.p >= c && S.cp < c) { S.cp = c; out.push(['check', c]); } });
  if (S.strain >= STRAIN_MAX) { S.failed = true; S.stops++; S.bad = R.dials.filter((d) => S.D[d].v < RED[0] || S.D[d].v > RED[1]); out.push(['fail']); }
  if (S.p >= 1) { S.over = true; out.push(['finish']); }
  return out;
}
function resume(S) { S.failed = false; S.p = S.cp; S.strain = 0; S.doses = []; S.mods = []; S.sun = 0; S.hist = S.hist.filter((h) => h[0] <= S.cp); S.ev.forEach((e) => { if (e.at > S.cp) { e.done = false; if (e.e.glyc) S.glyc = false; } }); S.R.dials.forEach((d) => { const x = S.D[d]; x.v = 50; x.loop = Math.min(x.loop, 0.5); x.on = false; }); }
function result(S) {
  const ds = S.R.dials.map((d) => S.D[d]), green = ds.reduce((s, x) => s + x.green / (x.green + x.out), 0) / ds.length, w = Object.values(S.wasted).reduce((a, b) => a + b, 0);
  const stars = [true, green >= 0.75, w <= S.R.waste && S.stops === 0], top = Object.entries(S.wasted).sort((a, b) => b[1] - a[1])[0];
  return { green, w, stars, n: stars.filter(Boolean).length, top: top ? top[0] : null, wasted: top ? top[1] : 0, score: Math.max(0, Math.round(green * 1000 + S.loops * 25 - w * 25 - S.stops * 100)) };
}

// ---------- screen state ----------
let S = null, gland = 'pan', mode = 'home', paused = false, slow = false, sound = false, tut = 0, lastT = null, clock = 0, uiT = 0, dist = 0, tilt = 0, note = { h: '', k: '', until: 0 }, coach = '', banner = 0, fx = [];
const best = RACES.map(() => null);
const WHY = {
  glu: ['Blood glucose fell too low, so the brain ran short of fuel.', 'Blood glucose climbed far too high. The fuel was stuck in the blood.'],
  wat: ['Body water ran too low. Blood volume fell and the heart had to work harder.', 'Too much water was held back, so the sodium in the blood was diluted.'],
  cal: ['Blood calcium fell too low, and muscles and nerves became twitchy.', 'Blood calcium rose too high, and muscles and nerves became sluggish.'],
  drv: ['Drive faded away. Heart rate and effort dropped.', 'Too much adrenaline. The heart was racing and fuel was being wasted.']
};
const ASK = {
  glu: ['Blood glucose is falling. Which hormone tells the liver to release glucose?', 'Blood glucose is climbing. Which hormone lets muscle take it in?'],
  wat: ['Body water is falling. Which hormone makes the kidneys hold on to water?', 'There is too much water. No hormone here removes it, so stop releasing and let the kidneys work.'],
  cal: ['Calcium is falling. Which glands sit behind the thyroid?', 'Calcium is climbing. Which thyroid hormone lowers it?'],
  drv: ['Drive is fading. Which hormone works within seconds?', 'Drive is too high. Adrenaline clears quickly, so wait.']
};
const OVER = {
  insulin: 'Insulin kept working after glucose was back in the green. What would that feel like for a real athlete, and why do people who inject insulin have to plan for exercise?',
  glucagon: 'Glucagon kept releasing glucose after you needed it. In the body, what would switch the alpha cells off?',
  cortisol: 'Cortisol is slow and long. Why is it a poor choice when a dial needs fixing in seconds?',
  aldo: 'Aldosterone is slower than ADH. When would the slower hormone be the better choice?', adh: 'ADH kept the kidneys holding on to water. Why can drinking far too much in a long race be dangerous?',
  pth: 'PTH takes calcium from bone. What could happen to bone if PTH stayed high for months?', calci: 'Calcitonin lowers calcium. Why is it thought to matter less than PTH in adults?',
  adr: 'Adrenaline is fast but fades quickly. What does it cost the athlete in fuel?', gh: 'Growth hormone could not fix a dial in time. When does it matter to an athlete?', thy: 'T3 and T4 work over days. What do they control, and why can they not help mid-race?'
};

// ---------- sound (off until it is switched on) ----------
let AC = null;
function beep(seq) { if (!sound) return; try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); let t = AC.currentTime; seq.forEach(([f, d]) => { const o = AC.createOscillator(), g = AC.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d + 0.02); t += d * 0.8; }); } catch (e) { sound = false; } }

// ---------- canvas set-up ----------
function fit(cv) { const W = cv.clientWidth, H = cv.clientHeight, d = window.devicePixelRatio || 1; if (!W || !H) return null; if (cv.width !== Math.round(W * d) || cv.height !== Math.round(H * d)) { cv.width = Math.round(W * d); cv.height = Math.round(H * d); } const x = cv.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); return { x, W, H }; }

// ---------- the course ----------
function runner(x, X, Y, ph, st, dead, sc) {
  const limb = (a, b, L, w, col, ox, oy) => { const kx = ox + L * Math.sin(a), ky = oy + L * Math.cos(a), fx_ = kx + L * Math.sin(a - b), fy = ky + L * Math.cos(a - b); line(x, [[ox, oy], [kx, ky], [fx_, fy]], col, w); return [fx_, fy]; };
  x.save(); x.translate(X, Y); x.scale(sc, sc); if (dead) { line(x, [[-6, -4], [-12, -24], [2, -38]], '#1e3a8a', 8); line(x, [[2, -38], [20, -54]], '#f43f5e', 13); line(x, [[18, -50], [14, -28], [4, -26]], '#fdba74', 5); dot(x, 30, -58, 9, '#fdba74'); x.restore(); return; }
  const bob = Math.abs(Math.sin(ph)) * 4, lean = 0.12 + st * 0.35, hx = 0, hy = -40 - bob, sx = hx + 27 * Math.sin(lean), sy = hy - 27 * Math.cos(lean);
  const leg = (p, c) => { const f = limb(Math.sin(p) * 0.75 + 0.12, 0.25 + 1.15 * Math.max(0, Math.sin(p + 2.2)), 20, 8, c, hx, hy); line(x, [[f[0], f[1]], [f[0] + 8, f[1] + 1]], '#f8fafc', 5); };
  const armf = (p, c) => limb(Math.sin(p) * 0.8, -1.5, 14, 5, c, sx, sy + 3);
  armf(ph, '#e0965a'); leg(ph + Math.PI, '#172554'); line(x, [[hx, hy], [sx, sy]], '#f43f5e', 14); leg(ph, '#1e3a8a'); armf(ph + Math.PI, '#fdba74');
  dot(x, sx + 5, sy - 13, 9.5, '#fdba74'); x.beginPath(); x.arc(sx + 4, sy - 15, 10, Math.PI * 0.95, Math.PI * 1.95); x.fillStyle = '#451a03'; x.fill(); x.restore();
}
function drawCourse() {
  const c = fit($('course')); if (!c) return; const { x, W, H } = c, gy = H - 42, sun = S.sun > 0, i = S.i, hurt = S.strain / STRAIN_MAX;
  const g = x.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, sun ? '#fbbf24' : i === 2 ? '#7dd3fc' : '#93c5fd'); g.addColorStop(1, sun ? '#fef3c7' : '#e0f2fe'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (sun || i === 1) { const r = sun ? 24 + 2 * Math.sin(clock * 4) : 17; dot(x, W - 90, 40, r, '#fde047', 'rgba(253,224,71,.35)'); }
  const far = (k, sp, col, f) => { x.fillStyle = col; const w = k, off = (dist * sp) % w; for (let a = -1; a < W / w + 1; a++) f(a * w - off, a + Math.floor(dist * sp / w)); };
  if (i === 2) far(74, 8, '#bfd4ea', (X, n) => { const h = 34 + ((n * 37) % 45 + 45) % 45; x.fillRect(X, gy - h, 62, h); x.fillStyle = '#dbeafe'; for (let a = 0; a < 3; a++) for (let b = 0; b < Math.floor(h / 15); b++) x.fillRect(X + 9 + a * 17, gy - h + 7 + b * 14, 8, 7); x.fillStyle = '#bfd4ea'; });
  else far(260, 8, i ? '#a7c4a0' : '#a7d8b4', (X) => { x.beginPath(); x.ellipse(X + 130, gy + 18, 170, 70, 0, 0, 7); x.fill(); });
  x.save(); x.translate(W * 0.34, gy); x.rotate(-tilt * 0.07); x.translate(-W * 0.34, -gy);
  far(170, 60, '#15803d', (X, n) => { const h = 40 + (((n * 53) % 22) + 22) % 22; x.fillStyle = '#78350f'; x.fillRect(X + 60, gy - 14, 6, 16); x.fillStyle = i === 1 ? '#4d7c0f' : '#15803d'; x.beginPath(); x.ellipse(X + 63, gy - h * 0.62, 17, h * 0.5, 0, 0, 7); x.fill(); });
  if (i === 2 || S.p > 0.9) far(34, 60, '#f472b6', (X, n) => { const k = ((n % 4) + 4) % 4, up = 3 * Math.abs(Math.sin(clock * 5 + n)); dot(x, X, gy - 17 - up, 5, '#fcd9bd'); rr(x, X - 5, gy - 12 - up, 10, 14, 3, ['#f472b6', '#60a5fa', '#fbbf24', '#a78bfa'][k]); });
  x.fillStyle = '#475569'; x.fillRect(-80, gy, W + 160, 90); far(90, 60, '#e2e8f0', (X) => x.fillRect(X, gy + 12, 42, 3));
  const at = (p) => W * 0.34 + (p - S.p) * S.R.secs * 60; S.ev.forEach((e) => { if (e.e === EVENTS.miss || e.e === EVENTS.drink) { const X = at(e.at) + 20; if (X > -80 && X < W + 80) { rr(x, X, gy - 24, 56, 24, 3, '#fff', '#0284c7', 2); txt(x, 'WATER', X + 28, gy - 8, { size: 11, w: 800, align: 'center', col: '#0369a1' }); } } });
  const fin = at(1); if (fin < W + 60) { line(x, [[fin, gy], [fin, gy - 74]], '#0f172a', 5); line(x, [[fin + 70, gy], [fin + 70, gy - 74]], '#0f172a', 5); for (let a = 0; a < 14; a++) for (let b = 0; b < 3; b++) { x.fillStyle = (a + b) % 2 ? '#0f172a' : '#fff'; x.fillRect(fin + a * 5, gy - 80 + b * 5, 5, 5); } }
  runner(x, W * 0.34, gy + 2, dist * 0.62, hurt, S.failed, Math.min(1.15, (gy - 4) / 92)); x.restore();
  if (hurt > 0.25) { const v = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.6); v.addColorStop(0, 'rgba(220,38,38,0)'); v.addColorStop(1, 'rgba(220,38,38,' + (0.6 * hurt * (0.8 + 0.2 * Math.sin(clock * 7))) + ')'); x.fillStyle = v; x.fillRect(0, 0, W, H); }
  // distance bar
  const bx = 16, bw = W - 32, by = H - 14; rr(x, bx, by, bw, 7, 4, 'rgba(255,255,255,.35)'); rr(x, bx, by, Math.max(7, bw * S.p), 7, 4, '#fde047'); [1 / 3, 2 / 3].forEach((q) => { const X = bx + bw * q; line(x, [[X, by + 8], [X, by - 10]], '#fff', 2); x.beginPath(); x.moveTo(X, by - 10); x.lineTo(X + 11, by - 6); x.lineTo(X, by - 2); x.fillStyle = S.cp >= q - 0.01 ? '#4ade80' : '#fff'; x.fill(); }); dot(x, bx + bw * S.p, by + 3, 6, '#f43f5e'); 
}

// ---------- dials ----------
const ANG = (v) => Math.PI * (1 + clamp(v, 0, 100) / 100);
function drawDial(d) {
  const c = fit($('dc-' + d)); if (!c) return; const { x, W, H } = c, v = S.D[d].v, cx = W / 2, cy = H - 12, r = Math.min(W / 2 - 16, H - 24), lw = r * 0.22;
  x.lineCap = 'butt'; [[0, RED[0], '#ef4444'], [RED[0], GREEN[0], '#f59e0b'], [GREEN[0], GREEN[1], '#22c55e'], [GREEN[1], RED[1], '#f59e0b'], [RED[1], 100, '#ef4444']].forEach(([a, b, col]) => { const on = v >= a && v < b; x.beginPath(); x.arc(cx, cy, r, ANG(a) + 0.012, ANG(b) - 0.012); x.strokeStyle = on ? col : hexA(col, 0.32); x.lineWidth = lw; x.stroke(); });
  if (S.R.ghost) { const gv = clamp(v + pending(S, d), 0, 100); if (Math.abs(gv - v) > 1.5) { const a = ANG(gv); line(x, [[cx, cy], [cx + r * 0.95 * Math.cos(a), cy + r * 0.95 * Math.sin(a)]], 'rgba(255,255,255,.45)', 3, [5, 5]); } }
  const a = ANG(v); line(x, [[cx, cy], [cx + r * Math.cos(a), cy + r * Math.sin(a)]], '#fff', 4.5); dot(x, cx, cy, 8, '#fff'); dot(x, cx, cy, 4, '#0f172a');
  txt(x, DIAL[d].lo, 4, H - 2, { size: 11.5, w: 600, col: '#94a3b8' }); txt(x, DIAL[d].hi, W - 4, H - 2, { size: 11.5, w: 600, col: '#94a3b8', align: 'right' });
}

// ---------- the body ----------
const BV = { w: 236, h: 350, x: 96, y: 14 };
function drawBody() {
  const c = fit($('body')); if (!c) return; const { x, W, H } = c, s = Math.min(W / BV.w, H / BV.h); x.save(); x.translate((W - BV.w * s) / 2, (H - BV.h * s) / 2); x.scale(s, s); x.translate(-BV.x, -BV.y);
  const L = [[[[214, 84], [214, 120]], 30], [[[166, 152], [146, 220], [138, 296]], 25], [[[262, 152], [282, 220], [290, 296]], 25], [[[190, 310], [187, 400]], 36], [[[238, 310], [241, 400]], 36]], T = new Path2D('M160,142 Q214,120 268,142 Q274,160 262,200 Q256,240 262,272 Q264,312 256,322 L172,322 Q164,312 166,272 Q172,240 166,200 Q154,160 160,142 Z');
  x.globalAlpha = 1; L.forEach(([p, w]) => line(x, p, '#64748b', w + 4)); x.strokeStyle = '#64748b'; x.lineWidth = 4; x.stroke(T); x.beginPath(); x.ellipse(214, 58, 30, 36, 0, 0, 7); x.stroke(); L.forEach(([p, w]) => line(x, p, '#1e293b', w)); x.fillStyle = '#1e293b'; x.fill(T); x.beginPath(); x.ellipse(214, 58, 30, 36, 0, 0, 7); x.fill();
  organ(x, 'brain', 214, 46, 0.6, 0.6); organ(x, 'para', 214, 116, 0.5); organ(x, 'adrenal', 214, 240, 0.85); organ(x, 'pancreas', 232, 232, 0.62); organ(x, 'pituitary', 222, 68, 0.42);
  const g = GLAND.find((q) => q.k === gland), r = 15 + 3 * Math.sin(clock * 5); x.beginPath(); x.arc(g.p[0], g.p[1], r, 0, 7); x.strokeStyle = '#fde047'; x.lineWidth = 3; x.stroke(); const right = g.p[0] >= 214; tag2(x, g.n, right ? 324 : 104, g.p[1] - (g.p[1] > 200 ? 36 : 24), right ? 'right' : 'left'); x.restore();
}
function tag2(x, s, X, Y, al) { font(x, { w: 800, size: 13 }); const w = x.measureText(s).width + 14, L = al === 'right' ? X - w : X; rr(x, L, Y - 16, w, 23, 7, '#fde047'); txt(x, s, L + 7, Y, { w: 800, size: 13, col: '#0f172a' }); }
function bodyPoint(k) { const g = GLAND.find((q) => q.k === k), cv = $('body'), r = cv.getBoundingClientRect(); if (r.width < 10) { const b = document.querySelector('[data-g="' + k + '"]').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; } const s = Math.min(r.width / BV.w, r.height / BV.h); return [r.left + (r.width - BV.w * s) / 2 + (g.p[0] - BV.x) * s, r.top + (r.height - BV.h * s) / 2 + (g.p[1] - BV.y) * s]; }
function drawFx(dt) {
  const cv = $('fx'), c = fit(cv); if (!c) return; fx.forEach((f) => (f.t += dt)); fx = fx.filter((f) => f.t < f.d + f.w);
  fx.forEach((f) => { const u = seg(f.t, f.w, f.w + f.d); if (u <= 0) return; const e = ease(u), mx = (f.a[0] + f.b[0]) / 2 + f.o, my = Math.min(f.a[1], f.b[1]) + Math.abs(f.a[1] - f.b[1]) * 0.45, X = (1 - e) ** 2 * f.a[0] + 2 * (1 - e) * e * mx + e * e * f.b[0], Y = (1 - e) ** 2 * f.a[1] + 2 * (1 - e) * e * my + e * e * f.b[1]; c.x.globalAlpha = 1 - 0.7 * seg(u, 0.85, 1); horm(c.x, f.k, X, Y, 8, f.c); c.x.globalAlpha = 1; });
}

// ---------- text on the screen ----------
const FXC = { pep: '#38bdf8', ster: '#fb923c', amine: '#c4b5fd' };
const ico = (k) => '<svg viewBox="-10 -10 20 20" class="hi" aria-hidden="true">' + (k === 'pep' ? '<circle r="7" fill="' + FXC.pep + '"/>' : k === 'ster' ? '<path d="M8 0 4 7-4 7-8 0-4-7 4-7Z" fill="' + FXC.ster + '"/>' : '<path d="M0-8 8 6-8 6Z" fill="' + FXC.amine + '"/>') + '</svg>';
const fmt = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
const stars = (a) => [0, 1, 2].map((i) => '<span class="' + (a && a[i] ? 'st on' : 'st') + '">&#9733;</span>').join('');
function tell(h, k, secs) { note = { h, k: k || '', until: clock + (secs || 6) }; paintMsg(); }
function paintMsg() { const on = clock < note.until, h = on ? note.h : coach || 'Click a gland, choose a hormone, then pick a dose. Hormones take time to work.', k = on ? note.k : coach ? 'coach' : ''; const m = $('msg'); if (m.dataset.h !== h) { m.innerHTML = h; m.dataset.h = h; } m.className = 'msg ' + k; }
function paintGlands() {
  $('glands').innerHTML = GLAND.map((g, i) => '<button type="button" class="gl' + (g.k === gland ? ' on' : '') + ((tut === 1 || tut === 4) && g.k === 'pan' && gland !== 'pan' ? ' glow' : '') + '" data-g="' + g.k + '" aria-pressed="' + (g.k === gland) + '"><canvas width="88" height="72" data-o="' + g.o + '"></canvas><span>' + g.n + '</span><kbd>' + (i + 1) + '</kbd></button>').join('');
  $('glands').querySelectorAll('canvas').forEach((cv) => { const x = cv.getContext('2d'); x.scale(2, 2); organ(x, cv.dataset.o, 22, 19, 0.46); });
  $('glands').querySelectorAll('[data-g]').forEach((b) => (b.onclick = () => pickGland(b.dataset.g)));
}
function paintHorms() {
  const g = GLAND.find((q) => q.k === gland), KEY = [['q', 'w', 'e'], ['a', 's', 'd']];
  $('horms').innerHTML = '<h3>Hormones from the ' + g.n.toLowerCase() + '</h3>' + g.h.map((h, i) => { const q = HORM[h]; return '<div class="hm"><div class="ht">' + ico(q.kind) + '<div><strong>' + q.n + '</strong><span>' + q.does + '</span></div></div><div class="ds">' + Object.entries(DOSE).map(([s, [l]], j) => '<button type="button" data-h="' + h + '" data-s="' + s + '" class="d-' + s + ((tut === 2 && h === 'insulin' && s === 'm') || (tut === 4 && h === 'glucagon' && s === 'm') ? ' glow' : '') + '">' + l + '<kbd>' + KEY[i][j].toUpperCase() + '</kbd></button>').join('') + '</div></div>'; }).join('');
  $('horms').querySelectorAll('[data-h]').forEach((b) => (b.onclick = () => dose(b.dataset.h, b.dataset.s)));
}
function pickGland(k) { gland = k; if (tut === 1 && k === 'pan') { tut = 2; coach = 'Insulin lowers glucose. Release a <strong>medium</strong> dose.'; note.until = 0; } const had = $('glands').contains(document.activeElement); paintGlands(); if (had) $('glands').querySelector('[data-g="' + k + '"]').focus(); paintHorms(); paintMsg(); beep([[420, 0.06]]); }
function dose(h, s) {
  if (!S || S.over || S.failed || paused || mode !== 'play') return; const q = HORM[h], r = release(S, h, s), a = bodyPoint(gland), n = { s: 5, m: 9, l: 16 }[s];
  const card = q.d && S.D[q.d] ? $('dial-' + q.d) : $('msg'), b = card.getBoundingClientRect(); for (let i = 0; i < n; i++) fx.push({ a, b: [b.left + b.width / 2 + (Math.random() - 0.5) * 50, b.top + b.height / 2], o: (Math.random() - 0.5) * 160, t: 0, w: i * 0.05, d: 0.6 + q.tau * 0.09, k: q.kind, c: FXC[q.kind] });
  const was = tut; tell(r.msg, r.ok ? 'ok' : 'no', 6.5); beep(r.ok ? [[520, 0.08], [700, 0.1]] : [[240, 0.12], [190, 0.16]]);
  if (tut === 2 && h === 'insulin') { tut = 3; coach = 'Insulin takes a few seconds. The <strong>faint needle</strong> shows where the dial is heading, so wait before you release more.'; } else if (tut === 4 && h === 'glucagon') { tut = 5; coach = 'That is the pair. Keep the dial in the <strong>green</strong> and the loop meter fills. When it is full, the body takes over.'; }
  if (tut !== was) paintHorms();
}
function buildDials() {
  $('dials').style.setProperty('--n', S.R.dials.length); $('dials').dataset.n = S.R.dials.length;
  $('dials').innerHTML = S.R.dials.map((d) => '<section class="dial" id="dial-' + d + '" aria-label="' + DIAL[d].n + '"><header><h3>' + DIAL[d].n + '</h3><span class="stat" id="stat-' + d + '"></span></header><canvas id="dc-' + d + '"></canvas><div class="loop" id="loop-' + d + '"><span class="lt"></span><i><b></b></i></div><div class="act" id="act-' + d + '"></div></section>').join('');
}
function paintHud() {
  $('km').textContent = (S.p * S.R.km).toFixed(1) + ' of ' + S.R.km + ' km'; $('time').textContent = fmt(S.t); $('strain').style.width = S.strain / STRAIN_MAX * 100 + '%'; $('strain').parentNode.classList.toggle('hot', S.strain > 4);
  S.R.dials.forEach((d) => {
    const x = S.D[d], lo = x.v < GREEN[0], hi = x.v > GREEN[1], red = x.v < RED[0] || x.v > RED[1], el = $('dial-' + d); el.className = 'dial ' + (red ? 'red' : lo || hi ? 'amber' : 'green') + (x.on ? ' auto' : ''); const s = $('stat-' + d), l = red ? (lo ? 'Far too low' : 'Far too high') : lo ? 'Low' : hi ? 'High' : 'In balance'; if (s.textContent !== l) s.textContent = l;
    const L = $('loop-' + d); L.querySelector('b').style.width = (x.on ? 100 : x.loop * 100) + '%'; const lt = x.on ? 'Feedback loop on' : 'Feedback loop'; if (L.firstChild.textContent !== lt) L.firstChild.textContent = lt;
    const by = {}; S.doses.forEach((q) => { if (q.d === d) by[q.h] = (by[q.h] || 0) + Math.abs(q.amt) * left(q.a, q.tau); }); const h = Object.entries(by).map(([k, v]) => '<span class="' + HORM[k].kind + '">' + HORM[k].n + ' ' + (v > 14 ? '&#9679;&#9679;&#9679;' : v > 6 ? '&#9679;&#9679;' : '&#9679;') + '</span>').join('') || '<em>no hormone at work</em>'; const A = $('act-' + d); if (A.dataset.h !== h) { A.innerHTML = h; A.dataset.h = h; }
  }); paintMsg();
}
function showBanner(h, b) { $('banner').innerHTML = '<strong>' + h + '</strong><span>' + b + '</span>'; $('banner').classList.add('on'); banner = clock + 6; }

// ---------- flow ----------
function show(m) { mode = m; fx = []; $('fx').width = 0; ['home', 'play', 'debrief'].forEach((k) => ($(k).hidden = k !== m)); window.scrollTo(0, 0); }
function over(h) { $('ov').innerHTML = h ? '<div class="pn" role="dialog" aria-modal="true">' + h + '</div>' : ''; $('ov').hidden = !h; const b = $('ov').querySelector('button'); if (b) b.focus({ preventScroll: true }); }
function home() { S = null; over(''); $('cards').innerHTML = RACES.map((r, i) => '<article class="rc"><p class="rn">Race ' + (i + 1) + '</p><h3>' + r.n + '</h3><p class="sts">' + stars(best[i] && best[i].stars) + '</p><p>' + r.intro + '</p><p class="meta">' + r.km + ' km, about ' + Math.max(2, Math.round(r.secs / 60)) + ' minutes. ' + r.dials.map((d) => DIAL[d].n).join(', ') + '.</p>' + (best[i] ? '<p class="bs">Best score ' + best[i].score + '</p>' : '') + '<button type="button" class="go" data-r="' + i + '">' + (best[i] ? 'Race again' : 'Start') + '</button></article>').join(''); $('cards').querySelectorAll('[data-r]').forEach((b) => (b.onclick = () => start(+b.dataset.r))); show('home'); }
function start(i) {
  S = newRun(i); gland = S.R.tut ? 'thy' : 'pan'; paused = false; tut = S.R.tut ? 1 : 0; coach = tut ? 'Breakfast is still being absorbed, so glucose is climbing. Open the <strong>pancreas</strong>.' : ''; note.until = 0; dist = 0; tilt = 0; fx = []; banner = 0; $('banner').classList.remove('on'); over(''); $('rname').textContent = S.R.n; $('pause').textContent = 'Pause'; show('play'); buildDials(); paintGlands(); paintHorms(); paintHud(); beep([[440, 0.1], [440, 0.1], [880, 0.25]]);
}
function setPause(on) { if (mode !== 'play' || S.failed || S.over) return; paused = on; $('pause').textContent = on ? 'Resume' : 'Pause'; over(on ? '<h2>Paused</h2><p>The body waits for you. A good moment to talk about your plan.</p><p class="bt"><button type="button" class="go" id="o1">Resume</button><button type="button" class="gh" id="o2">Start this race again</button><button type="button" class="gh" id="o3">All races</button></p>' : ''); if (on) { $('o1').onclick = () => setPause(false); $('o2').onclick = () => start(S.i); $('o3').onclick = home; } }
function setSlow(on) { slow = on; $('slow').setAttribute('aria-pressed', on); }
function failed() { beep([[300, 0.2], [220, 0.2], [150, 0.4]]); over('<h2>The athlete has stopped</h2>' + S.bad.map((d) => '<p>' + WHY[d][S.D[d].v < 50 ? 0 : 1] + '</p>').join('') + '<p class="mut">' + (S.cp ? 'You passed a checkpoint at ' + (S.cp * S.R.km).toFixed(1) + ' km, so you start again from there.' : 'You have not reached a checkpoint yet, so you start again from the line.') + (S.stops > 1 && !slow ? ' Slow speed gives you more time to think.' : '') + '</p><p class="bt"><button type="button" class="go" id="o1">Carry on</button>' + (slow ? '' : '<button type="button" class="gh" id="o2">Carry on at slow speed</button>') + '<button type="button" class="gh" id="o3">All races</button></p>'); const go = () => { over(''); resume(S); tut = 0; coach = ''; note.until = 0; paintHorms(); }; $('o1').onclick = go; if ($('o2')) $('o2').onclick = () => { setSlow(true); go(); }; $('o3').onclick = home; }
function hint() { if (!S || paused) return; let b = null, m = -1; S.R.dials.forEach((d) => { const v = S.D[d].v + 0.6 * pending(S, d), o = Math.abs(v - 50); if (!S.D[d].on && o > m) { m = o; b = [d, v]; } }); if (!b || m < 7) return tell('Nothing needs you yet. Watch which way each needle is moving.', 'coach'); tell(ASK[b[0]][b[1] < 50 ? 0 : 1], 'coach', 8); }

// ---------- debrief ----------
function debrief() {
  const r = result(S), w = S.worst, was = best[S.i]; if (!was || r.score > was.score || r.n > was.stars.filter(Boolean).length) best[S.i] = { stars: !was || r.n >= was.stars.filter(Boolean).length ? r.stars : was.stars, score: Math.max(r.score, was ? was.score : 0) };
  beep(r.n === 3 ? [[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.35]] : [[523, 0.14], [659, 0.3]]);
  $('db').innerHTML = '<div class="dh"><div><p class="rn">' + S.R.n + ' debrief</p><h2>' + (r.n === 3 ? 'Perfect balance' : r.n === 2 ? 'A strong finish' : 'You made it to the line') + '</h2></div><p class="sts big">' + stars(r.stars) + '</p></div>'
    + '<ul class="why"><li class="y">Finished the race in ' + fmt(S.t) + (S.stops ? ', with ' + S.stops + (S.stops === 1 ? ' stop' : ' stops') : '') + '</li><li class="' + (r.stars[1] ? 'y' : 'n') + '">In the green for ' + Math.floor(r.green * 100) + '% of the race (75% earns a star)</li><li class="' + (r.stars[2] ? 'y' : 'n') + '">' + r.w + (r.w === 1 ? ' dose' : ' doses') + ' wasted' + (S.stops ? ' and the athlete stopped' : '') + ' (' + S.R.waste + ' or fewer with no stops earns a star)</li></ul>'
    + '<p class="sc">Score <strong>' + r.score + '</strong></p><h3>Your race</h3><canvas id="gr" role="img" aria-label="Graph of each dial during the race, with the green zone and the worst moment marked"></canvas><p class="lg">' + S.R.dials.map((d) => '<span><i style="background:' + DIAL[d].col + '"></i>' + DIAL[d].n + '</span>').join('') + '</p>'
    + '<div class="cols"><section><h3>Your worst moment</h3><p>At ' + (w.p * S.R.km).toFixed(1) + ' km, ' + DIAL[w.d].n.toLowerCase() + ' was ' + (w.v < GREEN[0] || w.v > GREEN[1] ? 'too ' + (w.v < 50 ? 'low' : 'high') : 'furthest from its set point, but still in the green') + '. ' + (w.v < GREEN[0] || w.v > GREEN[1] ? 'What caused it, an event or a dose you gave earlier?' : 'That is excellent control.') + '</p></section>'
    + '<section class="qk"><h3>Talk about it</h3><p>' + (r.top ? 'The hormone you wasted most was <strong>' + (['adh', 'pth', 'thy'].includes(r.top) ? HORM[r.top].n : HORM[r.top].n.toLowerCase()) + '</strong>, ' + r.wasted + (r.wasted === 1 ? ' time' : ' times') + '. ' + OVER[r.top] : 'You did not waste a single dose. Explain to another team how you decided when to wait.') + '</p></section></div>'
    + '<details class="rl"><summary>What really happens in the body</summary><div><p>The body releases these hormones by itself, all the time, in tiny amounts. You were doing the job of the <strong>negative feedback loops</strong>, which detect a change, respond and then stop.</p><p>Drive is a stand-in for how ready the body is for action. It is not one substance that the body measures.</p><p>Some things are exaggerated so you can practise. Blood calcium hardly changes in a real race. ADH and aldosterone protect water over minutes to hours, not seconds, and they cannot replace drinking. During steady exercise insulin falls, and contracting muscle takes up glucose without it. Cortisol works over a much longer time than in the game.</p><p>Go back to <a href="./#6">Feedback loops</a>, <a href="./#10">Pancreas and blood glucose</a> or <a href="./#11">A three hour ride</a> to check any part of it.</p></div></details>'
    + '<p class="bt">' + (S.i < 2 ? '<button type="button" class="go" id="nx">Next race, ' + RACES[S.i + 1].n + '</button>' : '') + '<button type="button" class="' + (S.i < 2 ? 'gh' : 'go') + '" id="ag">Race again</button><button type="button" class="gh" id="hm">All races</button></p>';
  show('debrief'); if ($('nx')) $('nx').onclick = () => start(S.i + 1); $('ag').onclick = () => start(S.i); $('hm').onclick = home; drawGraph();
}
function drawGraph() {
  if (mode !== 'debrief' || !S) return; const c = fit($('gr')); if (!c) return; const { x, W, H } = c, X = (p) => 44 + (W - 60) * p, Y = (v) => 12 + (H - 46) * (1 - v / 100);
  x.fillStyle = 'rgba(34,197,94,.2)'; x.fillRect(X(0), Y(60), X(1) - X(0), Y(40) - Y(60)); [[RED[1], 'high'], [RED[0], 'low']].forEach(([v, l]) => { line(x, [[X(0), Y(v)], [X(1), Y(v)]], 'rgba(239,68,68,.5)', 1.2, [4, 5]); txt(x, l, 38, Y(v) + 4, { size: 11.5, align: 'right', col: '#94a3b8' }); }); txt(x, 'green', 38, Y(50) + 4, { size: 11.5, align: 'right', col: '#4ade80' });
  line(x, [[X(0), Y(0)], [X(1), Y(0)]], '#64748b', 1.5); for (let i = 0; i <= 5; i++) txt(x, (S.R.km * i / 5).toFixed(S.R.km > 20 ? 0 : 0) + (i === 5 ? ' km' : ''), X(i / 5), H - 14, { size: 11.5, align: i === 5 ? 'right' : 'center', col: '#94a3b8' });
  S.ev.forEach((e) => { if (e.done && e.at > 0.02) { line(x, [[X(e.at), Y(97)], [X(e.at), Y(0)]], 'rgba(148,163,184,.35)', 1.2); } });
  S.R.dials.forEach((d, i) => { const p = S.hist.map((h) => [X(h[0]), Y(h[i + 1])]); if (p.length > 1) line(x, p, DIAL[d].col, 3); });
  const w = S.worst; x.beginPath(); x.arc(X(w.p), Y(w.v), 10, 0, 7); x.strokeStyle = '#fde047'; x.lineWidth = 3; x.stroke(); txt(x, 'worst moment', clamp(X(w.p) + 15, 50, W - 100), clamp(Y(w.v) + (w.v < 50 ? 16 : -8), 14, H - 34), { size: 12, w: 700, col: '#fde047' });
}

// ---------- main loop ----------
function advance(dt) {
  const frozen = tut === 1 || tut === 2 || tut === 4;
  if (!frozen) {
    dist += dt * S.speed; const hill = S.mods.some((m) => m.d === 'glu' && m.r < 0 && m.s < 13 && m.r < -1.2); tilt += ((hill ? 1 : 0) - tilt) * Math.min(1, dt * 2);
    for (const [k, v] of step(S, dt)) {
      if (k === 'event') { showBanner(v.h, v.b); beep([[660, 0.1], [500, 0.14]]); if (v.cut && tut) { tut = 0; coach = ''; paintHorms(); } }
      else if (k === 'loop') { tell('You have earned the <strong>feedback loop</strong> for ' + DIAL[v].n.toLowerCase() + '. The body now makes small corrections by itself.', 'ok', 8); beep([[523, 0.1], [784, 0.2]]); if (tut === 5 || tut === 3) { tut = 0; coach = ''; } }
      else if (k === 'broke') { tell('The change was too big for the ' + DIAL[v].n.toLowerCase() + ' loop. Take over by hand.', 'no', 7); beep([[300, 0.2]]); }
      else if (k === 'check') showBanner('Checkpoint', 'Safe here. If the athlete stops, you start again from this point.');
      else if (k === 'fail') failed(); else if (k === 'finish') return debrief();
    }
    if (tut === 3 && S.D.glu.v < 43 && pending(S, 'glu') > -3) { tut = 4; coach = 'Breakfast has gone and the muscles are using glucose, so it is falling. Which pancreas hormone <strong>raises</strong> it?'; note.until = 0; paintGlands(); paintHorms(); }
  }
}
function frame(ts) {
  const dt = lastT === null ? 0 : Math.min(0.1, (ts - lastT) / 1000); lastT = ts; 
  if (mode === 'play') { if (!paused) clock += dt; if (!paused && !S.failed) advance(dt * (slow ? 0.55 : 1)); if (mode === 'play') { drawCourse(); S.R.dials.forEach(drawDial); drawBody(); drawFx(paused ? 0 : dt); uiT += dt; if (uiT > 0.15) { uiT = 0; paintHud(); } if (banner && clock > banner) { banner = 0; $('banner').classList.remove('on'); } } }
  requestAnimationFrame(frame);
}
$('body').addEventListener('pointerdown', (e) => { const L = GLAND.map((g) => { const p = bodyPoint(g.k); return [Math.hypot(e.clientX - p[0], e.clientY - p[1]), g.k]; }).sort((a, b) => a[0] - b[0]); if (L[0][0] < 34) pickGland(L[0][1]); });
$('pause').onclick = () => setPause(!paused); $('slow').onclick = () => setSlow(!slow); $('hint').onclick = hint; $('quit').onclick = home;
$('snd').onclick = () => { sound = !sound; $('snd').setAttribute('aria-pressed', sound); $('snd').textContent = sound ? 'Sound on' : 'Sound off'; beep([[600, 0.1]]); };
document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || mode !== 'play') return; const k = e.key.toLowerCase();
  if (k === 'p' || k === 'escape') { setPause(!paused); e.preventDefault(); return; } if (paused || S.failed) return;
  if (k >= '1' && k <= '6') pickGland(GLAND[+k - 1].k); else if (k === 'h') hint(); else { const a = 'qwe'.indexOf(k), b = 'asd'.indexOf(k), g = GLAND.find((q) => q.k === gland), h = a >= 0 ? g.h[0] : b >= 0 ? g.h[1] : null; if (h && !e.repeat) dose(h, 'sml'[a >= 0 ? a : b]); }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play' && !paused) setPause(true); });
window.addEventListener('resize', () => { fx = []; drawGraph(); });
home(); requestAnimationFrame(frame);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
