// The Nervous System (Part 1 of Signal to Activation).
// Big picture first, then down to one signal: why it matters -> the map -> brain and spinal cord -> the neuron ->
// the action potential -> conduction speed -> the synapse -> sensing the body -> reflexes -> autonomic -> training -> put it in order.
// Each step is a simplified, slowed-down animation drawn on an 800 x 500 canvas (same engine as origin.js).
// To change the order of the steps, reorder the ST list near the bottom of this file.
const $ = (id) => document.getElementById(id);
const VW = 800, VH = 500;
const C = { ink: '#0f172a', muted: '#64748b', brain: '#6366f1', nerve: '#f59e0b', sens: '#0284c7', mot: '#d97706', inter: '#7c3aed', fibre: '#fecaca', na: '#2563eb', k: '#0d9488', ca: '#9333ea', cl: '#65a30d', glu: '#16a34a', hi: '#facc15' };
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); };
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, u) => a + (b - a) * u;
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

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
function arrow(x, a, b, col, lw) { line(x, [a, b], col, lw); const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), L = 11; x.beginPath(); x.moveTo(b[0], b[1]); x.lineTo(b[0] - L * Math.cos(ang - 0.45), b[1] - L * Math.sin(ang - 0.45)); x.lineTo(b[0] - L * Math.cos(ang + 0.45), b[1] - L * Math.sin(ang + 0.45)); x.closePath(); x.fillStyle = col; x.fill(); }
function caption(x, s) {
  font(x, { w: 600, size: 16 }); const w = Math.min(x.measureText(s).width + 28, 790);
  rr(x, (VW - w) / 2, 466, w, 30, 15, '#ffffff', '#cbd5e1', 1); txt(x, s, VW / 2, 487, { w: 600, size: 16, align: 'center' });
}
function along(pts, f) {
  const L = []; let tot = 0; for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); L.push(d); tot += d; }
  let s = clamp(f) * tot; for (let i = 0; i < L.length; i++) { if (s <= L[i] || i === L.length - 1) { const u = L[i] ? s / L[i] : 0; return [lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]; } s -= L[i]; }
  return pts[pts.length - 1];
}
const pulse = (x, p, col) => dot(x, p[0], p[1], 7, col || C.nerve, hexA(col || C.nerve, 0.3));
const hexA = (h, a) => { const n = parseInt(h.slice(1), 16); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };
function ion(x, X, Y, col, sign, r) { dot(x, X, Y, r || 8, col); txt(x, sign, X, Y + 5, { size: 13, w: 700, col: '#fff', align: 'center' }); }
function brainShape(x, cx, cy, sc, fill, stroke) {
  x.beginPath(); x.ellipse(cx, cy, 100 * sc, 56 * sc, 0, 0, 7); x.fillStyle = fill; x.fill(); x.strokeStyle = stroke; x.lineWidth = 2; x.stroke();
  [[-70, -20, -40, -40, -10, -18], [10, -42, 35, -20, 65, -35], [-60, 25, -20, 5, 10, 28], [25, 30, 50, 10, 75, 20]].forEach((c) => { x.beginPath(); x.moveTo(cx + c[0] * sc, cy + c[1] * sc); x.quadraticCurveTo(cx + c[2] * sc, cy + c[3] * sc, cx + c[4] * sc, cy + c[5] * sc); x.strokeStyle = hexA(stroke, 0.35); x.lineWidth = 2; x.stroke(); });
}
// buttons in the control strip that pick one option
const pickBtns = (attr, items, cur) => items.map(([v, l, col]) => '<button type="button" class="btn ghost' + (String(v) === String(cur) ? ' on' : '') + '" data-' + attr + '="' + v + '"' + (col ? ' style="border-color:' + col + '"' : '') + '>' + l + '</button>').join('');
function bindPick(el, attr, set) { el.querySelectorAll('[data-' + attr + ']').forEach((b) => (b.onclick = () => { set(b.dataset[attr]); syncPick(el, attr, b.dataset[attr]); })); }
function syncPick(el, attr, v) { el.querySelectorAll('[data-' + attr + ']').forEach((c) => c.classList.toggle('on', String(c.dataset[attr]) === String(v))); }

// ---------- text helpers ----------
const box = (cls, title, h) => '<div class="box ' + cls + '"><h3>' + title + '</h3>' + h + '</div>';
const chips = (a) => '<ul class="chips">' + a.map((k) => '<li>' + k + '</li>').join('') + '</ul>';
const say = (h) => '<details class="say"><summary>Say it in your own words, then check</summary><div><p class="small muted" style="margin:0 0 .3rem">Explain it to the person next to you first. Then compare with ours:</p>' + h + '</div></details>';
const stuck = (h) => '<details class="stuck"><summary>Want a bit more?</summary><div>' + h + '</div></details>';
const mmss = (s) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const vid = (id, title, len, jumps) => '<details class="vid" data-id="' + id + '"><summary>Watch it explained: ' + title + ' (' + len + ')</summary><div><div class="vframe"></div><p class="small" style="margin:.4rem 0 .2rem"><strong>Jump to</strong></p><div class="vjumps">'
  + jumps.map(([t, l]) => '<button type="button" data-t="' + t + '">' + l + ' <span class="muted">' + mmss(t) + '</span></button>').join('')
  + '</div><p class="small muted" style="margin:.4rem 0 0">Dr Matt and Dr Mike (2019), YouTube. <a href="https://www.youtube.com/watch?v=' + id + '" target="_blank" rel="noopener">Open on YouTube</a></p></div></details>';

// ---------- 1. why it matters ----------
const S1 = (() => {
  const SC = [
    { k: 'Sprint start', icon: 'ear', inp: 'Receptors in the ears hear the gun', int: 'The brain recognises the gun and releases the start you have practised', out: 'Leg and arm muscles drive you out of the blocks' },
    { k: 'Goalkeeper save', icon: 'eye', inp: 'Light receptors in the eyes track the ball', int: 'The brain predicts where the ball will go and picks a dive', out: 'Muscles throw the body sideways and reach the hands out' },
    { k: 'Landing on one leg', icon: 'foot', inp: 'Stretch receptors in the ankle muscles feel it start to roll', int: 'The spinal cord and brain detect the wobble', out: 'Lower leg muscles pull the ankle back to safety' }
  ];
  let pick = 0; const CYC = 4.6, BX = [30, 290, 550], BW = 220;
  function icon(x, kind, cx, cy, on) {
    const col = on ? C.sens : '#94a3b8';
    if (kind === 'ear') { [16, 28, 40].forEach((r, i) => { x.beginPath(); x.arc(cx - 30, cy, r, -0.7, 0.7); x.strokeStyle = hexA(col, on ? 1 - i * 0.25 : 0.5); x.lineWidth = 3; x.stroke(); }); txt(x, 'BANG', cx - 52, cy + 5, { w: 800, size: 13, col, align: 'right' }); }
    if (kind === 'eye') { x.beginPath(); x.ellipse(cx, cy, 34, 18, 0, 0, 7); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = col; x.lineWidth = 2.5; x.stroke(); dot(x, cx, cy, 11, col); dot(x, cx, cy, 5, '#0f172a'); }
    if (kind === 'foot') { x.save(); x.translate(cx, cy); x.rotate(on ? -0.25 : 0); rr(x, -8, -30, 16, 36, 6, hexA(col, 0.35), col, 2); rr(x, -8, 0, 46, 16, 8, hexA(col, 0.35), col, 2); x.restore(); }
  }
  return {
    title: 'Why it matters in sport',
    controls: () => '<span class="lbl">Pick a moment:</span>' + pickBtns('sc', SC.map((s, i) => [i, s.k]), pick),
    bind(el) { bindPick(el, 'sc', (v) => { pick = +v; restart(); }); },
    draw(x, t) {
      const ph = t % CYC, s = SC[pick], act = ph < 1.1 ? 0 : ph < 1.6 ? 0.5 : ph < 2.6 ? 1 : ph < 3.1 ? 1.5 : 2;
      const heads = [['1. Sensory input', 'Receptors detect a change', C.sens], ['2. Integration', 'The CNS decides what to do', C.brain], ['3. Motor output', 'Muscles (or glands) respond', C.mot]];
      txt(x, s.k, VW / 2, 42, { w: 800, size: 22, align: 'center' });
      heads.forEach(([h, sub, col], i) => {
        const on = act === i, X = BX[i];
        rr(x, X, 80, BW, 300, 16, on ? hexA(col, 0.12) : '#f8fafc', on ? col : '#cbd5e1', on ? 3 : 1.5);
        txt(x, h, X + BW / 2, 112, { w: 800, size: 17, align: 'center', col: on ? col : C.ink });
        txt(x, sub, X + BW / 2, 134, { size: 13, align: 'center', col: C.muted });
        wrap(x, [s.inp, s.int, s.out][i], X + 16, 290, BW - 32, 20, { size: 15, w: on ? 600 : 400, col: on ? C.ink : C.muted });
      });
      icon(x, s.icon, BX[0] + BW / 2 + 10, 210, act === 0);
      brainShape(x, BX[1] + BW / 2, 210, 0.7, act === 1 ? '#e0e7ff' : '#f1f5f9', act === 1 ? C.brain : '#94a3b8');
      const sq = act === 2 ? 1 + 0.25 * Math.sin(seg(ph, 3.1, 3.5) * Math.PI) : 1;
      x.beginPath(); x.ellipse(BX[2] + BW / 2, 210, 62 / sq, 24 * sq, 0, 0, 7); x.fillStyle = act === 2 ? '#fca5a5' : '#fee2e2'; x.fill(); x.strokeStyle = act === 2 ? '#dc2626' : '#94a3b8'; x.lineWidth = 2; x.stroke();
      for (let i = -2; i <= 2; i++) line(x, [[BX[2] + BW / 2 + i * 18 / sq, 190], [BX[2] + BW / 2 + i * 18 / sq, 230]], 'rgba(185,28,28,.25)', 1.5);
      [[BX[0] + BW + 4, BX[1] - 4], [BX[1] + BW + 4, BX[2] - 4]].forEach(([a, b], i) => {
        arrow(x, [a, 210], [b, 210], (i === 0 ? act >= 0.5 : act >= 1.5) ? (i ? C.mot : C.sens) : '#cbd5e1', 3);
        if ((i === 0 && act === 0.5) || (i === 1 && act === 1.5)) pulse(x, [lerp(a, b, ease(seg(ph, i ? 2.6 : 1.1, i ? 3.1 : 1.6))), 210], i ? C.mot : C.sens);
      });
      txt(x, 'sensory neuron', (BX[0] + BW + BX[1]) / 2, 196, { size: 11, align: 'center', col: C.sens, w: 600 });
      txt(x, 'motor neuron', (BX[1] + BW + BX[2]) / 2, 196, { size: 11, align: 'center', col: C.mot, w: 600 });
      caption(x, act === 0 ? 'Input: a receptor detects the change' : act === 0.5 ? 'A sensory neuron carries it in to the CNS' : act === 1 ? 'Integration: the CNS weighs it up and decides' : act === 1.5 ? 'A motor neuron carries the decision out' : 'Output: the muscles respond');
    },
    body: '<p class="big">Every movement in sport depends on the nervous system. It works in three stages: it <strong>senses</strong> a change, <strong>decides</strong> what to do, then makes muscles <strong>respond</strong>.</p>'
      + box('look', 'Try it', '<p>Pick each moment. The same three stages happen every time, only the receptors and muscles change.</p>')
      + box('short', 'In short', '<p>Sensory input &rarr; integration &rarr; motor output. Nerves are the wiring that carry the signals between them.</p>')
      + '<p>The nervous system controls the <strong>speed, force and coordination</strong> of movement, it is how we learn new skills and techniques, and it <strong>adapts with training</strong>. Much of the strength you gain in your first few weeks in the gym comes from the nervous system, not bigger muscles (step 11).</p>'
      + stuck('<p><strong>How fast is fast?</strong> Even the best sprinters take a little over a tenth of a second to react to the gun, because the signal has to travel in, be processed and travel out again. That is why a reaction faster than 0.1 s counts as a false start in elite athletics (World Athletics, 2024): the nervous system cannot really go faster, so the athlete must have guessed.</p>')
      + chips(['Sensory input', 'Integration', 'Motor output', 'Stimulus', 'Response'])
      + say('<p>The nervous system detects a change with sensory receptors (input), the brain and spinal cord process it and decide what to do (integration), and motor neurons make muscles or glands respond (output).</p>'),
    q: { q: 'A batter decides not to swing at a ball outside the strike zone. Which stage is that decision?', o: ['Integration', 'Sensory input', 'Motor output'], a: 0, why: 'Seeing the ball is input and swinging would be output. Weighing it up and deciding is integration, done by the brain.' }
  };
})();

// ---------- 2. the map ----------
const S2 = (() => {
  const N = {
    ns: { x: 80, y: 220, t: 'Nervous', t2: 'system', d: 'The whole system: two main parts, central and peripheral' },
    cns: { x: 235, y: 110, t: 'Central (CNS)', t2: '', d: 'CNS: the brain and spinal cord, the control centre', p: 'ns', col: C.brain },
    pns: { x: 235, y: 300, t: 'Peripheral', t2: '(PNS)', d: 'PNS: every nerve outside the brain and spinal cord', p: 'ns', col: '#0f766e' },
    brain: { x: 390, y: 60, t: 'Brain', t2: '', d: 'Brain: plans, decides, stores and controls voluntary movement', p: 'cns', col: C.brain },
    cord: { x: 390, y: 150, t: 'Spinal cord', t2: '', d: 'Spinal cord: the main cable to and from the body, and reflexes', p: 'cns', col: C.brain },
    sen: { x: 390, y: 250, t: 'Sensory', t2: '(afferent)', d: 'Sensory (afferent): carries signals IN from receptors to the CNS', p: 'pns', col: C.sens },
    mot: { x: 390, y: 350, t: 'Motor', t2: '(efferent)', d: 'Motor (efferent): carries commands OUT from the CNS', p: 'pns', col: C.mot },
    som: { x: 545, y: 300, t: 'Somatic', t2: '', d: 'Somatic: voluntary control of skeletal muscle, e.g. a squat', p: 'mot', col: '#dc2626' },
    aut: { x: 545, y: 400, t: 'Autonomic', t2: '', d: 'Autonomic: automatic control of heart, smooth muscle and glands', p: 'mot', col: '#be185d' },
    sym: { x: 700, y: 340, t: 'Sympathetic', t2: '', d: 'Sympathetic: fight or flight, e.g. heart speeds up before a race', p: 'aut', col: '#be185d' },
    par: { x: 700, y: 420, t: 'Para-', t2: 'sympathetic', d: 'Parasympathetic: rest and digest, e.g. heart slows after the race', p: 'aut', col: '#be185d' }
  };
  const W = 128, H = 54, keys = Object.keys(N), TOUR = ['ns', 'cns', 'brain', 'cord', 'pns', 'sen', 'mot', 'som', 'aut', 'sym', 'par'];
  let pick = null;
  const path = (k) => { const p = []; while (k) { p.unshift(k); k = N[k].p; } return p; };
  return {
    title: 'The map',
    controls: () => '<span class="lbl">Click any box on the map, or</span><button type="button" class="btn ghost" id="tour">Take the tour</button>',
    bind(el) { el.querySelector('#tour').onclick = () => { pick = null; restart(); }; },
    click(X, Y) { const k = keys.find((k) => Math.abs(X - N[k].x) < W / 2 && Math.abs(Y - N[k].y) < H / 2); if (k) { pick = k; restart(); } },
    draw(x, t) {
      const sel = pick || TOUR[Math.floor(t / 2.4) % TOUR.length], route = path(sel);
      keys.forEach((k) => { const n = N[k]; if (!n.p) return; const p = N[n.p], on = route.includes(k); line(x, [[p.x + W / 2, p.y], [p.x + W / 2 + 10, p.y], [n.x - W / 2 - 10, n.y], [n.x - W / 2, n.y]], on ? '#0f172a' : '#cbd5e1', on ? 3 : 1.5); });
      // signal running along the route
      const pts = route.map((k) => [N[k].x, N[k].y]);
      if (pts.length > 1) { const pp = []; pts.forEach((p, i) => { if (i) pp.push([pts[i - 1][0] + W / 2 + 10, pts[i - 1][1]], [p[0] - W / 2 - 10, p[1]]); pp.push(p); }); pulse(x, along(pp, (t % 2.4) / 1.6), sel === 'sen' ? C.sens : C.nerve); }
      keys.forEach((k) => {
        const n = N[k], on = k === sel, inR = route.includes(k), col = n.col || '#334155';
        rr(x, n.x - W / 2, n.y - H / 2, W, H, 10, on ? col : inR ? hexA(col, 0.14) : '#fff', col, on ? 3 : 1.6);
        const c2 = on ? '#fff' : col;
        if (n.t2) { txt(x, n.t, n.x, n.y - 3, { w: 700, size: 14, align: 'center', col: c2 }); txt(x, n.t2, n.x, n.y + 15, { w: 600, size: 13, align: 'center', col: c2 }); }
        else txt(x, n.t, n.x, n.y + 5, { w: 700, size: 14, align: 'center', col: c2 });
      });
      txt(x, '↑ signals IN to the CNS', 390, 294, { size: 11, w: 700, col: C.sens, align: 'center' }); txt(x, '↓ commands OUT', 390, 316, { size: 11, w: 700, col: C.mot, align: 'center' });
      caption(x, N[sel].d);
    },
    body: '<p class="big">The nervous system has two main parts. The <strong>central nervous system (CNS)</strong> is the brain and spinal cord. The <strong>peripheral nervous system (PNS)</strong> is every nerve outside them, connecting the CNS to the rest of the body.</p>'
      + box('look', 'Try it', '<p>Click each box. Follow the dark line back to see where it sits in the system.</p>')
      + '<table class="sum"><tr><th></th><th>Central (CNS)</th><th>Peripheral (PNS)</th></tr><tr><td>Made of</td><td>Brain and spinal cord</td><td>All nerves outside them</td></tr><tr><td>Job</td><td>Process, interpret, store, decide</td><td>Carry sensory information in, motor commands out</td></tr></table>'
      + box('short', 'In short', '<p><strong>A</strong>fferent <strong>a</strong>rrives at the CNS (sensory). <strong>E</strong>fferent <strong>e</strong>xits the CNS (motor). The motor side splits into <strong>somatic</strong> (skeletal muscle, voluntary) and <strong>autonomic</strong> (heart, smooth muscle and glands, automatic).</p>')
      + stuck('<p>The autonomic system splits again into <strong>sympathetic</strong> (fight or flight) and <strong>parasympathetic</strong> (rest and digest). You will see them at work in step 10.</p><p>The same bundle of axons has different names on each side of the line: a <strong>nerve</strong> in the PNS and a <strong>tract</strong> in the CNS (Betts et al., 2013).</p>')
      + chips(['CNS', 'PNS', 'Afferent (sensory)', 'Efferent (motor)', 'Somatic', 'Autonomic'])
      + say('<p>The CNS is the brain and spinal cord. The PNS is all the nerves outside it. Sensory (afferent) nerves carry information in to the CNS and motor (efferent) nerves carry commands out. Motor output is somatic (voluntary, skeletal muscle) or autonomic (automatic, heart, smooth muscle and glands).</p>'),
    q: { q: 'A signal from a stretch receptor in the hamstring travelling to the spinal cord is…', o: ['Afferent (sensory)', 'Efferent (motor)', 'Autonomic'], a: 0, why: 'It is arriving at the CNS from a receptor, so it is afferent. Afferent arrives, efferent exits.' }
  };
})();

// ---------- 3. brain and spinal cord ----------
const S3 = (() => {
  const R = {
    frontal: ['Frontal lobe', '#6366f1', 'Plans and starts movement (motor cortex), makes decisions'],
    parietal: ['Parietal lobe', '#0891b2', 'Touch, pressure, pain and where your body is'],
    temporal: ['Temporal lobe', '#16a34a', 'Hearing and language'],
    occipital: ['Occipital lobe', '#ea580c', 'Vision'],
    cereb: ['Cerebellum', '#db2777', 'Coordination, timing and fine-tuning of movement'],
    stem: ['Brain stem', '#78716c', 'Heart rate, breathing and blood pressure centres'],
    cord: ['Spinal cord', '#0f172a', 'Sensory in at the back, motor out at the front']
  };
  const POLY = {
    frontal: [[40, 50], [210, 50], [196, 205], [100, 240], [40, 340]],
    parietal: [[210, 50], [330, 50], [312, 205], [196, 205]],
    occipital: [[330, 50], [430, 50], [430, 340], [300, 270], [312, 205]],
    temporal: [[100, 240], [196, 205], [312, 205], [300, 270], [250, 340], [100, 340]]
  };
  let pick = 'frontal';
  const inPoly = (X, Y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > Y) !== (P[j][1] > Y) && X < (P[j][0] - P[i][0]) * (Y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
  const inBrain = (X, Y) => ((X - 230) / 175) ** 2 + ((Y - 195) / 125) ** 2 <= 1;
  const H = [[-14, -62], [-44, -70], [-40, -26], [-14, -10], [-14, 10], [-58, 30], [-56, 62], [-14, 40], [14, 40], [56, 62], [58, 30], [14, 10], [14, -10], [40, -26], [44, -70], [14, -62]];
  return {
    title: 'Brain and spinal cord',
    controls: () => '<span class="lbl">Explore:</span>' + pickBtns('r', Object.entries(R).map(([k, v]) => [k, v[0], v[1]]), pick),
    bind(el) { bindPick(el, 'r', (v) => (pick = v)); },
    click(X, Y) {
      let k = null;
      if (((X - 345) / 62) ** 2 + ((Y - 330) / 40) ** 2 <= 1) k = 'cereb';
      else if (X > 248 && X < 292 && Y > 300 && Y < 430) k = 'stem';
      else if (inBrain(X, Y)) k = Object.keys(POLY).find((p) => inPoly(X, Y, POLY[p]));
      else if (Math.hypot(X - 610, Y - 220) < 120) k = 'cord';
      if (k) { pick = k; syncPick(document.getElementById('ctrls'), 'r', k); }
    },
    draw(x, t) {
      // brain stem, brain lobes, cerebellum
      const sc = (k) => (k === pick ? R[k][1] : hexA(R[k][1], 0.22));
      rr(x, 250, 300, 40, 130, 16, sc('stem'), '#57534e', 1.5);
      x.save(); x.beginPath(); x.ellipse(230, 195, 175, 125, 0, 0, 7); x.clip();
      Object.entries(POLY).forEach(([k, P]) => { x.beginPath(); P.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fillStyle = sc(k); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke(); });
      if (pick === 'frontal') { line(x, [[208, 60], [194, 200]], '#fde047', 9); txt(x, 'motor cortex', 180, 120, { size: 12, w: 700, col: '#fff', align: 'right' }); }
      x.restore();
      x.beginPath(); x.ellipse(230, 195, 175, 125, 0, 0, 7); x.strokeStyle = '#475569'; x.lineWidth = 2; x.stroke();
      x.beginPath(); x.ellipse(345, 330, 62, 40, 0, 0, 7); x.fillStyle = sc('cereb'); x.fill(); x.strokeStyle = '#9d174d'; x.lineWidth = 1.5; x.stroke();
      for (let i = 0; i < 4; i++) { x.beginPath(); x.ellipse(345, 336, 50 - i * 10, 22 - i * 4, 0, 3.4, 6.0); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 1.5; x.stroke(); }
      txt(x, 'front', 40, 30, { size: 12, col: C.muted }); txt(x, 'back', 420, 30, { size: 12, col: C.muted, align: 'right' });
      const lab = { frontal: [110, 150], parietal: [262, 120], temporal: [205, 290], occipital: [372, 180], cereb: [345, 384], stem: [300, 420] };
      Object.entries(lab).forEach(([k, [a, b]]) => txt(x, R[k][0].replace(' lobe', ''), a, b, { size: 13, w: 700, align: k === 'stem' ? 'left' : 'center', col: k === pick && !['cereb', 'stem'].includes(k) ? '#fff' : '#334155' }));
      // spinal cord cross-section
      const cx = 610, cy = 220, on = pick === 'cord';
      txt(x, 'Spinal cord, cut across', cx, 62, { w: 700, size: 14, align: 'center', col: on ? C.ink : C.muted });
      x.beginPath(); x.ellipse(cx, cy, 110, 92, 0, 0, 7); x.fillStyle = on ? '#f8fafc' : '#f8fafc'; x.fill(); x.strokeStyle = on ? '#0f172a' : '#94a3b8'; x.lineWidth = on ? 3 : 1.5; x.stroke();
      x.beginPath(); H.forEach(([a, b], i) => (i ? x.lineTo(cx + a, cy + b) : x.moveTo(cx + a, cy + b))); x.closePath(); x.fillStyle = on ? '#a8a29e' : '#d6d3d1'; x.fill();
      txt(x, 'back (dorsal)', cx, 120, { size: 11, align: 'center', col: C.muted }); txt(x, 'front (ventral)', cx, 330, { size: 11, align: 'center', col: C.muted });
      const dors = [[785, 110], [720, 110], [680, 140], [640, 160]], vent = [[634, 262], [672, 300], [720, 330], [785, 330]];
      line(x, dors, C.sens, 3); x.beginPath(); x.ellipse(720, 110, 16, 10, 0, 0, 7); x.fillStyle = '#bae6fd'; x.fill(); x.strokeStyle = C.sens; x.lineWidth = 1.5; x.stroke();
      line(x, vent, C.mot, 3);
      const u = (t % 3) / 3; if (u < 0.5) pulse(x, along(dors, u * 2), C.sens); else pulse(x, along(vent, u * 2 - 1), C.mot);
      txt(x, 'Sensory in', 788, 90, { size: 12, w: 700, col: C.sens, align: 'right' }); txt(x, 'Motor out', 788, 352, { size: 12, w: 700, col: C.mot, align: 'right' });
      txt(x, 'Grey matter', 470, 380, { size: 12, w: 700, col: '#57534e' }); txt(x, '(cell bodies)', 470, 396, { size: 12, col: '#57534e' });
      txt(x, 'White matter', 600, 380, { size: 12, w: 700, col: '#475569' }); txt(x, '(axons, the tracts)', 600, 396, { size: 12, col: '#475569' });
      line(x, [[505, 368], [590, 250]], '#a8a29e', 1); line(x, [[640, 368], [690, 290]], '#94a3b8', 1);
      caption(x, R[pick][0] + ': ' + R[pick][2]);
    },
    body: '<p class="big">The CNS is where integration happens. Different parts of the brain look after different jobs, and the spinal cord links the brain to the body.</p>'
      + box('look', 'Try it', '<p>Click a part of the brain or the spinal cord, or use the buttons. Watch the spinal cord: sensory signals come in at the back and motor signals leave at the front.</p>')
      + '<table class="sum"><tr><th>Part</th><th>Main job</th><th>In sport</th></tr>'
      + '<tr><td>Frontal lobe</td><td>Plans and starts movement (motor cortex)</td><td>Choosing and starting a pass</td></tr>'
      + '<tr><td>Parietal lobe</td><td>Touch, pain, body position</td><td>Feeling the ball on your foot</td></tr>'
      + '<tr><td>Temporal lobe</td><td>Hearing, language</td><td>Hearing the gun or a call</td></tr>'
      + '<tr><td>Occipital lobe</td><td>Vision</td><td>Tracking a ball in flight</td></tr>'
      + '<tr><td>Cerebellum</td><td>Coordination and timing</td><td>Smoothing a golf swing as it is learned</td></tr>'
      + '<tr><td>Brain stem</td><td>Heart rate, breathing (medulla)</td><td>Breathing harder in a sprint</td></tr>'
      + '<tr><td>Spinal cord</td><td>Carries signals, runs reflexes</td><td>Pulling back a rolling ankle</td></tr></table>'
      + box('short', 'In short', '<p><strong>Grey matter</strong> is mostly cell bodies (the processing). <strong>White matter</strong> is mostly myelinated axons (the cabling). In the spinal cord, sensory signals enter through the <strong>dorsal root</strong> and motor signals leave through the <strong>ventral root</strong>.</p>')
      + stuck('<p>White matter looks white because the axons are wrapped in fatty myelin (step 6). In the brain the grey matter is on the outside (the cortex), but in the spinal cord it is the H-shaped core (Betts et al., 2013).</p><p>The spinal column has 33 vertebrae (7 cervical, 12 thoracic, 5 lumbar, 5 sacral, 4 coccygeal). Spinal nerves leave between them to reach every part of the body.</p>')
      + chips(['Motor cortex', 'Cerebellum', 'Brain stem', 'Grey matter', 'White matter', 'Dorsal root', 'Ventral root'])
      + say('<p>The frontal lobe, including the motor cortex, plans and starts movement. The cerebellum coordinates and fine-tunes it, and the brain stem controls heart rate and breathing. The spinal cord carries signals up and down: sensory in at the back (dorsal root) and motor out at the front (ventral root).</p>'),
    q: { q: 'A gymnast&rsquo;s routine gets smoother and better timed with practice. Which part of the brain is most involved?', o: ['Cerebellum', 'Occipital lobe', 'Brain stem'], a: 0, why: 'The cerebellum coordinates and fine-tunes movement, and it is central to learning a skill.' }
  };
})();

// ---------- 4. the neuron ----------
const S4 = (() => {
  const SY = 190, MY = [[235, 297], [311, 373], [387, 449], [463, 525], [539, 601]], NODES = [304, 380, 456, 532];
  const DEN = [[[118, 172], [80, 140], [52, 132]], [[80, 140], [72, 108]], [[110, 195], [62, 190], [34, 176]], [[62, 190], [36, 208]], [[120, 214], [84, 244], [66, 270]], [[84, 244], [52, 248]], [[140, 152], [128, 110], [108, 92]], [[128, 110], [150, 86]], [[146, 230], [140, 270], [160, 294]]];
  const TERM = [[700, 120], [728, 165], [726, 215], [694, 258]];
  const P = {
    den: ['Dendrites', 'Receive signals from other neurons. Lots of branches give a big surface for inputs.'],
    soma: ['Cell body (soma)', 'Holds the nucleus and keeps the neuron alive. It adds up all the signals coming in.'],
    hill: ['Axon hillock', 'Where the cell body meets the axon. If the inputs add up to threshold here, an action potential starts.'],
    axon: ['Axon', 'A long fibre that carries the action potential away from the cell body. Some run from your spine to your toes, about a metre.'],
    myelin: ['Myelin sheath', 'Fatty insulation wrapped around the axon (made by Schwann cells in the PNS). It makes the signal much faster.'],
    node: ['Nodes of Ranvier', 'Small gaps in the myelin. The action potential jumps from node to node, called saltatory conduction.'],
    term: ['Axon terminals', 'The ends of the axon. They release neurotransmitter onto the next neuron, a muscle fibre or a gland.']
  };
  let pick = null; const CYC = 4.2;
  const glow = (on) => (on ? C.hi : null);
  return {
    title: 'The neuron',
    controls: () => '<span class="lbl">Find:</span>' + pickBtns('p', Object.entries(P).map(([k, v]) => [k, v[0]]), pick),
    bind(el) { bindPick(el, 'p', (v) => (pick = v)); },
    click(X, Y) {
      let k = null; const dy = Math.abs(Y - SY);
      if (X > 612 && X < 760 && Y > 90 && Y < 290) k = 'term';
      else if (Math.hypot(X - 150, Y - SY) < 42) k = 'soma';
      else if (X > 186 && X < 234 && dy < 20) k = 'hill';
      else if (X < 200 && Math.hypot(X - 150, Y - SY) < 140) k = 'den';
      else if (X > 234 && X < 612 && dy < 15) k = NODES.some((n) => Math.abs(X - n) < 9) ? 'node' : 'myelin';
      else if (X > 234 && X < 612 && dy < 40) k = 'axon';
      if (k) { pick = k; syncPick(document.getElementById('ctrls'), 'p', k); }
    },
    draw(x, t) {
      const ph = t % CYC, sel = pick;
      // dendrites
      DEN.forEach((d) => { if (sel === 'den') line(x, d, C.hi, 9); line(x, d, '#b45309', 4); });
      // axon core
      if (sel === 'axon') line(x, [[226, SY], [612, SY]], C.hi, 14);
      line(x, [[226, SY], [612, SY]], '#b45309', 5);
      // myelin
      MY.forEach(([a, b]) => rr(x, a, SY - 13, b - a, 26, 12, sel === 'myelin' ? '#fde68a' : '#e0f2fe', sel === 'myelin' ? '#ca8a04' : '#7dd3fc', sel === 'myelin' ? 3 : 1.5));
      if (sel === 'node') NODES.forEach((n) => dot(x, n, SY, 10, 'rgba(250,204,21,.7)'));
      // terminals
      TERM.forEach(([a, b]) => { const pts = [[612, SY], [650, SY], [a - 14, b]]; if (sel === 'term') line(x, pts, C.hi, 9); line(x, pts, '#b45309', 3.5); dot(x, a - 4, b, 12, sel === 'term' ? C.hi : '#fbbf24'); dot(x, a - 4, b, 8, '#fde68a'); });
      // hillock and soma
      x.beginPath(); x.moveTo(184, SY - 20); x.lineTo(228, SY - 4); x.lineTo(228, SY + 4); x.lineTo(184, SY + 20); x.closePath(); x.fillStyle = sel === 'hill' ? C.hi : '#fbbf24'; x.fill();
      dot(x, 150, SY, 42, sel === 'soma' ? C.hi : '#fbbf24'); dot(x, 150, SY, 34, '#fde68a'); dot(x, 150, SY, 13, '#a16207');
      txt(x, 'nucleus', 150, SY + 30, { size: 11, align: 'center', col: '#713f12' });
      // the moving signal
      let where = '';
      if (ph < 0.8) { pulse(x, along([[52, 132], [80, 140], [118, 172], [150, SY]], ph / 0.8)); where = 'A signal arrives at the dendrites'; }
      else if (ph < 1.3) { pulse(x, along([[150, SY], [228, SY]], seg(ph, 0.8, 1.3))); where = 'The cell body adds it up; threshold is reached at the axon hillock'; }
      else if (ph < 3.0) { const k = Math.min(NODES.length - 1, Math.floor(seg(ph, 1.3, 3.0) * 5)), u = seg(ph, 1.3, 3.0) * 5 - k; pulse(x, [NODES[k], SY]); x.globalAlpha = 1 - u; dot(x, NODES[k], SY, 16, 'rgba(245,158,11,.35)'); x.globalAlpha = 1; where = 'The action potential jumps from node to node along the axon'; }
      else if (ph < 3.6) { TERM.forEach(([a, b]) => pulse(x, along([[612, SY], [650, SY], [a - 4, b]], seg(ph, 3.0, 3.6)))); where = 'It reaches the axon terminals and passes the message on'; }
      else where = 'It reaches the axon terminals and passes the message on';
      // info panel
      rr(x, 50, 316, 700, 132, 12, sel ? '#fffbeb' : '#f8fafc', sel ? '#fcd34d' : '#e2e8f0');
      if (sel) { txt(x, P[sel][0], 72, 348, { w: 800, size: 18 }); wrap(x, P[sel][1], 72, 376, 656, 22, { size: 16 }); }
      else { txt(x, 'Click any part of the neuron', 400, 372, { w: 700, size: 17, align: 'center', col: C.muted }); txt(x, 'or use the buttons below', 400, 396, { size: 14, align: 'center', col: C.muted }); }
      txt(x, 'Signal direction  →', 620, 296, { size: 12, w: 600, col: C.muted });
      caption(x, where);
    },
    body: '<p class="big">A <strong>neuron</strong> (nerve cell) is the basic unit of the nervous system. Its shape is all about carrying a signal in one direction: in through the dendrites, along the axon, out at the terminals.</p>'
      + box('look', 'Try it', '<p>Click each part and fill in this table in your notes: <strong>structure</strong> and <strong>function</strong>. Then cover the function column and test yourself.</p>')
      + '<ol class="steps"><li><strong>Dendrites</strong> receive signals</li><li><strong>Cell body</strong> adds them up</li><li><strong>Axon hillock</strong> decides: fire or not</li><li><strong>Axon</strong> (wrapped in <strong>myelin</strong>, with gaps called <strong>nodes of Ranvier</strong>) carries the signal</li><li><strong>Axon terminals</strong> pass it on at the synapse</li></ol>'
      + box('short', 'In short', '<p>In through the dendrites, decide at the hillock, travel along the axon, out at the terminals.</p>')
      + stuck('<p>Neurons are remarkable cells. They can live for over 100 years, they generally cannot divide to replace themselves (they are amitotic), and they have a very high metabolic rate, so they need a constant supply of oxygen and glucose.</p><p>There are three main types: <strong>sensory</strong> neurons carry signals in, <strong>motor</strong> neurons carry signals out to muscles, and <strong>interneurons</strong> link neurons together inside the CNS.</p>')
      + chips(['Dendrites', 'Cell body (soma)', 'Axon hillock', 'Axon', 'Myelin sheath', 'Nodes of Ranvier', 'Axon terminals'])
      + say('<p>Dendrites receive signals and the cell body adds them up. If the total reaches threshold at the axon hillock, an action potential travels along the axon, jumping between the nodes of Ranvier in the myelin, to the axon terminals, which pass the message to the next cell.</p>'),
    q: { q: 'Which part decides whether the neuron fires an action potential?', o: ['Axon hillock', 'Dendrites', 'Myelin sheath'], a: 0, why: 'Dendrites collect inputs and the cell body adds them up, but the action potential is triggered at the axon hillock if threshold is reached.' }
  };
})();

// ---------- 5. the action potential ----------
const S5 = (() => {
  const STIM = [['Too small', -62], ['Enough to reach threshold', -50]];
  let sk = 1; const CYC = 3.6, TH = -55, NAX = 270, KX = 450, PX = 630, MY0 = 96, MY1 = 116;
  const V2Y = (v) => 190 + (40 - v) / 130 * 230, TX = (s) => 110 + s / 3 * 620;
  const R = rng(11);
  const NA = Array.from({ length: 7 }, (_, i) => ({ sx: 310 + i * 62 + R() * 20, sy: 38 + R() * 26, ex: 310 + R() * 400, ey: 136 + R() * 26 }));
  const KI = Array.from({ length: 7 }, (_, i) => ({ sx: 300 + i * 62 + R() * 20, sy: 136 + R() * 26, ex: 320 + R() * 400, ey: 38 + R() * 26 }));
  function volt(s) {
    const L = STIM[sk][1];
    if (s < 0.4) return -70;
    if (L < TH) { if (s < 0.7) return lerp(-70, L, ease(seg(s, 0.4, 0.7))); return lerp(L, -70, ease(seg(s, 0.7, 1.4))); }
    if (s < 0.6) return lerp(-70, TH, ease(seg(s, 0.4, 0.6)));
    if (s < 0.78) return lerp(TH, 30, ease(seg(s, 0.6, 0.78)));
    if (s < 1.2) return lerp(30, -80, ease(seg(s, 0.78, 1.2)));
    return lerp(-80, -70, ease(seg(s, 1.2, 2.2)));
  }
  const via = (a, g, b, u) => (u < 0.5 ? [lerp(a[0], g[0], ease(u * 2)), lerp(a[1], g[1], ease(u * 2))] : [lerp(g[0], b[0], ease(u * 2 - 1)), lerp(g[1], b[1], ease(u * 2 - 1))]);
  return {
    title: 'Firing a signal',
    controls: () => '<span class="lbl">Stimulus:</span>' + pickBtns('st', STIM.map((s, i) => [i, s[0]]), sk),
    bind(el) { bindPick(el, 'st', (v) => { sk = +v; restart(); }); },
    draw(x, t) {
      const s = t % CYC, fire = STIM[sk][1] >= TH, v = volt(Math.min(s, 3));
      // membrane strip
      x.fillStyle = '#f0f9ff'; x.fillRect(60, 24, 680, MY0 - 24); x.fillStyle = v > -20 ? '#fff1f2' : '#eef2ff'; x.fillRect(60, MY1, 680, 58);
      x.fillStyle = '#fcd34d'; x.fillRect(60, MY0, 680, MY1 - MY0);
      txt(x, 'Outside the neuron: lots of Na⁺', 66, 40, { size: 12, w: 700, col: '#1e3a8a' }); txt(x, 'Inside: lots of K⁺ ' + (v > -20 ? '(now positive)' : '(negative overall)'), 66, 170, { size: 12, w: 700, col: v > -20 ? '#9f1239' : '#3730a3' });
      const naOpen = fire ? seg(s, 0.58, 0.62) * (1 - seg(s, 0.78, 0.82)) : 0, kOpen = fire ? seg(s, 0.78, 0.82) * (1 - seg(s, 1.18, 1.25)) : 0, pump = fire && s > 1.3 && s < 2.4;
      [[NAX, naOpen, C.na, 'Na⁺ gate'], [KX, kOpen, C.k, 'K⁺ gate']].forEach(([gx, o, col, l]) => { rr(x, gx - 13 - o * 8, MY0 - 8, 11, 36, 3, col); rr(x, gx + 2 + o * 8, MY0 - 8, 11, 36, 3, col); txt(x, l, gx, MY0 - 14, { size: 11, w: 700, col, align: 'center' }); });
      rr(x, PX - 18, MY0 - 6, 36, 32, 8, pump ? '#c4b5fd' : '#ddd6fe', '#7c3aed'); txt(x, 'pump', PX, MY0 - 12, { size: 11, w: 700, col: '#7c3aed', align: 'center' });
      // ions
      NA.forEach((n, i) => {
        let p = [n.sx, n.sy];
        if (fire && i < 5) { if (s >= 0.6 && s < 0.8) p = via([n.sx, n.sy], [NAX, 106], [n.ex, n.ey], seg(s, 0.6 + i * 0.02, 0.8)); else if (s >= 0.8 && s < 1.4) p = [n.ex, n.ey]; else if (s >= 1.4 && s < 2.3) p = via([n.ex, n.ey], [PX, 106], [n.sx, n.sy], seg(s, 1.4 + i * 0.1, 2.0 + i * 0.06)); }
        ion(x, p[0], p[1], C.na, '+', 7.5);
      });
      KI.forEach((k, i) => {
        let p = [k.sx, k.sy];
        if (fire && i < 5) { if (s >= 0.8 && s < 1.2) p = via([k.sx, k.sy], [KX, 106], [k.ex, k.ey], seg(s, 0.8 + i * 0.02, 1.2)); else if (s >= 1.2 && s < 1.5) p = [k.ex, k.ey]; else if (s >= 1.5 && s < 2.4) p = via([k.ex, k.ey], [PX, 106], [k.sx, k.sy], seg(s, 1.5 + i * 0.1, 2.1 + i * 0.06)); }
        ion(x, p[0], p[1], C.k, '+', 7.5);
      });
      // graph
      x.fillStyle = '#fff'; x.fillRect(110, 190, 620, 236);
      [[30, '+30'], [0, '0'], [-55, '−55'], [-70, '−70'], [-90, '−90']].forEach(([vv, l]) => { line(x, [[110, V2Y(vv)], [730, V2Y(vv)]], '#eef2f7', 1); txt(x, l, 102, V2Y(vv) + 4, { size: 11, align: 'right', col: C.muted }); });
      line(x, [[110, V2Y(TH)], [730, V2Y(TH)]], '#f97316', 1.6, [7, 5]); txt(x, 'Threshold', 726, V2Y(TH) - 6, { size: 12, w: 700, align: 'right', col: '#c2410c' });
      line(x, [[110, V2Y(-70)], [730, V2Y(-70)]], '#94a3b8', 1.4, [4, 4]); txt(x, 'Resting (−70 mV)', 726, V2Y(-70) + 16, { size: 12, w: 600, align: 'right', col: C.muted });
      x.save(); x.translate(40, 308); x.rotate(-Math.PI / 2); txt(x, 'Voltage inside (mV)', 0, 0, { size: 12, w: 600, align: 'center', col: C.muted }); x.restore();
      const pts = []; for (let u = 0; u <= Math.min(s, 3); u += 0.008) pts.push([TX(u), V2Y(volt(u))]);
      if (pts.length > 1) line(x, pts, '#1d4ed8', 3);
      if (fire) {
        if (s > 0.7) txt(x, 'Depolarisation (Na⁺ in)', TX(0.66), V2Y(10), { size: 12, w: 700, col: C.na, align: 'right' });
        if (s > 1.0) txt(x, 'Repolarisation (K⁺ out)', TX(1.02), V2Y(5), { size: 12, w: 700, col: C.k });
        if (s > 1.3) txt(x, 'Hyperpolarisation', TX(1.22), V2Y(-86), { size: 12, w: 700, col: C.muted });
      } else if (s > 0.9) txt(x, 'Never reaches threshold, so nothing fires', TX(0.95), V2Y(-45), { size: 13, w: 700, col: C.muted });
      caption(x, s < 0.4 ? 'At rest: −70 mV, negative inside' : !fire ? 'Not enough to reach threshold: no action potential' : s < 0.6 ? 'The stimulus lets a little Na⁺ in: up to threshold (−55 mV)' : s < 0.8 ? 'Na⁺ gates fly open: Na⁺ rushes in (depolarisation)' : s < 1.2 ? 'At +30 mV Na⁺ gates shut and K⁺ gates open: K⁺ flows out' : s < 1.5 ? 'Too much K⁺ leaves: a brief dip below rest' : s < 2.4 ? 'The pump swaps 3 Na⁺ out for 2 K⁺ in, resetting the neuron' : 'Ready to fire again');
    },
    body: '<p class="big">Neurons signal with tiny electrical pulses called <strong>action potentials</strong>. The &ldquo;electricity&rdquo; is really charged particles (ions) moving in and out of the cell through gates in its membrane.</p>'
      + '<ol class="steps"><li><strong>Rest</strong>: the inside sits at about &minus;70 mV. Most sodium (Na⁺) is outside, most potassium (K⁺) is inside.</li><li>A stimulus lets some Na⁺ in. If the voltage reaches <strong>threshold</strong> (about &minus;55 mV) the Na⁺ gates fly open.</li><li><strong>Depolarisation</strong>: Na⁺ rushes in and the inside shoots up to about +30 mV.</li><li><strong>Repolarisation</strong>: the Na⁺ gates shut and K⁺ gates open, so K⁺ flows out and the inside goes negative again.</li><li><strong>Hyperpolarisation</strong>: it overshoots below rest for a moment, so the neuron cannot fire again straight away.</li><li>The <strong>sodium-potassium pump</strong> (3 Na⁺ out, 2 K⁺ in) resets things.</li></ol>'
      + box('look', 'Try it', '<p>Try both stimuli. Too small and nothing happens. Enough to reach threshold and you get the full spike. That is the <strong>all-or-nothing</strong> principle.</p>')
      + box('short', 'In short', '<p>Threshold &rarr; Na⁺ in (up) &rarr; K⁺ out (down) &rarr; brief dip &rarr; pump resets. Each section of membrane triggers the next, so the pulse travels along the axon like a row of dominoes.</p>')
      + vid('BB0qVcp7FOQ', 'Action potential', '7:52', [[81, 'Resting membrane potential'], [185, 'Reaching threshold'], [305, 'Na⁺ gates shut, K⁺ out'], [349, 'Hyperpolarisation'], [450, 'The sodium-potassium pump']])
      + stuck('<p>A muscle fibre fires an action potential in the same way, but it rests a little lower, at about &minus;90 mV. You will see that in Part 2.</p><p>A stronger stimulus does not make a bigger action potential. It makes the neuron fire <em>more often</em>. Remember that for Part 2, where it is called <strong>rate coding</strong>.</p>')
      + chips(['Resting potential (−70 mV)', 'Threshold (−55 mV)', 'Depolarisation', 'Repolarisation', 'Hyperpolarisation', 'All-or-nothing', 'Na⁺/K⁺ pump'])
      + say('<p>At rest the inside of the neuron is about &minus;70 mV. A stimulus lets sodium in, and if it reaches threshold (&minus;55 mV) the sodium gates open and sodium rushes in (depolarisation). Then potassium flows out (repolarisation), it dips below rest (hyperpolarisation), and the pump resets it. It is all-or-nothing.</p>'),
    q: { q: 'Which ion rushing <em>into</em> the neuron causes depolarisation?', o: ['Sodium (Na⁺)', 'Potassium (K⁺)', 'Calcium (Ca²⁺)'], a: 0, why: 'Na⁺ rushing in makes the inside positive (depolarisation). K⁺ flowing out brings it back down (repolarisation).' }
  };
})();

// ---------- 6. faster signals ----------
const S6 = (() => {
  const LANES = [
    { y: 105, t: 'Thin, no myelin (e.g. dull pain fibre)', v: 'about 1 m/s', real: 'about 1 s', dur: 6.0, w: 3, my: 0 },
    { y: 235, t: 'Thin, with myelin (e.g. sharp pain fibre)', v: 'about 20 m/s', real: 'about 0.05 s', dur: 2.6, w: 3, my: 14, gap: 56 },
    { y: 365, t: 'Thick, with myelin (alpha motor neuron)', v: 'about 100 m/s', real: 'about 0.01 s', dur: 1.0, w: 7, my: 26, gap: 112 }
  ];
  const X0 = 110, X1 = 690;
  return {
    title: 'Faster signals',
    controls: () => '<span class="lbl">Three axons race over 1 metre:</span><button type="button" class="btn" id="race">Race again</button>',
    bind(el) { el.querySelector('#race').onclick = () => restart(); },
    draw(x, t) {
      line(x, [[X1 + 8, 60], [X1 + 8, 420]], '#0f172a', 2, [5, 5]); txt(x, 'finish', X1 + 8, 52, { size: 12, w: 700, align: 'center' });
      LANES.forEach((L, i) => {
        txt(x, (i + 1) + '. ' + L.t, X0, L.y - 34, { size: 14, w: 700 });
        line(x, [[X0, L.y], [X1, L.y]], '#b45309', L.w);
        const nodes = [];
        if (L.my) { for (let a = X0 + 8; a + L.gap - 8 <= X1; a += L.gap) { rr(x, a, L.y - L.my / 2, L.gap - 10, L.my, L.my / 2, '#e0f2fe', '#7dd3fc'); nodes.push(a - 5); } nodes.push(X1); }
        const u = clamp((t - 0.4) / L.dur);
        if (u > 0 && u < 1) {
          if (!L.my) pulse(x, [lerp(X0, X1, u), L.y]);
          else { const k = Math.min(nodes.length - 1, Math.floor(u * nodes.length)), f = u * nodes.length - k; if (k > 0) { x.beginPath(); x.moveTo(nodes[k - 1], L.y - L.my / 2); x.quadraticCurveTo((nodes[k - 1] + nodes[k]) / 2, L.y - L.my / 2 - 26, nodes[k], L.y - L.my / 2); x.strokeStyle = 'rgba(245,158,11,' + (0.6 * (1 - f)) + ')'; x.lineWidth = 2; x.setLineDash([4, 4]); x.stroke(); x.setLineDash([]); } pulse(x, [nodes[k], L.y]); }
        }
        if (u >= 1) { rr(x, X1 - 160, L.y + 14, 168, 44, 8, '#ecfdf5', '#6ee7b7'); txt(x, 'Speed ' + L.v, X1 - 150, L.y + 32, { size: 12, w: 700, col: '#065f46' }); txt(x, '1 m takes ' + L.real, X1 - 150, L.y + 50, { size: 12, col: '#065f46' }); }
      });
      txt(x, 'Animation slowed right down; real times shown at the finish', 400, 448, { size: 12, col: C.muted, align: 'center' });
      const done = LANES.filter((L) => t - 0.4 >= L.dur).length;
      caption(x, t < 0.4 ? 'Ready…' : done === 0 ? 'Myelinated signals jump from node to node' : done < 3 ? 'Thick, myelinated axons win easily' : 'Thicker and myelinated = much faster');
    },
    body: '<p class="big">Not all neurons carry signals at the same speed. Two things make them faster: a <strong>wider axon</strong> and a coat of <strong>myelin</strong>.</p>'
      + '<ol class="steps"><li><strong>Diameter</strong>: a wider axon gives less resistance to the current, so the signal spreads faster.</li><li><strong>Myelin</strong>: the action potential only has to fire at the gaps (nodes of Ranvier), so it <strong>jumps</strong> from node to node. This is <strong>saltatory conduction</strong> (from the Latin <em>saltare</em>, to jump).</li></ol>'
      + box('eq', 'Work it out', '<p class="eqn"><var>time</var> = <var>distance</var> &divide; <var>speed</var></p><p>Spine to calf is about 1 m. At 100 m/s: 1 &divide; 100 = 0.01 s (10 ms). At 1 m/s it would take a whole second.</p>')
      + box('short', 'In short', '<p>Thick + myelinated = fast (alpha motor neurons to your muscles). Thin + no myelin = slow (dull, aching pain).</p>')
      + stuck('<p><strong>Two kinds of pain.</strong> Stub your toe and you feel a sharp first pain, then a slow dull ache a moment later. The sharp pain travels on thin myelinated fibres and the ache on thin unmyelinated ones.</p><p><strong>When myelin is lost.</strong> In multiple sclerosis the myelin is damaged (demyelination), so signals slow down or fail, which can affect balance, coordination and strength.</p>')
      + chips(['Axon diameter', 'Myelin', 'Nodes of Ranvier', 'Saltatory conduction', 'Conduction velocity'])
      + say('<p>Signals travel faster in wider axons because there is less resistance, and in myelinated axons because the action potential jumps from node to node (saltatory conduction). Alpha motor neurons are thick and myelinated, so they are among the fastest.</p>'),
    q: { q: 'A signal travels 0.5 m along an alpha motor neuron at 100 m/s. How long does it take?', o: ['0.005 s (5 ms)', '0.05 s (50 ms)', '0.5 s'], a: 0, why: 'time = distance &divide; speed = 0.5 &divide; 100 = 0.005 s, which is 5 ms.' }
  };
})();

// ---------- 7. the synapse ----------
const S7 = (() => {
  const RX = [290, 350, 410, 470, 530], R = rng(5);
  const ves = [[320, 120], [370, 160], [420, 110], [470, 160], [400, 190]];
  const nt = []; ves.forEach((v, i) => { for (let k = 0; k < 3; k++) nt.push({ v: i, dx: (k - 1) * 6, tx: RX[(i + k) % 5] + (k - 1) * 4, wob: R() * 6.28 }); });
  const ca = Array.from({ length: 8 }, (_, i) => ({ side: i % 2, sy: 160 + R() * 60, ey: 150 + R() * 50, ex: i % 2 ? 470 + R() * 40 : 300 + R() * 40, d: i * 0.05 }));
  const ions = Array.from({ length: 12 }, (_, i) => ({ sx: 260 + R() * 300, sy: 236 + R() * 22, r: i % 5, ex: RX[i % 5] + (R() - 0.5) * 70, ey: 310 + R() * 100, d: i * 0.06 }));
  let ex = 1; const CYC = 7.4;
  return {
    title: 'Crossing the synapse',
    controls: () => '<span class="lbl">Type of synapse:</span>' + pickBtns('ex', [[1, 'Excitatory (glutamate)'], [0, 'Inhibitory (GABA)']], ex),
    bind(el) { bindPick(el, 'ex', (v) => { ex = +v; restart(); }); },
    draw(x, t) {
      const ph = t % CYC, flow = seg(ph, 3.7, 5.0), vNow = lerp(-70, ex ? -60 : -78, ease(flow) * (1 - seg(ph, 6.4, 7.2)));
      // postsynaptic neuron
      x.fillStyle = ex ? 'rgb(' + Math.round(lerp(238, 255, flow)) + ',' + Math.round(lerp(242, 241, flow)) + ',' + Math.round(lerp(255, 242, flow)) + ')' : '#eef2ff'; x.fillRect(60, 284, 560, 160);
      x.fillStyle = '#fcd34d'; x.fillRect(60, 270, 560, 14);
      txt(x, 'Next neuron (postsynaptic)', 70, 304, { size: 13, w: 700, col: '#92400e' });
      const open = seg(ph, 3.3, 3.7) * (1 - seg(ph, 6.6, 7.2));
      RX.forEach((rx) => { rr(x, rx - 12 - open * 7, 258, 10, 34, 3, C.k); rr(x, rx + 2 + open * 7, 258, 10, 34, 3, C.k); });
      // presynaptic terminal
      const glow = seg(ph, 0.8, 1.0) * (1 - seg(ph, 1.8, 2.4));
      rr(x, 382, -10, 56, 70, 0, '#fde68a', null);
      x.beginPath(); x.ellipse(410, 150, 170, 72, 0, 0, 7); x.fillStyle = glow ? 'rgba(253,186,116,' + (0.55 + 0.45 * glow) + ')' : '#fde68a'; x.fill(); x.strokeStyle = '#d97706'; x.lineWidth = 2; x.stroke();
      x.fillStyle = '#fde68a'; x.fillRect(384, 60, 52, 30); line(x, [[382, -10], [382, 80]], '#d97706', 2); line(x, [[438, -10], [438, 80]], '#d97706', 2);
      txt(x, 'Axon terminal', 600, 104, { size: 14, w: 700, col: '#92400e' }); txt(x, '(presynaptic)', 600, 122, { size: 12, col: '#92400e' });
      txt(x, 'Synaptic cleft (the gap)', 600, 246, { size: 13, w: 600, col: C.muted });
      // calcium channels and calcium
      const cOpen = seg(ph, 0.9, 1.1) * (1 - seg(ph, 1.8, 2.0));
      [[262, 196], [558, 196]].forEach(([a, b]) => rr(x, a - 6, b - 14 - cOpen * 4, 12, 28 + cOpen * 8, 3, C.ca));
      ca.forEach((c) => { const u = ease(seg(ph, 0.95 + c.d, 1.7 + c.d)); if (ph < 0.95 || ph > 2.6) return; const sx = c.side ? 600 : 220; dot(x, lerp(sx, c.ex, u), lerp(c.sy, c.ey, u), 6, C.ca); txt(x, '2+', lerp(sx, c.ex, u), lerp(c.sy, c.ey, u) + 4, { size: 8, w: 700, col: '#fff', align: 'center' }); });
      if (ph < 1) pulse(x, [410, lerp(0, 100, ease(ph))]);
      // vesicles and transmitter
      const mv = ease(seg(ph, 1.6, 2.3)), fade = 1 - seg(ph, 2.3, 2.6), ntc = ex ? C.glu : '#c2410c';
      ves.forEach(([vx, vy]) => { if (fade <= 0) return; const y = lerp(vy, 206, mv); x.globalAlpha = fade; dot(x, vx, y, 15, '#fff7ed'); x.strokeStyle = '#d97706'; x.lineWidth = 1.5; x.stroke(); [[-5, -4], [5, -4], [0, 5]].forEach(([a, b]) => dot(x, vx + a, y + b, 3.5, ntc)); x.globalAlpha = 1; });
      if (ph > 2.3) nt.forEach((a) => { const u = ease(seg(ph, 2.3, 3.3)), vx = ves[a.v][0]; dot(x, lerp(vx + a.dx, a.tx, u) + Math.sin(ph * 6 + a.wob) * 4 * (1 - u), lerp(212, 254, u), 5, ntc); });
      // ions through receptors
      if (ph > 3.6 && ph < 6.9) ions.forEach((n) => {
        const u = seg(ph, 3.6 + n.d, 4.8 + n.d), rx = RX[n.r]; let X, Y;
        if (u < 0.5) { const v = ease(u * 2); X = lerp(n.sx, rx - 2, v); Y = lerp(n.sy, 276, v); } else { const v = ease(u * 2 - 1); X = lerp(rx - 2, n.ex, v); Y = lerp(276, n.ey, v); }
        ion(x, X, Y, ex ? C.na : C.cl, ex ? '+' : '−', 7);
      });
      // voltage meter of the next neuron
      const MX = 700, Vy = (v) => 300 + (-50 - v) / 35 * 130;
      rr(x, MX - 50, 278, 100, 172, 10, '#fff', '#cbd5e1');
      txt(x, 'Next neuron', MX, 296, { size: 12, w: 700, align: 'center' });
      line(x, [[MX - 30, Vy(-55)], [MX + 30, Vy(-55)]], '#f97316', 2, [5, 4]); txt(x, '−55 fire', MX + 46, Vy(-55) - 4, { size: 10, w: 700, align: 'right', col: '#c2410c' });
      line(x, [[MX - 30, Vy(-70)], [MX + 30, Vy(-70)]], '#94a3b8', 1.5, [3, 3]); txt(x, '−70 rest', MX + 46, Vy(-70) - 4, { size: 10, w: 600, align: 'right', col: C.muted });
      rr(x, MX - 10, Vy(vNow), 20, Vy(-85) - Vy(vNow), 4, ex ? '#93c5fd' : '#bef264');
      txt(x, Math.round(vNow) + ' mV', MX, 442, { size: 13, w: 800, align: 'center' });
      // legend
      dot(x, 26, 22, 6, C.ca); txt(x, 'Calcium (Ca²⁺)', 40, 27, { size: 12, w: 600 });
      dot(x, 26, 44, 5, ntc); txt(x, ex ? 'Glutamate (excites)' : 'GABA (inhibits)', 40, 49, { size: 12, w: 600 });
      ion(x, 26, 68, ex ? C.na : C.cl, ex ? '+' : '−', 7); txt(x, ex ? 'Sodium (Na⁺)' : 'Chloride (Cl⁻)', 40, 73, { size: 12, w: 600 });
      caption(x, ph < 1 ? '1. An action potential arrives at the axon terminal' : ph < 1.6 ? '2. Calcium gates open and Ca²⁺ flows in' : ph < 2.3 ? '3. Calcium makes the vesicles move to the edge and fuse' : ph < 3.3 ? '4. Neurotransmitter crosses the gap' : ph < 3.7 ? '5. It binds to receptors and the gates open' : ex ? '6. Na⁺ flows in: the next neuron moves towards threshold' : '6. Cl⁻ flows in: the next neuron moves further from threshold');
    },
    body: '<p class="big">Neurons do not touch. Where one neuron meets the next there is a tiny gap, the <strong>synapse</strong>. The signal crosses it as a chemical: electrical &rarr; chemical &rarr; electrical.</p>'
      + '<ol class="steps"><li>The action potential reaches the axon terminal.</li><li><strong>Calcium</strong> gates open and Ca²⁺ flows in.</li><li>Calcium makes <strong>vesicles</strong> fuse with the membrane and release their <strong>neurotransmitter</strong>.</li><li>The neurotransmitter crosses the gap and binds to <strong>receptors</strong> on the next neuron.</li><li>The receptors open: an <strong>excitatory</strong> transmitter lets Na⁺ in (towards threshold); an <strong>inhibitory</strong> one lets Cl⁻ in (away from threshold).</li></ol>'
      + box('look', 'Try it', '<p>Watch the excitatory synapse, then the inhibitory one, and keep an eye on the meter. One input rarely fires the next neuron on its own: it adds up all its excitatory and inhibitory inputs. That adding up is <strong>integration</strong> at the level of a single cell.</p>')
      + box('short', 'In short', '<p>Electrical signal arrives &rarr; Ca²⁺ in &rarr; neurotransmitter released &rarr; crosses the gap &rarr; binds &rarr; electrical signal in the next cell (or it is held back).</p>')
      + vid('fhiJo1QYGtA', 'Synaptic transmission', '4:49', [[96, 'Calcium gates open'], [122, 'Vesicles release their contents'], [138, 'Neurotransmitter crosses'], [197, 'Inhibitory synapses'], [263, 'At a muscle: acetylcholine']])
      + stuck('<p>Neurons can synapse with other neurons, with muscle fibres and with glands. Where a motor neuron meets a muscle fibre it is called the <strong>neuromuscular junction</strong>, and the transmitter is always <strong>acetylcholine</strong>. That is where Part 2 picks up the story.</p><p>Inhibition matters in sport: when you contract your quadriceps, inhibitory signals help your hamstrings relax so they do not fight the movement (step 9).</p>')
      + chips(['Synapse', 'Presynaptic', 'Postsynaptic', 'Calcium', 'Vesicle', 'Neurotransmitter', 'Excitatory', 'Inhibitory'])
      + say('<p>When an action potential reaches the axon terminal, calcium flows in and makes vesicles release neurotransmitter into the synaptic cleft. It binds to receptors on the next neuron. An excitatory transmitter lets sodium in and moves it towards threshold, an inhibitory one makes it more negative.</p>'),
    q: { q: 'What makes the vesicles release their neurotransmitter?', o: ['Calcium flowing into the axon terminal', 'Potassium leaving the axon', 'Chloride entering the next neuron'], a: 0, why: 'The action potential opens calcium gates at the terminal. Calcium flowing in is the trigger for the vesicles to fuse and release.' }
  };
})();

// ---------- 8. sensing your body ----------
const S8 = (() => {
  let stretch = 0.2, force = 0.2, lastS = 0.2, vel = 0, acc = [0, 0];
  const spikes = [[], []]; let now = 0;
  const rates = () => [8 + 70 * stretch + Math.min(140, 260 * Math.max(0, vel)), 2 + 95 * Math.max(0, force + 0.15 * stretch - 0.1)];
  return {
    title: 'Sensing your body',
    controls: () => '<label class="lbl" for="sl1">Stretch the muscle</label><input type="range" id="sl1" min="0" max="100" value="' + Math.round(stretch * 100) + '"><label class="lbl" for="sl2">Contract harder</label><input type="range" id="sl2" min="0" max="100" value="' + Math.round(force * 100) + '">',
    bind(el) { el.querySelector('#sl1').oninput = (e) => (stretch = e.target.value / 100); el.querySelector('#sl2').oninput = (e) => (force = e.target.value / 100); },
    tick(dt) {
      now += dt; vel = lerp(vel, (stretch - lastS) / Math.max(dt, 0.001), 0.25); lastS = stretch;
      const r = rates(); r.forEach((rt, i) => { acc[i] += rt * dt; while (acc[i] >= 1) { acc[i] -= 1; spikes[i].push(now); } spikes[i] = spikes[i].filter((s) => now - s < 3); });
    },
    draw(x) {
      const L = 360 + 150 * stretch, thick = 1 + 0.35 * force - 0.25 * stretch, M0 = 170, M1 = M0 + L, cy = 140;
      // bones and tendons
      rr(x, 40, 70, 40, 140, 10, '#e7e5e4', '#a8a29e'); rr(x, M1 + 80, 70, 40, 140, 10, '#e7e5e4', '#a8a29e');
      line(x, [[80, cy], [M0, cy]], '#d6d3d1', 12); line(x, [[M1, cy], [M1 + 80, cy]], '#d6d3d1', 12);
      // muscle
      x.beginPath(); x.ellipse((M0 + M1) / 2, cy, L / 2, 54 * thick, 0, 0, 7); x.fillStyle = 'rgb(' + Math.round(lerp(254, 239, force)) + ',' + Math.round(lerp(202, 68, force)) + ',' + Math.round(lerp(202, 68, force)) + ')'; x.fill(); x.strokeStyle = '#b91c1c'; x.lineWidth = 1.5; x.stroke();
      for (let i = -2; i <= 2; i++) line(x, [[M0 + 30, cy + i * 16 * thick], [M1 - 30, cy + i * 16 * thick]], 'rgba(127,29,29,.18)', 1.5);
      // spindle
      const sx = (M0 + M1) / 2; x.beginPath(); x.ellipse(sx, cy - 6, 70 + 40 * stretch, 11 - 3 * stretch, 0, 0, 7); x.fillStyle = '#bfdbfe'; x.fill(); x.strokeStyle = C.sens; x.lineWidth = 2; x.stroke();
      for (let i = -3; i <= 3; i++) { x.beginPath(); x.arc(sx + i * (9 + 5 * stretch), cy - 6, 5, 0, Math.PI); x.strokeStyle = C.sens; x.lineWidth = 1.5; x.stroke(); }
      txt(x, 'Muscle spindle (inside the muscle)', sx, cy - 54 * thick - 10, { size: 13, w: 700, col: '#1e3a8a', align: 'center' });
      // GTO in the tendon
      const gx = M1 + 40; for (let i = 0; i < 5; i++) { x.beginPath(); x.ellipse(gx - 16 + i * 8, cy, 4, 10, 0, 0, 7); x.strokeStyle = '#15803d'; x.lineWidth = 2; x.stroke(); }
      txt(x, 'Golgi tendon organ', gx, 232, { size: 13, w: 700, col: '#15803d', align: 'center' }); txt(x, '(in the tendon)', gx, 248, { size: 12, col: '#15803d', align: 'center' });
      // spike trains
      const r = rates(), lanes = [['Spindle signal (length and stretch speed)', C.sens, 300], ['GTO signal (tension)', '#15803d', 390]];
      lanes.forEach(([l, col, y], i) => {
        txt(x, l, 60, y - 34, { size: 13, w: 700, col });
        rr(x, 60, y - 26, 680, 52, 8, '#f8fafc', '#e2e8f0');
        spikes[i].forEach((s) => { const X = 740 - (now - s) / 3 * 680; line(x, [[X, y + 18], [X, y - 18]], col, 2); });
        txt(x, Math.round(r[i]) + ' per s', 740, y - 34, { size: 12, w: 700, col, align: 'right' });
      });
      const sp = r[0] > 55, gt = r[1] > 55;
      caption(x, sp && gt ? 'Both firing hard: big stretch and big tension' : sp ? 'Spindle: stretch! Reflex says contract this muscle' : gt ? 'GTO: big tension! Reflex says relax this muscle' : 'Move the sliders: watch which sensor fires');
    },
    body: '<p class="big">To control movement, the CNS needs to know what your muscles are doing. <strong>Proprioceptors</strong> are sensors in muscles, tendons and joints that report length, speed and tension.</p>'
      + '<table class="sum"><tr><th></th><th>Muscle spindle</th><th>Golgi tendon organ (GTO)</th></tr><tr><td>Where</td><td>Inside the muscle, alongside the fibres</td><td>In the tendon, where it joins the muscle</td></tr><tr><td>Senses</td><td>Length, and how fast it is stretched</td><td>Tension (force)</td></tr><tr><td>Reflex</td><td>Contract the stretched muscle, relax the opposite one</td><td>Relax the muscle, activate the opposite one</td></tr><tr><td>Protects</td><td>The muscle from over-stretch</td><td>The tendon from too much tension</td></tr></table>'
      + box('look', 'Try it', '<p>Drag the stretch slider quickly, then slowly. The spindle fires hardest while the stretch is <em>happening</em>. Now push the contraction slider up and watch the GTO.</p>')
      + box('short', 'In short', '<p>Spindle = <strong>stretch</strong> sensor &rarr; contract. GTO = <strong>tension</strong> sensor &rarr; relax.</p>')
      + stuck('<p><strong>PNF stretching</strong> uses the GTO. You stretch, then push isometrically against a partner. The rise in tension triggers the GTO, which relaxes the muscle, so you can stretch a little further before the spindle steps in.</p><p>Other receptors matter too: joint receptors sense joint angle, free nerve endings sense touch, pain and temperature, and baroreceptors and chemoreceptors in blood vessels sense blood pressure and blood chemistry.</p>')
      + chips(['Proprioceptor', 'Muscle spindle', 'Golgi tendon organ', 'Stretch', 'Tension', 'PNF'])
      + say('<p>Muscle spindles sit inside the muscle and sense its length and how fast it is being stretched. They make the muscle contract. Golgi tendon organs sit in the tendon and sense tension. They make the muscle relax, protecting the tendon.</p>'),
    q: { q: 'During a heavy lift the tension in a tendon gets very high. Which sensor responds, and what does it do?', o: ['GTO: relaxes the muscle', 'Spindle: contracts the muscle', 'GTO: contracts the muscle'], a: 0, why: 'The Golgi tendon organ senses tension and inhibits the muscle, which helps protect the tendon.' }
  };
})();

// ---------- 9. reflexes ----------
const S9 = (() => {
  let mode = 0; const CYC = 5.2, CX = 400, CY = 105;
  const HB = [[-12, -50], [-34, -56], [-30, -20], [-12, -8], [-12, 8], [-44, 24], [-42, 50], [-12, 32], [12, 32], [42, 50], [44, 24], [12, 8], [12, -8], [30, -20], [34, -56], [12, -50]];
  function cord(x) { x.beginPath(); x.ellipse(CX, CY, 88, 72, 0, 0, 7); x.fillStyle = '#f8fafc'; x.fill(); x.strokeStyle = '#94a3b8'; x.lineWidth = 1.5; x.stroke(); x.beginPath(); HB.forEach(([a, b], i) => (i ? x.lineTo(CX + a, CY + b) : x.moveTo(CX + a, CY + b))); x.closePath(); x.fillStyle = '#d6d3d1'; x.fill(); txt(x, 'Spinal cord', CX, 26, { size: 13, w: 700, align: 'center', col: C.muted }); }
  function knee(x, ph) {
    const sens = [[590, 276], [590, 200], [560, 70], [455, 52], [428, 72], [422, 118]], mot = [[422, 128], [445, 175], [530, 240], [586, 270]], inh = [[422, 118], [448, 140], [452, 250], [490, 334], [560, 322]];
    const kick = ease(seg(ph, 2.1, 2.5)) * (1 - ease(seg(ph, 2.8, 3.6))), th = 0.75 * kick, K = [700, 300], F = [K[0] + 130 * Math.sin(th), K[1] + 130 * Math.cos(th)];
    // leg: thigh, shank, foot, muscles
    line(x, [[500, 300], K], '#e7e5e4', 26); line(x, [K, F], '#e7e5e4', 22); line(x, [F, [F[0] + 36 * Math.cos(th), F[1] - 36 * Math.sin(th)]], '#e7e5e4', 16);
    const qOn = ph > 2.0 && ph < 2.9, hOff = ph > 1.9 && ph < 3.0;
    x.beginPath(); x.ellipse(600, 283, 90, 14, 0, 0, 7); x.fillStyle = qOn ? '#ef4444' : '#fca5a5'; x.fill();
    x.beginPath(); x.ellipse(600, 317, 90, 12, 0, 0, 7); x.fillStyle = hOff ? '#fecdd3' : '#fda4af'; x.fill();
    txt(x, 'Quadriceps', 650, 262, { size: 12, w: 700, col: '#b91c1c', align: 'center' }); txt(x, 'Hamstrings', 600, 348, { size: 12, w: 700, col: '#be185d', align: 'center' });
    if (hOff) txt(x, '(relaxing)', 600, 364, { size: 11, col: '#be185d', align: 'center' });
    x.beginPath(); x.ellipse(590, 281, 24, 6, 0, 0, 7); x.fillStyle = '#bfdbfe'; x.fill(); x.strokeStyle = C.sens; x.lineWidth = 1.5; x.stroke();
    // hammer
    const hs = 1 - ease(seg(ph, 0, 0.35)) + ease(seg(ph, 0.45, 1.0)); x.save(); x.translate(780, 250); x.rotate(-0.9 * clamp(hs) + 0.15); line(x, [[0, 0], [-55, 55]], '#78716c', 5); rr(x, -72, 46, 30, 20, 5, '#57534e'); x.restore();
    line(x, sens, C.sens, 3); line(x, mot, C.mot, 3); line(x, inh, '#be185d', 2.5, [6, 5]); dot(x, 448, 140, 7, C.inter);
    dot(x, 422, 128, 8, C.mot); txt(x, 'from the spindle', 598, 196, { size: 11, w: 700, col: C.sens }); txt(x, 'to the quads', 545, 225, { size: 11, w: 700, col: C.mot });
    if (ph > 0.4 && ph < 1.2) pulse(x, along(sens, seg(ph, 0.4, 1.2)), C.sens);
    if (ph > 1.3 && ph < 2.1) { pulse(x, along(mot, seg(ph, 1.3, 2.1)), C.mot); pulse(x, along(inh, seg(ph, 1.3, 2.1)), '#be185d'); }
    return ph < 0.45 ? '1. The hammer stretches the quadriceps (and its spindles)' : ph < 1.2 ? '2. A sensory neuron carries it into the spinal cord' : ph < 1.3 ? '3. One synapse, straight onto the motor neuron' : ph < 2.1 ? '4. Motor neuron to the quads; hamstrings told to relax' : ph < 3.0 ? '5. The quads contract: the leg kicks' : 'Monosynaptic: only one synapse, so it is very fast';
  }
  function step(x, ph) {
    const lift = ease(seg(ph, 2.2, 2.6)) * (1 - ease(seg(ph, 3.6, 4.4))), RK = [512 + 40 * lift, 330 - 20 * lift], RF = [500, 430 - 70 * lift];
    line(x, [[330, 240], [330, 330], [330, 430]], lift ? '#f59e0b' : '#e7e5e4', 24); line(x, [[330, 430], [365, 430]], lift ? '#f59e0b' : '#e7e5e4', 14);
    line(x, [[470, 240], RK, RF], '#e7e5e4', 24); line(x, [RF, [RF[0] + 35, RF[1]]], '#e7e5e4', 14);
    x.beginPath(); x.moveTo(508, 452); x.lineTo(520, 430); x.lineTo(532, 452); x.closePath(); x.fillStyle = '#334155'; x.fill(); txt(x, 'stud', 548, 450, { size: 12, col: C.muted });
    const sens = [[515, 425], [600, 330], [600, 120], [470, 50], [430, 70], [418, 100]], i1 = [[418, 100], [410, 118]], motR = [[410, 118], [440, 150], [500, 200], [500, 280]], cross = [[410, 118], [392, 122]], motL = [[392, 122], [372, 150], [345, 200], [338, 280]];
    line(x, sens, C.sens, 3); line(x, motR, C.mot, 3); line(x, motL, C.mot, 3); line(x, [...i1, ...cross.slice(1)], C.inter, 3);
    dot(x, 410, 118, 7, C.inter); dot(x, 392, 122, 7, C.inter);
    txt(x, 'Flexors pull the foot up', 610, 300, { size: 12, w: 700, col: lift ? '#b45309' : C.muted }); txt(x, 'Other leg straightens', 140, 300, { size: 12, w: 700, col: lift ? '#b45309' : C.muted }); txt(x, 'to take your weight', 140, 316, { size: 12, col: C.muted });
    if (ph > 0.2 && ph < 1.1) pulse(x, along(sens, seg(ph, 0.2, 1.1)), C.sens);
    if (ph > 1.1 && ph < 1.4) pulse(x, along([[418, 100], [410, 118], [392, 122]], seg(ph, 1.1, 1.4)), C.inter);
    if (ph > 1.4 && ph < 2.2) { pulse(x, along(motR, seg(ph, 1.4, 2.2)), C.mot); pulse(x, along(motL, seg(ph, 1.4, 2.2)), C.mot); }
    return ph < 0.2 ? '1. Pain receptors in the foot detect the stud' : ph < 1.1 ? '2. A sensory neuron carries it into the spinal cord' : ph < 1.4 ? '3. Interneurons pass it on, and across to the other side' : ph < 2.2 ? '4. Motor neurons fire to both legs' : ph < 3.6 ? '5. One leg lifts away, the other straightens to support you' : 'Polysynaptic: several synapses, so a little slower';
  }
  return {
    title: 'Reflexes',
    controls: () => '<span class="lbl">Reflex:</span>' + pickBtns('m', [[0, 'Knee jerk (stretch reflex)'], [1, 'Stepping on a stud (withdrawal)']], mode),
    bind(el) { bindPick(el, 'm', (v) => { mode = +v; restart(); }); },
    draw(x, t) {
      const ph = t % CYC; cord(x);
      txt(x, 'back (dorsal): sensory in', CX - 96, 60, { size: 11, w: 600, col: C.sens, align: 'right' }); txt(x, 'front (ventral): motor out', CX - 96, 160, { size: 11, w: 600, col: C.mot, align: 'right' });
      dot(x, 40, 22, 6, C.sens); txt(x, 'Sensory', 52, 27, { size: 12, w: 600 }); dot(x, 40, 44, 6, C.inter); txt(x, 'Interneuron', 52, 49, { size: 12, w: 600 }); dot(x, 40, 66, 6, C.mot); txt(x, 'Motor', 52, 71, { size: 12, w: 600 });
      caption(x, mode ? step(x, ph) : knee(x, ph));
    },
    body: '<p class="big">A <strong>reflex</strong> is a fast, automatic response that does not wait for the brain. The spinal cord handles it, so it is quicker than a decision.</p>'
      + '<p><strong>The reflex arc</strong> has five parts:</p><ol class="steps"><li><strong>Receptor</strong> detects the stimulus</li><li><strong>Sensory neuron</strong> carries it in through the dorsal root</li><li><strong>Integration centre</strong> in the grey matter of the spinal cord</li><li><strong>Motor neuron</strong> carries the response out through the ventral root</li><li><strong>Effector</strong> (the muscle) responds</li></ol>'
      + '<table class="sum"><tr><th></th><th>Knee jerk</th><th>Withdrawal</th></tr><tr><td>Synapses</td><td>One (monosynaptic)</td><td>Several (polysynaptic)</td></tr><tr><td>Receptor</td><td>Muscle spindle</td><td>Pain receptors</td></tr><tr><td>Speed</td><td>Fastest</td><td>A little slower</td></tr></table>'
      + box('look', 'Try it', '<p>In the knee jerk, notice the dashed line: while the quads contract, an interneuron tells the hamstrings to relax (<strong>reciprocal inhibition</strong>). In the withdrawal reflex, notice the signal crossing to the other leg (the <strong>crossed extensor</strong> reflex), otherwise you would fall over.</p>')
      + box('short', 'In short', '<p>Receptor &rarr; sensory neuron &rarr; spinal cord &rarr; motor neuron &rarr; muscle. No brain needed, so it is fast.</p>')
      + stuck('<p><strong>In sport.</strong> Stretch reflexes help you recover when an ankle starts to roll on landing. They may also add to the stretch-shortening cycle in a countermovement jump, although muscle fascicles barely lengthen in some jumps, so how much they add is still debated.</p>')
      + chips(['Reflex arc', 'Monosynaptic', 'Polysynaptic', 'Interneuron', 'Reciprocal inhibition', 'Crossed extensor'])
      + say('<p>A reflex arc goes from a receptor, along a sensory neuron into the spinal cord, to a motor neuron and out to a muscle. The knee jerk has one synapse (monosynaptic). The withdrawal reflex goes through interneurons (polysynaptic) and also straightens the other leg.</p>'),
    q: { q: 'Why is the knee jerk faster than the withdrawal reflex?', o: ['It has only one synapse', 'It goes through the brain', 'It uses thinner neurons'], a: 0, why: 'Each synapse adds a small delay. The knee jerk has one synapse, the withdrawal reflex has several interneurons.' }
  };
})();

// ---------- 10. race day: the autonomic system ----------
const S10 = (() => {
  let sym = 0.2, beat = 0; const PRE = [['Asleep', 0.05], ['On the start line', 0.7], ['Racing', 1], ['Ten minutes after', 0.3]];
  const tile = (x, X, Y, title, status, on) => { rr(x, X, Y, 236, 196, 14, '#fff', on ? '#be185d' : '#cbd5e1', on ? 2.2 : 1.4); txt(x, title, X + 118, Y + 24, { size: 15, w: 800, align: 'center' }); txt(x, status, X + 118, Y + 184, { size: 13, w: 600, align: 'center', col: on ? '#9d174d' : '#0f766e' }); };
  return {
    title: 'Race day',
    controls: () => '<label class="lbl" for="sy">Rest and digest</label><input type="range" id="sy" min="0" max="100" value="' + Math.round(sym * 100) + '"><span class="lbl">Fight or flight</span><span class="grow"></span>' + PRE.map(([l, v]) => '<button type="button" class="btn ghost" data-pre="' + v + '">' + l + '</button>').join(''),
    bind(el) { const r = el.querySelector('#sy'); r.oninput = () => (sym = r.value / 100); el.querySelectorAll('[data-pre]').forEach((b) => (b.onclick = () => { sym = +b.dataset.pre; r.value = Math.round(sym * 100); })); },
    tick(dt) { beat += dt * (55 + 130 * sym) / 60; },
    draw(x, t) {
      const on = sym > 0.5, hr = Math.round(55 + 130 * sym), b = 1 + 0.12 * Math.exp(-((beat % 1) * 9));
      // heart
      tile(x, 22, 30, 'Heart', hr + ' beats per min', on);
      x.save(); x.translate(140, 128); x.scale(b, b); x.beginPath(); x.moveTo(0, 30); x.bezierCurveTo(-60, -8, -30, -52, 0, -22); x.bezierCurveTo(30, -52, 60, -8, 0, 30); x.fillStyle = '#e11d48'; x.fill(); x.restore();
      // airways
      tile(x, 282, 30, 'Airways', on ? 'Widen: more air in' : 'Narrower at rest', on);
      const aw = 6 + 12 * sym; line(x, [[400, 70], [400, 130]], '#fda4af', aw * 2); line(x, [[400, 130], [350, 190]], '#fda4af', aw * 1.6); line(x, [[400, 130], [450, 190]], '#fda4af', aw * 1.6);
      // pupils
      tile(x, 542, 30, 'Eyes', on ? 'Pupils widen' : 'Pupils smaller', on);
      x.beginPath(); x.ellipse(660, 128, 70, 38, 0, 0, 7); x.fillStyle = '#fff'; x.fill(); x.strokeStyle = '#64748b'; x.lineWidth = 2; x.stroke(); dot(x, 660, 128, 30, '#0e7490'); dot(x, 660, 128, 8 + 16 * sym, '#0f172a');
      // gut
      tile(x, 22, 240, 'Gut', on ? 'Digestion slows' : 'Digesting food', on);
      const amp = 16 * (1 - sym) + 2, pts = []; for (let i = 0; i <= 60; i++) pts.push([50 + i * 3, 330 + amp * Math.sin(i / 5 - t * (4 - 3 * sym))]); line(x, pts, '#f59e0b', 12);
      // blood flow
      tile(x, 282, 240, 'Blood flow', on ? 'Sent to working muscles' : 'More to the gut', on);
      arrow(x, [310, 300], [480, 300], '#dc2626', 4 + 16 * sym); txt(x, 'to muscles', 395, 286, { size: 12, w: 700, align: 'center', col: '#991b1b' });
      arrow(x, [310, 370], [480, 370], '#f59e0b', 4 + 16 * (1 - sym)); txt(x, 'to gut', 395, 356, { size: 12, w: 700, align: 'center', col: '#92400e' });
      // sweat
      tile(x, 542, 240, 'Sweat glands', on ? 'Sweating more' : 'Little sweat', on);
      const n = Math.round(1 + 9 * sym); for (let i = 0; i < n; i++) { const X = 575 + (i * 47) % 170, Y = 290 + ((t * 40 + i * 31) % 120); x.beginPath(); x.moveTo(X, Y - 12); x.quadraticCurveTo(X + 9, Y + 2, X, Y + 6); x.quadraticCurveTo(X - 9, Y + 2, X, Y - 12); x.fillStyle = '#38bdf8'; x.fill(); }
      caption(x, sym < 0.35 ? 'Parasympathetic in charge: rest and digest' : sym > 0.65 ? 'Sympathetic in charge: fight or flight' : 'Both active: the balance is shifting');
    },
    body: '<p class="big">You do not decide to raise your heart rate before a race. The <strong>autonomic nervous system</strong> does it for you, controlling the heart, smooth muscle and glands without you thinking about it.</p>'
      + '<table class="sum"><tr><th>Sympathetic</th><th>Parasympathetic</th></tr><tr><td>&ldquo;Fight or flight&rdquo;</td><td>&ldquo;Rest and digest&rdquo;</td></tr><tr><td>Heart rate and force up</td><td>Heart rate down (vagus nerve)</td></tr><tr><td>Airways and pupils widen</td><td>Airways and pupils narrow</td></tr><tr><td>Blood to muscles, digestion slows</td><td>Blood to the gut, digestion</td></tr></table>'
      + box('look', 'Try it', '<p>Move the slider, or use the buttons to go from asleep, to the start line, to racing, to recovery.</p>')
      + box('short', 'In short', '<p>Most organs are supplied by both branches (<strong>dual innervation</strong>), working like an accelerator and a brake. The balance between them sets the response.</p>')
      + stuck('<p><strong>Why heart rate jumps before the gun.</strong> Your heart rate often rises on the start line before you have moved: that is the sympathetic system getting ready.</p><p><strong>Why heart rate drops after exercise.</strong> In the first minute after you stop, the parasympathetic system (through the vagus nerve) brakes the heart. Fitter athletes usually recover faster, which is why heart rate recovery and heart rate variability are used to monitor training.</p><p>The autonomic system also helps control body temperature, for example sweating in the heat and shivering in the cold.</p>')
      + chips(['Autonomic', 'Sympathetic', 'Parasympathetic', 'Dual innervation', 'Vagus nerve'])
      + say('<p>The autonomic nervous system controls the heart, smooth muscle and glands automatically. The sympathetic branch prepares the body for action (fight or flight) and the parasympathetic branch calms it down (rest and digest). Most organs get both.</p>'),
    q: { q: 'A swimmer&rsquo;s heart rate drops quickly in the first minute after a race. Which branch is mainly responsible?', o: ['Parasympathetic', 'Sympathetic', 'Somatic'], a: 0, why: 'The parasympathetic branch (vagus nerve) acts as the brake on the heart, and it comes back quickly once exercise stops.' }
  };
})();

// ---------- 11. training the nervous system ----------
const S11 = (() => {
  let wk = null; const WMAX = 24, GX0 = 100, GX1 = 730, GY0 = 410, GY1 = 70, MAXG = 45;
  const neural = (w) => 16 * (1 - Math.exp(-w / 2.6));
  const hyper = (w) => Math.max(0, 26 / (1 + Math.exp(-(w - 11) / 2.8)) - 26 / (1 + Math.exp(11 / 2.8)));
  const X = (w) => GX0 + w / WMAX * (GX1 - GX0), Y = (g) => GY0 - g / MAXG * (GY0 - GY1);
  return {
    title: 'Training the nervous system',
    controls: () => '<label class="lbl" for="wk">Week of training</label><input type="range" id="wk" min="0" max="' + WMAX + '" step="0.5" value="' + (wk ?? 0) + '"><output id="wko">auto</output><button type="button" class="btn ghost" id="auto">Play</button>',
    bind(el) { const r = el.querySelector('#wk'), o = el.querySelector('#wko'); r.oninput = () => { wk = +r.value; o.textContent = wk; }; el.querySelector('#auto').onclick = () => { wk = null; o.textContent = 'auto'; restart(); }; },
    draw(x, t) {
      const w = wk ?? Math.min(WMAX, t * 2.2), n = neural(w), h = hyper(w);
      [0, 10, 20, 30, 40].forEach((g) => { line(x, [[GX0, Y(g)], [GX1, Y(g)]], '#eef2f7', 1); txt(x, g + '%', GX0 - 8, Y(g) + 4, { size: 11, align: 'right', col: C.muted }); });
      for (let i = 0; i <= WMAX; i += 4) txt(x, String(i), X(i), GY0 + 18, { size: 11, align: 'center', col: C.muted });
      txt(x, 'Weeks of strength training', (GX0 + GX1) / 2, GY0 + 38, { size: 12, w: 600, align: 'center', col: C.muted });
      x.save(); x.translate(44, (GY0 + GY1) / 2); x.rotate(-Math.PI / 2); txt(x, 'Strength gain', 0, 0, { size: 12, w: 600, align: 'center', col: C.muted }); x.restore();
      const band = (f, g, col) => { x.beginPath(); for (let i = 0; i <= w; i += 0.25) x.lineTo(X(i), Y(g(i))); for (let i = w; i >= 0; i -= 0.25) x.lineTo(X(i), Y(f(i))); x.closePath(); x.fillStyle = col; x.fill(); };
      band(() => 0, neural, 'rgba(99,102,241,.55)'); band(neural, (i) => neural(i) + hyper(i), 'rgba(234,88,12,.5)');
      line(x, [[X(w), GY1], [X(w), GY0]], '#0f172a', 1.5, [4, 4]);
      rr(x, 120, 80, 250, 66, 10, '#fff', '#cbd5e1'); dot(x, 138, 102, 7, 'rgba(99,102,241,.85)'); txt(x, 'Nervous system adaptations', 152, 107, { size: 13, w: 700 }); dot(x, 138, 128, 7, 'rgba(234,88,12,.8)'); txt(x, 'Bigger muscles (hypertrophy)', 152, 133, { size: 13, w: 700 });
      const tot = n + h, pn = tot > 0.2 ? Math.round(100 * n / tot) : 0;
      txt(x, 'Week ' + (Math.round(w * 2) / 2), X(w) + (w > 18 ? -8 : 8), GY1 + 14, { size: 13, w: 800, align: w > 18 ? 'right' : 'left' });
      txt(x, 'Illustrative shape based on Moritani and deVries (1979) and Sale (1988)', GX1, GY1 - 12, { size: 11, align: 'right', col: C.muted });
      caption(x, w < 0.5 ? 'Start training…' : pn > 65 ? 'Week ' + Math.round(w) + ': about ' + pn + '% of the gain so far is the nervous system' : pn > 40 ? 'Week ' + Math.round(w) + ': muscle growth is catching up' : 'Week ' + Math.round(w) + ': most new gains now come from bigger muscles');
    },
    body: '<p class="big">Strength goes up within a few weeks of starting training, before muscles have had time to grow. Most of that early gain comes from the <strong>nervous system</strong> learning to use the muscle better (Moritani and deVries, 1979; Sale, 1988).</p>'
      + '<p>The nervous system can:</p><ol class="steps"><li><strong>Recruit more motor units</strong>, including the big high-threshold ones</li><li><strong>Fire them faster</strong> (higher discharge rate, called rate coding)</li><li><strong>Fire them more together</strong> (better synchronisation)</li><li><strong>Relax the opposite muscle</strong> more (less co-activation)</li><li><strong>Coordinate</strong> the movement better, so the force goes in the right direction</li></ol>'
      + box('look', 'Try it', '<p>Press Play, or drag through the weeks. Compare the blue band (nervous system) with the orange band (muscle size) at week 4 and at week 20.</p>')
      + box('short', 'In short', '<p>Early strength gains are mostly neural. Later gains come more from muscle growth.</p>')
      + stuck('<p>Motor unit studies have found more motor units recruited and higher firing rates after just four weeks of strength training (Del Vecchio et al., 2019). Exactly where in the nervous system these changes happen, brain, spinal cord or motor neuron, is still being worked out, and much of the evidence comes from animals (Škarabot et al., 2021).</p>')
      + box('eq', 'How do we know?', '<p>We cannot see neurons firing during a squat, but we can listen in. Every time a motor unit fires, its muscle fibres make a tiny electrical signal that a sensor on the skin can pick up. That is <strong>electromyography (EMG)</strong>. Part 2 shows exactly where that signal comes from.</p>')
      + chips(['Neural adaptation', 'Recruitment', 'Rate coding', 'Synchronisation', 'Co-activation', 'Hypertrophy'])
      + say('<p>In the first weeks of strength training, strength rises mainly because of the nervous system: more motor units are recruited, they fire faster and more together, and the opposite muscle relaxes more. Muscle growth contributes more later on.</p>'),
    q: { q: 'A novice&rsquo;s squat goes up 15% in the first four weeks. What is the most likely main reason?', o: ['Nervous system adaptations', 'Much bigger muscles', 'Stronger tendons'], a: 0, why: 'Muscle growth takes weeks to show up. Early gains come mainly from recruiting and firing motor units better.' }
  };
})();

// ---------- 12. put it in order ----------
const S12 = (() => {
  const CHAIN = ['Receptors in the ear detect the sound of the gun', 'A sensory neuron carries the signal to the brain', 'The brain recognises the gun and decides to go', 'The motor cortex sends the command down the spinal cord', 'An alpha motor neuron fires and the impulse jumps node to node along its axon', 'Neurotransmitter crosses the gap at the muscle', 'The muscle fibres contract and the sprinter drives out of the blocks'];
  let got = 0, order = [], miss = 0;
  const shuffle = () => { order = CHAIN.map((_, i) => i); for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; } got = 0; miss = 0; };
  shuffle();
  function paint(el) {
    el.innerHTML = '<h3>Bang! Click the steps in the right order</h3><div class="pool">' + order.filter((i) => !el.dataset['d' + i]).map((i) => '<button type="button" data-c="' + i + '">' + CHAIN[i] + '</button>').join('') + '</div>'
      + '<h3>From the gun to the first push</h3><ol class="chain">' + CHAIN.map((_, k) => { const i = el.dataset['p' + k]; return '<li class="' + (i !== undefined ? 'ok' : '') + '">' + (i !== undefined ? CHAIN[+i] : '') + '</li>'; }).join('') + '</ol>'
      + (got === CHAIN.length ? '<div class="done-msg"><strong>Done' + (miss ? '' : ', first time') + '!</strong> Now label each step: <em>input</em> (1 to 2), <em>integration</em> (3), <em>output</em> (4 to 7). Then try it for a goalkeeper save.</div>' : '')
      + '<p style="margin-top:.8rem"><button type="button" class="btn ghost" id="again">Shuffle and start again</button></p>';
    el.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => {
      const i = +b.dataset.c;
      if (i === got) { el.dataset['p' + got] = i; el.dataset['d' + i] = 1; got++; paint(el); } else { miss++; b.classList.remove('no'); void b.offsetWidth; b.classList.add('no'); }
    }));
    el.querySelector('#again').onclick = () => { Object.keys(el.dataset).forEach((k) => delete el.dataset[k]); shuffle(); paint(el); };
  }
  return {
    title: 'Put it in order', board: true,
    paint,
    body: '<p class="big">Can you follow one signal all the way from the starting gun to the first push out of the blocks?</p>'
      + box('short', 'Say it as a chant', '<p>Receptor &rarr; sensory neuron &rarr; brain &rarr; spinal cord &rarr; motor neuron &rarr; synapse &rarr; muscle.</p>')
      + box('look', 'Now zoom in', '<p>Part 2 picks up at the motor neuron and slows the last few steps right down: how the message crosses to the muscle, how the muscle fibre fires, and what an EMG sensor actually picks up.</p>')
      + '<p><a class="btn" href="origin.html">Part 2: Where the signal comes from &rarr;</a></p>'
      + '<details class="stuck"><summary>References</summary><div class="refs">'
      + '<p>Betts, J.G. et al. (2013) <em>Anatomy and physiology</em>. Houston, TX: OpenStax. Available at: <a href="https://openstax.org/books/anatomy-and-physiology/pages/12-1-basic-structure-and-function-of-the-nervous-system" target="_blank" rel="noopener">openstax.org</a> (Accessed: 8 December 2026).</p>'
      + '<p>Del Vecchio, A. et al. (2019) &lsquo;The increase in muscle force after 4 weeks of strength training is mediated by adaptations in motor unit recruitment and rate coding&rsquo;, <em>The Journal of Physiology</em>, 597(7), pp. 1873&ndash;1887.</p>'
      + '<p>Dr Matt and Dr Mike (2019a) <em>Action potential | Neuron</em>. Available at: <a href="https://www.youtube.com/watch?v=BB0qVcp7FOQ" target="_blank" rel="noopener">YouTube</a> (Accessed: 8 December 2026).</p>'
      + '<p>Dr Matt and Dr Mike (2019b) <em>Synaptic transmission | Neuron</em>. Available at: <a href="https://www.youtube.com/watch?v=fhiJo1QYGtA" target="_blank" rel="noopener">YouTube</a> (Accessed: 8 December 2026).</p>'
      + '<p>Moritani, T. and deVries, H.A. (1979) &lsquo;Neural factors versus hypertrophy in the time course of muscle strength gain&rsquo;, <em>American Journal of Physical Medicine</em>, 58(3), pp. 115&ndash;130.</p>'
      + '<p>Sale, D.G. (1988) &lsquo;Neural adaptation to resistance training&rsquo;, <em>Medicine and Science in Sports and Exercise</em>, 20(5 Suppl), pp. S135&ndash;S145.</p>'
      + '<p>Škarabot, J. et al. (2021) &lsquo;The knowns and unknowns of neural adaptations to resistance training&rsquo;, <em>European Journal of Applied Physiology</em>, 121(3), pp. 675&ndash;685.</p>'
      + '<p>World Athletics (2024) <em>Competition and technical rules</em>. Monaco: World Athletics.</p>'
      + '</div></details>'
  };
})();

// ---------- page ----------
// Change the order of the steps here.
const ST = [S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12];
let cur = 0, T = 0, last = null, playing = true;
function restart() { T = 0; if (ST[cur].reset) ST[cur].reset(); }
function bindVideos(root) {
  root.querySelectorAll('details.vid').forEach((d) => {
    const frame = d.querySelector('.vframe'), id = d.dataset.id;
    const load = (start, auto) => { frame.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + id + '?rel=0' + (start ? '&start=' + start : '') + (auto ? '&autoplay=1' : '') + '" title="Video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen loading="lazy"></iframe>'; };
    d.addEventListener('toggle', () => { if (d.open && !frame.firstChild) load(0, false); });
    d.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => { load(+b.dataset.t, true); }));
  });
}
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
  bindVideos($('stepBody'));
  $('wrap').hidden = !!st.board; $('ctrls').hidden = !!st.board; $('board').hidden = !st.board;
  $('cv').style.cursor = st.click ? 'pointer' : 'default';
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
  }
  requestAnimationFrame(frame);
}
$('cv').addEventListener('pointerdown', (e) => { const st = ST[cur]; if (!st.click) return; const { cv, s, ox, oy } = view(), r = cv.getBoundingClientRect(); st.click((e.clientX - r.left - ox) / s, (e.clientY - r.top - oy) / s); });
$('progress').addEventListener('click', (e) => { const b = e.target.closest('[data-s]'); if (b) go(+b.dataset.s); });
$('back').addEventListener('click', () => go(cur - 1));
$('next').addEventListener('click', () => { go(cur + 1); window.scrollTo({ top: 0, behavior: 'smooth' }); });
window.addEventListener('hashchange', () => { const m = location.hash.match(/^#(\d+)$/); if (m && +m[1] - 1 !== cur) go(+m[1] - 1); });
const m0 = location.hash.match(/^#(\d+)$/); if (m0) cur = Math.max(0, Math.min(ST.length - 1, +m0[1] - 1));
if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) playing = false;
render(); requestAnimationFrame(frame);
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
